// Embedded 墨阅 reader: EPUB / MOBI / AZW3 / FB2 / CBZ / PPTX / ODT, plus a reading mode for TXT and Markdown.
// The reader page is built from Claude_space_0/reader/src (build/reader.js) and runs in an iframe on its own
// origin (app://reader): it keeps its own shelf, progress, bookmarks and notes, and can sync them through the
// same private GitHub repo as the web version. The two sides talk with postMessage only.
import { h, basename, extname } from './util.js';

export const READER_ORIGIN = 'app://reader';
export const EBOOK_EXTS = ['epub', 'mobi', 'azw', 'azw3', 'prc', 'kf8', 'fb2', 'cbz', 'pptx', 'ppsx', 'odt'];
export const READABLE_TEXT = ['txt', 'text', 'md', 'markdown', 'mdown', 'rtf', 'nfo'];

const FMT_LABEL = { epub: 'EPUB', mobi: 'MOBI / AZW3', fb2: 'FB2', cbz: '漫画 CBZ', pptx: '演示文稿', odt: 'ODT 文档', txt: '文本', md: 'Markdown', pdf: 'PDF', docx: 'Word', html: '网页', code: '代码', sheet: '表格', image: '图片' };

export class ReaderView {
  // src: { path } a file on disk · { text, name, path } the editor's current text · { id } a book on the shelf · null the shelf
  constructor(tab, ctx, src = null) {
    this.tab = tab; this.ctx = ctx; this.cur = src; this.info = null;
    this.el = h('div', { class: 'view reader-view' });
    this.onMessage = (e) => this.message(e);
  }
  async load() {
    const dark = this.ctx.isDark ? this.ctx.isDark() : false;
    this.frame = h('iframe', {
      class: 'reader-frame', src: `${READER_ORIGIN}/index.html${dark ? '?dark=1' : ''}`,
      allow: 'local-fonts; fullscreen; clipboard-read; clipboard-write; autoplay',
    });
    window.addEventListener('message', this.onMessage);
    this.el.append(this.frame);
  }
  post(msg, transfer) { try { this.frame.contentWindow.postMessage(Object.assign({ yue: 1 }, msg), READER_ORIGIN, transfer || []); } catch (e) { console.warn(e); } }
  // (re)send what this tab should show — also after the iframe reloads (moving the tab to the other side re-creates it)
  async send() {
    const s = this.cur;
    if (!s) return;
    if (s.id && !s.path && s.text == null) return this.post({ type: 'openId', id: s.id });
    let bytes;
    if (s.text != null) bytes = new TextEncoder().encode(s.text).buffer;
    else {
      const { data } = await this.ctx.api.readBinary(s.path);
      bytes = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    }
    this.post({ type: 'open', name: s.name || basename(s.path), path: s.path || null, bytes }, [bytes]);
  }
  message(e) {
    if (!this.frame || e.source !== this.frame.contentWindow || e.origin !== READER_ORIGIN) return;
    const m = e.data; if (!m || !m.yue) return;
    if (m.type === 'ready') this.send().catch(err => this.ctx.toast('打开失败：' + (err.message || err), 'error', 5000));
    else if (m.type === 'doc') {
      this.info = m;
      if (m.title) {
        // remember what is showing, so a reload of the iframe comes back to the same book
        const same = this.cur && this.cur.path && m.path === this.cur.path;
        if (!same) this.cur = m.id ? { id: m.id } : null;
        this.tab.title = m.title;
        // an e-book opened from disk keeps its path (session restore, "already open" checks); the reading mode
        // of an editor's text file does not, so the file still opens in the editor
        this.tab.path = same && this.cur.text == null ? m.path : null;
      } else { this.cur = null; this.tab.title = '书架'; this.tab.path = null; }
      this.tab.readerFmt = m.fmt;
      this.ctx.refreshTabs && this.ctx.refreshTabs();
    } else if (m.type === 'external' && /^(https?:|mailto:)/i.test(m.url || '')) this.ctx.api.openExternal(m.url);
    else if (m.type === 'edit' && m.path) this.ctx.openPath(m.path, { asText: true });
    else if (m.type === 'focus') this.ctx.focusTab && this.ctx.focusTab(this.tab);
    else if (m.type === 'key') {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: m.key, code: m.code, ctrlKey: m.ctrl, metaKey: m.meta, shiftKey: m.shift, altKey: m.alt, bubbles: true, cancelable: true }));
    }
  }
  showShelf() { this.post({ type: 'shelf' }); }
  find() { this.frame.focus(); this.post({ type: 'find' }); }
  onShow() { /* the iframe keeps its own state */ }
  dispose() { window.removeEventListener('message', this.onMessage); if (this.frame) this.frame.src = 'about:blank'; }
  status() {
    const f = this.info && this.info.fmt;
    return [{ text: this.cur || (this.info && this.info.title) ? '阅读模式' + (f ? ' · ' + (FMT_LABEL[f] || f.toUpperCase()) : '') : '书架' }];
  }
}

export const isEbookPath = (p) => EBOOK_EXTS.includes(extname(p));
export const canReadText = (tab) => !!tab && tab.kind === 'text' && READABLE_TEXT.includes(extname(tab.path || tab.title || ''));
