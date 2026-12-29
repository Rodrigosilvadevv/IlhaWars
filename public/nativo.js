/* Ilha Wars — ponte com o app de iPhone e Android (Capacitor).
   No navegador este arquivo não faz nada. No app ele cuida de:
   - compras pela App Store / Google Play
   - avisos agendados no aparelho */
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) { window.NATIVO = { on: false }; return; }
  const ios = C.getPlatform() === 'ios';
  const IAP = C.registerPlugin('NativePurchases');
  const LN = C.registerPlugin('LocalNotifications');
  const SL = C.registerPlugin('SocialLogin');
  const CF = window.REINOS_CONFIG || {};
  const temGoogle = !!CF.GOOGLE_WEB_CLIENT_ID && (!ios || !!CF.GOOGLE_IOS_CLIENT_ID);
  let slPronto = null;
  const precos = {};
  let G = null; // funções do jogo: entregar, setVip, ids, vip

  // Entrega primeiro, confirma para a loja depois: se o app fechar no meio, a loja manda a compra de novo.
  async function processar(tx) {
    if (!tx || !G || tx.verificationError) return 'erro';
    if (!ios && tx.purchaseState && !/^(1|PURCHASED)$/i.test(String(tx.purchaseState))) return 'pendente';
    if (tx.productIdentifier === G.vip) {
      const vale = !tx.revocationDate && (tx.expirationDate ? new Date(tx.expirationDate) > new Date() : tx.isActive !== false);
      G.setVip(vale);
      if (ios) await IAP.finishTransaction({ transactionId: tx.transactionId });
      else if (tx.purchaseToken && !tx.isAcknowledged) await IAP.acknowledgePurchase({ purchaseToken: tx.purchaseToken });
      return 'ok';
    }
    if (tx.revocationDate) { if (ios) await IAP.finishTransaction({ transactionId: tx.transactionId }); return 'ok'; }
    G.entregar(tx.productIdentifier, tx.transactionId || tx.purchaseToken);
    if (ios) await IAP.finishTransaction({ transactionId: tx.transactionId });
    else if (tx.purchaseToken) await IAP.consumePurchase({ purchaseToken: tx.purchaseToken });
    return 'ok';
  }
  async function conferirVip() {
    const { purchases } = await IAP.getPurchases(ios ? { productType: 'subs', onlyCurrentEntitlements: true } : { productType: 'subs' });
    const t = (purchases || []).filter(p => p.productIdentifier === G.vip && !p.revocationDate)
      .find(p => p.expirationDate ? new Date(p.expirationDate) > new Date() : p.isActive !== false);
    G.setVip(!!t);
    if (t && !ios && t.purchaseToken && !t.isAcknowledged) await IAP.acknowledgePurchase({ purchaseToken: t.purchaseToken }).catch(() => {});
  }
  async function pendentes() {
    if (ios) { const { transactions } = await IAP.getUnfinishedTransactions(); for (const t of transactions || []) await processar(t).catch(() => {}); }
    else { const { purchases } = await IAP.getPurchases({ productType: 'inapp' }); for (const t of purchases || []) await processar(t).catch(() => {}); }
  }

  window.NATIVO = {
    on: true,
    loja: ios ? 'App Store' : 'Google Play',
    links: '',
    preco: id => precos[id],
    // Login com a tela do próprio celular (o Google não aceita login dentro de página embutida)
    temLogin: p => p === 'apple' ? ios : p === 'google' ? temGoogle : false,
    async login(provider) {
      if (!slPronto) slPronto = SL.initialize({ ...(ios ? { apple: {} } : {}), ...(temGoogle ? { google: { webClientId: CF.GOOGLE_WEB_CLIENT_ID, ...(ios ? { iOSClientId: CF.GOOGLE_IOS_CLIENT_ID, iOSServerClientId: CF.GOOGLE_WEB_CLIENT_ID } : {}) } } : {}) });
      try { await slPronto; const { result } = await SL.login({ provider, options: provider === 'apple' ? { scopes: ['email', 'name'] } : {} }); return result && result.idToken || null; }
      catch (e) { if (/cancel/i.test(String(e && e.message || e))) return null; slPronto = null; throw e; }
    },
    async iniciar(jogo) {
      G = jogo;
      LN.cancel({ notifications: [1, 2, 3, 4].map(id => ({ id })) }).catch(() => {});
      await IAP.configure({ autoFinishTransactions: false });
      await IAP.addListener('transactionUpdated', t => processar(t).catch(() => {}));
      const pega = async (ids, tipo) => { try { const { products } = await IAP.getProducts({ productIdentifiers: ids, productType: tipo }); for (const p of products) if (!precos[p.identifier]) precos[p.identifier] = p.priceString; } catch (e) { console.warn('[loja]', e); } };
      await pega(G.ids, 'inapp'); await pega([G.vip], 'subs');
      await pendentes().catch(() => {});
      await conferirVip().catch(() => {});
    },
    async comprar(id, assinatura) {
      try {
        const o = { productIdentifier: id, productType: assinatura ? 'subs' : 'inapp', autoAcknowledgePurchases: false };
        if (assinatura && !ios) o.planIdentifier = 'mensal';
        const r = await processar(await IAP.purchaseProduct(o));
        if (r === 'erro') throw new Error('compra não verificada');
        return r;
      } catch (e) {
        const m = String((e && (e.code || '')) + ' ' + (e && e.message || e));
        if (/cancel/i.test(m)) return 'cancelada';
        if (/pending/i.test(m)) return 'pendente';
        throw e;
      }
    },
    async restaurar() { await IAP.restorePurchases(); await pendentes().catch(() => {}); await conferirVip(); },
    gerenciar() { IAP.manageSubscriptions().catch(() => {}); },
    async pedirAvisos() { const r = await LN.requestPermissions(); return r.display === 'granted'; },
    async agendar(lista) {
      try {
        await LN.cancel({ notifications: [1, 2, 3, 4].map(id => ({ id })) });
        await LN.schedule({ notifications: lista.map(a => ({ id: a.id, title: a.title, body: a.body, schedule: { at: new Date(a.at) } })) });
      } catch (e) { console.warn('[avisos]', e); }
    },
    limpar() { LN.cancel({ notifications: [1, 2, 3, 4].map(id => ({ id })) }).catch(() => {}); }
  };
})();
