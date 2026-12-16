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
  })().catch(e => {
    console.error('[Ilha Wars] login falhou', e);
    window.__ILHA_LOGIN_ERRO = (e && (e.code || e.message)) || 'erro';
    // tenta de novo a cada 15 s; quando conseguir, recarrega o jogo já online
    const iv = setInterval(async () => { try { const r = await sb.auth.signInAnonymously(); if (!r.error && r.data && r.data.session) { clearInterval(iv); location.reload(); } } catch (_) {} }, 15000);
    return null;
  });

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
        else if (op === 'contains') q = q.ilike(`data->>${a}`, '%' + String(v).replace(/[%_*,()]/g, '') + '%');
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

  const account = {
    async info() { const { data: { user: u } } = await sb.auth.getUser(); return { email: (u && u.email) || '', anon: !u || !!u.is_anonymous }; },
    async create(email, password) { const r = await sb.auth.updateUser({ email, password }); if (r.error) throw r.error; return true; },
    async signIn(email, password) { const r = await sb.auth.signInWithPassword({ email, password }); if (r.error) throw r.error; return true; },
    async signOut() { await sb.auth.signOut(); }
  };
  const user = {
    account,
    id: async () => (await boot),
    me: async () => ({ id: await boot, name: '' }),
    isOwner: async () => (C.ADMIN_IDS || []).includes(await boot),
    canEdit: async () => (C.ADMIN_IDS || []).includes(await boot)
  };

  // Praça Central: salas de até LOBBY_MAX jogadores com Supabase Realtime Presence.
  const MAX = C.LOBBY_MAX || 20; let ch = null, myState = {}, peerCbs = [], lobby = 1, POS = {}, lastTrack = 0, trackT = null, lastPos = 0;
  function emitPeers() {
    if (!ch) return; const st = ch.presenceState();
    const peers = Object.entries(st).map(([k, arr]) => ({ peer: k, isMe: k === UID, presence: { ...(arr[arr.length - 1] || {}), ...(POS[k] || {}) } }));
    peerCbs.forEach(cb => { try { cb({ peers, joined: [], left: [], updated: [] }); } catch (e) {} });
  }
  async function joinLobby(n) {
    await boot; lobby = n;
    const c = sb.channel('praca-' + n, { config: { presence: { key: UID }, broadcast: { self: false } } });
    c.on('broadcast', { event: 'pos' }, ({ payload: m }) => { if (m && m.u && m.u !== UID) { POS[m.u] = { x: m.x, z: m.z }; emitPeers(); } });
    await new Promise(res => { c.on('presence', { event: 'sync' }, () => { emitPeers(); res(); }).subscribe(async s => { if (s === 'SUBSCRIBED') { await c.track(myState); } }); setTimeout(res, 4000); });
    const count = Object.keys(c.presenceState()).filter(k => k !== UID).length;
    if (count >= MAX && n < 50) { await c.untrack(); await sb.removeChannel(c); return joinLobby(n + 1); }
    ch = c; emitPeers();
  }
  let joining = null;
  const room = {
    get lobby() { return lobby; },
    async presence(p) {
      const posOnly = Object.keys(p).every(k => k === 'x' || k === 'z' || k === 'here');
      myState = { ...myState, ...p }; if (!joining) joining = joinLobby(1); await joining; if (!ch) return;
      // posição vai por broadcast (rápido, até ~8 por segundo); o resto do estado vai por presence (no máximo a cada 1,5 s)
      if ('x' in p || 'z' in p) { const now = Date.now(); if (now - lastPos > 120) { lastPos = now; ch.send({ type: 'broadcast', event: 'pos', payload: { u: UID, x: myState.x, z: myState.z } }); } }
      const doTrack = () => { lastTrack = Date.now(); ch.track(myState).catch(() => {}); };
      if (!posOnly || Date.now() - lastTrack > 1500) { clearTimeout(trackT); trackT = null; doTrack(); }
      else if (!trackT) trackT = setTimeout(() => { trackT = null; doTrack(); }, 1500);
    },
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

  // Chat de voz: WebRTC entre os jogadores da mesma sala (praça ou clã), sinalização pelo Supabase Realtime.
  const ICE = { iceServers: (C.ICE_SERVERS && C.ICE_SERVERS.length) ? C.ICE_SERVERS : [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
  const VMAX = C.VOICE_MAX || 8;
  const voice = (() => {
    let vch = null, vname = null, stream = null, micOn = false, spkOn = true, pcs = {}, cbs = [], audios = {};
    const emit = () => { const list = Object.keys(pcs).map(id => ({ id, connected: pcs[id].connectionState === 'connected' })); cbs.forEach(cb => { try { cb({ peers: list, micOn, room: vname }); } catch (e) {} }); };
    const send = (to, type, data) => vch && vch.send({ type: 'broadcast', event: 'sig', payload: { from: UID, to, type, data } });
    function mkPC(id) {
      if (pcs[id]) return pcs[id];
      const pc = new RTCPeerConnection(ICE); pcs[id] = pc;
      if (stream) stream.getTracks().forEach(t => pc.addTrack(t, stream)); else pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.onicecandidate = e => { if (e.candidate) send(id, 'ice', e.candidate); };
      pc.ontrack = e => { let a = audios[id]; if (!a) { a = new Audio(); a.autoplay = true; a.playsInline = true; audios[id] = a; } a.muted = !spkOn; a.srcObject = e.streams[0]; a.play().catch(() => {}); };
      pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) drop(id); emit(); };
      return pc;
    }
    function drop(id) { try { pcs[id] && pcs[id].close(); } catch (e) {} delete pcs[id]; if (audios[id]) { audios[id].srcObject = null; delete audios[id]; } emit(); }
    async function call(id) { const pc = mkPC(id); const o = await pc.createOffer(); await pc.setLocalDescription(o); send(id, 'offer', o); }
    async function onSig({ payload: m }) {
      if (!m || m.to !== UID || m.from === UID) return;
      try {
        if (m.type === 'offer') { const pc = mkPC(m.from); await pc.setRemoteDescription(m.data); const a = await pc.createAnswer(); await pc.setLocalDescription(a); send(m.from, 'answer', a); }
        else if (m.type === 'answer') { const pc = pcs[m.from]; if (pc) await pc.setRemoteDescription(m.data); }
        else if (m.type === 'ice') { const pc = pcs[m.from]; if (pc) await pc.addIceCandidate(m.data); }
        else if (m.type === 'renego') { drop(m.from); await call(m.from); }
      } catch (e) { console.warn('[voz]', e); }
    }
    return {
      supported: !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      async join(name) {
        await boot; if (vname === name) return; await this.leave(); vname = name;
        vch = sb.channel('voz-' + name, { config: { presence: { key: UID }, broadcast: { self: false } } });
        vch.on('broadcast', { event: 'sig' }, onSig);
        vch.on('presence', { event: 'sync' }, () => {
          const ids = Object.keys(vch.presenceState()).filter(k => k !== UID).slice(0, VMAX);
          ids.forEach(id => { if (!pcs[id] && UID < id) call(id).catch(() => {}); });
          Object.keys(pcs).forEach(id => { if (!ids.includes(id)) drop(id); });
          emit();
        });
        await new Promise(res => { vch.subscribe(async s => { if (s === 'SUBSCRIBED') { await vch.track({ mic: micOn }); res(); } }); setTimeout(res, 5000); });
        emit();
      },
      async leave() { Object.keys(pcs).forEach(drop); if (vch) { try { await vch.untrack(); await sb.removeChannel(vch); } catch (e) {} } vch = null; vname = null; emit(); },
      async setMic(on) {
        if (on && !stream) { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        micOn = !!on; if (stream) stream.getAudioTracks().forEach(t => t.enabled = micOn);
        // quem já está conectado sem o microfone precisa renegociar para receber o áudio
        if (on) Object.keys(pcs).forEach(id => { const pc = pcs[id]; if (!pc.getSenders().some(x => x.track)) { drop(id); if (UID < id) call(id).catch(() => {}); else send(id, 'renego', 1); } });
        if (vch) vch.track({ mic: micOn }).catch(() => {}); emit();
      },
      setSpeaker(on) { spkOn = !!on; Object.values(audios).forEach(a => { a.muted = !spkOn; }); },
      onChange(cb) { cbs.push(cb); emit(); return () => { cbs = cbs.filter(x => x !== cb); }; }
    };
  })();

  window.claude = { use: async name => { const id = await boot; if (!id) return null; return ({ db, user, room, assets, downloads, voice })[name] || null; } };
})();
