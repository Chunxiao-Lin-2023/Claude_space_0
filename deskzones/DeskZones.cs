// DeskZones - a "desktop fences" style organizer for Windows.
//
// Each zone is a borderless, per-pixel-alpha (layered) window pinned to the desktop layer.
// Only the background is translucent; icons and text stay crisp. The title bar can auto-hide
// and appears above the zone on hover. A zone shows the contents of a folder: by default
// %USERPROFILE%\DeskZones\<zone>, or any folder you choose ("Change folder...").
// Dragging files onto a zone MOVES them into that folder (hold Ctrl to copy).
//
// Other parts: DesktopLayer.cs (keeps zones below other windows), Updater.cs (version, in-app updates).
// Build: run build.bat (uses csc.exe from .NET Framework 4.x, no install needed), or install the
// release from GitHub (deskzones-v* in Claude_space_0), which also updates itself.
// Language level: C# 5 (compatible with the in-box csc.exe).

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
using VB = Microsoft.VisualBasic.FileIO;

namespace DeskZones
{
    // ================================================================== COM interop
    [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItemImageFactory
    {
        [PreserveSig] int GetImage([In, MarshalAs(UnmanagedType.Struct)] Native.SIZE size, [In] int flags, [Out] out IntPtr phbm);
    }

    [ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItem
    {
        void BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
        void GetParent(out IShellItem ppsi);
        void GetDisplayName(uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
    }

    // Only the vtable prefix we need (IModalWindow::Show + IFileDialog up to GetResult).
    [ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IFileDialog
    {
        [PreserveSig] int Show(IntPtr hwndOwner);
        void SetFileTypes(uint cFileTypes, IntPtr rgFilterSpec);
        void SetFileTypeIndex(uint iFileType);
        void GetFileTypeIndex(out uint piFileType);
        void Advise(IntPtr pfde, out uint pdwCookie);
        void Unadvise(uint dwCookie);
        void SetOptions(uint fos);
        void GetOptions(out uint pfos);
        void SetDefaultFolder(IShellItem psi);
        void SetFolder(IShellItem psi);
        void GetFolder(out IShellItem ppsi);
        void GetCurrentSelection(out IShellItem ppsi);
        void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
        void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
        void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
        void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
        void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
        void GetResult(out IShellItem ppsi);
    }

    [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")]
    class FileOpenDialogCoClass { }

    // ================================================================== Win32
    static class Native
    {
        [DllImport("user32.dll")] public static extern bool ReleaseCapture();
        [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string cls, string title);
        [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
        [DllImport("user32.dll")] public static extern bool DestroyIcon(IntPtr hIcon);
        [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr hWnd);
        [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr hWnd, IntPtr hDC);
        [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr hDC);
        [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr hdc);
        [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr hDC, IntPtr hObject);
        [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr hObject);

        [DllImport("user32.dll", EntryPoint = "SetWindowLong")]
        static extern int SetWindowLong32(IntPtr hWnd, int index, int value);
        [DllImport("user32.dll", EntryPoint = "SetWindowLongPtr")]
        static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int index, IntPtr value);

        [StructLayout(LayoutKind.Sequential)]
        public struct POINT { public int x, y; public POINT(int x, int y) { this.x = x; this.y = y; } }
        [StructLayout(LayoutKind.Sequential)]
        public struct SIZE { public int cx, cy; public SIZE(int cx, int cy) { this.cx = cx; this.cy = cy; } }
        [StructLayout(LayoutKind.Sequential, Pack = 1)]
        struct BLENDFUNCTION { public byte BlendOp, BlendFlags, SourceConstantAlpha, AlphaFormat; }

        [DllImport("user32.dll", SetLastError = true)]
        static extern bool UpdateLayeredWindow(IntPtr hwnd, IntPtr hdcDst, ref POINT pptDst, ref SIZE psize,
            IntPtr hdcSrc, ref POINT pptSrc, int crKey, ref BLENDFUNCTION pblend, int dwFlags);

        [StructLayout(LayoutKind.Sequential)]
        public struct WINDOWPOS
        {
            public IntPtr hwnd, hwndInsertAfter;
            public int x, y, cx, cy;
            public uint flags;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct SHFILEINFO
        {
            public IntPtr hIcon;
            public int iIcon;
            public uint dwAttributes;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string szDisplayName;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)] public string szTypeName;
        }

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
        static extern IntPtr SHGetFileInfo(string path, uint attr, ref SHFILEINFO info, uint cb, uint flags);

        [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
        static extern void SHCreateItemFromParsingName(string pszPath, IntPtr pbc, ref Guid riid,
            [MarshalAs(UnmanagedType.Interface)] out object ppv);

        // Owning a zone by the desktop window (Progman) keeps it visible on Win+D
        // and keeps it above the desktop icons.
        public static void SetOwner(IntPtr hwnd, IntPtr owner)
        {
            const int GWL_HWNDPARENT = -8;
            if (IntPtr.Size == 8) SetWindowLongPtr64(hwnd, GWL_HWNDPARENT, owner);
            else SetWindowLong32(hwnd, GWL_HWNDPARENT, owner.ToInt32());
        }

        // Push a 32bpp ARGB bitmap to a WS_EX_LAYERED window (per-pixel alpha).
        public static void SetLayeredBitmap(Form f, Bitmap bmp)
        {
            IntPtr screenDc = GetDC(IntPtr.Zero);
            IntPtr memDc = CreateCompatibleDC(screenDc);
            IntPtr hBmp = IntPtr.Zero, old = IntPtr.Zero;
            try
            {
                hBmp = bmp.GetHbitmap(Color.FromArgb(0));
                old = SelectObject(memDc, hBmp);
                SIZE size = new SIZE(bmp.Width, bmp.Height);
                POINT src = new POINT(0, 0);
                POINT dst = new POINT(f.Left, f.Top);
                BLENDFUNCTION bf = new BLENDFUNCTION();
                bf.BlendOp = 0;               // AC_SRC_OVER
                bf.SourceConstantAlpha = 255;
                bf.AlphaFormat = 1;           // AC_SRC_ALPHA
                UpdateLayeredWindow(f.Handle, screenDc, ref dst, ref size, memDc, ref src, 0, ref bf, 2 /*ULW_ALPHA*/);
            }
            finally
            {
                ReleaseDC(IntPtr.Zero, screenDc);
                if (hBmp != IntPtr.Zero) { SelectObject(memDc, old); DeleteObject(hBmp); }
                DeleteDC(memDc);
            }
        }

        public static IShellItem ShellItemFromPath(string path)
        {
            try
            {
                Guid iid = typeof(IShellItem).GUID;
                object o;
                SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out o);
                return (IShellItem)o;
            }
            catch { return null; }
        }

        // High quality icon (or thumbnail for images) at the requested size, with alpha.
        public static Bitmap GetShellImage(string path, int size)
        {
            IShellItemImageFactory factory = null;
            IntPtr hbm = IntPtr.Zero;
            try
            {
                Guid iid = typeof(IShellItemImageFactory).GUID;
                object o;
                SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out o);
                factory = (IShellItemImageFactory)o;
                if (factory.GetImage(new SIZE(size, size), 0 /*SIIGBF_RESIZETOFIT*/, out hbm) != 0 || hbm == IntPtr.Zero)
                    return null;
                return HBitmapToAlphaBitmap(hbm);
            }
            catch { return null; }
            finally
            {
                if (hbm != IntPtr.Zero) DeleteObject(hbm);
                if (factory != null) Marshal.ReleaseComObject(factory);
            }
        }

        static Bitmap HBitmapToAlphaBitmap(IntPtr hbm)
        {
            using (Bitmap src = Image.FromHbitmap(hbm))
            {
                if (Image.GetPixelFormatSize(src.PixelFormat) < 32) return new Bitmap(src);
                Rectangle r = new Rectangle(0, 0, src.Width, src.Height);
                BitmapData d = src.LockBits(r, ImageLockMode.ReadOnly, src.PixelFormat);
                try
                {
                    byte[] buf = new byte[Math.Abs(d.Stride) * d.Height];
                    Marshal.Copy(d.Scan0, buf, 0, buf.Length);
                    bool hasAlpha = false;
                    for (int i = 3; i < buf.Length; i += 4) if (buf[i] != 0) { hasAlpha = true; break; }
                    PixelFormat fmt = hasAlpha ? PixelFormat.Format32bppPArgb : PixelFormat.Format32bppRgb;
                    using (Bitmap wrap = new Bitmap(d.Width, d.Height, d.Stride, fmt, d.Scan0))
                        return new Bitmap(wrap); // deep copy as 32bppArgb
                }
                finally { src.UnlockBits(d); }
            }
        }

        // Fallback: classic 32px shell icon.
        public static Bitmap GetIconBitmap(string path)
        {
            SHFILEINFO info = new SHFILEINFO();
            IntPtr r = SHGetFileInfo(path, 0, ref info, (uint)Marshal.SizeOf(info), 0x100 /*SHGFI_ICON*/);
            if (r == IntPtr.Zero || info.hIcon == IntPtr.Zero) return null;
            try { using (Icon ic = Icon.FromHandle(info.hIcon)) return ic.ToBitmap(); }
            finally { DestroyIcon(info.hIcon); }
        }
    }

    // ================================================================== Settings & helpers
    static class AppSettings
    {
        public static int OpacityPct = 40;                         // background opacity, 5..95
        public static Color Tint = Color.FromArgb(22, 22, 30);
        public static bool AutoHideHeader = true;
        public static int IconSize = 40;
        public static bool Locked = false;
        public static bool AutoUpdate = true;                       // check GitHub for new versions once a day
        public static string SkipVersion = "";
        public static long LastUpdateCheck = 0;                     // UTC ticks
        public static readonly Color Accent = Color.FromArgb(96, 165, 250);

        public static bool LightTint
        {
            get { return (0.299 * Tint.R + 0.587 * Tint.G + 0.114 * Tint.B) / 255.0 > 0.6; }
        }
        public static Color Fg { get { return LightTint ? Color.FromArgb(28, 28, 34) : Color.White; } }
        public static Color Shadow { get { return LightTint ? Color.White : Color.Black; } }
    }

    static class Ui
    {
        public static float Scale = 1f;
        public static int S(int v) { return (int)Math.Round(v * Scale); }
        public static float Sf(float v) { return v * Scale; }

        public static string Prompt(string caption, string text, string defaultValue)
        {
            using (Form f = new Form())
            {
                f.Text = caption;
                f.FormBorderStyle = FormBorderStyle.FixedDialog;
                f.StartPosition = FormStartPosition.CenterScreen;
                f.MinimizeBox = false; f.MaximizeBox = false; f.ShowInTaskbar = false;
                f.TopMost = true;
                f.Font = new Font("Segoe UI", 9.5f);
                f.ClientSize = new Size(S(360), S(124));

                Label l = new Label { Text = text, Left = S(14), Top = S(14), Width = S(332), Height = S(22) };
                TextBox tb = new TextBox { Text = defaultValue, Left = S(14), Top = S(40), Width = S(332) };
                Button ok = new Button { Text = "OK", DialogResult = DialogResult.OK, Left = S(180), Top = S(82), Width = S(80), Height = S(30) };
                Button cancel = new Button { Text = "Cancel", DialogResult = DialogResult.Cancel, Left = S(266), Top = S(82), Width = S(80), Height = S(30) };
                f.Controls.AddRange(new Control[] { l, tb, ok, cancel });
                f.AcceptButton = ok; f.CancelButton = cancel;
                tb.SelectAll();
                return f.ShowDialog() == DialogResult.OK ? tb.Text.Trim() : null;
            }
        }

        public static void Error(string msg)
        {
            MessageBox.Show(msg, "DeskZones", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    static class Gfx
    {
        public static GraphicsPath Round(RectangleF r, float rad)
        {
            GraphicsPath p = new GraphicsPath();
            float d = Math.Min(rad * 2, Math.Min(r.Width, r.Height));
            if (d <= 1f) { p.AddRectangle(r); return p; }
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        public static RectangleF Half(Rectangle r)
        {
            return new RectangleF(r.X + 0.5f, r.Y + 0.5f, Math.Max(1, r.Width - 1), Math.Max(1, r.Height - 1));
        }

        public static Color A(Color c, int a)
        {
            return Color.FromArgb(Math.Max(0, Math.Min(255, a)), c.R, c.G, c.B);
        }

        public static Icon MakeAppIcon()
        {
            int s = 32;
            using (Bitmap b = new Bitmap(s, s))
            {
                using (Graphics g = Graphics.FromImage(b))
                {
                    g.SmoothingMode = SmoothingMode.AntiAlias;
                    Color[] c = { AppSettings.Accent, Color.FromArgb(230, 255, 255, 255),
                                  Color.FromArgb(200, 255, 255, 255), Color.FromArgb(160, 96, 165, 250) };
                    for (int i = 0; i < 4; i++)
                    {
                        RectangleF r = new RectangleF(3 + (i % 2) * 14, 3 + (i / 2) * 14, 12, 12);
                        using (GraphicsPath p = Round(r, 3.5f)) using (SolidBrush br = new SolidBrush(c[i])) g.FillPath(br, p);
                    }
                }
                return Icon.FromHandle(b.GetHicon());
            }
        }
    }

    // Dark, rounded context menus.
    class DarkColors : ProfessionalColorTable
    {
        static readonly Color Bg = Color.FromArgb(32, 32, 38);
        static readonly Color Bd = Color.FromArgb(58, 58, 68);
        public override Color ToolStripDropDownBackground { get { return Bg; } }
        public override Color ImageMarginGradientBegin { get { return Bg; } }
        public override Color ImageMarginGradientMiddle { get { return Bg; } }
        public override Color ImageMarginGradientEnd { get { return Bg; } }
        public override Color MenuBorder { get { return Bd; } }
        public override Color MenuItemBorder { get { return Color.Transparent; } }
        public override Color MenuItemSelected { get { return Color.FromArgb(56, 56, 68); } }
        public override Color SeparatorDark { get { return Bd; } }
        public override Color SeparatorLight { get { return Bg; } }
        public override Color CheckBackground { get { return Bg; } }
        public override Color CheckSelectedBackground { get { return Bg; } }
        public override Color CheckPressedBackground { get { return Bg; } }
    }

    class DarkRenderer : ToolStripProfessionalRenderer
    {
        public DarkRenderer() : base(new DarkColors()) { RoundedEdges = false; }

        protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
        {
            e.TextColor = e.Item.Enabled ? Color.FromArgb(232, 232, 238) : Color.FromArgb(120, 120, 128);
            base.OnRenderItemText(e);
        }

        protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e)
        {
            if (!e.Item.Selected || !e.Item.Enabled) return;
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            Rectangle r = new Rectangle(Ui.S(4), 1, e.Item.Width - Ui.S(8), e.Item.Height - 2);
            using (GraphicsPath p = Gfx.Round(r, Ui.S(4)))
            using (SolidBrush b = new SolidBrush(Color.FromArgb(58, 58, 72))) g.FillPath(b, p);
        }

        protected override void OnRenderItemCheck(ToolStripItemImageRenderEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            Rectangle r = e.ImageRectangle;
            float cx = r.X + r.Width / 2f, cy = r.Y + r.Height / 2f, u = Ui.Sf(4f);
            using (Pen p = new Pen(AppSettings.Accent, Ui.Sf(1.8f)))
            {
                p.StartCap = LineCap.Round; p.EndCap = LineCap.Round; p.LineJoin = LineJoin.Round;
                g.DrawLines(p, new PointF[] {
                    new PointF(cx - u, cy), new PointF(cx - u * 0.3f, cy + u * 0.75f), new PointF(cx + u, cy - u * 0.8f) });
            }
        }
    }

    static class Menus
    {
        public static ContextMenuStrip Create()
        {
            ContextMenuStrip m = new ContextMenuStrip();
            m.Renderer = new DarkRenderer();
            m.Font = new Font("Segoe UI", 9.5f);
            m.ShowImageMargin = false;
            m.ShowCheckMargin = true;
            m.Padding = new Padding(0, Ui.S(4), 0, Ui.S(4));
            return m;
        }

        public static ToolStripMenuItem Add(ContextMenuStrip m, string text, EventHandler onClick)
        {
            ToolStripMenuItem it = new ToolStripMenuItem(text);
            it.Padding = new Padding(0, Ui.S(3), Ui.S(8), Ui.S(3));
            it.Click += onClick;
            m.Items.Add(it);
            return it;
        }

        public static ToolStripMenuItem Check(ContextMenuStrip m, string text, bool on, EventHandler onClick)
        {
            ToolStripMenuItem it = Add(m, text, onClick);
            it.Checked = on;
            return it;
        }

        public static void Sep(ContextMenuStrip m) { m.Items.Add(new ToolStripSeparator()); }
    }

    // Modern folder picker (IFileDialog), falling back to FolderBrowserDialog.
    static class FolderPicker
    {
        public static string Pick(string title, string initial)
        {
            try { return PickModern(title, initial); }
            catch (Exception ex) { Debug.WriteLine(ex); }
            using (FolderBrowserDialog d = new FolderBrowserDialog())
            {
                d.Description = title;
                d.ShowNewFolderButton = true;
                if (initial != null && Directory.Exists(initial)) d.SelectedPath = initial;
                return d.ShowDialog() == DialogResult.OK ? d.SelectedPath : null;
            }
        }

        static string PickModern(string title, string initial)
        {
            IFileDialog dlg = (IFileDialog)new FileOpenDialogCoClass();
            try
            {
                uint opts;
                dlg.GetOptions(out opts);
                dlg.SetOptions(opts | 0x20 /*FOS_PICKFOLDERS*/ | 0x40 /*FOS_FORCEFILESYSTEM*/);
                dlg.SetTitle(title);
                if (initial != null && Directory.Exists(initial))
                {
                    IShellItem si = Native.ShellItemFromPath(initial);
                    if (si != null) dlg.SetFolder(si);
                }
                int hr = dlg.Show(IntPtr.Zero);
                if (hr == unchecked((int)0x800704C7)) return null;   // cancelled
                if (hr != 0) throw new COMException("IFileDialog.Show failed", hr);
                IShellItem result;
                dlg.GetResult(out result);
                string path;
                result.GetDisplayName(0x80058000 /*SIGDN_FILESYSPATH*/, out path);
                return path;
            }
            finally { Marshal.ReleaseComObject(dlg); }
        }
    }

    // ================================================================== File operations
    static class FileOps
    {
        public static string SafeName(string name)
        {
            foreach (char c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
            name = name.Trim().TrimEnd('.');
            return name.Length == 0 ? "Zone" : name;
        }

        public static bool Exists(string p) { return File.Exists(p) || Directory.Exists(p); }

        public static string Unique(string path, bool isDir)
        {
            if (!Exists(path)) return path;
            string dir = Path.GetDirectoryName(path);
            string ext = isDir ? "" : Path.GetExtension(path);
            string stem = isDir ? Path.GetFileName(path) : Path.GetFileNameWithoutExtension(path);
            for (int i = 2; ; i++)
            {
                string p = Path.Combine(dir, stem + " (" + i + ")" + ext);
                if (!Exists(p)) return p;
            }
        }

        // Works across volumes (VB FileSystem falls back to copy+delete).
        public static void Move(string src, string dst)
        {
            if (Directory.Exists(src)) VB.FileSystem.MoveDirectory(src, dst);
            else VB.FileSystem.MoveFile(src, dst);
        }

        public static void Copy(string src, string dst)
        {
            if (Directory.Exists(src)) VB.FileSystem.CopyDirectory(src, dst);
            else VB.FileSystem.CopyFile(src, dst);
        }

        public static void Recycle(string p)
        {
            if (Directory.Exists(p))
                VB.FileSystem.DeleteDirectory(p, VB.UIOption.OnlyErrorDialogs, VB.RecycleOption.SendToRecycleBin);
            else if (File.Exists(p))
                VB.FileSystem.DeleteFile(p, VB.UIOption.OnlyErrorDialogs, VB.RecycleOption.SendToRecycleBin);
        }

        public static string Norm(string p)
        {
            try { return Path.GetFullPath(p).TrimEnd('\\'); } catch { return p.TrimEnd('\\'); }
        }

        public static bool SamePath(string a, string b)
        {
            return string.Equals(Norm(a), Norm(b), StringComparison.OrdinalIgnoreCase);
        }

        public static bool IsInside(string child, string parent)
        {
            return (Norm(child) + "\\").StartsWith(Norm(parent) + "\\", StringComparison.OrdinalIgnoreCase);
        }

        // Extensions Explorer hides on the desktop even when "show extensions" is on.
        public static bool HidesExtension(string path)
        {
            string ext = Path.GetExtension(path).ToLowerInvariant();
            return ext == ".lnk" || ext == ".url" || ext == ".appref-ms";
        }
    }

    // ================================================================== Config
    class ZoneInfo
    {
        public string Name, Folder;
        public int X, Y, W, H;
        public bool Collapsed;
    }

    static class Config
    {
        public static readonly string Dir =
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "DeskZones");
        public static readonly string FilePath = Path.Combine(Dir, "zones.cfg");
        public static readonly string ZonesRoot =
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "DeskZones");

        // A folder DeskZones created itself (safe to auto-create / empty back to the desktop).
        public static bool IsManaged(string folder) { return FileOps.IsInside(folder, ZonesRoot); }

        // Format (tab separated, UTF-8):
        //   opacity <5..95> | tint <#RRGGBB> | autohide <0|1> | iconsize <px> | locked <0|1>
        //   zone <name> <folder> <x> <y> <w> <h> <collapsed 0|1>
        public static List<ZoneInfo> Load()
        {
            List<ZoneInfo> list = new List<ZoneInfo>();
            if (!File.Exists(FilePath)) return list;
            foreach (string line in File.ReadAllLines(FilePath, Encoding.UTF8))
            {
                string[] f = line.Split('\t');
                if (f.Length < 2) continue;
                int v;
                switch (f[0])
                {
                    case "locked": AppSettings.Locked = f[1] == "1"; break;
                    case "autohide": AppSettings.AutoHideHeader = f[1] == "1"; break;
                    case "opacity":
                        if (int.TryParse(f[1], out v)) AppSettings.OpacityPct = Math.Max(5, Math.Min(95, v));
                        break;
                    case "iconsize":
                        if (int.TryParse(f[1], out v) && v >= 24 && v <= 96) AppSettings.IconSize = v;
                        break;
                    case "autoupdate": AppSettings.AutoUpdate = f[1] != "0"; break;
                    case "skipversion": AppSettings.SkipVersion = f[1].Trim(); break;
                    case "lastcheck": long.TryParse(f[1], out AppSettings.LastUpdateCheck); break;
                    case "tint":
                        try { AppSettings.Tint = ColorTranslator.FromHtml(f[1]); } catch { }
                        break;
                    case "zone":
                        if (f.Length < 8) break;
                        ZoneInfo z = new ZoneInfo();
                        z.Name = f[1]; z.Folder = f[2];
                        int.TryParse(f[3], out z.X); int.TryParse(f[4], out z.Y);
                        int.TryParse(f[5], out z.W); int.TryParse(f[6], out z.H);
                        z.Collapsed = f[7] == "1";
                        if (z.W < 100) z.W = Ui.S(300);
                        if (z.H < 60) z.H = Ui.S(240);
                        Rectangle r = new Rectangle(z.X, z.Y, z.W, Math.Max(z.H, 30));
                        bool visible = false;
                        foreach (Screen s in Screen.AllScreens) if (s.WorkingArea.IntersectsWith(r)) visible = true;
                        if (!visible) { z.X = Ui.S(40); z.Y = Ui.S(40); }
                        list.Add(z);
                        break;
                }
            }
            return list;
        }

        public static void Save(IEnumerable<ZoneInfo> zones)
        {
            StringBuilder sb = new StringBuilder();
            Color t = AppSettings.Tint;
            sb.Append("opacity\t").Append(AppSettings.OpacityPct).Append("\r\n");
            sb.Append("tint\t#").Append(t.R.ToString("X2")).Append(t.G.ToString("X2")).Append(t.B.ToString("X2")).Append("\r\n");
            sb.Append("autohide\t").Append(AppSettings.AutoHideHeader ? "1" : "0").Append("\r\n");
            sb.Append("iconsize\t").Append(AppSettings.IconSize).Append("\r\n");
            sb.Append("locked\t").Append(AppSettings.Locked ? "1" : "0").Append("\r\n");
            sb.Append("autoupdate\t").Append(AppSettings.AutoUpdate ? "1" : "0").Append("\r\n");
            sb.Append("skipversion\t").Append(AppSettings.SkipVersion ?? "").Append("\r\n");
            sb.Append("lastcheck\t").Append(AppSettings.LastUpdateCheck).Append("\r\n");
            foreach (ZoneInfo z in zones)
            {
                sb.Append("zone\t").Append(z.Name.Replace('\t', ' ')).Append('\t').Append(z.Folder)
                  .Append('\t').Append(z.X).Append('\t').Append(z.Y)
                  .Append('\t').Append(z.W).Append('\t').Append(z.H)
                  .Append('\t').Append(z.Collapsed ? "1" : "0").Append("\r\n");
            }
            Directory.CreateDirectory(Dir);
            File.WriteAllText(FilePath, sb.ToString(), Encoding.UTF8);
        }
    }

    // ================================================================== Inline rename box
    class InlineEditor : Form
    {
        readonly TextBox tb;
        readonly Action<string> onCommit;
        readonly int selLen;
        bool done;

        public InlineEditor(string text, int selLen, Rectangle screen, Font font, Action<string> onCommit)
        {
            this.onCommit = onCommit;
            this.selLen = selLen;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            TopMost = true;
            BackColor = AppSettings.Accent;
            Padding = new Padding(1);

            Panel inner = new Panel();
            inner.Dock = DockStyle.Fill;
            inner.BackColor = Color.FromArgb(30, 30, 36);
            inner.Padding = new Padding(Ui.S(4), Ui.S(3), Ui.S(4), Ui.S(2));

            tb = new TextBox();
            tb.BorderStyle = BorderStyle.None;
            tb.Font = font;
            tb.Text = text;
            tb.TextAlign = HorizontalAlignment.Center;
            tb.Dock = DockStyle.Fill;
            tb.BackColor = inner.BackColor;
            tb.ForeColor = Color.White;
            tb.KeyDown += delegate(object s, KeyEventArgs e)
            {
                if (e.KeyCode == Keys.Enter) { e.SuppressKeyPress = true; Finish(true); }
                else if (e.KeyCode == Keys.Escape) { e.SuppressKeyPress = true; Finish(false); }
            };
            inner.Controls.Add(tb);
            Controls.Add(inner);

            int w = Math.Max(screen.Width, Ui.S(140));
            int h = tb.PreferredHeight + Ui.S(7);
            Bounds = new Rectangle(screen.X - (w - screen.Width) / 2, screen.Y, w, h);
            Deactivate += delegate { Finish(true); };
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            Activate();
            tb.Focus();
            tb.Select(0, selLen);
        }

        void Finish(bool ok)
        {
            if (done) return;
            done = true;
            string t = tb.Text;
            BeginInvoke(new Action(Close));
            if (ok) onCommit(t);
        }
    }

    // ================================================================== Appearance dialog
    class AppearanceForm : Form
    {
        static readonly int[] IconSizes = { 32, 40, 48, 64 };

        public AppearanceForm(ZoneApp app)
        {
            Text = "DeskZones - Appearance";
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false; MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            TopMost = true;
            Font = new Font("Segoe UI", 9.5f);
            Icon = Gfx.MakeAppIcon();
            ClientSize = new Size(Ui.S(400), Ui.S(318));

            int L = Ui.S(18), W = Ui.S(364), y = Ui.S(16);

            // Opacity
            Controls.Add(new Label { Text = "Background opacity", Left = L, Top = y, Width = Ui.S(220), Height = Ui.S(22) });
            Label val = new Label { Text = AppSettings.OpacityPct + "%", Left = L + W - Ui.S(60), Top = y, Width = Ui.S(60), Height = Ui.S(22), TextAlign = ContentAlignment.TopRight };
            Controls.Add(val);
            y += Ui.S(24);
            TrackBar opacity = new TrackBar { Minimum = 5, Maximum = 95, TickFrequency = 10, SmallChange = 1, LargeChange = 5, Left = L - Ui.S(6), Top = y, Width = W + Ui.S(12) };
            opacity.Value = Math.Max(5, Math.Min(95, AppSettings.OpacityPct));
            opacity.ValueChanged += delegate
            {
                AppSettings.OpacityPct = opacity.Value;
                val.Text = opacity.Value + "%";
                app.ApplyAppearance(false);
            };
            Controls.Add(opacity);
            y += Ui.S(56);

            // Tint
            Controls.Add(new Label { Text = "Tint color", Left = L, Top = y, Width = Ui.S(220), Height = Ui.S(22) });
            y += Ui.S(26);
            Color[] presets = {
                Color.FromArgb(22, 22, 30), Color.FromArgb(44, 44, 50), Color.FromArgb(16, 36, 62),
                Color.FromArgb(22, 46, 36), Color.FromArgb(58, 30, 48), Color.FromArgb(244, 244, 248) };
            string[] names = { "Midnight", "Graphite", "Ocean", "Forest", "Plum", "Frost" };
            ToolTip tip = new ToolTip();
            for (int i = 0; i < presets.Length; i++)
            {
                Color c = presets[i];
                Panel sw = new Panel { BackColor = c, Left = L + i * Ui.S(40), Top = y, Width = Ui.S(30), Height = Ui.S(30), Cursor = Cursors.Hand, BorderStyle = BorderStyle.FixedSingle };
                sw.Click += delegate { AppSettings.Tint = c; app.ApplyAppearance(false); };
                tip.SetToolTip(sw, names[i]);
                Controls.Add(sw);
            }
            Button custom = new Button { Text = "Custom...", Left = L + presets.Length * Ui.S(40) + Ui.S(4), Top = y, Width = Ui.S(100), Height = Ui.S(30) };
            custom.Click += delegate
            {
                using (ColorDialog cd = new ColorDialog())
                {
                    cd.FullOpen = true;
                    cd.Color = AppSettings.Tint;
                    if (cd.ShowDialog(this) == DialogResult.OK)
                    {
                        AppSettings.Tint = Color.FromArgb(255, cd.Color);
                        app.ApplyAppearance(false);
                    }
                }
            };
            Controls.Add(custom);
            y += Ui.S(48);

            // Icon size
            Controls.Add(new Label { Text = "Icon size", Left = L, Top = y + Ui.S(3), Width = Ui.S(150), Height = Ui.S(22) });
            ComboBox size = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Left = L + W - Ui.S(170), Top = y, Width = Ui.S(170) };
            size.Items.AddRange(new object[] { "Small (32)", "Medium (40)", "Large (48)", "Extra large (64)" });
            int idx = Array.IndexOf(IconSizes, AppSettings.IconSize);
            size.SelectedIndex = idx >= 0 ? idx : 1;
            size.SelectedIndexChanged += delegate
            {
                AppSettings.IconSize = IconSizes[size.SelectedIndex];
                app.ApplyAppearance(true);
            };
            Controls.Add(size);
            y += Ui.S(44);

            // Auto-hide
            CheckBox autoHide = new CheckBox { Text = "Auto-hide title bar (show on hover)", Left = L, Top = y, Width = W, Height = Ui.S(24), Checked = AppSettings.AutoHideHeader };
            autoHide.CheckedChanged += delegate { app.SetAutoHide(autoHide.Checked); };
            Controls.Add(autoHide);

            Button close = new Button { Text = "Done", DialogResult = DialogResult.OK, Width = Ui.S(90), Height = Ui.S(32) };
            close.Left = ClientSize.Width - close.Width - L;
            close.Top = ClientSize.Height - close.Height - Ui.S(14);
            close.Click += delegate { Close(); };
            Controls.Add(close);
            AcceptButton = close;
            CancelButton = close;
        }
    }

    // ================================================================== Zone window
    class ZoneItem
    {
        public string Path, Name;
        public bool IsDir;
        public Bitmap Icon;
    }

    class CachedIcon
    {
        public DateTime Stamp;
        public Bitmap Bmp;
    }

    class ZoneForm : Form
    {
        enum PressKind { None, Header, Button, Item }

        public ZoneInfo Info;
        public bool AllowClose;

        readonly ZoneApp app;
        readonly List<ZoneItem> items = new List<ZoneItem>();
        readonly HashSet<string> selected = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        readonly Dictionary<string, CachedIcon> iconCache = new Dictionary<string, CachedIcon>(StringComparer.OrdinalIgnoreCase);
        readonly System.Windows.Forms.Timer debounce, anim, poll;
        readonly ToolTip tip;
        readonly Font itemFont, titleFont;
        readonly int headerH, pad, gap, radius;
        static readonly string[] ButtonTips = { "Menu", "Open folder", "Collapse / expand" };

        FileSystemWatcher watcher;
        Bitmap canvas;
        bool ownedByDesktop, mouseInside, menuOpen, dropActive, folderMissing;
        float hoverA;
        int leaveTicks;
        int hoverItem = -1, hoverBtn = -1, dropItem = -1, anchor = -1, scrollY;
        PressKind press;
        int pressBtn;
        Point downPt;
        string[] dragSource;
        string tipText;

        public ZoneForm(ZoneInfo info, ZoneApp app)
        {
            Info = info;
            this.app = app;
            headerH = Ui.S(32);
            pad = Ui.S(8);
            gap = Ui.S(4);
            radius = Ui.S(10);
            itemFont = new Font("Segoe UI", 9f);
            titleFont = new Font("Segoe UI Semibold", 9.5f);

            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            MinimumSize = new Size(Ui.S(150), headerH);
            Text = info.Name;
            AllowDrop = true;
            Bounds = new Rectangle(info.X, info.Y, info.W, info.Collapsed ? headerH : info.H);

            tip = new ToolTip();
            tip.InitialDelay = 600;
            tip.ShowAlways = true;

            debounce = new System.Windows.Forms.Timer();
            debounce.Interval = 300;
            debounce.Tick += delegate { debounce.Stop(); RefreshItems(); };

            anim = new System.Windows.Forms.Timer();
            anim.Interval = 15;
            anim.Tick += AnimTick;

            // Backstop for missed WM_MOUSELEAVE (e.g. after a window move loop).
            poll = new System.Windows.Forms.Timer();
            poll.Interval = 250;
            poll.Tick += delegate
            {
                if (!menuOpen && !Bounds.Contains(Cursor.Position)) { poll.Stop(); OnMouseLeft(); }
            };
        }

        // Layered (per-pixel alpha) + hidden from Alt+Tab.
        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                cp.ExStyle |= 0x00080000; // WS_EX_LAYERED
                cp.ExStyle |= 0x00000080; // WS_EX_TOOLWINDOW
                return cp;
            }
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            IntPtr progman = Native.FindWindow("Progman", null);
            if (progman != IntPtr.Zero)
            {
                Native.SetOwner(Handle, progman);
                ownedByDesktop = true;
            }
        }

        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            RefreshItems();
            StartWatching();
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!AllowClose && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; return; }
            StopWatching();
            anim.Stop(); poll.Stop();
            base.OnFormClosing(e);
        }

        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            base.OnFormClosed(e);
            ClearIconCache();
            if (canvas != null) { canvas.Dispose(); canvas = null; }
        }

