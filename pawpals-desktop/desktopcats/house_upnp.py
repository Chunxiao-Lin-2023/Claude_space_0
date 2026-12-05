# -*- coding: utf-8 -*-
"""Automatic router setup for hosting the house: UPnP IGD port mapping (IPv4) and, where the router
offers it, an IPv6 firewall pinhole. Runs in a background thread; standard library only.

    m = Upnp(port, lan_ip, v6_addrs); m.start()      ... m.state / m.ext_ip / m.pinholes ...
    m.remove_async()                                  when the room closes
"""

import os
import re
import socket
import threading
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

SSDP = ("239.255.255.250", 1900)
TARGETS = ["urn:schemas-upnp-org:device:InternetGatewayDevice:2",
           "urn:schemas-upnp-org:device:InternetGatewayDevice:1",
           "urn:schemas-upnp-org:service:WANIPConnection:1"]
WAN = ("WANIPConnection:2", "WANIPConnection:1", "WANPPPConnection:1")
FW6 = "WANIPv6FirewallControl:1"
_NOPROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def private_v4(ip):
    try:
        a, b = [int(x) for x in ip.split(".")[:2]]
    except (ValueError, AttributeError):
        return True
    return (a == 10 or a == 127 or a == 0 or (a == 172 and 16 <= b <= 31) or (a == 192 and b == 168)
            or (a == 100 and 64 <= b <= 127) or (a == 169 and b == 254))


def discover(timeout=2.5):
    """LOCATION urls of the gateways that answered."""
    env = os.environ.get("PAWPALS_UPNP_LOCATION")
    if env:
        return [env]
    out = []
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    try:
        s.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
        s.settimeout(timeout)
        for st in TARGETS:
            msg = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\n"
                   "MX: 2\r\nST: %s\r\n\r\n" % st)
            try:
                s.sendto(msg.encode("ascii"), SSDP)
            except OSError:
                return out
        while True:
            try:
                data, _ = s.recvfrom(4096)
            except (socket.timeout, OSError):
                break
            m = re.search(rb"(?im)^location:\s*(\S+)", data)
            if m:
                loc = m.group(1).decode("ascii", "ignore")
                if loc not in out:
                    out.append(loc)
    finally:
        s.close()
    return out


def services(location):
    """[(serviceType, controlURL)] from a gateway description."""
    xml = _NOPROXY.open(location, timeout=4).read()
    root = ET.fromstring(xml)
    base = location
    for el in root.iter():
        if el.tag.endswith("URLBase") and (el.text or "").strip():
            base = el.text.strip()
    out = []
    for el in root.iter():
        if not el.tag.endswith("}service") and el.tag != "service":
            continue
        st = ctl = ""
        for ch in el:
            if ch.tag.endswith("serviceType"):
                st = (ch.text or "").strip()
            elif ch.tag.endswith("controlURL"):
                ctl = (ch.text or "").strip()
        if st and ctl:
            out.append((st, urllib.parse.urljoin(base, ctl)))
    return out


def soap(url, service, action, args, timeout=5):
    body = "".join("<%s>%s</%s>" % (k, v, k) for k, v in args)
    env = ('<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" '
           's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>'
           '<u:%s xmlns:u="%s">%s</u:%s></s:Body></s:Envelope>' % (action, service, body, action))
    req = urllib.request.Request(url, data=env.encode("utf-8"), method="POST", headers={
        "Content-Type": 'text/xml; charset="utf-8"', "SOAPAction": '"%s#%s"' % (service, action)})
    try:
        text = _NOPROXY.open(req, timeout=timeout).read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as ex:
        text = ex.read().decode("utf-8", "ignore")
        code = re.search(r"<errorCode>(\d+)</errorCode>", text)
        raise OSError("UPnP %s 失败（%s）" % (action, code.group(1) if code else ex.code))
    return {m.group(1): m.group(2) for m in re.finditer(r"<(?:\w+:)?(New\w+|UniqueID)>([^<]*)<", text)}


def local_ip_towards(host):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect((host, 1900))
        return s.getsockname()[0]
    except OSError:
        return ""
    finally:
        s.close()


