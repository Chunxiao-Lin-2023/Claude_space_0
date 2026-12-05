# -*- coding: utf-8 -*-
"""Desktop online play ("remote visits"): two PawPals that share a room code talk over the internet.

No router setup is needed on either side:

  * Relay (always on): ntfy.sh over HTTPS port 443 -- it works on home, café and campus networks and
    keeps messages for a few hours, so a message sent while the friend's computer was off arrives
    when it comes back. Backup relay: a public MQTT broker over TLS (port 8883).
  * Direct (tried automatically): when both computers have IPv6, they punch a UDP path to each other
    (no port forwarding, works through ordinary stateful firewalls). While the direct path is up,
    messages and keep-alives skip the relay entirely.

Everything is encrypted with a key derived from the room code (PBKDF2-SHA256 -> SHA256 keystream +
HMAC-SHA256 tag); the relay topic is a hash of the code, so the code itself never leaves the computer.

Wire format inside the envelope (compact JSON):
    {"id": sender, "u": unique message id, "ts": unix time, "t": kind, ...}
    t = hello (profile, "re": reply) | hb | bye | chat ("x": text, "c": cat) | emote ("e", "c") |
        status ("s") | ack ("a": acked id) | ping | pong         (ping/pong/ack only on the direct path)

Free ntfy.sh allows ~250 messages per IP per day, so keep-alives are sparse (every 20 minutes, and only
while the friend is online and there is no direct path).
"""

import base64
import hashlib
import hmac
import json
import os
import random
import secrets
import struct
import sys
import time
import urllib.parse
import urllib.request

from PySide6.QtCore import QByteArray, QObject, QTimer, QUrl
from PySide6.QtNetwork import (QAbstractSocket, QHostAddress, QNetworkAccessManager, QNetworkInterface,
                               QNetworkProxyFactory, QNetworkReply, QNetworkRequest, QSslSocket, QUdpSocket)

PROTO = 1
NTFY_BASE = os.environ.get("PAWPALS_NTFY", "https://ntfy.sh").rstrip("/")
MQTT_BROKERS = [tuple(x.rsplit(":", 1)) for x in
                os.environ.get("PAWPALS_MQTT", "broker.hivemq.com:8883,broker.emqx.io:8883").split(",") if ":" in x]
INSECURE_TLS = os.environ.get("PAWPALS_LINK_INSECURE") == "1"        # tests against a local fake broker only
EXTRA_ADDRS = [a for a in os.environ.get("PAWPALS_LINK_ADDRS", "").split(",") if a]
NO_DIRECT = os.environ.get("PAWPALS_LINK_NODIRECT") == "1"
UDP_PORTS = list(range(47661, 47671))

HB_EVERY = 20 * 60            # relay keep-alive while the friend is online and there is no direct path
HB_TIMEOUT = 50 * 60          # no sign of life for this long on the relay -> offline
FRESH = 30 * 60               # a hello / keep-alive older than this (from the relay's cache) says nothing
LIVE = 150                    # emotes older than this are dropped; chats older than this arrive as "missed"
D_PING = 15                   # direct path keep-alive (keeps the firewall pinhole open)
D_DEAD = 50                   # no packet on the direct path for this long -> back to the relay
CODE_ALPH = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def log(*a):
    print("desk link:", *a, file=sys.stderr)


# ======================================================================================================
# room codes & the envelope
# ======================================================================================================
def new_code():
    s = "".join(secrets.choice(CODE_ALPH) for _ in range(12))
    return "%s-%s-%s" % (s[:4], s[4:8], s[8:])


def norm_code(text):
    s = "".join(ch for ch in (text or "").upper() if ch.isalnum())
    return s.replace("O", "0").replace("I", "1").replace("L", "1")


def pretty_code(text):
    s = norm_code(text)
    return "-".join(s[i:i + 4] for i in range(0, len(s), 4))


def valid_code(text):
    return 8 <= len(norm_code(text)) <= 40