        protected override void OnSizeChanged(EventArgs e)
        {
            base.OnSizeChanged(e);
            ClampScroll();
            Render();
        }

        protected override void OnResizeEnd(EventArgs e)
        {
            base.OnResizeEnd(e);
            SyncInfo();
            app.Save();
        }

        public void SyncInfo()
        {
            if (IsDisposed) return;
            Info.X = Left; Info.Y = Top; Info.W = Width;
            if (!Info.Collapsed) Info.H = Height;
        }

        // ------------------------------------------------------------ geometry
        bool AutoHide { get { return AppSettings.AutoHideHeader && !Info.Collapsed; } }
        float HeaderAlpha { get { return AutoHide ? hoverA : 1f; } }
        bool HeaderInteractive { get { return HeaderAlpha > 0.25f; } }

        // In auto-hide mode the top strip of the window is reserved for the floating title bar
        // and is fully transparent (click-through) while hidden.
        Rectangle CardRect()
        {
            if (AutoHide) return new Rectangle(0, headerH, Width, Math.Max(1, Height - headerH));
            return new Rectangle(0, 0, Width, Height);
        }

        Rectangle HeaderRect()
        {
            if (AutoHide) return new Rectangle(0, 0, Width, headerH - gap);
            return new Rectangle(0, 0, Width, headerH);
        }