class Upnp(threading.Thread):
    def __init__(self, port, lan_ip="", v6=None):
        super().__init__(daemon=True)
        self.port = int(port)
        self.lan_ip = lan_ip
        self.v6 = list(v6 or [])[:4]
        self.state = "searching"        # searching / mapped / cgnat / none / error
        self.msg = "正在找路由器……"
        self.ext_ip = ""
        self.pinholes = []              # [(control url, service, unique id)]
        self.mapping = None             # (control url, service)
        self.stopped = False

    def run(self):
        try:
            self._run()
        except Exception as ex:
            self.state, self.msg = "error", "自动端口映射没成功：%s" % ex

    def _run(self):
        locs = discover()
        if not locs:
            self.state, self.msg = "none", "路由器没有回应（没开 UPnP，或不支持）"
            return
        last_err = ""
        for loc in locs:
            try:
                svcs = services(loc)
            except Exception as ex:
                last_err = str(ex)
                continue
            host = urllib.parse.urlparse(loc).hostname or ""
            client = self.lan_ip if self.lan_ip and not self.lan_ip.startswith("（") else local_ip_towards(host)
            for st, ctl in svcs:
                if st.endswith(FW6) and self.v6 and not self.pinholes:
                    for a in self.v6:
                        try:
                            r = soap(ctl, st, "AddPinhole", [("RemoteHost", ""), ("RemotePort", 0),
                                                             ("InternalClient", a), ("InternalPort", self.port),
                                                             ("Protocol", 6), ("LeaseTime", 7200)])
                            self.pinholes.append((ctl, st, r.get("UniqueID", "")))
                        except Exception:
                            pass
            for st, ctl in svcs:
                if not any(st.endswith(w) for w in WAN) or self.mapping is not None or not client:
                    continue
                try:
                    ext = soap(ctl, st, "GetExternalIPAddress", []).get("NewExternalIPAddress", "")
                except Exception:
                    ext = ""
                ok = False
                for lease in (0, 86400):
                    try:
                        soap(ctl, st, "AddPortMapping", [
                            ("NewRemoteHost", ""), ("NewExternalPort", self.port), ("NewProtocol", "TCP"),
                            ("NewInternalPort", self.port), ("NewInternalClient", client), ("NewEnabled", 1),
                            ("NewPortMappingDescription", "PawPals house"), ("NewLeaseDuration", lease)])
                        ok = True
                        break
                    except Exception as ex:
                        last_err = str(ex)
                if not ok:
                    continue
                self.mapping = (ctl, st)
                self.ext_ip = ext
                if ext and private_v4(ext):
                    self.state = "cgnat"
                    self.msg = ("路由器已自动映射端口，但它拿到的是运营商内网地址 %s（大内网 / 校园网），"
                                "外面还是连不进来 —— 推荐用 Tailscale" % ext)
                else:
                    self.state = "mapped"
                    self.msg = "路由器已自动映射端口 %d%s" % (self.port, ("（外网 IP %s）" % ext) if ext else "")
                if self.stopped:
                    self.remove()
                return
        if self.pinholes:
            self.state, self.msg = "none", "IPv4 端口映射没成功，但已为 IPv6 打开防火墙"
        else:
            self.state = "none"
            self.msg = "路由器不让自动映射端口%s" % (("（%s）" % last_err) if last_err else "")

    def remove(self):
        self.stopped = True
        m, self.mapping = self.mapping, None
        if m is not None:
            try:
                soap(m[0], m[1], "DeletePortMapping", [("NewRemoteHost", ""), ("NewExternalPort", self.port),
                                                        ("NewProtocol", "TCP")], timeout=3)
            except Exception:
                pass
        ph, self.pinholes = self.pinholes, []
        for ctl, st, uid in ph:
            if uid:
                try:
                    soap(ctl, st, "DeletePinhole", [("UniqueID", uid)], timeout=3)
                except Exception:
                    pass

    def remove_async(self):
        self.stopped = True
        threading.Thread(target=self.remove, daemon=True).start()
