# -*- coding: utf-8 -*-
"""Keyboard / mouse activity for the cat on duty at the keyboard.

Privacy: nothing here installs a hook, records, stores or sends anything. It only polls, a few dozen times a second
and only while a cat sits at the keyboard, whether a key or a mouse button went down since the last look. A key's
name is worked out only when the user turned on "show key labels", and is only used for the little label that
floats up from the cat's keyboard; it is never kept.

Windows: GetAsyncKeyState (the state of each key; no hook, no admin rights).
macOS: CGEventSourceSecondsSinceLastEventType (time since the last key / click, needs no permission), and, for the
labels, CGEventSourceKeyState (may report nothing unless MeowCoo has the Input Monitoring permission; then the cat
still types, just without labels).
Other systems: no keyboard activity (the cat still follows the mouse pointer, which Qt reports everywhere)."""

import ctypes
import sys

# ---------------------------------------------------------------------------------------------------- Windows
WIN_NAMES = {0x08: "⌫", 0x09: "Tab", 0x0D: "↵", 0x10: "⇧", 0x11: "Ctrl", 0x12: "Alt", 0x13: "Pause",
             0x14: "Caps", 0x1B: "Esc", 0x20: "␣", 0x21: "PgUp", 0x22: "PgDn", 0x23: "End", 0x24: "Home",
             0x25: "←", 0x26: "↑", 0x27: "→", 0x28: "↓", 0x2C: "PrtSc", 0x2D: "Ins", 0x2E: "Del",
             0x5B: "Win", 0x5C: "Win", 0x6A: "*", 0x6B: "+", 0x6D: "-", 0x6E: ".", 0x6F: "/",
             0xBA: ";", 0xBB: "=", 0xBC: ",", 0xBD: "-", 0xBE: ".", 0xBF: "/", 0xC0: "`", 0xDB: "[", 0xDC: "\\",
             0xDD: "]", 0xDE: "'"}
# keys to watch: everything a keyboard has except the mouse buttons and the left / right duplicates of the
# modifier keys (0xA0..0xA5 mirror 0x10..0x12)
WIN_KEYS = [vk for vk in range(0x08, 0xFF) if vk not in (0x0A, 0x0B, 0x0E, 0x0F) and not 0xA0 <= vk <= 0xA5
            and vk not in range(0xE0, 0xFF)]
WIN_BUTTONS = (0x01, 0x02, 0x04)


def win_name(vk):
    if 0x30 <= vk <= 0x39 or 0x41 <= vk <= 0x5A:
        return chr(vk)
    if 0x60 <= vk <= 0x69:
        return str(vk - 0x60)
    if 0x70 <= vk <= 0x87:
        return "F%d" % (vk - 0x6F)
    return WIN_NAMES.get(vk, "")


# ------------------------------------------------------------------------------------------------------ macOS
MAC_NAMES = {0: "A", 1: "S", 2: "D", 3: "F", 4: "H", 5: "G", 6: "Z", 7: "X", 8: "C", 9: "V", 11: "B", 12: "Q",
             13: "W", 14: "E", 15: "R", 16: "Y", 17: "T", 18: "1", 19: "2", 20: "3", 21: "4", 22: "6", 23: "5",
             24: "=", 25: "9", 26: "7", 27: "-", 28: "8", 29: "0", 30: "]", 31: "O", 32: "U", 33: "[", 34: "I",
             35: "P", 36: "↵", 37: "L", 38: "J", 39: "'", 40: "K", 41: ";", 42: "\\", 43: ",", 44: "/", 45: "N",
             46: "M", 47: ".", 48: "Tab", 49: "␣", 50: "`", 51: "⌫", 53: "Esc", 55: "⌘", 56: "⇧", 57: "Caps",
             58: "⌥", 59: "⌃", 60: "⇧", 61: "⌥", 62: "⌃", 123: "←", 124: "→", 125: "↓", 126: "↑", 117: "Del",
             122: "F1", 120: "F2", 99: "F3", 118: "F4", 96: "F5", 97: "F6", 98: "F7", 100: "F8", 101: "F9",
             109: "F10", 103: "F11", 111: "F12"}
MAC_STATE = 1                 # kCGEventSourceStateHIDSystemState
MAC_KEYDOWN, MAC_LDOWN, MAC_RDOWN = 10, 1, 3


class InputSync:
    """poll(want_labels) -> list of ("key", label) and ("click", None) events since the last poll."""

    def __init__(self):
        self.kind = None
        self.down = set()
        self.buttons = set()
        self.mac_last = {}
        try:
            if sys.platform == "win32":
                self.user32 = ctypes.windll.user32
                self.user32.GetAsyncKeyState.restype = ctypes.c_short
                self.user32.GetAsyncKeyState.argtypes = [ctypes.c_int]
                self.kind = "win"
            elif sys.platform == "darwin":
                q = ctypes.cdll.LoadLibrary(
                    "/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
                q.CGEventSourceSecondsSinceLastEventType.restype = ctypes.c_double
                q.CGEventSourceSecondsSinceLastEventType.argtypes = [ctypes.c_int32, ctypes.c_uint32]
                q.CGEventSourceKeyState.restype = ctypes.c_bool
                q.CGEventSourceKeyState.argtypes = [ctypes.c_int32, ctypes.c_uint16]
                self.quartz = q
                self.kind = "mac"
        except Exception as ex:
            print("input sync unavailable:", repr(ex), file=sys.stderr)
            self.kind = None

    @property
    def available(self):
        return self.kind is not None

    def reset(self):
        """Forget what was down (after a pause) so held keys don't count as new presses."""
        self.down, self.buttons, self.mac_last = set(), set(), {}
        try:
            self.poll(False)
        except Exception:
            pass

    def poll(self, want_labels=False):
        if self.kind == "win":
            return self._poll_win(want_labels)
        if self.kind == "mac":
            return self._poll_mac(want_labels)
        return []

    def _poll_win(self, want_labels):
        g = self.user32.GetAsyncKeyState
        now = {vk for vk in WIN_KEYS if g(vk) & 0x8000}
        out = [("key", win_name(vk) if want_labels else None) for vk in sorted(now - self.down)]
        self.down = now
        b = {vk for vk in WIN_BUTTONS if g(vk) & 0x8000}
        out += [("click", None)] * len(b - self.buttons)
        self.buttons = b
        return out

    def _poll_mac(self, want_labels):
        q = self.quartz
        out = []
        for ev, kind in ((MAC_KEYDOWN, "key"), (MAC_LDOWN, "click"), (MAC_RDOWN, "click")):
            s = q.CGEventSourceSecondsSinceLastEventType(MAC_STATE, ev)
            last = self.mac_last.get(ev)
            self.mac_last[ev] = s
            if last is not None and s + 0.004 < last:          # the clock restarted: a new event
                out.append((kind, None))
        if want_labels:
            now = {kc for kc in MAC_NAMES if q.CGEventSourceKeyState(MAC_STATE, kc)}
            new = sorted(now - self.down)
            self.down = now
            if new:                                             # named keys replace the unnamed count
                out = [e for e in out if e[0] != "key"] + [("key", MAC_NAMES[kc]) for kc in new]
        return out