        Rectangle ContentRect()
        {
            if (Info.Collapsed) return Rectangle.Empty;
            int top = AutoHide ? headerH + pad : headerH + Ui.S(2);
            return new Rectangle(pad, top, Math.Max(0, Width - 2 * pad), Math.Max(0, Height - top - pad));
        }

        Rectangle ButtonRect(int k) // k: 0 = menu (rightmost), 1 = folder, 2 = collapse
        {
            Rectangle h = HeaderRect();
            int bs = Ui.S(24);
            int x = h.Right - Ui.S(6) - (k + 1) * bs - k * Ui.S(2);
            return new Rectangle(x, h.Y + (h.Height - bs) / 2, bs, bs);
        }

        void Metrics(Rectangle cr, out int cols, out int cw, out int ch)
        {
            int ic = Ui.S(AppSettings.IconSize);
            int baseW = ic + Ui.S(46);
            cols = Math.Max(1, cr.Width / baseW);
            cw = Math.Max(1, cr.Width / cols);
            ch = ic + Ui.S(16) + itemFont.Height * 2 + Ui.S(4);
        }

        Rectangle ItemRect(int i, Rectangle cr, int cols, int cw, int ch)
        {
            return new Rectangle(cr.X + (i % cols) * cw, cr.Y + (i / cols) * ch - scrollY, cw, ch);
        }

