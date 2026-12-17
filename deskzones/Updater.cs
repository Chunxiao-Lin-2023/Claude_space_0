// Updater - in-app updates from GitHub Releases (same scheme as the 阅 editor).
//  • releases live in Chunxiao-Lin-2023/Claude_space_0 and are tagged  deskzones-v<version>
//  • assets:  DeskZones-Setup-<v>.exe (+ .sha256)   and   DeskZones-<v>-portable.zip
//  • installed copy  -> the installer runs silently in place:  Setup.exe /S /UPDATE /D=<folder>
//                       (it waits for DeskZones to exit, replaces the program and starts it again)
//  • portable copy   -> the installer is downloaded and opened normally, so it can be installed
// Checking needs no account: the REST API is used, with the public Atom feed as a fallback when
// the API is rate-limited.

using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("DeskZones")]
[assembly: AssemblyDescription("Desktop zones / fences for Windows")]
[assembly: AssemblyProduct("DeskZones")]
[assembly: AssemblyCopyright("Chunxiao Lin")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: AssemblyInformationalVersion("1.0.0")]

namespace DeskZones
{
    static class AppInfo
    {
        // Bump this (and AssemblyVersion above, and CHANGELOG.md) to publish a new release.
        public const string Version = "1.0.0";
        public const string Repo = "Chunxiao-Lin-2023/Claude_space_0";
        public const string TagPrefix = "deskzones-v";
    }

    class ReleaseInfo
    {
        public string Version, Tag, Title, Notes, Page;
        public string SetupUrl { get { return "https://github.com/" + AppInfo.Repo + "/releases/download/" + Uri.EscapeDataString(Tag) + "/" + SetupName; } }
        public string SetupName { get { return "DeskZones-Setup-" + Version + ".exe"; } }
    }

