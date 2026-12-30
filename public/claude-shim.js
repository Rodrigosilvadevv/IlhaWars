/* Ilha Wars — ponte Supabase.
   O jogo foi escrito para a API window.claude.use('db'|'user'|'room'|'assets'|'downloads').
   Este arquivo implementa a mesma API em cima do Supabase (Auth anônimo, tabela "docs", Realtime e Storage). */
(function(){
  const C = window.REINOS_CONFIG || {};
  const ready = !!(window.supabase && C.SUPABASE_URL && !/SEU-PROJETO/.test(C.SUPABASE_URL) && C.SUPABASE_ANON_KEY && !/SUA-ANON/.test(C.SUPABASE_ANON_KEY));
  if (!ready) { window.claude = { use: async () => null }; console.warn('[Reinos] Supabase não configurado: jogando offline.'); return; }
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  let UID = null;
  // Erro devolvido pelo Google/Apple na volta do login (vem no endereço da página)
  const volta = new URLSearchParams(location.hash.replace(/^#/, '') + '&' + location.search.replace(/^\?/, ''));
  const erroLogin = volta.get('error_code') || volta.get('error') || '';
  if (erroLogin) history.replaceState(null, '', location.pathname);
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
      async update(d) { const cur = (await this.get()).data(); if (!cur) return this.set(d); const { error } = await sb.from('docs').update({ data: { ...cur, ...d }, updated_at: new Date().toISOString() }).eq('path', path); if (error) throw error; },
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

  const marcaNuvem = () => { try { localStorage.setItem('forceCloud', '1'); } catch (e) {} };
  let provs = null;
  const account = {
    erro: erroLogin,
    async info() { const { data: { user: u } } = await sb.auth.getUser(); const m = (u && u.user_metadata) || {}; return { email: (u && u.email) || '', nome: String(m.full_name || m.name || '').split(' ')[0].slice(0, 16), anon: !u || !!u.is_anonymous }; },
    async create(email, password) { const r = await sb.auth.updateUser({ email, password }); if (r.error) throw r.error; return true; },
    async signIn(email, password) { const r = await sb.auth.signInWithPassword({ email, password }); if (r.error) throw r.error; return true; },
    async signOut() { await sb.auth.signOut(); },
    async excluir() { const { error } = await sb.rpc('excluir_minha_conta'); if (error) throw error; await sb.auth.signOut({ scope: 'local' }); },
    // Quais botões mostrar: só aparece o login que já foi ligado no Supabase (Authentication > Providers)
    async providers() {
      if (provs) return provs;
      try { const r = await fetch(C.SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: C.SUPABASE_ANON_KEY } }); const e = (await r.json()).external || {}; provs = { google: !!e.google, apple: !!e.apple }; } catch (e) { return { google: false, apple: false }; }
      const N = window.NATIVO; if (N && N.on) provs = { google: provs.google && N.temLogin('google'), apple: provs.apple && N.temLogin('apple') };
      return provs;
    },
    // guardar = manter o reino que já está neste aparelho ligado à conta nova
    async social(provider, guardar) {
      const N = window.NATIVO;
      if (N && N.on) {
        const token = await N.login(provider); if (!token) return false;
        const r = await sb.auth.signInWithIdToken({ provider, token }); if (r.error) throw r.error;
        marcaNuvem(); location.reload(); return true;
      }
      const options = { redirectTo: location.origin + '/' };
      if (guardar) { const l = await sb.auth.linkIdentity({ provider, options }); if (!l.error) return true; }
      marcaNuvem();
      const r = await sb.auth.signInWithOAuth({ provider, options }); if (r.error) throw r.error; return true;
    }
  };
  const user = {
    account,
    id: async () => (await boot),
    me: async () => ({ id: await boot, name: '' }),
    isOwner: async () => (C.ADMIN_IDS || []).includes(await boot),
    canEdit: async () => (C.ADMIN_IDS || []).includes(await boot)
  };

  // Praça Central dividida em lobbies de até LOBBY_MAX jogadores; cada um só recebe dados do próprio lobby.
  // A ficha (nome, visual) vai por "presence" só quando muda. O movimento vai por "broadcast", leve e com ritmo fixo:
  // mandar a ficha a cada passo passava do limite do Supabase, que fechava o canal e congelava os outros jogadores.
  const MAX = Math.min(20, C.LOBBY_MAX || 20), POS_MS = 150, FICHA_MS = 4000, LOBBIES = 50;
  // Cada aba/aparelho tem a própria chave: dois aparelhos na mesma conta também se enxergam
  const EU = Math.random().toString(36).slice(2, 10);
  let ch = null, ficha = {}, pos = null, lobby = 0, peerCbs = [], posCbs = [], hubCbs = [], evCbs = [], tipo = 'praca', vistos = new Set(), POS = {};
  let ultFicha = '', ultFichaT = 0, fichaT = null, ultPos = 0, posT = null, tenta = 0, religa = null, entrei = 0, vez = 0;
  const quem = c => Object.entries(c.presenceState()).map(([k, arr]) => ({ k, ...(arr[arr.length - 1] || {}) })).sort((a, b) => (a.t0 - b.t0) || (a.k < b.k ? -1 : 1));
  function emitPeers() {
    const peers = [], agora = new Set();
    if (ch) for (const { k, ...p } of quem(ch)) { agora.add(k); peers.push({ peer: k, isMe: k === EU, presence: { ...p, ...(POS[k] || {}) } }); }
    // Alguém novo entrou: conta para ele onde eu estou
    if ([...agora].some(k => k !== EU && !vistos.has(k))) setTimeout(() => mandaPos(true), 100 + Math.random() * 400);
    for (const k of Object.keys(POS)) if (!agora.has(k)) delete POS[k];
    vistos = agora; peerCbs.forEach(cb => { try { cb({ peers }); } catch (e) { console.warn(e); } });
  }
  function mandaPos(ja) {
    if (!ch || !pos) return;
    const falta = POS_MS - (Date.now() - ultPos);
    if (falta > 0) { if (!posT) posT = setTimeout(() => { posT = null; mandaPos(); }, falta); return; }
    clearTimeout(posT); posT = null; ultPos = Date.now();
    ch.send({ type: 'broadcast', event: 'pos', payload: { ...pos, k: EU } });
  }
  function mandaFicha() {
    if (!ch) return; const j = JSON.stringify(ficha); if (j === ultFicha) return;
    const falta = FICHA_MS - (Date.now() - ultFichaT);
    if (falta > 0) { if (!fichaT) fichaT = setTimeout(() => { fichaT = null; mandaFicha(); }, falta); return; }
    ultFicha = j; ultFichaT = Date.now(); ch.track({ ...ficha, ...(pos || {}), t0: entrei });
  }
  // Tenta entrar no lobby n. Devolve 'ok', 'cheio' ou 'erro'.
  async function tentaLobby(n, minha) {
    const c = sb.channel(tipo + '-' + n, { config: { presence: { key: EU }, broadcast: { self: false } } });
    let fim; const res = new Promise(r => { fim = r; }); let dentro = false;
    c.on('broadcast', { event: 'pos' }, ({ payload: m }) => { if (!m || !m.k || m.k === EU || ch !== c) return; const { k, ...p } = m; POS[k] = p; posCbs.forEach(cb => { try { cb(k, p); } catch (e) {} }); });
    c.on('broadcast', { event: 'ev' }, ({ payload: m }) => { if (m && m.k && m.k !== EU && ch === c) evCbs.forEach(cb => { try { cb(m); } catch (e) { console.warn(e); } }); });
    c.on('presence', { event: 'sync' }, () => {
      const l = quem(c), eu = l.findIndex(x => x.k === EU);
      if (eu < 0) { if (l.length >= MAX) fim('cheio'); return; }
      // Se dois entrarem na última vaga ao mesmo tempo, fica quem chegou primeiro
      if (!dentro) { dentro = eu < MAX; fim(dentro ? 'ok' : 'cheio'); }
      if (ch === c) { emitPeers(); avisaHub(); }
    });
    c.subscribe(async s => {
      if (s === 'SUBSCRIBED') { setTimeout(() => { if (quem(c).length >= MAX) return fim('cheio'); if (vez !== minha) return fim('erro'); ultFicha = JSON.stringify(ficha); ultFichaT = Date.now(); c.track({ ...ficha, ...(pos || {}), t0: entrei }); }, 250); }
      else { fim('erro'); if (ch === c) reconecta(); }
    });
    const r = await Promise.race([res, new Promise(x => setTimeout(() => x('erro'), 9000))]);
    if (r !== 'ok' || vez !== minha) { await sb.removeChannel(c).catch(() => {}); return r === 'ok' ? 'erro' : r; }
    ch = c; lobby = n; tenta = 0; vistos = new Set([EU]); mandaPos(true); emitPeers(); avisaHub(true); return 'ok';
  }
  function reconecta() {
    if (religa) return; const n = lobby, minha = vez;
    religa = setTimeout(async () => { religa = null; if (vez !== minha) return; const c = ch; ch = null; if (c) await sb.removeChannel(c).catch(() => {}); const r = await room.enter(n); if (r !== 'ok' && vez && !ch) { lobby = n; reconecta(); } }, Math.min(15000, 1000 * 2 ** tenta++));
  }
  async function solta() { const c = ch; ch = null; POS = {}; clearTimeout(religa); religa = null; if (c) await sb.removeChannel(c).catch(() => {}); }

  // Quadro de lobbies: só o primeiro jogador de cada lobby anuncia quantos há, para quase não gastar o servidor.
  let hub = null, hubL = {}, ultHub = 0;
  function avisaHub(ja) {
    if (!hub || !ch) return; const l = quem(ch); hubL[tipo + ':' + lobby] = { c: l.length, u: l.map(x => x.uid).filter(Boolean), t: Date.now() }; emitHub();
    if (!l[0] || l[0].k !== EU || (!ja && Date.now() - ultHub < 3000)) return; ultHub = Date.now();
    hub.send({ type: 'broadcast', event: 'r', payload: { z: tipo, n: lobby, c: l.length, u: hubL[tipo + ':' + lobby].u } });
  }
  function emitHub() { const l = room.lobbies(); hubCbs.forEach(cb => { try { cb(l); } catch (e) {} }); }
  async function abreHub() {
    await boot; if (hub) return; hub = sb.channel('lobbies', { config: { broadcast: { self: false } } });
    hub.on('broadcast', { event: 'r' }, ({ payload: m }) => { if (!m || !(m.n > 0 && m.n <= LOBBIES) || !['praca', 'pvp', 'vip'].includes(m.z)) return; hubL[m.z + ':' + (m.n | 0)] = { c: Math.min(MAX, m.c | 0), u: Array.isArray(m.u) ? m.u.slice(0, MAX).map(String) : [], t: Date.now() }; emitHub(); });
    hub.on('broadcast', { event: 'q' }, () => avisaHub());
    hub.subscribe(s => { if (s === 'SUBSCRIBED') hub.send({ type: 'broadcast', event: 'q', payload: {} }); });
  }
  setInterval(() => { avisaHub(true); emitHub(); }, 10000);
  setInterval(() => { if (!document.hidden) mandaPos(true); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ch) { mandaPos(true); emitPeers(); } });
  const room = {
    get lobby() { return ch ? lobby : 0; }, max: MAX,
    get key() { return EU; }, get tipo() { return tipo; },
    lobbies(z) { const l = []; for (const id in hubL) { const [t, n] = id.split(':'); if ((!z || z === t) && Date.now() - hubL[id].t < 25000 && hubL[id].c > 0) l.push({ z: t, n: +n, c: hubL[id].c, u: hubL[id].u }); } return l.sort((a, b) => a.n - b.n); },
    // Sem número: entra no lobby mais cheio que ainda tenha vaga, para as pessoas se encontrarem
    async enter(n, z) {
      await boot; abreHub(); const minha = ++vez, antes = ch && (!z || z === tipo) ? lobby : 0; await solta(); if (z) tipo = z; POS = {}; pos = null; entrei = Date.now(); let r;
      if (n) { r = await tentaLobby(n, minha); if (r !== 'cheio' || !antes || antes === n) { if (r === 'erro' && vez === minha) { lobby = n; reconecta(); } return r; } await tentaLobby(antes, minha); return r; }
      const l = room.lobbies(tipo), cheios = new Set(l.filter(x => x.c >= MAX).map(x => x.n)), ordem = l.filter(x => x.c < MAX).sort((a, b) => b.c - a.c).map(x => x.n);
      for (let k = 1; k <= LOBBIES; k++) if (!ordem.includes(k) && !cheios.has(k)) ordem.push(k);
      for (const k of ordem) { r = await tentaLobby(k, minha); if (r === 'ok' || vez !== minha) return r; if (r === 'erro') { lobby = k; reconecta(); return r; } }
      return 'cheio';
    },
    async leave() { vez++; const c = lobby; if (ch && hub) { const l = quem(ch); if (l.length < 2) { delete hubL[tipo + ':' + c]; hub.send({ type: 'broadcast', event: 'r', payload: { z: tipo, n: c, c: 0, u: [] } }); } } await solta(); emitHub(); },
    async presence(p) { ficha = { ...ficha, ...p }; mandaFicha(); },
    move(p, ja) { pos = p; mandaPos(ja); },
    ev(p) { if (ch) ch.send({ type: 'broadcast', event: 'ev', payload: { ...p, k: EU } }); },
    onEv(cb) { evCbs.push(cb); },
    onPeers(cb) { peerCbs.push(cb); return () => { peerCbs = peerCbs.filter(x => x !== cb); }; },
    onPos(cb) { posCbs.push(cb); return () => { posCbs = posCbs.filter(x => x !== cb); }; },
    onLobbies(cb) { hubCbs.push(cb); abreHub(); return () => { hubCbs = hubCbs.filter(x => x !== cb); }; },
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
  const VMAX = C.VOICE_MAX || 19;
  const voice = (() => {
    let vch = null, vname = null, stream = null, micOn = false, spkOn = true, pcs = {}, cbs = [], audios = {};
    const emit = () => { const list = Object.keys(pcs).map(id => ({ id, connected: pcs[id].connectionState === 'connected' })); cbs.forEach(cb => { try { cb({ peers: list, micOn, room: vname }); } catch (e) {} }); };
    const send = (to, type, data) => vch && vch.send({ type: 'broadcast', event: 'sig', payload: { from: EU, to, type, data } });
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
      if (!m || m.to !== EU || m.from === EU) return;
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
        vch = sb.channel('voz-' + name, { config: { presence: { key: EU }, broadcast: { self: false } } });
        vch.on('broadcast', { event: 'sig' }, onSig);
        vch.on('presence', { event: 'sync' }, () => {
          // só conecta quando um dos dois está com o microfone ligado: 20 pessoas ouvindo quase não pesa
          const st = vch.presenceState(), mic = k => (st[k] || []).some(x => x.mic);
          const ids = Object.keys(st).filter(k => k !== EU && (micOn || mic(k))).sort((a, b) => mic(b) - mic(a) || (a < b ? -1 : 1)).slice(0, VMAX);
          ids.forEach(id => { if (!pcs[id] && EU < id) call(id).catch(() => {}); });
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
        if (on) Object.keys(pcs).forEach(id => { const pc = pcs[id]; if (!pc.getSenders().some(x => x.track)) { drop(id); if (EU < id) call(id).catch(() => {}); else send(id, 'renego', 1); } });
        if (vch) vch.track({ mic: micOn }).catch(() => {}); emit();
      },
      setSpeaker(on) { spkOn = !!on; Object.values(audios).forEach(a => { a.muted = !spkOn; }); },
      onChange(cb) { cbs.push(cb); emit(); return () => { cbs = cbs.filter(x => x !== cb); }; }
    };
  })();

  window.claude = { use: async name => { const id = await boot; if (!id) return null; return ({ db, user, room, assets, downloads, voice })[name] || null; } };
})();