        bool InHeader(Point p) { return HeaderInteractive && HeaderRect().Contains(p); }

        int ButtonAt(Point p)
        {
            if (!InHeader(p)) return -1;
            for (int k = 0; k < 3; k++) if (ButtonRect(k).Contains(p)) return k;
            return -1;
        }

        int HitItem(Point p)
        {
            if (Info.Collapsed || folderMissing) return -1;
            Rectangle cr = ContentRect();
            if (!cr.Contains(p)) return -1;
            int cols, cw, ch;
            Metrics(cr, out cols, out cw, out ch);
            int col = (p.X - cr.X) / cw;
            int row = (p.Y - cr.Y + scrollY) / ch;
            if (col >= cols) return -1;
            int i = row * cols + col;
            if (i < 0 || i >= items.Count) return -1;
            Rectangle r = Rectangle.Inflate(ItemRect(i, cr, cols, cw, ch), -Ui.S(3), -Ui.S(3));
            return r.Contains(p) ? i : -1;
        }

        void ClampScroll()
        {
            if (Info.Collapsed || items.Count == 0) { scrollY = 0; return; }
            Rectangle cr = ContentRect();
            int cols, cw, ch;
            Metrics(cr, out cols, out cw, out ch);
            int rows = (items.Count + cols - 1) / cols;
            int max = Math.Max(0, rows * ch - cr.Height);
            scrollY = Math.Max(0, Math.Min(scrollY, max));
        }

        // ------------------------------------------------------------ rendering
        public void Render()
        {
            if (IsDisposed || !IsHandleCreated || Width < 2 || Height < 2) return;
            if (canvas == null || canvas.Width != Width || canvas.Height != Height)
            {
                if (canvas != null) canvas.Dispose();
                canvas = new Bitmap(Width, Height, PixelFormat.Format32bppArgb);
            }

            Color tint = AppSettings.Tint, fg = AppSettings.Fg;
            int bgA = (int)(AppSettings.OpacityPct * 2.55f + 18 * hoverA + (dropActive ? 25 : 0));
            bgA = Math.Max(8, Math.Min(255, bgA));

            using (Graphics g = Graphics.FromImage(canvas))
            {
                g.Clear(Color.Transparent);
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

                Rectangle card = CardRect();
                using (GraphicsPath cp = Gfx.Round(Gfx.Half(card), radius))
                {
                    using (SolidBrush b = new SolidBrush(Gfx.A(tint, bgA))) g.FillPath(b, cp);
                    if (!AppSettings.LightTint)
                    {
                        // faint top sheen for a glassy feel
                        Rectangle sheen = new Rectangle(card.X, card.Y, card.Width, Math.Max(2, Math.Min(card.Height, Ui.S(60))));
                        using (LinearGradientBrush lg = new LinearGradientBrush(sheen, Color.FromArgb(14, 255, 255, 255),
                                   Color.FromArgb(0, 255, 255, 255), LinearGradientMode.Vertical))
                        {
                            Region old = g.Clip;
                            g.SetClip(cp);
                            g.FillRectangle(lg, sheen);
                            g.Clip = old;
                        }
                    }

                    Region keep = g.Clip;
                    g.SetClip(cp);
                    DrawItems(g);
                    if (!AutoHide) DrawHeader(g, bgA);
                    g.Clip = keep;

                    // very subtle border; accent while a drag hovers over the zone
                    Color bc = dropActive ? Gfx.A(AppSettings.Accent, 200) : Gfx.A(fg, (int)(16 + 22 * hoverA));
                    using (Pen p = new Pen(bc, dropActive ? Ui.Sf(1.5f) : 1f)) g.DrawPath(p, cp);
                }

                if (AutoHide) DrawHeader(g, bgA);
            }
            Native.SetLayeredBitmap(this, canvas);
        }

        void DrawHeader(Graphics g, int bgA)
        {
            float a = HeaderAlpha;
            if (a <= 0.01f) return;
            Color fg = AppSettings.Fg, tint = AppSettings.Tint;
            Rectangle h = HeaderRect();

            if (AutoHide)
            {
                // floating pill above the card; the gap stays hit-testable (alpha 1) while shown
                using (SolidBrush gapB = new SolidBrush(Color.FromArgb(1, 0, 0, 0)))
                    g.FillRectangle(gapB, 0, h.Bottom, Width, gap + 1);
                using (GraphicsPath p = Gfx.Round(Gfx.Half(h), radius))
                {
                    using (SolidBrush b = new SolidBrush(Gfx.A(tint, (int)(Math.Min(255, bgA + 70) * a)))) g.FillPath(b, p);
                    using (Pen pen = new Pen(Gfx.A(fg, (int)(30 * a)))) g.DrawPath(pen, p);
                }
            }
            else if (!Info.Collapsed)
            {
                using (SolidBrush b = new SolidBrush(AppSettings.LightTint ? Color.FromArgb(14, 0, 0, 0) : Color.FromArgb(34, 0, 0, 0)))
                    g.FillRectangle(b, h);
                using (Pen p = new Pen(Gfx.A(fg, 22)))
                    g.DrawLine(p, h.Left + pad, h.Bottom - 1, h.Right - pad, h.Bottom - 1);
            }

            int textLeft = h.X + Ui.S(12);
            int textRight = ButtonRect(2).Left - Ui.S(4);
            RectangleF tr = new RectangleF(textLeft, h.Y, Math.Max(0, textRight - textLeft), h.Height);
            using (StringFormat sf = new StringFormat(StringFormatFlags.NoWrap))
            using (SolidBrush b = new SolidBrush(Gfx.A(fg, (int)(235 * a))))
            {
                sf.LineAlignment = StringAlignment.Center;
                sf.Trimming = StringTrimming.EllipsisCharacter;
                g.DrawString(Info.Name, titleFont, b, tr, sf);
            }

            for (int k = 0; k < 3; k++)
            {
                Rectangle br = ButtonRect(k);
                if (hoverBtn == k)
                    using (GraphicsPath p = Gfx.Round(br, Ui.S(6)))
                    using (SolidBrush b = new SolidBrush(Gfx.A(fg, (int)(34 * a)))) g.FillPath(b, p);
                DrawGlyph(g, k, br, Gfx.A(fg, (int)(215 * a)));
            }
        }