    static class Updater
    {
        static Updater()
        {
            // .NET Framework defaults to old TLS versions unless asked; GitHub needs TLS 1.2+.
            try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072 | (SecurityProtocolType)12288; }
            catch { try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; } catch { } }
        }

        public static string ExeDir { get { return Path.GetDirectoryName(Application.ExecutablePath); } }

        // Installed by the setup program (it leaves its uninstaller next to the exe)?
        public static bool IsInstalled { get { return File.Exists(Path.Combine(ExeDir, "Uninstall DeskZones.exe")); } }

        public static int Compare(string a, string b)
        {
            string[] pa = (a ?? "0").Split('.', '-'), pb = (b ?? "0").Split('.', '-');
            for (int i = 0; i < Math.Max(pa.Length, pb.Length); i++)
            {
                int x, y;
                bool nx = int.TryParse(i < pa.Length ? pa[i] : "0", out x), ny = int.TryParse(i < pb.Length ? pb[i] : "0", out y);
                if (nx && ny) { if (x != y) return x.CompareTo(y); }
                else
                {
                    int c = string.CompareOrdinal(i < pa.Length ? pa[i] : "", i < pb.Length ? pb[i] : "");
                    if (c != 0) return c;
                }
            }
            return 0;
        }

        static WebClient Client()
        {
            WebClient wc = new WebClient();
            wc.Encoding = Encoding.UTF8;
            wc.Headers[HttpRequestHeader.UserAgent] = "DeskZones/" + AppInfo.Version;
            return wc;
        }

        // Newest release (or null when there is none). Throws on network errors.
        public static ReleaseInfo Latest()
        {
            List<ReleaseInfo> rels;
            try { rels = FromApi(); }
            catch (WebException ex)
            {
                HttpWebResponse r = ex.Response as HttpWebResponse;
                if (r == null || ((int)r.StatusCode != 403 && (int)r.StatusCode != 429)) throw;
                rels = FromAtom();
            }
            ReleaseInfo best = null;
            foreach (ReleaseInfo r in rels) if (best == null || Compare(r.Version, best.Version) > 0) best = r;
            return best;
        }

        static List<ReleaseInfo> FromApi()
        {
            List<ReleaseInfo> list = new List<ReleaseInfo>();
            string json;
            using (WebClient wc = Client())
            {
                wc.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
                json = wc.DownloadString("https://api.github.com/repos/" + AppInfo.Repo + "/releases?per_page=60");
            }
            JavaScriptSerializer js = new JavaScriptSerializer();
            js.MaxJsonLength = int.MaxValue;
            object[] arr = js.DeserializeObject(json) as object[];
            if (arr == null) return list;
            foreach (object o in arr)
            {
                Dictionary<string, object> d = o as Dictionary<string, object>;
                if (d == null) continue;
                string tag = d.ContainsKey("tag_name") ? d["tag_name"] as string : null;
                if (tag == null || !tag.StartsWith(AppInfo.TagPrefix)) continue;
                if (d.ContainsKey("draft") && true.Equals(d["draft"])) continue;
                if (d.ContainsKey("prerelease") && true.Equals(d["prerelease"])) continue;
                ReleaseInfo r = new ReleaseInfo();
                r.Tag = tag;
                r.Version = tag.Substring(AppInfo.TagPrefix.Length);
                r.Title = d.ContainsKey("name") ? (d["name"] as string ?? tag) : tag;
                r.Notes = d.ContainsKey("body") ? (d["body"] as string ?? "") : "";
                r.Page = d.ContainsKey("html_url") ? d["html_url"] as string : null;
                // only releases that actually carry the installer
                bool hasSetup = false;
                object[] assets = d.ContainsKey("assets") ? d["assets"] as object[] : null;
                if (assets != null)
                    foreach (object a in assets)
                    {
                        Dictionary<string, object> ad = a as Dictionary<string, object>;
                        if (ad != null && ad.ContainsKey("name") && (ad["name"] as string) == r.SetupName) hasSetup = true;
                    }
                if (hasSetup) list.Add(r);
            }
            return list;
        }

        static List<ReleaseInfo> FromAtom()
        {
            List<ReleaseInfo> list = new List<ReleaseInfo>();
            string xml;
            using (WebClient wc = Client()) xml = wc.DownloadString("https://github.com/" + AppInfo.Repo + "/releases.atom");
            foreach (Match m in Regex.Matches(xml, "<entry>([\\s\\S]*?)</entry>"))
            {
                string e = m.Groups[1].Value;
                Match t = Regex.Match(e, "/releases/tag/([^\"<]+)");
                if (!t.Success) continue;
                string tag = Uri.UnescapeDataString(t.Groups[1].Value);
                if (!tag.StartsWith(AppInfo.TagPrefix)) continue;
                ReleaseInfo r = new ReleaseInfo();
                r.Tag = tag;
                r.Version = tag.Substring(AppInfo.TagPrefix.Length);
                Match ti = Regex.Match(e, "<title>([\\s\\S]*?)</title>");
                r.Title = ti.Success ? WebUtilityDecode(ti.Groups[1].Value) : tag;
                Match c = Regex.Match(e, "<content type=\"html\">([\\s\\S]*?)</content>");
                string body = c.Success ? WebUtilityDecode(c.Groups[1].Value) : "";
                body = Regex.Replace(body, "<li>", "- ");
                body = Regex.Replace(body, "</(p|li|h\\d)>", "\n");
                body = Regex.Replace(body, "<[^>]+>", "");
                r.Notes = WebUtilityDecode(body).Trim();
                r.Page = "https://github.com/" + AppInfo.Repo + "/releases/tag/" + Uri.EscapeDataString(tag);
                list.Add(r);
            }
            return list;
        }

        static string WebUtilityDecode(string s) { return WebUtility.HtmlDecode(s ?? ""); }

        public static string DownloadDir { get { return Path.Combine(Path.GetTempPath(), "DeskZones-update"); } }

        public static string ExpectedSha256(ReleaseInfo r)
        {
            try
            {
                using (WebClient wc = Client())
                {
                    string s = wc.DownloadString(r.SetupUrl + ".sha256").Trim();
                    Match m = Regex.Match(s, "[0-9a-fA-F]{64}");
                    return m.Success ? m.Value.ToLowerInvariant() : null;
                }
            }
            catch { return null; }
        }

        public static string FileSha256(string path)
        {
            using (SHA256 sha = SHA256.Create())
            using (FileStream fs = File.OpenRead(path))
            {
                StringBuilder sb = new StringBuilder();
                foreach (byte b in sha.ComputeHash(fs)) sb.Append(b.ToString("x2"));
                return sb.ToString();
            }
        }

        // Start the downloaded installer. Returns true when DeskZones should now exit.
        public static bool RunInstaller(string setup)
        {
            ProcessStartInfo psi = new ProcessStartInfo(setup);
            psi.UseShellExecute = true;
            if (IsInstalled)
            {
                // silent, in place; /D must be the last argument and is never quoted
                psi.Arguments = "/S /UPDATE /D=" + ExeDir;
            }
            DesktopLayer.AllowForeground();
            Process.Start(psi);
            return true;
        }

        public static void CleanDownloads()
        {
            try
            {
                if (!Directory.Exists(DownloadDir)) return;
                foreach (string f in Directory.GetFiles(DownloadDir))
                    if (File.GetLastWriteTimeUtc(f) < DateTime.UtcNow.AddHours(-1)) File.Delete(f);
            }
            catch { }
        }
    }

    // ------------------------------------------------------------------ update dialog
    class UpdateForm : Form
    {
        readonly ReleaseInfo rel;
        readonly Action exitApp;
        readonly Label status;
        readonly ProgressBar bar;
        readonly Button updateBtn, laterBtn, skipBtn;
        WebClient wc;

        public UpdateForm(ReleaseInfo r, Action exitApp)
        {
            rel = r;
            this.exitApp = exitApp;
            Text = "DeskZones update";
            Icon = Gfx.MakeAppIcon();
            Font = new Font("Microsoft YaHei UI", 9.5f);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false; MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ShowInTaskbar = true;
            TopMost = true;
            ClientSize = new Size(Ui.S(460), Ui.S(330));

            int L = Ui.S(16), W = Ui.S(428);
            Label head = new Label();
            head.Text = "DeskZones " + r.Version + " is available  (you have " + AppInfo.Version + ")";
            head.Font = new Font("Microsoft YaHei UI", 11f, FontStyle.Bold);
            head.SetBounds(L, Ui.S(14), W, Ui.S(26));
            Controls.Add(head);

            TextBox notes = new TextBox();
            notes.Multiline = true; notes.ReadOnly = true; notes.ScrollBars = ScrollBars.Vertical;
            notes.BackColor = SystemColors.Window;
            notes.Text = string.IsNullOrEmpty(r.Notes) ? r.Title : r.Notes.Replace("\r\n", "\n").Replace("\n", "\r\n");
            notes.SetBounds(L, Ui.S(46), W, Ui.S(176));
            Controls.Add(notes);

            status = new Label();
            status.Text = Updater.IsInstalled ? "The update installs in place and DeskZones restarts by itself. Your zones and files are kept."
                                              : "This copy is not installed. The installer will open so you can install DeskZones (your zones are kept).";
            status.SetBounds(L, Ui.S(228), W, Ui.S(36));
            Controls.Add(status);

            bar = new ProgressBar();
            bar.SetBounds(L, Ui.S(266), W, Ui.S(10));
            bar.Visible = false;
            Controls.Add(bar);

            updateBtn = new Button(); updateBtn.Text = Updater.IsInstalled ? "Update now" : "Download installer";
            updateBtn.SetBounds(L + W - Ui.S(150), Ui.S(286), Ui.S(150), Ui.S(32));
            updateBtn.Click += delegate { StartDownload(); };
            laterBtn = new Button(); laterBtn.Text = "Later";
            laterBtn.SetBounds(L + W - Ui.S(250), Ui.S(286), Ui.S(92), Ui.S(32));
            laterBtn.Click += delegate { Close(); };
            skipBtn = new Button(); skipBtn.Text = "Skip this version";
            skipBtn.SetBounds(L, Ui.S(286), Ui.S(140), Ui.S(32));
            skipBtn.Click += delegate { AppSettings.SkipVersion = rel.Version; Close(); };
            Controls.Add(updateBtn); Controls.Add(laterBtn); Controls.Add(skipBtn);
            AcceptButton = updateBtn;
            CancelButton = laterBtn;
        }

        void StartDownload()
        {
            updateBtn.Enabled = skipBtn.Enabled = false;
            bar.Visible = true;
            status.Text = "Downloading " + rel.SetupName + " ...";
            string file;
            try
            {
                Directory.CreateDirectory(Updater.DownloadDir);
                file = Path.Combine(Updater.DownloadDir, rel.SetupName);
                if (File.Exists(file)) File.Delete(file);
            }
            catch (Exception ex) { Fail(ex.Message); return; }

            wc = new WebClient();
            wc.Headers[HttpRequestHeader.UserAgent] = "DeskZones/" + AppInfo.Version;
            wc.DownloadProgressChanged += (s, e) =>
            {
                bar.Value = Math.Max(0, Math.Min(100, e.ProgressPercentage));
                status.Text = "Downloading ... " + (e.BytesReceived / 1024) + " KB" + (e.TotalBytesToReceive > 0 ? " / " + (e.TotalBytesToReceive / 1024) + " KB" : "");
            };
            wc.DownloadFileCompleted += (s, e) =>
            {
                if (IsDisposed) return;
                if (e.Cancelled) return;
                if (e.Error != null) { Fail(e.Error.Message); return; }
                status.Text = "Verifying ...";
                ThreadPool.QueueUserWorkItem(delegate
                {
                    string want = Updater.ExpectedSha256(rel), got = null, err = null;
                    try { got = Updater.FileSha256(file); } catch (Exception ex) { err = ex.Message; }
                    if (IsDisposed) return;
                    BeginInvoke((Action)delegate
                    {
                        if (err != null) { Fail(err); return; }
                        if (want != null && want != got) { Fail("The download is damaged (checksum mismatch). Please try again."); return; }
                        try
                        {
                            Updater.RunInstaller(file);
                            Close();
                            exitApp();
                        }
                        catch (Exception ex) { Fail("Could not start the installer: " + ex.Message); }
                    });
                });
            };
            try { wc.DownloadFileAsync(new Uri(rel.SetupUrl), file); }
            catch (Exception ex) { Fail(ex.Message); }
        }

        void Fail(string msg)
        {
            status.Text = "Update failed: " + msg;
            bar.Visible = false;
            updateBtn.Enabled = skipBtn.Enabled = true;
            updateBtn.Text = "Try again";
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (wc != null && wc.IsBusy) wc.CancelAsync();
            base.OnFormClosing(e);
        }
    }
}
