/* HubSync — cloud saves for the game hub, stored in the user's own private GitHub repo.
   Credentials are shared hub-wide: games read `hub.gh` first, then the 墨阅 (reader) token `moyue.gh`.
   All games and 墨阅 live on the same origin (chunxiao-lin-2023.github.io), so one token set up in 墨阅 or in any
   game works everywhere on that device. Saves go to  games/<game>/<name>.json  in that repo, next to 墨阅's
   library.json / books / state, which they never touch.
   API (all async unless noted):
     HubSync.available()            sync possible here (not in a claude.ai artifact, not file://)       — sync
     HubSync.on()                   available + credentials found                                          — sync
     HubSync.source()               'hub' | 'moyue' | null (where the credentials came from)               — sync
     HubSync.repo()                 'owner/name' or ''                                                     — sync
     HubSync.connect(repo, token)   check the repo is private + writable, store as hub.gh -> {ok, msg}
     HubSync.disconnect()           forget hub.gh (the 墨阅 copy stays with 墨阅)                          — sync
     HubSync.get(game, name)        -> data | null           (throws on network / auth errors)
     HubSync.put(game, name, data, {keepalive})              (read sha, write, retry on conflict)
     HubSync.del(game, name)
     HubSync.last / HubSync.err     last success time, last error text
   Token: fine-grained personal access token, only the one private repo, Contents read/write. */
const HubSync = (function () {
  const K = 'hub.gh', M = 'moyue.gh', API = 'https://api.github.com/repos/';
  const ls = {
    get(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const ok = c => c && typeof c.repo === 'string' && /^[\w.-]+\/[\w.-]+$/.test(c.repo) && typeof c.token === 'string' && c.token.length > 10;
  function cfg() { const h = ls.get(K); if (ok(h)) return Object.assign({ from: 'hub' }, h); const m = ls.get(M); if (ok(m)) return { repo: m.repo, token: m.token, from: 'moyue' }; return null; }
  const shas = {};
  const T = {
    last: 0, err: '',
    available() { return !window.__ARTIFACT__ && /^https?:$/.test(location.protocol) && typeof fetch === 'function'; },
    on() { return T.available() && !!cfg(); },
    source() { const c = cfg(); return c ? c.from : null; },
    repo() { const c = cfg(); return c ? c.repo : ''; },
    newRepoUrl: 'https://github.com/new?name=moyue-library&visibility=private&description=' + encodeURIComponent('Moyue reader + game hub sync data'),
    tokenUrl: 'https://github.com/settings/personal-access-tokens/new?name=hub-sync&description=' + encodeURIComponent('Game hub + Moyue sync (one private repo, contents read/write)') + '&expires_in=366&contents=write'
  };
  async function api(c, path, opt = {}) {
    return fetch(path.startsWith('https:') ? path : API + c.repo + '/' + path, {
      method: opt.method || 'GET', body: opt.body, cache: 'no-store', keepalive: !!opt.keepalive,
      headers: Object.assign({ Authorization: 'Bearer ' + c.token, Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opt.body ? { 'Content-Type': 'application/json' } : {})
    });
  }
  function why(r, msg) { return r.status === 401 ? '令牌无效或已过期' : r.status === 403 ? 'GitHub 拒绝了请求（' + (msg || r.status) + '）' : r.status === 404 ? '找不到仓库，或令牌没有访问它的权限' : 'GitHub ' + r.status + ' ' + (msg || ''); }
  async function fail(r) { let m = ''; try { m = (await r.json()).message || ''; } catch (e) { } const e = new Error(why(r, m)); e.status = r.status; T.err = e.message; return e; }
  const enc = s => s.split('/').map(encodeURIComponent).join('/');
  const p = (g, n) => 'contents/' + enc('games/' + g + '/' + n + '.json');
  const b64 = s => { const u = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); };
  const unb64 = b => { const bin = atob(b.replace(/\s+/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
  T.get = async (g, n) => {
    const c = cfg(); if (!c) return null;
    const r = await api(c, p(g, n));
    if (r.status === 404) { shas[g + n] = null; T.last = Date.now(); return null; }
    if (!r.ok) throw await fail(r);
    const j = await r.json(); shas[g + n] = j.sha; T.last = Date.now(); T.err = '';
    let text = j.content && j.encoding === 'base64' ? unb64(j.content) : null;
    if (text == null) { const r2 = await api(c, p(g, n), { raw: 1 }); text = await r2.text(); }
    try { return JSON.parse(text); } catch (e) { return null; }
  };
  T.put = async (g, n, data, o = {}) => {
    const c = cfg(); if (!c) return false;
    const body = b64(JSON.stringify(data));
    for (let a = 0; a < 3; a++) {
      if (!(g + n in shas)) { try { await T.get(g, n); } catch (e) { throw e; } }
      const sha = shas[g + n];
      const r = await api(c, p(g, n), { method: 'PUT', keepalive: o.keepalive && body.length < 60000, body: JSON.stringify(Object.assign({ message: 'save ' + g + '/' + n, content: body }, sha ? { sha } : {})) });
      if (r.ok) { shas[g + n] = (await r.json()).content.sha; T.last = Date.now(); T.err = ''; return true; }
      if (r.status === 409 || r.status === 422) { delete shas[g + n]; continue; }
      throw await fail(r);
    }
    T.err = '云端存档冲突，稍后再试'; return false;
  };
  T.del = async (g, n) => {
    const c = cfg(); if (!c) return false;
    if (!(g + n in shas)) await T.get(g, n);
    const sha = shas[g + n]; if (!sha) return true;
    const r = await api(c, p(g, n), { method: 'DELETE', body: JSON.stringify({ message: 'delete ' + g + '/' + n, sha }) });
    if (!r.ok && r.status !== 404) throw await fail(r);
    delete shas[g + n]; return true;
  };
  T.connect = async (repo, token) => {
    repo = String(repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, ''); token = String(token || '').trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || token.length < 10) return { ok: false, msg: '请填写仓库名（用户名/仓库名）和令牌' };
    const c = { repo, token };
    try {
      const r = await api(c, API + repo); if (!r.ok) return { ok: false, msg: (await fail(r)).message };
      const j = await r.json();
      if (!j.private) return { ok: false, msg: '这个仓库是公开的。存档要放在私有仓库里' };
      if (j.permissions && j.permissions.push === false) return { ok: false, msg: '令牌没有这个仓库的写入权限，请把 Contents 设为 Read and write' };
    } catch (e) { return { ok: false, msg: '连不上 GitHub：' + e.message }; }
    ls.set(K, c); T.err = ''; return { ok: true, msg: '已连接 ' + repo };
  };
  T.disconnect = () => { ls.del(K); for (const k in shas) delete shas[k]; };
  return T;
})();