def b64e(b):
    return base64.urlsafe_b64encode(b).decode("ascii").rstrip("=")


def b64d(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


class Box:
    """Seals / opens messages with keys derived from the room code."""

    def __init__(self, code, purpose=None):
        """purpose: None for 远程串门; another word (e.g. "todo") gives different keys and a different topic,
        so the same code can be used for both without the two mixing."""
        salt = b"pawpals-desklink-v1" if purpose is None else ("pawpals-%s-v1" % purpose).encode("ascii")
        raw = hashlib.pbkdf2_hmac("sha256", norm_code(code).encode("ascii"), salt, 40000, 96)
        self.ek, self.mk, tk = raw[:32], raw[32:64], raw[64:]
        self.topic = ("pawpals_" if purpose is None else "pawpals%s_" % purpose[:4]) + \
            base64.b32encode(tk[:15]).decode("ascii").lower()

    def _stream(self, nonce, n):
        out, i = bytearray(), 0
        while len(out) < n:
            out += hashlib.sha256(self.ek + nonce + struct.pack(">I", i)).digest()
            i += 1
        return bytes(out[:n])

    def seal(self, obj):
        pt = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        nonce = os.urandom(12)
        ct = bytes(a ^ b for a, b in zip(pt, self._stream(nonce, len(pt))))
        tag = hmac.new(self.mk, b"p1" + nonce + ct, hashlib.sha256).digest()[:16]
        return "p1" + b64e(nonce + ct + tag)

    def open(self, token):
        try:
            if isinstance(token, (bytes, bytearray)):
                token = bytes(token).decode("ascii")
            token = token.strip()
            if not token.startswith("p1") or len(token) > 12000:
                return None
            raw = b64d(token[2:])
            nonce, ct, tag = raw[:12], raw[12:-16], raw[-16:]
            if len(nonce) < 12 or not hmac.compare_digest(
                    tag, hmac.new(self.mk, b"p1" + nonce + ct, hashlib.sha256).digest()[:16]):
                return None
            pt = bytes(a ^ b for a, b in zip(ct, self._stream(nonce, len(ct))))
            obj = json.loads(pt.decode("utf-8"))
            return obj if isinstance(obj, dict) else None
        except Exception:
            return None


def global_v6():
    """This computer's public IPv6 addresses (the ones a friend elsewhere could reach)."""
    out = []
    for a in QNetworkInterface.allAddresses():
        if a.protocol() != QAbstractSocket.IPv6Protocol or a.isLoopback() or a.isLinkLocal():
            continue
        if hasattr(a, "isGlobal") and not a.isGlobal():
            continue
        if hasattr(a, "isUniqueLocalUnicast") and a.isUniqueLocalUnicast():
            continue
        s = a.toString().split("%")[0]
        if s.startswith(("2", "3")) and s not in out:
            out.append(s)
    return (out + EXTRA_ADDRS)[:6]


# ======================================================================================================
# relay 1: ntfy.sh (HTTPS, port 443)
# ======================================================================================================
class NtfyRelay(QObject):
    name = "ntfy"

    def __init__(self, link, topic, since):
        super().__init__()
        self.link = link
        self.topic = topic
        self.since = since or "6h"
        self.nam = QNetworkAccessManager(self)
        self.reply = None
        self.buf = b""
        self.up = False
        self.last_rx = 0.0
        self.backoff = 2.0
        self.retry_at = 0.0
        self.limited_until = 0.0
        self.fails = 0
        self.stopped = False

    def start(self):
        self.stopped = False
        self._open()

    def stop(self):
        self.stopped = True
        self.up = False
        r, self.reply = self.reply, None
        if r is not None:
            try:
                r.abort()
                r.deleteLater()
            except RuntimeError:
                pass

    def healthy(self):
        return self.up and time.monotonic() >= self.limited_until

    def _open(self):
        if self.stopped:
            return
        url = QUrl("%s/%s/json?since=%s" % (NTFY_BASE, self.topic, urllib.parse.quote(str(self.since))))
        req = QNetworkRequest(url)
        req.setRawHeader(b"User-Agent", b"PawPals-desk-link")
        req.setRawHeader(b"Accept", b"application/x-ndjson")
        r = self.nam.get(req)
        self.reply = r
        self.buf = b""
        self.last_rx = time.monotonic()
        r.readyRead.connect(lambda r=r: self._read(r))
        r.finished.connect(lambda r=r: self._done(r))

    def _read(self, r):
        if r is not self.reply:
            return
        self.buf += bytes(r.readAll())
        self.last_rx = time.monotonic()
        while b"\n" in self.buf:
            line, self.buf = self.buf.split(b"\n", 1)
            if not line.strip():
                continue
            try:
                ev = json.loads(line.decode("utf-8"))
            except Exception:
                continue
            kind = ev.get("event")
            if kind in ("open", "keepalive"):
                if not self.up:
                    self.up = True
                    self.backoff = 2.0
                    self.fails = 0
                    self.link.relay_changed()
            elif kind == "message":
                if ev.get("id"):
                    self.since = ev["id"]
                self.link.relay_text(ev.get("message", ""), self.name, ev.get("id"))

    def _done(self, r):
        if r is not self.reply:
            r.deleteLater()
            return
        code = r.attribute(QNetworkRequest.HttpStatusCodeAttribute)
        err = r.errorString() if r.error() != QNetworkReply.NoError else ""
        self.reply = None
        r.deleteLater()
        was = self.up
        self.up = False
        if was:
            self.link.relay_changed()
        if self.stopped:
            return
        if code == 429:
            self.limited_until = time.monotonic() + 15 * 60
            self.backoff = 300.0
        self.fails += 1
        if err and self.fails <= 2:
            log("ntfy stream closed:", code, err)
        self.retry_at = time.monotonic() + self.backoff * random.uniform(0.8, 1.2)
        self.backoff = min(180.0, self.backoff * 2)

    def tick(self):
        now = time.monotonic()
        if self.stopped:
            return
        if self.reply is None:
            if now >= self.retry_at:
                self._open()
        elif now - self.last_rx > 100:          # ntfy sends a keep-alive every 45 s: this stream is dead
            r = self.reply
            self.reply = None
            r.abort()
            r.deleteLater()
            if self.up:
                self.up = False
                self.link.relay_changed()
            self.retry_at = now + 1.0

    def publish(self, token, done):
        """done(ok) is called once the server answered."""
        if time.monotonic() < self.limited_until:
            done(False)
            return
        req = QNetworkRequest(QUrl("%s/%s" % (NTFY_BASE, self.topic)))
        req.setRawHeader(b"User-Agent", b"PawPals-desk-link")
        req.setHeader(QNetworkRequest.ContentTypeHeader, "text/plain")
        r = self.nam.post(req, QByteArray(token.encode("ascii")))

        def fin():
            code = r.attribute(QNetworkRequest.HttpStatusCodeAttribute)
            ok = r.error() == QNetworkReply.NoError and code in (200, 201)
            if code == 429:
                self.limited_until = time.monotonic() + 15 * 60
                log("ntfy: too many messages from this network today -- using the backup relay")
            r.deleteLater()
            done(ok)
        r.finished.connect(fin)

    def publish_blocking(self, token, timeout=2.5):
        try:
            req = urllib.request.Request("%s/%s" % (NTFY_BASE, self.topic), data=token.encode("ascii"),
                                         headers={"User-Agent": "PawPals-desk-link", "Content-Type": "text/plain"})
            urllib.request.urlopen(req, timeout=timeout).read()
            return True
        except Exception:
            return False


# ======================================================================================================
# relay 2 (backup): public MQTT broker over TLS -- a minimal MQTT 3.1.1 client (QoS 0)
# ======================================================================================================
def _mstr(s):
    b = s.encode("utf-8")
    return struct.pack(">H", len(b)) + b


def _mpkt(head, body):
    n, ln = len(body), bytearray()
    while True:
        d, n = n % 128, n // 128
        ln.append(d | (0x80 if n else 0))
        if not n:
            break
    return bytes([head]) + bytes(ln) + body


class MqttRelay(QObject):
    name = "mqtt"

    def __init__(self, link, topic):
        super().__init__()
        self.link = link
        self.topic = "pawpals/" + topic
        self.sock = None
        self.buf = b""
        self.up = False
        self.bi = 0
        self.backoff = 3.0
        self.retry_at = 0.0
        self.last_rx = self.last_tx = 0.0
        self.stopped = True
        self.fails = 0

    def start(self):
        self.stopped = False
        self.retry_at = 0.0

    def stop(self):
        self.stopped = True
        self._drop(send_disconnect=True)

    def healthy(self):
        return self.up

    def _connect(self):
        if not MQTT_BROKERS:
            self.retry_at = time.monotonic() + 1e9
            return
        host, port = MQTT_BROKERS[self.bi % len(MQTT_BROKERS)]
        s = QSslSocket(self)
        self.sock = s
        self.buf = b""
        self.last_rx = time.monotonic()
        s.encrypted.connect(lambda s=s: self._hello(s))
        s.readyRead.connect(lambda s=s: self._read(s))
        s.disconnected.connect(lambda s=s: self._lost(s))
        s.errorOccurred.connect(lambda e, s=s: self._lost(s))
        if INSECURE_TLS:
            s.sslErrors.connect(lambda errs, s=s: s.ignoreSslErrors())
        s.connectToHostEncrypted(host, int(port))

    def _send(self, data):
        if self.sock is not None:
            self.sock.write(data)
            self.last_tx = time.monotonic()

    def _hello(self, s):
        if s is not self.sock:
            return
        cid = "pp" + secrets.token_hex(8)
        body = _mstr("MQTT") + bytes([4, 0x02]) + struct.pack(">H", 60) + _mstr(cid)
        self._send(_mpkt(0x10, body))

    def _read(self, s):
        if s is not self.sock:
            return
        self.buf += bytes(s.readAll())
        self.last_rx = time.monotonic()
        while len(self.buf) >= 2:
            mult, n, i = 1, 0, 1
            while True:
                if i >= len(self.buf):
                    return
                d = self.buf[i]
                n += (d & 0x7F) * mult
                mult *= 128
                i += 1
                if not d & 0x80:
                    break
                if i > 4:
                    self._drop()
                    return
            if len(self.buf) < i + n:
                return
            head, body = self.buf[0], self.buf[i:i + n]
            self.buf = self.buf[i + n:]
            kind = head >> 4
            if kind == 2:                       # CONNACK
                if len(body) >= 2 and body[1] == 0:
                    self._send(_mpkt(0x82, struct.pack(">H", 1) + _mstr(self.topic) + b"\x00"))
                else:
                    self._drop()
                    return
            elif kind == 9:                     # SUBACK
                self.up = True
                self.backoff = 3.0
                self.fails = 0
                self.link.relay_changed()
            elif kind == 3:                     # PUBLISH
                if len(body) < 2:
                    continue
                tl = struct.unpack(">H", body[:2])[0]
                pos = 2 + tl + (2 if (head >> 1) & 3 else 0)
                self.link.relay_text(body[pos:], self.name, None)

    def _lost(self, s):
        if s is not self.sock:
            return
        self._drop()

    def _drop(self, send_disconnect=False):
        s, self.sock = self.sock, None
        was = self.up
        self.up = False
        if s is not None:
            try:
                if send_disconnect and s.state() == QAbstractSocket.ConnectedState:
                    s.write(b"\xe0\x00")
                    s.flush()
                s.abort()
                s.deleteLater()
            except RuntimeError:
                pass
            if not self.stopped:
                self.fails += 1
                self.bi += 1
                self.retry_at = time.monotonic() + self.backoff * random.uniform(0.8, 1.2)
                self.backoff = min(300.0, self.backoff * 2)
        if was:
            self.link.relay_changed()

    def tick(self):
        if self.stopped:
            return
        now = time.monotonic()
        if self.sock is None:
            if now >= self.retry_at:
                self._connect()
            return
        if not self.up and now - self.last_rx > 20:
            self._drop()
        elif self.up and now - self.last_tx > 40:
            self._send(b"\xc0\x00")             # PINGREQ
        elif now - self.last_rx > 100:
            self._drop()

    def publish(self, token):
        if not self.up:
            return False
        self._send(_mpkt(0x30, _mstr(self.topic) + token.encode("ascii")))
        return True


# ======================================================================================================
# direct path: UDP over IPv6 with hole punching
# ======================================================================================================
class Direct(QObject):
    def __init__(self, link):
        super().__init__()
        self.link = link
        self.sock = QUdpSocket(self)
        self.port = 0
        for addr in (QHostAddress(QHostAddress.AnyIPv6), QHostAddress(QHostAddress.Any)):
            for p in UDP_PORTS + [0]:
                if self.sock.bind(addr, p, QUdpSocket.DontShareAddress):
                    self.port = self.sock.localPort()
                    break
            if self.port:
                break
        if self.port:
            self.sock.readyRead.connect(self._read)
        self.peers = {}             # id -> {"cands": [(QHostAddress, port)], "path", "last_rx", "last_tx", "punch_until"}

    def ok(self):
        return bool(self.port) and not NO_DIRECT

    def path(self, pid):
        p = self.peers.get(pid)
        return p["path"] if p else None

    def learn(self, pid, addrs, port):
        if not self.ok() or not port:
            return
        cands = []
        for a in (addrs or [])[:6]:
            h = QHostAddress(str(a))
            if not h.isNull():
                cands.append((h, int(port)))
        if not cands:
            return
        p = self.peers.setdefault(pid, {"cands": [], "path": None, "last_rx": 0.0, "last_tx": 0.0,
                                        "punch_until": 0.0, "punch_t": 0.0})
        p["cands"] = cands
        if p["path"] is None:
            p["punch_until"] = time.monotonic() + 25

    def forget(self, pid):
        p = self.peers.pop(pid, None)
        if p and p["path"] is not None:
            self.link.direct_changed(pid, False)

    def _write(self, obj, host, port):
        data = self.link.box.seal(obj).encode("ascii")
        try:
            self.sock.writeDatagram(QByteArray(data), host, port)
        except Exception:
            pass

    def send(self, pid, obj):
        p = self.peers.get(pid)
        if not p or p["path"] is None:
            return False
        self._write(obj, *p["path"])
        p["last_tx"] = time.monotonic()
        return True

    def _read(self):
        while self.sock.hasPendingDatagrams():
            size = self.sock.pendingDatagramSize()
            data, host, port = self.sock.readDatagram(max(1, min(size, 16384)))
            obj = self.link.box.open(bytes(data))
            if not obj or obj.get("id") == self.link.cid or not obj.get("id"):
                continue
            pid = str(obj["id"])
            if not self.link.fresh_from(pid, obj):
                continue
            p = self.peers.setdefault(pid, {"cands": [], "path": None, "last_rx": 0.0, "last_tx": 0.0,
                                            "punch_until": 0.0, "punch_t": 0.0})
            now = time.monotonic()
            p["last_rx"] = now
            new = p["path"] is None or p["path"][0] != host or p["path"][1] != port
            p["path"] = (QHostAddress(host), int(port))
            if new:
                self.link.direct_changed(pid, True)
            if obj.get("t") == "ping":
                self._write(self.link.stamp({"t": "pong"}), host, port)
                p["last_tx"] = now
            self.link.handle(obj, "direct")

    def tick(self):
        if not self.ok():
            return
        now = time.monotonic()
        for pid, p in list(self.peers.items()):
            if p["path"] is not None:
                if now - p["last_rx"] > D_DEAD:
                    p["path"] = None
                    self.link.direct_changed(pid, False)
                elif now - p["last_tx"] > D_PING:
                    self._write(self.link.stamp({"t": "ping"}), *p["path"])
                    p["last_tx"] = now
            elif now < p["punch_until"] and now - p["punch_t"] >= 1.0:
                p["punch_t"] = now
                for host, port in p["cands"]:
                    self._write(self.link.stamp({"t": "ping"}), host, port)

    def close(self):
        try:
            self.sock.close()
        except RuntimeError:
            pass


# ======================================================================================================
# the link
# ======================================================================================================
class DeskLink(QObject):
    """hooks: profile() -> dict  and  event(kind, data) with kind in
    online / offline / chat / emote / status / path / hello."""

    def __init__(self, code, cid, profile, event, since=None):
        super().__init__()
        try:
            QNetworkProxyFactory.setUseSystemConfiguration(True)
        except Exception:
            pass
        self.code = pretty_code(code)
        self.box = Box(code)
        self.cid = cid
        self.profile_ = profile
        self.emit_ = event
        self.seq = random.randint(1, 1 << 30)
        self.seen = {}               # message uid -> time (dedupe across relays / retries)
        self.peers = {}              # id -> {"info", "online", "seen", "status", "nick"}
        self.outbox = {}             # uid -> {"obj", "pid", "tries", "next"}
        self.retry = []              # relay sends to try again later
        self.last_hb = 0.0
        self.last_hello = 0.0
        self.replied = {}
        self.ntfy = NtfyRelay(self, self.box.topic, since)
        self.mqtt = MqttRelay(self, self.box.topic)
        self.direct = Direct(self)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.tick)
        self.started = time.monotonic()
        self.closed = False
        self.path_shown = None
        self.last_wall = time.time()
        self.need_hello = False

    # ---- lifecycle ---------------------------------------------------------------------------------
    def start(self):
        self.ntfy.start()
        self.mqtt.start()
        self.timer.start(1000)
        QTimer.singleShot(1500, lambda: self.say_hello(False))

    def stop(self, bye=True):
        if self.closed:
            return
        self.closed = True
        if bye:
            obj = self.stamp({"t": "bye"})
            for pid in list(self.peers):
                self.direct.send(pid, obj)
            tok = self.box.seal(obj)
            if not self.mqtt.publish(tok):
                pass
            self.ntfy.publish_blocking(tok)
        self.timer.stop()
        self.ntfy.stop()
        self.mqtt.stop()
        self.direct.close()

    @property
    def since(self):
        return self.ntfy.since

    # ---- sending -----------------------------------------------------------------------------------
    def stamp(self, obj):
        self.seq += 1
        obj.update(id=self.cid, u="%s.%d" % (self.cid, self.seq), ts=round(time.time(), 1), v=PROTO)
        return obj

    def say_hello(self, reply):
        if self.closed:
            return
        prof = dict(self.profile_() or {})
        prof.update(t="hello", a6=global_v6() if self.direct.ok() else [], p=self.direct.port)
        if reply:
            prof["re"] = 1
        self.last_hello = time.monotonic()
        self.send(prof, ack=False)

    def send(self, obj, ack=True, to=None):
        """Direct to every online peer that has a direct path (with acks and relay fallback), else relay.
        to: one peer id (only that friend acts on it; the others drop it), or None for everyone.
        Returns the message id."""
        if self.closed:
            return None
        obj = dict(obj)
        if to:
            obj["to"] = to
        obj = self.stamp(obj)
        online = [pid for pid, p in self.peers.items() if p["online"] and (not to or pid == to)]
        direct = [pid for pid in online if self.direct.path(pid) is not None]
        if online and len(direct) == len(online):
            for pid in direct:
                self.direct.send(pid, obj)
                if ack:
                    self.outbox[(obj["u"], pid)] = {"obj": obj, "pid": pid, "tries": 1, "next": time.monotonic() + 1.5}
            if obj["t"] == "hello":
                self.relay(obj)                 # a hello also refreshes the address list for anyone joining
            return obj["u"]
        self.relay(obj)
        return obj["u"]

    def relay(self, obj, tries=0):
        tok = self.box.seal(obj)
        if self.ntfy.healthy() or (not self.mqtt.healthy() and time.monotonic() >= self.ntfy.limited_until):
            def done(ok):
                if not ok and not self.mqtt.publish(tok):
                    self.retry.append((time.monotonic() + 20 * (tries + 1), obj, tries + 1))
            self.ntfy.publish(tok, done)
        elif not self.mqtt.publish(tok):
            self.retry.append((time.monotonic() + 20 * (tries + 1), obj, tries + 1))

    def chat(self, text, cat="", to=None):
        return self.send({"t": "chat", "x": str(text)[:400], "c": cat}, to=to)

    def emote(self, kind, cat="", to=None):
        return self.send({"t": "emote", "e": kind, "c": cat}, to=to)

    def read(self, pid, uids):
        """Tell a friend their messages were read."""
        uids = [str(u) for u in uids][:40]
        if uids:
            self.send({"t": "read", "a": uids}, to=pid)

    def set_status(self, text):
        self.send({"t": "status", "s": str(text)[:40]})

    # ---- receiving ---------------------------------------------------------------------------------
    def relay_text(self, token, via, mid):
        obj = self.box.open(token)
        if obj is None or obj.get("id") == self.cid:
            return
        self.handle(obj, via)

    def handle(self, obj, via):
        pid, uid, kind = str(obj.get("id", "")), str(obj.get("u", "")), obj.get("t")
        if not pid or not uid:
            return
        if not self.fresh_from(pid, obj):
            return
        if obj.get("to") and obj.get("to") != self.cid:
            return                              # a private message for someone else in the room
        if kind == "ack":
            self.outbox.pop((str(obj.get("a", "")), pid), None)
            return
        if kind in ("ping", "pong"):
            self.touch(pid, live=True)
            return
        if via == "direct" and kind in ("chat", "emote", "status", "hello", "bye", "hb", "read"):
            self.direct.send(pid, self.stamp({"t": "ack", "a": uid}))
        if uid in self.seen:
            return
        self.seen[uid] = time.monotonic()
        if len(self.seen) > 800:
            for k in sorted(self.seen, key=self.seen.get)[:300]:
                del self.seen[k]
        try:
            age = max(0.0, time.time() - float(obj.get("ts", 0)))
        except (TypeError, ValueError):
            return
        p = self.peer(pid)
        if kind == "hello":
            p["info"] = {k: obj.get(k) for k in ("nick", "cats", "st", "ver") if k in obj}
            p["status"] = str(obj.get("st") or "")[:40]
            self.direct.learn(pid, obj.get("a6"), obj.get("p"))
            if age < FRESH:
                self.touch(pid, live=True, ts=time.time() - age)
                if not obj.get("re") and age < LIVE and time.monotonic() - self.replied.get(pid, 0) > 30:
                    self.replied[pid] = time.monotonic()
                    QTimer.singleShot(random.randint(300, 1200), lambda: self.say_hello(True))
            self.emit_("hello", {"peer": pid})
        elif kind == "hb":
            if age < FRESH:
                self.touch(pid, live=True, ts=time.time() - age)
        elif kind == "bye":
            p["bye_ts"] = float(obj.get("ts", 0))
            if p["online"] and p["seen"] <= time.time() - age + 1:
                p["online"] = False
                self.direct.forget(pid)
                self.emit_("offline", {"peer": pid})
        elif kind == "chat":
            text = str(obj.get("x", ""))[:400].strip()
            if text:
                if age < LIVE:
                    self.touch(pid, live=True)
                self.emit_("chat", {"peer": pid, "text": text, "cat": str(obj.get("c", "")), "uid": uid,
                                    "private": bool(obj.get("to")), "missed": age >= LIVE, "ts": time.time() - age})
        elif kind == "emote":
            if age < LIVE:
                self.touch(pid, live=True)
                self.emit_("emote", {"peer": pid, "kind": str(obj.get("e", ""))[:16], "cat": str(obj.get("c", "")),
                                     "private": bool(obj.get("to"))})
        elif kind == "read":
            ids = [str(u) for u in (obj.get("a") or []) if isinstance(u, str)][:40]
            if ids:
                self.emit_("read", {"peer": pid, "ids": ids})
        elif kind == "status":
            p["status"] = str(obj.get("s", ""))[:40]
            if age < FRESH:
                self.touch(pid, live=True)
            self.emit_("status", {"peer": pid, "text": p["status"], "fresh": age < LIVE})

    def fresh_from(self, pid, obj):
        """Anything a friend sent before saying bye (still in flight, or cached on the relay) is old news."""
        p = self.peers.get(pid)
        try:
            return p is None or float(obj.get("ts", 0)) > p.get("bye_ts", 0.0)
        except (TypeError, ValueError):
            return False

    def peer(self, pid):
        return self.peers.setdefault(pid, {"info": {}, "online": False, "seen": 0.0, "status": ""})

    def touch(self, pid, live=False, ts=None):
        p = self.peer(pid)
        p["seen"] = max(p["seen"], ts if ts is not None else time.time())
        if live and not p["online"] and time.time() - p["seen"] < HB_TIMEOUT:
            p["online"] = True
            self.last_hb = time.monotonic()      # they just heard from us (or will): no keep-alive needed yet
            self.emit_("online", {"peer": pid})

    def relay_changed(self):
        if self.need_hello and (self.ntfy.up or self.mqtt.up):
            self.need_hello = False
            QTimer.singleShot(800, lambda: self.say_hello(False))
        self._path_event()

    def direct_changed(self, pid, up):
        if up:
            self.touch(pid, live=True)
        self._path_event()

    def _path_event(self):
        s = self.path()
        if s != self.path_shown:
            self.path_shown = s
            self.emit_("path", {"path": s})

    # ---- state -------------------------------------------------------------------------------------
    def path(self):
        """'direct' / 'relay' / 'backup' / 'connecting'."""
        if any(self.direct.path(pid) is not None for pid, p in self.peers.items() if p["online"]):
            return "direct"
        if self.ntfy.up:
            return "relay"
        if self.mqtt.up:
            return "backup"
        return "connecting"

    def online_peers(self):
        return [pid for pid, p in self.peers.items() if p["online"]]

    # ---- timer -------------------------------------------------------------------------------------
    def tick(self):
        if self.closed:
            return
        now, wall = time.monotonic(), time.time()
        if wall - self.last_wall > 90:            # the computer slept: say hello again once we are back online
            self.need_hello = True
            for p in self.peers.values():
                p["seen"] = min(p["seen"], wall - HB_TIMEOUT + 120)
            if self.ntfy.up or self.mqtt.up:
                self.relay_changed()
        self.last_wall = wall
        self.ntfy.tick()
        self.mqtt.tick()
        self.direct.tick()
        for uid, o in list(self.outbox.items()):
            if now >= o["next"]:
                if o["tries"] >= 3 or self.direct.path(o["pid"]) is None:
                    del self.outbox[uid]
                    self.relay(o["obj"])
                else:
                    o["tries"] += 1
                    o["next"] = now + 1.5
                    self.direct.send(o["pid"], o["obj"])
        if self.retry:
            due = [r for r in self.retry if r[0] <= now]
            self.retry = [r for r in self.retry if r[0] > now]
            for _, obj, tries in due:
                if tries <= 6:
                    self.relay(obj, tries)
        for pid, p in self.peers.items():
            if p["online"] and self.direct.path(pid) is None and wall - p["seen"] > HB_TIMEOUT:
                p["online"] = False
                self.emit_("offline", {"peer": pid, "timeout": True})
        online = self.online_peers()
        if online and now - self.last_hb > HB_EVERY:
            self.last_hb = now
            if any(self.direct.path(pid) is None for pid in online):
                self.relay(self.stamp({"t": "hb"}))
        self._path_event()
