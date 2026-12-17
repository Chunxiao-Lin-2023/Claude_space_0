// DesktopLayer - keeps the zones at the bottom of the window stack (just above the desktop),
// so other programs always open and stay on top of them.
//
// Zones are owned by the desktop window (Progman) so they survive Win+D. An owned window is raised
// together with its owner, and a zone that was clicked last is the foreground window when the next
// program starts, so on some systems zones ended up covering other windows. Two guards fix that:
//   1. a WinEvent hook: whenever another program becomes the foreground window, or a window is
//      restored or shown, every zone is pushed back to the bottom;
//   2. a slow timer that checks whether any normal window lies *below* a zone and, if so, sinks it.
// The timer also notices when Explorer restarts (new Progman window) and re-attaches the zones.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

namespace DeskZones
{
    static class DesktopLayer
    {
        delegate void WinEventProc(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);

        [DllImport("user32.dll")]
        static extern IntPtr SetWinEventHook(uint evMin, uint evMax, IntPtr hmod, WinEventProc proc, uint pid, uint tid, uint flags);
        [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr hook);
        [DllImport("user32.dll")]
        static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd, uint cmd);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
        [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd, out RECT r);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder sb, int max);
        [DllImport("user32.dll", EntryPoint = "GetWindowLong")] static extern int GetWindowLong32(IntPtr hwnd, int index);
        [DllImport("user32.dll", EntryPoint = "GetWindowLongPtr")] static extern IntPtr GetWindowLongPtr64(IntPtr hwnd, int index);
        [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid);
        [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);

        [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }

        const uint EVENT_SYSTEM_FOREGROUND = 0x0003, EVENT_SYSTEM_MINIMIZEEND = 0x0017, EVENT_OBJECT_SHOW = 0x8002;
        const uint WINEVENT_OUTOFCONTEXT = 0x0000, WINEVENT_SKIPOWNPROCESS = 0x0002;
        const uint GW_HWNDNEXT = 2, GA_ROOT = 2;
        const uint SWP_NOSIZE = 0x0001, SWP_NOMOVE = 0x0002, SWP_NOACTIVATE = 0x0010, SWP_NOOWNERZORDER = 0x0200;
        static readonly IntPtr HWND_BOTTOM = new IntPtr(1), HWND_NOTOPMOST = new IntPtr(-2);
        const int GWL_EXSTYLE = -20, WS_EX_TOPMOST = 0x0008, DWMWA_CLOAKED = 14;

        static readonly HashSet<string> ShellClasses = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "SHELLDLL_DefView", "NotifyIconOverflowWindow"
        };

        static WinEventProc proc;                 // kept alive: the hook calls into it
        static readonly List<IntPtr> hooks = new List<IntPtr>();
        static Func<IList<ZoneForm>> zones;
        static Action explorerRestarted;
        static Timer slow, soon;
        static IntPtr progman;
        static uint ownPid;
        static readonly HashSet<IntPtr> stubborn = new HashSet<IntPtr>();   // windows that insist on the bottom too

        public static void Start(Func<IList<ZoneForm>> getZones, Action onExplorerRestart)
        {
            zones = getZones;
            explorerRestarted = onExplorerRestart;
            ownPid = (uint)Process.GetCurrentProcess().Id;
            progman = Native.FindWindow("Progman", null);

            proc = OnWinEvent;
            uint flags = WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS;
            try
            {
                Hook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, flags);
                Hook(EVENT_SYSTEM_MINIMIZEEND, EVENT_SYSTEM_MINIMIZEEND, flags);
                Hook(EVENT_OBJECT_SHOW, EVENT_OBJECT_SHOW, flags);
            }
            catch (Exception ex) { Debug.WriteLine(ex); }   // not available (e.g. Mono): the timer still works

            soon = new Timer();
            soon.Interval = 120;
            soon.Tick += delegate { soon.Stop(); Check(true); };

            slow = new Timer();
            slow.Interval = 1500;
            slow.Tick += delegate { SlowTick(); };
            slow.Start();
            Sink();
        }

        static void Hook(uint a, uint b, uint flags)
        {
            IntPtr h = SetWinEventHook(a, b, IntPtr.Zero, proc, 0, 0, flags);
            if (h != IntPtr.Zero) hooks.Add(h);
        }

        public static void Stop()
        {
            foreach (IntPtr h in hooks) { try { UnhookWinEvent(h); } catch { } }
            hooks.Clear();
            if (slow != null) { slow.Stop(); slow.Dispose(); slow = null; }
            if (soon != null) { soon.Stop(); soon.Dispose(); soon = null; }
        }

        // Call right before starting another program, so it is allowed to come to the front.
        public static void AllowForeground()
        {
            try { AllowSetForegroundWindow(-1 /*ASFW_ANY*/); } catch { }
        }

        static void OnWinEvent(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time)
        {
            if (hwnd == IntPtr.Zero || idObject != 0 || idChild != 0) return;      // whole windows only
            if (ev == EVENT_OBJECT_SHOW && GetAncestor(hwnd, GA_ROOT) != hwnd) return; // top-level windows only
            if (IsOurs(hwnd) || IsShell(hwnd)) return;
            if (ev == EVENT_SYSTEM_FOREGROUND) { stubborn.Clear(); Sink(); }       // someone else is in front now
            else if (soon != null && !soon.Enabled) soon.Start();
        }

        static void SlowTick()
        {
            IntPtr p = Native.FindWindow("Progman", null);
            if (p != IntPtr.Zero && p != progman)
            {
                // Explorer restarted: the zones lost their owner. Re-create them on the new desktop.
                progman = p;
                stubborn.Clear();
                if (explorerRestarted != null) explorerRestarted();
                return;
            }
            Check(false);
        }

        static void Check(bool fromEvent)
        {
            if (zones == null) return;
            foreach (ZoneForm z in zones())
            {
                if (z.IsDisposed || !z.IsHandleCreated) continue;
                IntPtr blocker = WindowBelow(z);
                if (blocker == IntPtr.Zero) continue;
                Sink();
                // Another desktop gadget may also force itself to the bottom; don't fight it forever.
                if (WindowBelow(z) == blocker) stubborn.Add(blocker);
                return;
            }
        }

        // Push every zone to the bottom of the stack (the owner keeps them just above the desktop).
        public static void Sink()
        {
            if (zones == null) return;
            foreach (ZoneForm z in zones())
            {
                if (z.IsDisposed || !z.IsHandleCreated) continue;
                IntPtr h = z.Handle;
                try
                {
                    if ((ExStyle(h) & WS_EX_TOPMOST) != 0)
                        SetWindowPos(h, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    SetWindowPos(h, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                }
                catch (Exception ex) { Debug.WriteLine(ex); }
            }
        }

        // A visible, normal window of another program that sits *below* this zone and overlaps it
        // (that window would wrongly be covered by the zone). IntPtr.Zero if there is none.
        static IntPtr WindowBelow(ZoneForm z)
        {
            Rectangle zr = z.Bounds;
            IntPtr h = z.Handle;
            for (int guard = 0; guard < 600; guard++)
            {
                h = GetWindow(h, GW_HWNDNEXT);
                if (h == IntPtr.Zero) return IntPtr.Zero;
                string cls = ClassOf(h);
                if (cls == "Progman" || cls == "WorkerW") return IntPtr.Zero;   // reached the desktop: nothing below matters
                if (!IsWindowVisible(h) || IsIconic(h) || IsOurs(h) || IsShell(h) || stubborn.Contains(h) || IsCloaked(h)) continue;
                RECT r;
                if (!GetWindowRect(h, out r)) continue;
                Rectangle wr = Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom);
                if (wr.Width < 40 || wr.Height < 40) continue;
                if (wr.IntersectsWith(zr)) return h;
            }
            return IntPtr.Zero;
        }

        static bool IsOurs(IntPtr hwnd)
        {
            uint pid;
            GetWindowThreadProcessId(hwnd, out pid);
            return pid == ownPid;
        }

        static string ClassOf(IntPtr hwnd)
        {
            StringBuilder sb = new StringBuilder(64);
            GetClassName(hwnd, sb, sb.Capacity);
            return sb.ToString();
        }

        static bool IsShell(IntPtr hwnd) { return ShellClasses.Contains(ClassOf(hwnd)); }

        static bool IsCloaked(IntPtr hwnd)
        {
            try
            {
                int v;
                return DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out v, 4) == 0 && v != 0;
            }
            catch { return false; }
        }

        static int ExStyle(IntPtr h)
        {
            return IntPtr.Size == 8 ? (int)GetWindowLongPtr64(h, GWL_EXSTYLE).ToInt64() : GetWindowLong32(h, GWL_EXSTYLE);
        }
    }
}
