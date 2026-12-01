/* Ilha Wars — ponte Supabase.
   O jogo foi escrito para a API window.claude.use('db'|'user'|'room'|'assets'|'downloads').
   Este arquivo implementa a mesma API em cima do Supabase (Auth anônimo, tabela "docs", Realtime e Storage). */
(function(){
  const C = window.REINOS_CONFIG || {};
  const ready = !!(window.supabase && C.SUPABASE_URL && !/SEU-PROJETO/.test(C.SUPABASE_URL) && C.SUPABASE_ANON_KEY && !/SUA-ANON/.test(C.SUPABASE_ANON_KEY));
  if (!ready) { window.claude = { use: async () => null }; console.warn('[Reinos] Supabase não configurado: jogando offline.'); return; }
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  let UID = null;
  const boot = (async () => {
    let { data: { session } } = await sb.auth.getSession();
    if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
    UID = session.user.id; return UID;
  })().catch(e => { console.error('[Reinos] login falhou', e); return null; });

  const collOf = p => p.split('/').slice(0, -1).join('/');
  const idOf = p => p.split('/').pop();
  const snap = (id, data) => ({ id, exists: data != null, data: () => (data == null ? undefined : data) });
  const docs = rows => { const d = rows.map(r => snap(idOf(r.path), r.data)); return { docs: d, size: d.length, empty: !d.length }; };

  function Doc(path) {
    return {
      async get() { const { data, error } = await sb.from('docs').select('data').eq('path', path).maybeSingle(); if (error) throw error; return snap(idOf(path), data ? data.data : null); },
      async set(d) { const { error } = await sb.from('docs').upsert({ path, coll: collOf(path), data: d, updated_at: new Date().toISOString() }); if (error) throw error; },
      async update(d) { const cur = (await this.get()).data() || {}; return this.set({ ...cur, ...d }); },
      async delete() { const { error } = await sb.from('docs').delete().eq('path', path); if (error) throw error; },
      onSnapshot(cb, err) { return watch(`doc:${path}`, collOf(path), async () => cb(await this.get()), err); }
    };
  }
  function Query(coll, f) {
    f = f || { w: [], o: null, l: 0 };
    const run = async () => {
      let q = sb.from('docs').select('path,data').eq('coll', coll);
      for (const [a, op, v] of f.w) {
        if (op === '==') q = q.eq(`data->>${a}`, String(v));
        else if (op === 'in') q = q.in(`data->>${a}`, v.map(String));
        else if (op === 'array-contains') q = q.contains('data', { [a]: [v] });
      }
      if (f.o) q = q.not(`data->${f.o[0]}`, 'is', null).order(`data->${f.o[0]}`, { ascending: f.o[1] !== 'desc' });
      q = q.limit(f.l || 500);
      const { data, error } = await q; if (error) throw error; return data || [];
    };
    const api = {
      where: (a, op, v) => Query(coll, { ...f, w: [...f.w, [a, op, v]] }),
      orderBy: (a, d) => Query(coll, { ...f, o: [a, d || 'asc'] }),
      limit: n => Query(coll, { ...f, l: n }),
      doc: id => Doc(coll + '/' + id),
      async add(d) { const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await Doc(coll + '/' + id).set(d); return Doc(coll + '/' + id); },
      async get() { const rows = await run(); const s = docs(rows); s.docChanges = () => s.docs.map((d, i) => ({ type: 'added', doc: d, oldIndex: -1, newIndex: i })); return s; },
      onSnapshot(cb, err) {
        let prev = new Set();
        return watch(`q:${coll}:${JSON.stringify(f)}`, coll, async () => {
          const rows = await run(); const s = docs(rows);
          const added = s.docs.filter(d => !prev.has(d.id)); prev = new Set(s.docs.map(d => d.id));
          s.docChanges = () => added.map((d, i) => ({ type: 'added', doc: d, oldIndex: -1, newIndex: i })); cb(s);
        }, err);
      }
    };
    return api;
  }
  // Realtime: um canal por coleção; cada watcher refaz sua consulta quando algo muda (com atraso curto) + verificação a cada 8 s.
  const chans = {};
  function watch(key, coll, refresh, err) {
    let alive = true, t = null;
    const fire = () => { clearTimeout(t); t = setTimeout(() => { if (alive) refresh().catch(e => err && err(e)); }, 250); };
    fire();
    if (!chans[coll]) {
      const subs = new Set();
      const ch = sb.channel('docs:' + coll).on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: `coll=eq.${coll}` }, () => subs.forEach(fn => fn())).subscribe();
      chans[coll] = { ch, subs };
    }
    chans[coll].subs.add(fire);
    const iv = setInterval(fire, 8000);
    return () => { alive = false; clearInterval(iv); chans[coll] && chans[coll].subs.delete(fire); };
  }
  const db = { collection: c => Query(c), doc: p => Doc(p) };

  const user = {
    id: async () => (await boot),
    me: async () => ({ id: await boot, name: '' }),
    isOwner: async () => (C.ADMIN_IDS || []).includes(await boot),
    canEdit: async () => (C.ADMIN_IDS || []).includes(await boot)
  };

  // Praça Central: salas de até LOBBY_MAX jogadores com Supabase Realtime Presence.
  const MAX = C.LOBBY_MAX || 20; let ch = null, myState = {}, peerCbs = [], lobby = 1;
  function emitPeers() {
    if (!ch) return; const st = ch.presenceState();
    const peers = Object.entries(st).map(([k, arr]) => ({ peer: k, isMe: k === UID, presence: arr[arr.length - 1] || {} }));
    peerCbs.forEach(cb => { try { cb({ peers, joined: [], left: [], updated: [] }); } catch (e) {} });
  }
  async function joinLobby(n) {
    await boot; lobby = n;
    const c = sb.channel('praca-' + n, { config: { presence: { key: UID } } });
    await new Promise(res => { c.on('presence', { event: 'sync' }, () => { emitPeers(); res(); }).subscribe(async s => { if (s === 'SUBSCRIBED') { await c.track(myState); } }); setTimeout(res, 4000); });
    const count = Object.keys(c.presenceState()).filter(k => k !== UID).length;
    if (count >= MAX && n < 50) { await c.untrack(); await sb.removeChannel(c); return joinLobby(n + 1); }
    ch = c; emitPeers();
  }
  let joining = null;
  const room = {
    get lobby() { return lobby; },
    async presence(p) { myState = { ...myState, ...p }; if (!joining) joining = joinLobby(1); await joining; return ch && ch.track(myState); },
    onPeers(cb) { peerCbs.push(cb); if (!joining) joining = joinLobby(1); return () => { peerCbs = peerCbs.filter(x => x !== cb); }; },
    async emit() {}, on() { return () => {}; }
  };

  const assets = {
    async upload(file) {
      const name = Date.now() + '-' + (file.name || 'banner').replace(/[^a-z0-9.\-]/gi, '_');
      const { error } = await sb.storage.from(C.STORAGE_BUCKET || 'banners').upload(name, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = sb.storage.from(C.STORAGE_BUCKET || 'banners').getPublicUrl(name);
      return { id: name, url: data.publicUrl, sizeBytes: file.size, contentType: file.type };
    }
  };
  const downloads = { async save({ filename, data }) { const u = URL.createObjectURL(data); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); } };

  window.claude = { use: async name => { const id = await boot; if (!id) return null; return ({ db, user, room, assets, downloads })[name] || null; } };
})();