        void DrawGlyph(Graphics g, int k, Rectangle r, Color c)
        {
            float cx = r.X + r.Width / 2f, cy = r.Y + r.Height / 2f, u = Ui.Sf(4.5f);
            using (Pen p = new Pen(c, Ui.Sf(1.4f)))
            {
                p.StartCap = LineCap.Round; p.EndCap = LineCap.Round; p.LineJoin = LineJoin.Round;
                if (k == 0) // three dots
                {
                    float d = Ui.Sf(1.5f);
                    using (SolidBrush b = new SolidBrush(c))
                        for (int i = -1; i <= 1; i++) g.FillEllipse(b, cx + i * u * 1.15f - d, cy - d, 2 * d, 2 * d);
                }
                else if (k == 1) // folder outline
                {
                    float w = u * 2.3f, h = u * 1.75f, x = cx - w / 2, y = cy - h / 2;
                    using (GraphicsPath fp = new GraphicsPath())
                    {
                        fp.AddLines(new PointF[] {
                            new PointF(x, y + h), new PointF(x, y), new PointF(x + w * 0.36f, y),
                            new PointF(x + w * 0.48f, y + h * 0.2f), new PointF(x + w, y + h * 0.2f), new PointF(x + w, y + h) });
                        fp.CloseFigure();
                        g.DrawPath(p, fp);
                    }
                }
                else // chevron: down when collapsed (expand), up otherwise
                {
                    float dir = Info.Collapsed ? 1f : -1f, s = u * 0.85f;
                    g.DrawLines(p, new PointF[] {
                        new PointF(cx - s * 1.3f, cy - dir * s * 0.6f), new PointF(cx, cy + dir * s * 0.6f),
                        new PointF(cx + s * 1.3f, cy - dir * s * 0.6f) });
                }
            }
        }

        void DrawItems(Graphics g)
        {
            Rectangle cr = ContentRect();
            if (Info.Collapsed || cr.Width <= 0 || cr.Height <= 0) return;
            Color fg = AppSettings.Fg, sh = AppSettings.Shadow;

            if (folderMissing || items.Count == 0)
            {
                string msg = folderMissing ? "Folder not found\n" + Info.Folder : "Drop files here";
                using (StringFormat sf = new StringFormat())
                using (SolidBrush b = new SolidBrush(Gfx.A(fg, 120)))
                {
                    sf.Alignment = StringAlignment.Center;
                    sf.LineAlignment = StringAlignment.Center;
                    sf.Trimming = StringTrimming.EllipsisPath;
                    g.DrawString(msg, itemFont, b, cr, sf);
                }
                return;
            }

            int cols, cw, ch;
            Metrics(cr, out cols, out cw, out ch);
            int ic = Ui.S(AppSettings.IconSize);

            Region keep = g.Clip;
            g.SetClip(cr, CombineMode.Intersect);
            using (StringFormat sf = new StringFormat())
            using (SolidBrush textB = new SolidBrush(fg))
            using (SolidBrush shadowB = new SolidBrush(Gfx.A(sh, 150)))
            {
                sf.Alignment = StringAlignment.Center;
                sf.LineAlignment = StringAlignment.Near;
                sf.Trimming = StringTrimming.EllipsisCharacter;
                sf.FormatFlags = StringFormatFlags.LineLimit;

                for (int i = 0; i < items.Count; i++)
                {
                    Rectangle rc = ItemRect(i, cr, cols, cw, ch);
                    if (rc.Bottom < cr.Top || rc.Top > cr.Bottom) continue;
                    ZoneItem it = items[i];
                    bool sel = selected.Contains(it.Path), hov = i == hoverItem, drop = i == dropItem;

                    if (sel || hov || drop)
                    {
                        Rectangle inner = Rectangle.Inflate(rc, -Ui.S(3), -Ui.S(3));
                        Color baseC = drop ? AppSettings.Accent : fg;
                        using (GraphicsPath p = Gfx.Round(Gfx.Half(inner), Ui.S(7)))
                        {
                            using (SolidBrush b = new SolidBrush(Gfx.A(baseC, drop ? 70 : sel ? 44 : 22))) g.FillPath(b, p);
                            if (sel || drop) using (Pen pen = new Pen(Gfx.A(baseC, drop ? 190 : 56))) g.DrawPath(pen, p);
                        }
                    }

                    if (it.Icon != null)
                    {
                        float sc = Math.Min((float)ic / it.Icon.Width, (float)ic / it.Icon.Height);
                        int w = Math.Max(1, (int)(it.Icon.Width * sc)), h = Math.Max(1, (int)(it.Icon.Height * sc));
                        g.DrawImage(it.Icon, new Rectangle(rc.X + (rc.Width - w) / 2, rc.Y + Ui.S(9) + (ic - h) / 2, w, h));
                    }

                    RectangleF tr = new RectangleF(rc.X + Ui.S(5), rc.Y + Ui.S(9) + ic + Ui.S(5),
                                                   rc.Width - Ui.S(10), itemFont.Height * 2 + 2);
                    g.DrawString(it.Name, itemFont, shadowB, new RectangleF(tr.X + 1, tr.Y + 1, tr.Width, tr.Height), sf);
                    g.DrawString(it.Name, itemFont, textB, tr, sf);
                }
            }

            // thin scrollbar, only while hovered
            int rows = (items.Count + cols - 1) / cols;
            int total = rows * ch;
            if (total > cr.Height && hoverA > 0.01f)
            {
                int thumbH = Math.Max(Ui.S(24), cr.Height * cr.Height / total);
                int max = total - cr.Height;
                int thumbY = cr.Y + (int)((long)(cr.Height - thumbH) * scrollY / Math.Max(1, max));
                Rectangle th = new Rectangle(Width - Ui.S(6), thumbY, Ui.S(3), thumbH);
                g.Clip = keep;
                using (GraphicsPath p = Gfx.Round(th, Ui.S(2)))
                using (SolidBrush b = new SolidBrush(Gfx.A(fg, (int)(90 * hoverA)))) g.FillPath(b, p);
            }
            g.Clip = keep;
        }

        // ------------------------------------------------------------ hover animation
        bool WantHeader() { return mouseInside || menuOpen || dropActive; }

        void Kick() { anim.Start(); }

        void AnimTick(object s, EventArgs e)
        {
            bool want = WantHeader();
            if (want)
            {
                leaveTicks = 0;
                hoverA = Math.Min(1f, hoverA + 0.16f);
            }
            else if (leaveTicks < 22) // ~330 ms grace period before fading out
            {
                leaveTicks++;
                return;
            }
            else hoverA = Math.Max(0f, hoverA - 0.09f);

            Render();
            if ((want && hoverA >= 1f) || (!want && hoverA <= 0f)) anim.Stop();
        }

        void OnMouseLeft()
        {
            mouseInside = false;
            hoverItem = -1; hoverBtn = -1;
            UpdateTip();
            Kick();
            Render();
        }

        void UpdateTip()
        {
            string t = hoverItem >= 0 && hoverItem < items.Count ? items[hoverItem].Name
                     : hoverBtn >= 0 ? ButtonTips[hoverBtn] : null;
            if (t == tipText) return;
            tipText = t;
            tip.SetToolTip(this, t ?? "");
        }

        // ------------------------------------------------------------ hit test / z-order
        protected override void WndProc(ref Message m)
        {
            const int WM_NCHITTEST = 0x0084, WM_WINDOWPOSCHANGING = 0x0046;

            // Always stay at the bottom of the z-order (just above the desktop).
            if (m.Msg == WM_WINDOWPOSCHANGING && ownedByDesktop)
            {
                Native.WINDOWPOS wp = (Native.WINDOWPOS)Marshal.PtrToStructure(m.LParam, typeof(Native.WINDOWPOS));
                wp.hwndInsertAfter = new IntPtr(1);   // HWND_BOTTOM
                wp.flags &= ~0x0004u;                 // clear SWP_NOZORDER
                Marshal.StructureToPtr(wp, m.LParam, false);
            }

            base.WndProc(ref m);

            if (m.Msg == WM_NCHITTEST && !AppSettings.Locked)
            {
                long lp = m.LParam.ToInt64();
                Point p = PointToClient(new Point((short)(lp & 0xFFFF), (short)((lp >> 16) & 0xFFFF)));
                int g = Ui.S(7);
                Rectangle card = CardRect();
                bool l = p.X < g, r = p.X >= Width - g, b = p.Y >= Height - g;
                bool t = p.Y < g || (AutoHide && hoverA < 0.5f && p.Y >= card.Top && p.Y < card.Top + g);
                if (Info.Collapsed) { t = false; b = false; }
                if (InHeader(p) && ButtonAt(p) >= 0) { l = r = t = b = false; }
                int ht = 0;
                if (t && l) ht = 13; else if (t && r) ht = 14;
                else if (b && l) ht = 16; else if (b && r) ht = 17;
                else if (l) ht = 10; else if (r) ht = 11;
                else if (t) ht = 12; else if (b) ht = 15;
                if (ht != 0) m.Result = new IntPtr(ht);
            }
        }

        // ------------------------------------------------------------ mouse
        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (!mouseInside) { mouseInside = true; poll.Start(); Kick(); }

            if ((press == PressKind.Header || press == PressKind.Item) && e.Button == MouseButtons.Left)
            {
                Size ds = SystemInformation.DragSize;
                if (Math.Abs(e.X - downPt.X) >= ds.Width || Math.Abs(e.Y - downPt.Y) >= ds.Height)
                {
                    PressKind k = press;
                    press = PressKind.None;
                    if (k == PressKind.Header)
                    {
                        if (!AppSettings.Locked)
                        {
                            Native.ReleaseCapture();
                            Native.SendMessage(Handle, 0x00A1 /*WM_NCLBUTTONDOWN*/, new IntPtr(2) /*HTCAPTION*/, IntPtr.Zero);
                        }
                    }
                    else StartItemDrag();
                    return;
                }
            }

