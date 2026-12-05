(() => {
  'use strict';

  // ---------- constants ----------
  const CATS = [
    { id: 'general',  name: 'General',          color: '#1793d1' },
    { id: 'help',     name: 'Install & Help',   color: '#ffc857' },
    { id: 'desktops', name: 'Desktops',         color: '#a78bfa' },
    { id: 'hardware', name: 'Hardware & NVIDIA', color: '#3ddc97' },
    { id: 'showcase', name: 'Showcase',         color: '#ff7eb6' },
    { id: 'dev',      name: 'Development',      color: '#ff8c42' },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
  const COLORS = ['#1793d1', '#3ddc97', '#a78bfa', '#ff7eb6', '#ff8c42', '#ffc857', '#ff6b6b', '#2dd4bf'];

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };

  // ---------- storage backends ----------
  const cfg = window.NIMOS_FORUM || {};
  const shared = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);

  const LocalStore = {
    _db() {
      let db = ls.get('nimos.forum.db', null);
      if (!db) {
        const now = Date.now();
        db = {
          threads: [{
            id: 'welcome', created_at: new Date(now - 864e5).toISOString(), category: 'general',
            title: 'Welcome to the NimOS forum 👋', author: 'NimOS', color: '#1793d1', likes: 3,
            body: 'This is the place to talk about NimOS.\n\n- Stuck installing? Post in **Install & Help** and include the line `nim-install` printed when it stopped.\n- Show off your desktop in **Showcase**.\n- GPU questions go in **Hardware & NVIDIA**. The output of `nim-desktop gpu` helps a lot.\n\nPick a name on the left and say hi!',
          }],
          replies: [],
        };
        ls.set('nimos.forum.db', db);
      }
      return db;
    },
    _save(db) { ls.set('nimos.forum.db', db); },
    async listThreads() {
      const db = this._db();
      return db.threads.map((t) => {
        const rs = db.replies.filter((r) => r.thread_id === t.id);
        const last = rs.reduce((m, r) => (r.created_at > m ? r.created_at : m), t.created_at);
        return { ...t, reply_count: rs.length, last_activity: last };
      });
    },
    async getThread(id) {
      const db = this._db();
      const thread = db.threads.find((t) => t.id === id);
      if (!thread) return null;
      return { thread, replies: db.replies.filter((r) => r.thread_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)) };
    },
    async createThread(t) {
      const db = this._db();
      const row = { ...t, id: crypto.randomUUID(), created_at: new Date().toISOString(), likes: 0 };
      db.threads.push(row); this._save(db); return row;
    },
    async createReply(r) {
      const db = this._db();
      const row = { ...r, id: crypto.randomUUID(), created_at: new Date().toISOString(), likes: 0 };
      db.replies.push(row); this._save(db); return row;
    },
    async like(kind, id) {
      const db = this._db();
      const row = (kind === 'thread' ? db.threads : db.replies).find((x) => x.id === id);
      if (row) { row.likes++; this._save(db); return row.likes; }
    },
  };

  const SupaStore = {
    async _req(path, opts = {}) {
      const res = await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/${path}`, {
        ...opts,
        headers: {
          apikey: cfg.supabaseAnonKey,
          // Older "anon" keys are JWTs and also go in Authorization; newer sb_publishable_ keys only in apikey.
          ...(cfg.supabaseAnonKey.startsWith('eyJ') ? { Authorization: `Bearer ${cfg.supabaseAnonKey}` } : {}),
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          ...(opts.headers || {}),
        },
      });
      if (!res.ok) throw new Error((await res.text()) || res.statusText);
      return res.status === 204 ? null : res.json();
    },
    listThreads() { return this._req('thread_list?select=*&order=last_activity.desc&limit=200'); },
    async getThread(id) {
      const [t, replies] = await Promise.all([
        this._req(`threads?id=eq.${encodeURIComponent(id)}&select=*`),
        this._req(`replies?thread_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.asc`),
      ]);
      return t[0] ? { thread: t[0], replies } : null;
    },
    async createThread(t) { return (await this._req('threads', { method: 'POST', body: JSON.stringify(t) }))[0]; },
    async createReply(r) { return (await this._req('replies', { method: 'POST', body: JSON.stringify(r) }))[0]; },
    like(kind, id) { return this._req('rpc/like_post', { method: 'POST', body: JSON.stringify({ kind, post_id: id }) }); },
  };

  const store = shared ? SupaStore : LocalStore;

  // ---------- identity ----------
  let me = ls.get('nimos.forum.me', null);
  const liked = new Set(ls.get('nimos.forum.liked', []));

  const avatar = (name, color, sm) =>
    `<div class="avatar${sm ? ' sm' : ''}" style="background:${esc(color)}">${esc((name || '?').trim().slice(0, 2).toUpperCase())}</div>`;

  function renderMe() {
    $('#me').innerHTML = me
      ? `${avatar(me.name, me.color)}<div><b>${esc(me.name)}</b><div class="hint" style="margin:0">posting as this name</div></div>`
      : `<div class="hint" style="margin:0">Pick a name to start posting.</div>`;
    $('#editName').textContent = me ? 'Change name' : 'Pick a name';
  }

  function askName() {
    return new Promise((resolve) => {
      const dlg = $('#nameDlg');
      let color = me?.color || COLORS[Math.floor(Math.random() * COLORS.length)];
      $('#nameInput').value = me?.name || '';
      const sw = $('#swatches');
      const paint = () => {
        sw.innerHTML = COLORS.map((c) => `<button type="button" data-c="${c}" aria-label="color ${c}" style="width:30px;height:30px;border-radius:8px;border:2px solid ${c === color ? '#fff' : 'transparent'};background:${c};cursor:pointer"></button>`).join('');
      };
      sw.onclick = (e) => { const c = e.target.dataset.c; if (c) { color = c; paint(); } };
      paint();
      dlg.onclose = () => {
        const name = $('#nameInput').value.trim().replace(/\s+/g, ' ');
        if (dlg.returnValue === 'ok' && name.length >= 2) {
          me = { name, color };
          ls.set('nimos.forum.me', me);
          renderMe();
          toast(`Hi, ${name}!`);
          resolve(true);
        } else resolve(Boolean(me));
      };
      dlg.returnValue = '';
      dlg.showModal();
    });
  }
  $('#editName').onclick = askName;

  // ---------- text formatting (escaped first, then a small markdown subset) ----------
  function fmt(src) {
    const blocks = [];
    let s = esc(src).replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, code) => {
      blocks.push(`<pre><code>${code.replace(/\n$/, '')}</code></pre>`);
      return `\u0000${blocks.length - 1}\u0000`;
    });
    s = s
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener nofollow ugc">$2</a>');
    return s
      .split(/\n{2,}/)
      .map((p) => {
        if (/^\u0000\d+\u0000$/.test(p.trim())) return p.trim();
        if (/^- /m.test(p) && p.split('\n').every((l) => l.startsWith('- '))) {
          return '<ul>' + p.split('\n').map((l) => `<li>${l.slice(2)}</li>`).join('') + '</ul>';
        }
        return `<p>${p.replace(/\n/g, '<br>')}</p>`;
      })
      .join('')
      .replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[+i]);
  }

  function ago(iso) {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    const units = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']];
    for (const [n, u] of units) if (s >= n) return `${Math.floor(s / n)}${u} ago`;
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  const badge = (c) => `<span class="badge" style="color:${c.color};border-color:${c.color}55">${esc(c.name)}</span>`;

  // ---------- state + routing ----------
  const state = { cat: 'all', q: '', sort: 'active', threads: [] };

  async function loadThreads() {
    try { state.threads = await store.listThreads(); }
    catch (e) { state.threads = []; toast('Could not load the forum: ' + e.message.slice(0, 80)); }
    renderCats();
  }

  function renderCats() {
    const count = (id) => state.threads.filter((t) => id === 'all' || t.category === id).length;
    $('#cats').innerHTML = [{ id: 'all', name: 'All discussions', color: '#8b98aa' }, ...CATS]
      .map((c) => `<button class="cat${state.cat === c.id ? ' on' : ''}" data-cat="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}<span class="n">${count(c.id)}</span></button>`)
      .join('');
  }
  $('#cats').onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.dataset.cat;
    if (location.hash !== '#forum') location.hash = 'forum'; else renderList();
    renderCats();
  };

  function renderList() {
    const q = state.q.toLowerCase();
    let list = state.threads.filter((t) =>
      (state.cat === 'all' || t.category === state.cat) &&
      (!q || t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q) || t.author.toLowerCase().includes(q)));
    const sorters = {
      active: (a, b) => b.last_activity.localeCompare(a.last_activity),
      new: (a, b) => b.created_at.localeCompare(a.created_at),
      top: (a, b) => b.likes - a.likes || b.reply_count - a.reply_count,
    };
    list = list.sort(sorters[state.sort]);
    const catName = state.cat === 'all' ? 'All discussions' : CAT[state.cat].name;

    $('#main').innerHTML = `
      <div style="display:flex;align-items:end;justify-content:space-between;gap:14px;margin-bottom:18px;flex-wrap:wrap">
        <div><div class="eyebrow">// community</div><h2 style="margin:6px 0 0">${esc(catName)}</h2></div>
        <button class="btn btn-primary" id="newThread">+ New discussion</button>
      </div>
      <div class="toolbar">
        <input id="search" type="search" placeholder="Search threads, posts and names…" value="${esc(state.q)}">
        <select id="sort">
          <option value="active"${state.sort === 'active' ? ' selected' : ''}>Latest activity</option>
          <option value="new"${state.sort === 'new' ? ' selected' : ''}>Newest</option>
          <option value="top"${state.sort === 'top' ? ' selected' : ''}>Top</option>
        </select>
      </div>
      ${list.length ? list.map((t) => `
        <div class="thread" data-id="${esc(t.id)}" tabindex="0" role="link">
          ${avatar(t.author, t.color)}
          <div>
            <h3>${esc(t.title)}</h3>
            <div class="meta">${CAT[t.category] ? badge(CAT[t.category]) : ''}<span>by <b style="color:var(--text)">${esc(t.author)}</b></span><span>· ${ago(t.created_at)}</span></div>
          </div>
          <div class="stats"><div><b>${t.reply_count}</b>replies</div><div><b>${t.likes}</b>likes</div><div><b>${ago(t.last_activity)}</b>active</div></div>
        </div>`).join('')
      : `<div class="empty">No discussions here yet.<br><br><button class="btn btn-primary" id="emptyNew">Start the first one</button></div>`}`;

    const search = $('#search');
    search.oninput = () => { state.q = search.value; const pos = search.selectionStart; renderList(); const s = $('#search'); s.focus(); s.setSelectionRange(pos, pos); };
    $('#sort').onchange = (e) => { state.sort = e.target.value; renderList(); };
    $('#newThread').onclick = newThread;
    if ($('#emptyNew')) $('#emptyNew').onclick = newThread;
    document.querySelectorAll('.thread').forEach((el) => {
      const open = () => (location.hash = 'forum/t=' + el.dataset.id);
      el.onclick = open;
      el.onkeydown = (e) => { if (e.key === 'Enter') open(); };
    });
  }

  async function newThread() {
    if (!me && !(await askName())) return;
    const dlg = $('#threadDlg');
    $('#tCat').innerHTML = CATS.map((c) => `<option value="${c.id}"${c.id === state.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
    dlg.returnValue = '';
    dlg.onclose = async () => {
      if (dlg.returnValue !== 'ok') return;
      const title = $('#tTitle').value.trim(), body = $('#tBody').value.trim();
      if (title.length < 3 || !body) return toast('Add a title and a message.');
      try {
        const row = await store.createThread({ category: $('#tCat').value, title, body, author: me.name, color: me.color });
        $('#tTitle').value = ''; $('#tBody').value = '';
        await loadThreads();
        location.hash = 'forum/t=' + row.id;
        toast('Posted!');
      } catch (e) { toast('Could not post: ' + e.message.slice(0, 80)); }
    };
    dlg.showModal();
  }

  function postHTML(p, kind, op) {
    const on = liked.has(kind + p.id);
    return `
      <article class="post${op ? ' op' : ''}">
        ${avatar(p.author, p.color)}
        <div>
          <div class="meta"><b style="color:var(--text)">${esc(p.author)}</b>${op ? '<span class="badge" style="color:var(--accent-2);border-color:#1793d155">OP</span>' : ''}<span>· ${ago(p.created_at)}</span></div>
          <div class="body">${fmt(p.body)}</div>
          <button class="like${on ? ' on' : ''}" data-kind="${kind}" data-id="${esc(p.id)}" ${on ? 'disabled' : ''}>♥ ${p.likes}</button>
        </div>
      </article>`;
  }

  async function renderThread(id) {
    $('#main').innerHTML = '<div class="empty">Loading…</div>';
    let data;
    try { data = await store.getThread(id); } catch (e) { data = null; }
    if (!data) { $('#main').innerHTML = '<button class="back" onclick="location.hash=\'forum\'">← All discussions</button><div class="empty">That discussion was not found.</div>'; return; }
    const { thread: t, replies } = data;
    document.title = `${t.title} · NimOS Forum`;

    $('#main').innerHTML = `
      <button class="back" id="back">← ${esc(CAT[t.category]?.name || 'All discussions')}</button>
      <div class="meta" style="margin-bottom:6px">${CAT[t.category] ? badge(CAT[t.category]) : ''}<span>${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}</span></div>
      <h2 style="margin:0 0 20px">${esc(t.title)}</h2>
      ${postHTML(t, 'thread', true)}
      ${replies.map((r) => postHTML(r, 'reply', false)).join('')}
      <div class="box" style="margin-top:18px">
        <h4>Reply ${me ? `as ${esc(me.name)}` : ''}</h4>
        <textarea id="replyBody" maxlength="8000" placeholder="${me ? 'Write a reply…' : 'Pick a name first, then write your reply…'}"></textarea>
        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="hint" style="margin:0">\`code\`, \`\`\`code blocks\`\`\` and **bold** work.</span>
          <button class="btn btn-primary" id="sendReply">Reply</button>
        </div>
      </div>`;

    $('#back').onclick = () => { state.cat = t.category; renderCats(); location.hash = 'forum'; };
    $('#sendReply').onclick = async () => {
      if (!me && !(await askName())) return;
      const body = $('#replyBody').value.trim();
      if (!body) return toast('Write something first.');
      $('#sendReply').disabled = true;
      try {
        await store.createReply({ thread_id: t.id, body, author: me.name, color: me.color });
        await loadThreads();
        await renderThread(t.id);
        scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      } catch (e) { toast('Could not reply: ' + e.message.slice(0, 80)); $('#sendReply').disabled = false; }
    };
    document.querySelectorAll('.like').forEach((b) => {
      b.onclick = async () => {
        const key = b.dataset.kind + b.dataset.id;
        if (liked.has(key)) return;
        try {
          const n = await store.like(b.dataset.kind, b.dataset.id);
          liked.add(key); ls.set('nimos.forum.liked', [...liked]);
          b.classList.add('on'); b.disabled = true; b.textContent = `♥ ${n}`;
        } catch { toast('Could not like that post.'); }
      };
    });
  }

  // The forum lives inside index.html: #forum shows the list, #forum/t=<id> a discussion.
  // Any other address shows the main site.
  const SITE_TITLE = document.title;
  function route() {
    const h = location.hash;
    const inForum = h === '#forum' || h.startsWith('#forum/');
    document.body.classList.toggle('in-forum', inForum);
    document.querySelectorAll('.nav-links a').forEach((a) => a.classList.toggle('active', inForum && a.getAttribute('href') === '#forum'));
    document.querySelector('.nav-links').classList.remove('open');
    if (!inForum) {
      document.title = SITE_TITLE;
      const target = h.length > 1 && document.getElementById(decodeURIComponent(h.slice(1)));
      if (target) target.scrollIntoView(); else scrollTo(0, 0);
      return;
    }
    const m = h.match(/^#forum\/t=(.+)$/);
    if (m) renderThread(decodeURIComponent(m[1]));
    else { document.title = 'Forum · NimOS'; renderList(); }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);

  // ---------- boot ----------
  $('#modeNote').innerHTML = shared
    ? '<div class="notice ok">Live forum: everyone sees your posts.</div>'
    : '<div class="notice"><b>Preview mode.</b> Posts are saved only in this browser. The site owner can connect a shared database in <code>assets/config.js</code>.</div>';
  renderMe();
  loadThreads().then(route);
})();