            int hb = ButtonAt(e.Location);
            int hi = InHeader(e.Location) ? -1 : HitItem(e.Location);
            if (hb != hoverBtn || hi != hoverItem)
            {
                hoverBtn = hb;
                hoverItem = hi;
                UpdateTip();
                Render();
            }
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            base.OnMouseLeave(e);
            if (!menuOpen) OnMouseLeft();
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button != MouseButtons.Left) return;
            downPt = e.Location;

            if (InHeader(e.Location))
            {
                int b = ButtonAt(e.Location);
                if (b >= 0) { press = PressKind.Button; pressBtn = b; }
                else if (e.Clicks == 2) { press = PressKind.None; ToggleCollapse(); }
                else press = PressKind.Header;
                return;
            }

            int i = HitItem(e.Location);
            if (i >= 0)
            {
                string p = items[i].Path;
                if ((ModifierKeys & Keys.Control) != 0)
                {
                    if (!selected.Remove(p)) selected.Add(p);
                    anchor = i;
                }
                else if ((ModifierKeys & Keys.Shift) != 0 && anchor >= 0 && anchor < items.Count)
                {
                    selected.Clear();
                    for (int j = Math.Min(anchor, i); j <= Math.Max(anchor, i); j++) selected.Add(items[j].Path);
                }
                else
                {
                    if (!selected.Contains(p)) { selected.Clear(); selected.Add(p); }
                    anchor = i;
                }
                press = PressKind.Item;
                if (e.Clicks == 2) { press = PressKind.None; OpenSelected(); }
            }
            else
            {
                selected.Clear();
                anchor = -1;
                press = PressKind.None;
            }
            Render();
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            if (e.Button == MouseButtons.Left)
            {
                if (press == PressKind.Button && ButtonAt(e.Location) == pressBtn) ClickButton(pressBtn);
                else if (press == PressKind.Item && (ModifierKeys & (Keys.Control | Keys.Shift)) == 0)
                {
                    int i = HitItem(e.Location);
                    if (i >= 0) { selected.Clear(); selected.Add(items[i].Path); Render(); }
                }
                press = PressKind.None;
            }
            else if (e.Button == MouseButtons.Right)
            {
                if (InHeader(e.Location)) { ShowMenu(ZoneMenu(), e.Location); return; }
                int i = HitItem(e.Location);
                if (i >= 0)
                {
                    if (!selected.Contains(items[i].Path)) { selected.Clear(); selected.Add(items[i].Path); anchor = i; }
                    Render();
                    ShowMenu(ItemMenu(), e.Location);
                }
                else ShowMenu(ZoneMenu(), e.Location);
            }
        }

        protected override void OnMouseWheel(MouseEventArgs e)
        {
            base.OnMouseWheel(e);
            if (Info.Collapsed || items.Count == 0) return;
            int cols, cw, ch;
            Metrics(ContentRect(), out cols, out cw, out ch);
            scrollY -= e.Delta * ch / 240;
            ClampScroll();
            hoverItem = HitItem(PointToClient(Cursor.Position));
            Render();
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.KeyCode == Keys.Delete) DeleteSelected();
            else if (e.KeyCode == Keys.Enter) OpenSelected();
            else if (e.KeyCode == Keys.F5) RefreshItems();
            else if (e.KeyCode == Keys.F2) RenameSelected();
            else if (e.Control && e.KeyCode == Keys.A)
            {
                foreach (ZoneItem it in items) selected.Add(it.Path);
                Render();
            }
        }

        void ClickButton(int k)
        {
            if (k == 0) { Rectangle r = ButtonRect(0); ShowMenu(ZoneMenu(), new Point(r.Left, r.Bottom + Ui.S(2))); }
            else if (k == 1) OpenFolder();
            else ToggleCollapse();
        }

        void ToggleCollapse()
        {
            if (Info.Collapsed)
            {
                Info.Collapsed = false;
                Height = Math.Max(Info.H, headerH * 2 + Ui.S(60));
            }
            else
            {
                SyncInfo();
                Info.Collapsed = true;
                Height = headerH;
            }
            hoverBtn = -1;
            Render();
            app.Save();
        }

        public void OnLayoutChanged()
        {
            ClampScroll();
            Render();
        }

        // ------------------------------------------------------------ menus
        void ShowMenu(ContextMenuStrip m, Point clientPt)
        {
            menuOpen = true;
            Kick();
            m.Closed += delegate
            {
                menuOpen = false;
                if (!Bounds.Contains(Cursor.Position)) OnMouseLeft();
                Kick();
            };
            m.Show(this, clientPt);
        }

        ContextMenuStrip ZoneMenu()
        {
            ContextMenuStrip m = Menus.Create();
            Menus.Add(m, "New zone...", delegate { app.NewZone(); });
            Menus.Add(m, "New zone from folder...", delegate { app.NewZoneFromFolder(); });
            Menus.Sep(m);
            Menus.Add(m, "Rename zone...", delegate { RenameZone(); });
            Menus.Add(m, "Change folder...", delegate { ChangeFolder(); });
            Menus.Add(m, "Open folder in Explorer", delegate { OpenFolder(); });
            Menus.Add(m, Info.Collapsed ? "Expand" : "Collapse", delegate { ToggleCollapse(); });
            Menus.Add(m, "Refresh", delegate { RefreshItems(); });
            Menus.Sep(m);
            Menus.Check(m, "Auto-hide title bar", AppSettings.AutoHideHeader, delegate { app.SetAutoHide(!AppSettings.AutoHideHeader); });
            Menus.Check(m, "Lock zones", AppSettings.Locked, delegate { app.SetLocked(!AppSettings.Locked); });
            Menus.Add(m, "Appearance...", delegate { app.ShowAppearance(); });
            Menus.Sep(m);
            Menus.Add(m, "Delete zone...", delegate { app.DeleteZone(this); });
            return m;
        }

        ContextMenuStrip ItemMenu()
        {
            ContextMenuStrip m = Menus.Create();
            Menus.Add(m, "Open", delegate { OpenSelected(); });
            Menus.Add(m, "Show in Explorer", delegate { ShowInExplorer(); });
            Menus.Add(m, "Rename", delegate { RenameSelected(); });
            Menus.Sep(m);
            Menus.Add(m, "Delete (Recycle Bin)", delegate { DeleteSelected(); });
            return m;
        }

        // ------------------------------------------------------------ actions
        void RenameZone()
        {
            string name = Ui.Prompt("Rename zone", "Zone name:", Info.Name);
            if (string.IsNullOrEmpty(name)) return;
            Info.Name = name;
            Text = name;
            Render();
            app.Save();
        }

        void ChangeFolder()
        {
            string f = FolderPicker.Pick("Choose the folder this zone shows",
                                         Directory.Exists(Info.Folder) ? Info.Folder : null);
            if (f == null || FileOps.SamePath(f, Info.Folder)) return;

            string old = Info.Folder;
            if (Config.IsManaged(old) && Directory.Exists(old) && Directory.GetFileSystemEntries(old).Length > 0)
            {
                DialogResult r = MessageBox.Show(
                    "Move the items currently in this zone into the new folder?\n\n" + old + "\n  ->  " + f,
                    "DeskZones", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
                if (r == DialogResult.Cancel) return;
                if (r == DialogResult.Yes)
                {
                    StopWatching();
                    StringBuilder errors = new StringBuilder();
                    foreach (string p in Directory.GetFileSystemEntries(old)) Import(p, f, false, errors);
                    if (errors.Length > 0) Ui.Error("Some items could not be moved:\n" + errors);
                }
            }
            if (Config.IsManaged(old))
                try { if (Directory.Exists(old) && Directory.GetFileSystemEntries(old).Length == 0) Directory.Delete(old); } catch { }

            Info.Folder = f;
            ClearIconCache();
            selected.Clear();
            scrollY = 0;
            RefreshItems();
            StartWatching();
            app.Save();
        }

        void OpenFolder()
        {
            try
            {
                if (!Directory.Exists(Info.Folder)) { Ui.Error("Folder not found:\n" + Info.Folder); return; }
                Process.Start("explorer.exe", "\"" + Info.Folder + "\"");
            }
            catch (Exception ex) { Ui.Error(ex.Message); }
        }

        List<ZoneItem> SelectedItems()
        {
            List<ZoneItem> list = new List<ZoneItem>();
            foreach (ZoneItem it in items) if (selected.Contains(it.Path)) list.Add(it);
            return list;
        }

        void OpenSelected()
        {
            foreach (ZoneItem it in SelectedItems())
            {
                DesktopLayer.AllowForeground();
                try { Process.Start(it.Path); }
                catch (Exception ex) { Ui.Error("Cannot open " + it.Name + ":\n" + ex.Message); }
            }
        }

        void ShowInExplorer()
        {
            List<ZoneItem> sel = SelectedItems();
            if (sel.Count != 1) { OpenFolder(); return; }
            try { Process.Start("explorer.exe", "/select,\"" + sel[0].Path + "\""); }
            catch (Exception ex) { Ui.Error(ex.Message); }
        }

        void DeleteSelected()
        {
            foreach (ZoneItem it in SelectedItems())
            {
                try { FileOps.Recycle(it.Path); }
                catch (OperationCanceledException) { break; }
                catch (Exception ex) { Ui.Error("Cannot delete " + it.Name + ":\n" + ex.Message); }
            }
            RefreshItems();
        }

        void RenameSelected()
        {
            List<ZoneItem> sel = SelectedItems();
            if (sel.Count != 1) return;
            int i = items.IndexOf(sel[0]);
            Rectangle cr = ContentRect();
            int cols, cw, ch;
            Metrics(cr, out cols, out cw, out ch);

            // scroll the item into view first
            Rectangle rc = ItemRect(i, cr, cols, cw, ch);
            if (rc.Top < cr.Top) scrollY -= cr.Top - rc.Top;
            else if (rc.Bottom > cr.Bottom) scrollY += rc.Bottom - cr.Bottom;
            ClampScroll();
            Render();
            rc = ItemRect(i, cr, cols, cw, ch);

            int ic = Ui.S(AppSettings.IconSize);
            Rectangle tr = new Rectangle(rc.X + Ui.S(2), rc.Y + Ui.S(9) + ic + Ui.S(2), rc.Width - Ui.S(4), 1);
            ZoneItem it = sel[0];
            int selLen = it.Name.Length;
            if (!it.IsDir && !FileOps.HidesExtension(it.Path) && it.Name.LastIndexOf('.') > 0)
                selLen = it.Name.LastIndexOf('.');
            new InlineEditor(it.Name, selLen, RectangleToScreen(tr), itemFont,
                             delegate(string t) { CommitRename(it, t); }).Show();
        }

        void CommitRename(ZoneItem it, string text)
        {
            text = (text ?? "").Trim();
            string src = it.Path;
            if (text.Length == 0 || text == it.Name) return;
            string newName = text + (!it.IsDir && FileOps.HidesExtension(src) ? Path.GetExtension(src) : "");
            if (newName.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) { Ui.Error("Invalid name."); return; }
            try
            {
                if (it.IsDir) VB.FileSystem.RenameDirectory(src, newName);
                else VB.FileSystem.RenameFile(src, newName);
                selected.Clear();
                selected.Add(Path.Combine(Path.GetDirectoryName(src), newName));
            }
            catch (Exception ex) { Ui.Error("Rename failed:\n" + ex.Message); }
            RefreshItems();
        }

        // ------------------------------------------------------------ drag & drop
        void StartItemDrag()
        {
            List<ZoneItem> sel = SelectedItems();
            if (sel.Count == 0) return;
            string[] paths = new string[sel.Count];
            for (int i = 0; i < sel.Count; i++) paths[i] = sel[i].Path;
            dragSource = paths;
            try { DoDragDrop(new DataObject(DataFormats.FileDrop, paths), DragDropEffects.Move | DragDropEffects.Copy | DragDropEffects.Link); }
            finally { dragSource = null; }
        }

        bool IsDragSource(string path)
        {
            if (dragSource == null) return false;
            foreach (string s in dragSource) if (FileOps.SamePath(s, path)) return true;
            return false;
        }

        protected override void OnDragEnter(DragEventArgs e)
        {
            base.OnDragEnter(e);
            dropActive = true;
            Kick();
            UpdateDrop(e);
        }

        protected override void OnDragOver(DragEventArgs e)
        {
            base.OnDragOver(e);
            UpdateDrop(e);
        }

        protected override void OnDragLeave(EventArgs e)
        {
            base.OnDragLeave(e);
            dropActive = false;
            dropItem = -1;
            Kick();
            Render();
        }

        void UpdateDrop(DragEventArgs e)
        {
            if (!e.Data.GetDataPresent(DataFormats.FileDrop) || folderMissing) { e.Effect = DragDropEffects.None; return; }
            bool ctrl = (e.KeyState & 8) != 0;
            bool canMove = (e.AllowedEffect & DragDropEffects.Move) != 0;
            bool canCopy = (e.AllowedEffect & DragDropEffects.Copy) != 0;
            if ((ctrl || !canMove) && canCopy) e.Effect = DragDropEffects.Copy;
            else if (canMove) e.Effect = DragDropEffects.Move;
            else e.Effect = DragDropEffects.None;

            int i = HitItem(PointToClient(new Point(e.X, e.Y)));
            int di = (i >= 0 && items[i].IsDir && !IsDragSource(items[i].Path)) ? i : -1;
            if (di != dropItem) { dropItem = di; Render(); }
        }

        protected override void OnDragDrop(DragEventArgs e)
        {
            base.OnDragDrop(e);
            string target = dropItem >= 0 && dropItem < items.Count ? items[dropItem].Path : Info.Folder;
            dropActive = false;
            dropItem = -1;
            string[] paths = e.Data.GetData(DataFormats.FileDrop) as string[];
            if (paths != null)
            {
                bool copy = e.Effect == DragDropEffects.Copy;
                StringBuilder errors = new StringBuilder();
                foreach (string p in paths) Import(p, target, copy, errors);
                if (errors.Length > 0)
                {
                    string msg = errors.ToString();
                    // Don't block the drag source (Explorer) with a modal dialog.
                    BeginInvoke(new Action(delegate { Ui.Error(msg); }));
                }
            }
            Kick();
            RefreshItems();
        }

        static void Import(string src, string targetFolder, bool copy, StringBuilder errors)
        {
            try
            {
                string trimmed = src.TrimEnd('\\');
                string name = Path.GetFileName(trimmed);
                string parent = Path.GetDirectoryName(trimmed);
                if (string.IsNullOrEmpty(name) || parent == null) return;     // drive root
                if (FileOps.SamePath(parent, targetFolder)) return;           // already there
                if (FileOps.IsInside(targetFolder, trimmed)) return;          // into itself
                Directory.CreateDirectory(targetFolder);
                bool isDir = Directory.Exists(trimmed);
                string dst = FileOps.Unique(Path.Combine(targetFolder, name), isDir);
                if (copy) FileOps.Copy(trimmed, dst); else FileOps.Move(trimmed, dst);
            }
            catch (Exception ex)
            {
                errors.Append(Path.GetFileName(src.TrimEnd('\\'))).Append(": ").Append(ex.Message).Append("\n");
            }
        }

        // ------------------------------------------------------------ contents
        public void RefreshItems()
        {
            if (IsDisposed) return;
            folderMissing = false;
            if (!Directory.Exists(Info.Folder))
            {
                if (Config.IsManaged(Info.Folder))
                {
                    try { Directory.CreateDirectory(Info.Folder); } catch { folderMissing = true; }
                }
                else folderMissing = true;
            }

            items.Clear();
            HashSet<string> seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (!folderMissing)
            {
                List<string> entries = new List<string>();
                try
                {
                    string[] dirs = Directory.GetDirectories(Info.Folder);
                    string[] files = Directory.GetFiles(Info.Folder);
                    Array.Sort(dirs, StringComparer.CurrentCultureIgnoreCase);
                    Array.Sort(files, StringComparer.CurrentCultureIgnoreCase);
                    entries.AddRange(dirs);
                    entries.AddRange(files);
                }
                catch (Exception ex) { Debug.WriteLine(ex); }

                foreach (string p in entries)
                {
                    FileAttributes a;
                    try { a = File.GetAttributes(p); } catch { continue; }
                    if ((a & (FileAttributes.Hidden | FileAttributes.System)) != 0) continue; // desktop.ini etc.
                    bool isDir = (a & FileAttributes.Directory) != 0;
                    ZoneItem it = new ZoneItem();
                    it.Path = p;
                    it.IsDir = isDir;
                    it.Name = (!isDir && FileOps.HidesExtension(p)) ? Path.GetFileNameWithoutExtension(p) : Path.GetFileName(p);
                    it.Icon = GetIcon(p, isDir);
                    items.Add(it);
                    seen.Add(p);
                }
            }

            // drop stale cache entries and selections
            List<string> stale = new List<string>();
            foreach (string k in iconCache.Keys) if (!seen.Contains(k)) stale.Add(k);
            foreach (string k in stale)
            {
                if (iconCache[k].Bmp != null) iconCache[k].Bmp.Dispose();
                iconCache.Remove(k);
            }
            selected.RemoveWhere(delegate(string s) { return !seen.Contains(s); });
            if (hoverItem >= items.Count) hoverItem = -1;
            if (anchor >= items.Count) anchor = -1;

            ClampScroll();
            Render();
        }

        Bitmap GetIcon(string p, bool isDir)
        {
            DateTime stamp;
            try { stamp = isDir ? Directory.GetLastWriteTimeUtc(p) : File.GetLastWriteTimeUtc(p); }
            catch { stamp = DateTime.MinValue; }
            CachedIcon c;
            if (iconCache.TryGetValue(p, out c) && c.Stamp == stamp) return c.Bmp;
            if (c != null && c.Bmp != null) c.Bmp.Dispose();
            Bitmap b = Native.GetShellImage(p, Ui.S(AppSettings.IconSize)) ?? Native.GetIconBitmap(p);
            CachedIcon n = new CachedIcon();
            n.Stamp = stamp;
            n.Bmp = b;
            iconCache[p] = n;
            return b;
        }

        public void ReloadIcons()
        {
            ClearIconCache();
            RefreshItems();
        }

        void ClearIconCache()
        {
            foreach (CachedIcon c in iconCache.Values) if (c.Bmp != null) c.Bmp.Dispose();
            iconCache.Clear();
            foreach (ZoneItem it in items) it.Icon = null;
        }

        void StartWatching()
        {
            StopWatching();
            if (!Directory.Exists(Info.Folder)) return;
            try
            {
                watcher = new FileSystemWatcher(Info.Folder);
                watcher.IncludeSubdirectories = false;
                watcher.NotifyFilter = NotifyFilters.FileName | NotifyFilters.DirectoryName;
                watcher.SynchronizingObject = this;
                watcher.Created += OnFsChanged;
                watcher.Deleted += OnFsChanged;
                watcher.Renamed += delegate { OnFsChanged(null, null); };
                watcher.EnableRaisingEvents = true;
            }
            catch (Exception ex) { Debug.WriteLine(ex); }
        }

        public void StopWatching()
        {
            if (watcher == null) return;
            watcher.EnableRaisingEvents = false;
            watcher.Dispose();
            watcher = null;
        }

        void OnFsChanged(object s, FileSystemEventArgs e)
        {
            debounce.Stop();
            debounce.Start();
        }
    }

    // ================================================================== App (tray + zone management)
    class ZoneApp : ApplicationContext
    {
        readonly List<ZoneForm> zones = new List<ZoneForm>();
        readonly NotifyIcon tray;
        AppearanceForm appearance;
        UpdateForm updateForm;
        ReleaseInfo pendingRelease;
        readonly Control invoker = new Control();
        readonly System.Windows.Forms.Timer updateTimer = new System.Windows.Forms.Timer();
        bool checking;
        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        const string RunName = "DeskZones";

        public ZoneApp()
        {
            using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) Ui.Scale = g.DpiX / 96f;

            bool firstRun = !File.Exists(Config.FilePath);
            List<ZoneInfo> infos = Config.Load();
            if (infos.Count == 0)
            {
                ZoneInfo z = new ZoneInfo();
                z.Name = "Zone 1";
                z.Folder = Path.Combine(Config.ZonesRoot, "Zone 1");
                z.X = Ui.S(40); z.Y = Ui.S(40); z.W = Ui.S(320); z.H = Ui.S(260);
                infos.Add(z);
            }
            foreach (ZoneInfo i in infos) AddZone(i);
            Save();
            invoker.CreateControl();
            DesktopLayer.Start(delegate { return (IList<ZoneForm>)zones; }, ReloadZones);
            FixAutoStartPath();

            tray = new NotifyIcon();
            tray.Icon = Gfx.MakeAppIcon();
            tray.Text = "DeskZones";
            tray.ContextMenuStrip = BuildTrayMenu();
            tray.DoubleClick += delegate { ShowAppearance(); };
            tray.BalloonTipClicked += delegate { if (pendingRelease != null) ShowUpdate(pendingRelease); };
            tray.Visible = true;

            // automatic update check: shortly after start, then every few hours (at most once a day)
            updateTimer.Interval = 15000;
            updateTimer.Tick += delegate
            {
                updateTimer.Interval = 3 * 3600 * 1000;
                if (AppSettings.AutoUpdate && DateTime.UtcNow.Ticks - AppSettings.LastUpdateCheck > TimeSpan.FromHours(20).Ticks)
                    CheckForUpdates(false);
            };
            updateTimer.Start();
            Updater.CleanDownloads();

            if (firstRun)
                tray.ShowBalloonTip(6000, "DeskZones",
                    "Drag files onto a zone to move them in (Ctrl = copy). Hover a zone to show its title bar.",
                    ToolTipIcon.Info);
        }

        ContextMenuStrip BuildTrayMenu()
        {
            ContextMenuStrip m = Menus.Create();
            ToolStripMenuItem about = Menus.Add(m, "DeskZones " + AppInfo.Version, delegate { });
            about.Enabled = false;
            Menus.Sep(m);
            Menus.Add(m, "New zone...", delegate { NewZone(); });
            Menus.Add(m, "New zone from folder...", delegate { NewZoneFromFolder(); });
            Menus.Add(m, "Appearance...", delegate { ShowAppearance(); });
            Menus.Sep(m);
            ToolStripMenuItem autoHide = Menus.Add(m, "Auto-hide title bar", delegate { SetAutoHide(!AppSettings.AutoHideHeader); });
            ToolStripMenuItem lockItem = Menus.Add(m, "Lock zones", delegate { SetLocked(!AppSettings.Locked); });
            Menus.Add(m, "Reload zones", delegate { ReloadZones(); });
            Menus.Add(m, "Open zones folder", delegate
            {
                Directory.CreateDirectory(Config.ZonesRoot);
                Process.Start("explorer.exe", "\"" + Config.ZonesRoot + "\"");
            });
            Menus.Sep(m);
            ToolStripMenuItem autoStart = Menus.Add(m, "Start with Windows", delegate { SetAutoStart(!IsAutoStart()); });
            Menus.Sep(m);
            Menus.Add(m, "Check for updates...", delegate { CheckForUpdates(true); });
            ToolStripMenuItem autoUpd = Menus.Add(m, "Check for updates automatically", delegate { AppSettings.AutoUpdate = !AppSettings.AutoUpdate; Save(); });
            Menus.Sep(m);
            Menus.Add(m, "Exit", delegate { Exit(); });
            m.Opening += delegate
            {
                autoHide.Checked = AppSettings.AutoHideHeader;
                lockItem.Checked = AppSettings.Locked;
                autoStart.Checked = IsAutoStart();
                autoUpd.Checked = AppSettings.AutoUpdate;
            };
            return m;
        }

        void AddZone(ZoneInfo info)
        {
            ZoneForm f = new ZoneForm(info, this);
            zones.Add(f);
            f.Show();
        }

        public void NewZone()
        {
            string name = Ui.Prompt("New zone", "Zone name:", "Zone " + (zones.Count + 1));
            if (string.IsNullOrEmpty(name)) return;
            string folder = FileOps.Unique(Path.Combine(Config.ZonesRoot, FileOps.SafeName(name)), true);
            try { Directory.CreateDirectory(folder); }
            catch (Exception ex) { Ui.Error(ex.Message); return; }
            CreateZone(name, folder);
        }

        public void NewZoneFromFolder()
        {
            string folder = FolderPicker.Pick("Choose a folder to show as a zone", null);
            if (folder == null) return;
            string name = Path.GetFileName(folder.TrimEnd('\\'));
            if (string.IsNullOrEmpty(name)) name = folder;
            CreateZone(name, folder);
        }

        void CreateZone(string name, string folder)
        {
            ZoneInfo info = new ZoneInfo();
            info.Name = name;
            info.Folder = folder;
            info.W = Ui.S(320);
            info.H = Ui.S(260);
            Point c = Cursor.Position;
            Rectangle wa = Screen.FromPoint(c).WorkingArea;
            info.X = Math.Max(wa.Left, Math.Min(c.X - info.W / 2, wa.Right - info.W));
            info.Y = Math.Max(wa.Top, Math.Min(c.Y - Ui.S(20), wa.Bottom - info.H));
            AddZone(info);
            Save();
        }

        public void DeleteZone(ZoneForm z)
        {
            string folder = z.Info.Folder;
            bool managed = Config.IsManaged(folder);
            DialogResult r;
            if (managed)
            {
                r = MessageBox.Show(
                    "Delete zone \"" + z.Info.Name + "\"?\n\n" +
                    "Yes: move its items back to the Desktop, then delete the zone.\n" +
                    "No: delete the zone but keep its items in\n    " + folder + "\n" +
                    "Cancel: do nothing.",
                    "DeskZones", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question, MessageBoxDefaultButton.Button3);
            }
            else
            {
                r = MessageBox.Show(
                    "Remove zone \"" + z.Info.Name + "\"?\n\nThe folder it shows will not be touched:\n    " + folder,
                    "DeskZones", MessageBoxButtons.OKCancel, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
                if (r == DialogResult.OK) r = DialogResult.No;
            }
            if (r == DialogResult.Cancel) return;

            z.StopWatching();
            if (managed && r == DialogResult.Yes && Directory.Exists(folder))
            {
                string desk = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                StringBuilder errors = new StringBuilder();
                foreach (string p in Directory.GetFileSystemEntries(folder))
                {
                    try
                    {
                        bool isDir = Directory.Exists(p);
                        FileOps.Move(p, FileOps.Unique(Path.Combine(desk, Path.GetFileName(p)), isDir));
                    }
                    catch (Exception ex) { errors.Append(Path.GetFileName(p)).Append(": ").Append(ex.Message).Append("\n"); }
                }
                try { if (Directory.GetFileSystemEntries(folder).Length == 0) Directory.Delete(folder); }
                catch { }
                if (errors.Length > 0) Ui.Error("Some items could not be moved:\n" + errors);
            }
            zones.Remove(z);
            z.AllowClose = true;
            z.Close();
            Save();
        }

        public void SetLocked(bool v) { AppSettings.Locked = v; Save(); }

        public void SetAutoHide(bool v)
        {
            AppSettings.AutoHideHeader = v;
            foreach (ZoneForm z in zones) z.OnLayoutChanged();
            Save();
        }

        public void ApplyAppearance(bool iconsChanged)
        {
            foreach (ZoneForm z in zones)
            {
                if (iconsChanged) z.ReloadIcons();
                else z.OnLayoutChanged();
            }
        }

        public void ShowAppearance()
        {
            if (appearance == null || appearance.IsDisposed)
            {
                appearance = new AppearanceForm(this);
                appearance.FormClosed += delegate { Save(); };
                appearance.Show();
            }
            else appearance.Activate();
        }

        // Recovery path, e.g. after explorer.exe restarts.
        public void ReloadZones()
        {
            Save();
            List<ZoneInfo> infos = new List<ZoneInfo>();
            foreach (ZoneForm f in zones) { infos.Add(f.Info); f.AllowClose = true; f.Close(); }
            zones.Clear();
            foreach (ZoneInfo i in infos) AddZone(i);
        }

        public void Save()
        {
            List<ZoneInfo> infos = new List<ZoneInfo>();
            foreach (ZoneForm f in zones) { f.SyncInfo(); infos.Add(f.Info); }
            try { Config.Save(infos); }
            catch (Exception ex) { Debug.WriteLine(ex); }
        }

        static bool IsAutoStart()
        {
            using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey))
                return k != null && k.GetValue(RunName) != null;
        }

        // An older portable copy may have registered itself; point "Start with Windows" at this copy.
        static void FixAutoStartPath()
        {
            try
            {
                using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey, true))
                {
                    if (k == null) return;
                    string v = k.GetValue(RunName) as string;
                    string want = "\"" + Application.ExecutablePath + "\"";
                    if (v != null && !string.Equals(v, want, StringComparison.OrdinalIgnoreCase) && Updater.IsInstalled)
                        k.SetValue(RunName, want);
                }
            }
            catch { }
        }

        // ------------------------------------------------------------ updates
        public void CheckForUpdates(bool manual)
        {
            if (checking) return;
            checking = true;
            ThreadPool.QueueUserWorkItem(delegate
            {
                ReleaseInfo r = null; string err = null;
                try { r = Updater.Latest(); }
                catch (Exception ex) { err = ex.Message; }
                try
                {
                    invoker.BeginInvoke((Action)delegate
                    {
                        checking = false;
                        AppSettings.LastUpdateCheck = DateTime.UtcNow.Ticks;
                        Save();
                        if (err != null)
                        {
                            if (manual) MessageBox.Show("Could not check for updates:\n" + err, "DeskZones", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                            return;
                        }
                        bool newer = r != null && Updater.Compare(r.Version, AppInfo.Version) > 0;
                        if (!newer)
                        {
                            if (manual) MessageBox.Show("DeskZones " + AppInfo.Version + " is the latest version.", "DeskZones", MessageBoxButtons.OK, MessageBoxIcon.Information);
                            return;
                        }
                        if (manual) { ShowUpdate(r); return; }
                        if (r.Version == AppSettings.SkipVersion) return;
                        pendingRelease = r;
                        tray.ShowBalloonTip(10000, "DeskZones " + r.Version + " is available", "Click here to see what's new and update.", ToolTipIcon.Info);
                    });
                }
                catch { checking = false; }
            });
        }

        void ShowUpdate(ReleaseInfo r)
        {
            if (updateForm != null && !updateForm.IsDisposed) { updateForm.Activate(); return; }
            updateForm = new UpdateForm(r, delegate { Exit(); });
            updateForm.FormClosed += delegate { Save(); };
            updateForm.Show();
        }

        static void SetAutoStart(bool on)
        {
            using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey))
            {
                if (on) k.SetValue(RunName, "\"" + Application.ExecutablePath + "\"");
                else k.DeleteValue(RunName, false);
            }
        }

        public void Exit()
        {
            DesktopLayer.Stop();
            updateTimer.Stop();
            Save();
            foreach (ZoneForm f in zones) { f.AllowClose = true; f.Close(); }
            if (appearance != null && !appearance.IsDisposed) appearance.Close();
            tray.Visible = false;
            tray.Dispose();
            ExitThread();
        }
    }

    // ================================================================== Entry
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            // CI check: start normally, look for updates, write a report and quit after a few seconds.
            if (args.Length >= 2 && args[0] == "--smoke-test") { SmokeTest(args[1]); return; }

            bool created;
            using (Mutex m = new Mutex(true, "DeskZones_SingleInstance_Mutex", out created))
            {
                if (!created)
                {
                    MessageBox.Show("DeskZones is already running (see the tray icon).", "DeskZones");
                    return;
                }
                try { Native.SetProcessDPIAware(); } catch { }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new ZoneApp());
            }
        }

        static void SmokeTest(string report)
        {
            StringBuilder sb = new StringBuilder();
            sb.Append("version ").Append(AppInfo.Version).Append("\r\n");
            try
            {
                try { Native.SetProcessDPIAware(); } catch { }
                Application.EnableVisualStyles();
                ZoneApp app = new ZoneApp();
                System.Windows.Forms.Timer t = new System.Windows.Forms.Timer();
                t.Interval = 4000;
                t.Tick += delegate
                {
                    t.Stop();
                    try
                    {
                        ReleaseInfo r = Updater.Latest();
                        sb.Append("latest ").Append(r == null ? "none" : r.Version).Append("\r\n");
                    }
                    catch (Exception ex) { sb.Append("latest error ").Append(ex.Message).Append("\r\n"); }
                    sb.Append("installed ").Append(Updater.IsInstalled ? "yes" : "no").Append("\r\n");
                    sb.Append("ok\r\n");
                    app.Exit();
                };
                t.Start();
                Application.Run(app);
            }
            catch (Exception ex) { sb.Append("error ").Append(ex).Append("\r\n"); }
            File.WriteAllText(report, sb.ToString());
        }
    }
}
