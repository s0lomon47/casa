/* Ca$a — app de contas da família
   Um arquivo só, sem build: abra o index.html por um servidor (ou publique no Netlify). */
(() => {
  'use strict';

  const CFG = window.CASA_CONFIG || {};
  // Modo demonstração SÓ quando o app não foi configurado. Se está configurado e algo
  // não carregou (internet fraca), mostra um aviso para tentar de novo — nunca a família de exemplo.
  const CONFIGURADO = !!(String(CFG.SUPABASE_URL || '').trim() && String(CFG.SUPABASE_ANON_KEY || '').trim());
  const DEMO = !CONFIGURADO;
  const SEM_BIBLIOTECA = CONFIGURADO && !window.supabase;
  const TABLES = ['contas', 'pagamentos', 'mercado_itens', 'aplicacoes', 'aportes', 'desejos'];

  // ---------------------------------------------------------------- utilidades
  const $ = (s, r = document) => r.querySelector(s);
  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const brl = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtNum = (v) => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const parseMoney = (s) => {
    s = String(s ?? '').trim().replace(/[R$\s]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return isNaN(n) ? 0 : Math.round(n * 100) / 100;
  };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }));
  const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const ym = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const addMonths = (m, n) => {
    let [y, mo] = m.split('-').map(Number);
    const t = y * 12 + (mo - 1) + n;
    return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
  };
  const diffMonths = (a, b) => {
    const [ya, ma] = a.split('-').map(Number); const [yb, mb] = b.split('-').map(Number);
    return (yb - ya) * 12 + (mb - ma);
  };
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const monthLabel = (m) => { const [y, mo] = m.split('-').map(Number); const n = MESES[mo - 1]; return n[0].toUpperCase() + n.slice(1) + ' ' + y; };
  const monthShort = (m) => MESES[Number(m.split('-')[1]) - 1].slice(0, 3);
  const daysInMonth = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
  const dateBR = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch { /* sem armazenamento */ } };

  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h3"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 14H5zM9 7a3 3 0 0 1 6 0"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h.01"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'
  };
  const brandName = (sobrenome, tag = 'span') => `<${tag} class="brand-name">Ca<span class="cif">$</span>a${sobrenome ? ` <small>${h(sobrenome)}</small>` : ''}</${tag}>`;

  // ---------------------------------------------------------------- backend: Supabase
  function supaBackend() {
    const url = String(CFG.SUPABASE_URL).trim().replace(/\/(rest|auth)\/v1.*$/, '').replace(/\/+$/, '');
    const sb = window.supabase.createClient(url, String(CFG.SUPABASE_ANON_KEY).trim(), {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const ok = ({ data, error }) => { if (error) throw error; return data; };
    const back = location.origin + location.pathname;
    return {
      async session() { return ok(await sb.auth.getSession()).session; },
      onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
      async signIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); },
      async signUp(email, password, nome) {
        const d = ok(await sb.auth.signUp({ email, password, options: { data: { nome }, emailRedirectTo: back } }));
        return !!d.session;
      },
      async signOut() { await sb.auth.signOut(); },
      async resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: back })); },
      async updatePassword(password) { ok(await sb.auth.updateUser({ password })); },
      async membership() {
        const user = ok(await sb.auth.getUser()).user;
        const m = ok(await sb.from('membros').select('*').eq('user_id', user.id).maybeSingle());
        if (!m) return { user, membro: null };
        const familia = ok(await sb.from('familias').select('*').eq('id', m.familia_id).single());
        const membros = ok(await sb.from('membros').select('*').order('criado_em'));
        return { user, membro: m, familia, membros };
      },
      async criarFamilia(sobrenome, nome) { ok(await sb.rpc('criar_familia', { p_sobrenome: sobrenome, p_nome: nome })); },
      async excluirConta() { ok(await sb.rpc('excluir_minha_conta', { p_confirmacao: 'EXCLUIR' })); await sb.auth.signOut(); },
      async entrarFamilia(codigo, nome) { ok(await sb.rpc('entrar_familia', { p_codigo: codigo, p_nome: nome })); },
      async select(t) { return ok(await sb.from(t).select('*').order('criado_em')); },
      async temColunas(t, cols) { const { error } = await sb.from(t).select(cols).limit(1); return !error; },
      async insert(t, row) { ok(await sb.from(t).insert(row)); },
      async update(t, id, patch) { ok(await sb.from(t).update(patch).eq('id', id)); },
      async remove(t, id) { ok(await sb.from(t).delete().eq('id', id)); },
      async updateFamilia(id, patch) { ok(await sb.from('familias').update(patch).eq('id', id)); },
      async updateMembro(userId, patch) { ok(await sb.from('membros').update(patch).eq('user_id', userId)); },
      subscribe(cb) { sb.channel('casa').on('postgres_changes', { event: '*', schema: 'public' }, cb).subscribe(); }
    };
  }

  // ---------------------------------------------------------------- backend: demonstração (só neste navegador)
  function demoBackend() {
    const KEY = 'casa-demo-v4';
    const now = () => new Date().toISOString();
    // Família fictícia, com valores inventados, só para demonstração
    const seed = () => {
      const f = { id: uuid(), sobrenome: 'Silva', codigo_convite: 'DEMO42', limite_mercado: 900, aporte_mensal: 1000, meta_reserva: 15000, saldo_desde: null, saldo_inicial: 0 };
      const me = { user_id: 'demo-user', familia_id: f.id, nome: 'Ana', criado_em: now() };
      const c = (nome, valor, natureza, tipo, quem, recorrencia = 'mensal', parcelas = null) =>
        ({ id: uuid(), familia_id: f.id, nome, valor, natureza, tipo, quem, dia: 10, recorrencia, inicio: ym(), parcelas, fim: null, criado_em: now() });
      const apl = { id: uuid(), familia_id: f.id, nome: 'Reserva de emergência', instituicao: 'CDB liquidez diária', pct_cdi: 100, saldo_base: 6500, data_base: todayISO(), base_atualizada_em: now(), criado_em: now() };
      const it = (nome, valor, ativo = true, quantidade = 1) => ({ id: uuid(), familia_id: f.id, nome, valor, ativo, categoria: '', quantidade, volta_em: null, criado_em: now() });
      return {
        session: { user: { id: 'demo-user', email: 'demo@exemplo.com', user_metadata: { nome: 'Ana' } } },
        familia: f, membros: [me, { user_id: 'demo-2', familia_id: f.id, nome: 'João', criado_em: now() }],
        tables: {
          contas: [
            c('Salário Ana', 4200, 'receita', 'Salário', 'Ana'), c('Salário João', 3500, 'receita', 'Salário', 'João'),
            c('Aluguel', 1500, 'despesa', 'Fixa', 'Casa'), c('Condomínio', 380, 'despesa', 'Fixa', 'Casa'),
            c('Energia', 210, 'despesa', 'Fixa', 'Casa'), c('Internet', 110, 'despesa', 'Fixa', 'Casa'),
            c('Plano de saúde', 420, 'despesa', 'Fixa', 'Casa'), c('Escola', 600, 'despesa', 'Fixa', 'Casa'),
            c('Financiamento do carro', 890, 'despesa', 'Parcela', 'Casa', 'parcelado', 10),
            c('Cartão', 650, 'despesa', 'Cartão', 'Ana'), c('Streaming', 55, 'despesa', 'Cartão', 'João')
          ],
          pagamentos: [],
          mercado_itens: [it('Arroz 5 kg', 28.90), it('Feijão 1 kg', 8.50), it('Café 500 g', 18.90), it('Leite', 59.88, true, 12),
            it('Carne', 120), it('Frango', 45), it('Frutas e verduras', 60), it('Produtos de limpeza', 55, false), it('Higiene', 48), it('Azeite', 32, false)],
          aplicacoes: [apl],
          aportes: [],
          desejos: [
            { id: uuid(), familia_id: f.id, nome: 'Ar-condicionado do quarto', valor: 2200, prioridade: 'alta', ordem: 1, link: '', quem: 'Casa', comprado: false, comprado_em: null, criado_em: now() },
            { id: uuid(), familia_id: f.id, nome: 'Sofá novo', valor: 3500, prioridade: 'media', ordem: 2, link: '', quem: 'Casa', comprado: false, comprado_em: null, criado_em: now() },
            { id: uuid(), familia_id: f.id, nome: 'Air fryer', valor: 450, prioridade: 'baixa', ordem: 3, link: '', quem: 'Casa', comprado: false, comprado_em: null, criado_em: now() }
          ]
        }
      };
    };
    let db;
    try { db = JSON.parse(lsGet(KEY) || 'null'); } catch { db = null; }
    if (!db) db = seed();
    const save = () => lsSet(KEY, JSON.stringify(db));
    save();
    const tick = () => Promise.resolve();
    return {
      async session() { return db.session; },
      onAuth() { /* nada na demonstração */ },
      async signIn() { if (!db.session) { db = seed(); save(); } },
      async signUp() { db = seed(); save(); return true; },
      async signOut() { db = { session: null }; save(); },
      async resetPassword() { await tick(); },
      async updatePassword() { await tick(); },
      async membership() {
        const me = db.membros?.find((m) => m.user_id === 'demo-user');
        return { user: db.session?.user, membro: me || null, familia: db.familia, membros: db.membros || [] };
      },
      async criarFamilia() { db = seed(); save(); },
      async excluirConta() { db = { session: null }; save(); },
      async entrarFamilia() { db = seed(); save(); },
      async select(t) { return JSON.parse(JSON.stringify(db.tables?.[t] || [])); },
      async temColunas() { return true; },
      async insert(t, row) { (db.tables[t] = db.tables[t] || []).push({ criado_em: now(), ...row }); save(); },
      async update(t, id, patch) { const r = db.tables[t].find((x) => x.id === id); if (r) Object.assign(r, patch); save(); },
      async remove(t, id) {
        db.tables[t] = db.tables[t].filter((x) => x.id !== id);
        if (t === 'contas') db.tables.pagamentos = db.tables.pagamentos.filter((p) => p.conta_id !== id);
        if (t === 'aplicacoes') db.tables.aportes = db.tables.aportes.filter((p) => p.aplicacao_id !== id);
        save();
      },
      async updateFamilia(id, patch) { Object.assign(db.familia, patch); save(); },
      async updateMembro(userId, patch) { const m = db.membros.find((x) => x.user_id === userId); if (m) Object.assign(m, patch); save(); },
      subscribe() { /* nada na demonstração */ }
    };
  }

  const API = DEMO ? demoBackend() : (SEM_BIBLIOTECA ? null : supaBackend());

  // ---------------------------------------------------------------- estado
  const S = {
    phase: 'loading',          // loading | auth | onboarding | app | recovery
    authView: 'login',         // login | signup | forgot
    onboardTab: 'criar',
    view: 'contas',
    mes: ym(),
    user: null, membro: null, familia: null, membros: [],
    data: { contas: [], pagamentos: [], mercado_itens: [], aplicacoes: [], aportes: [], desejos: [] },
    semDesejos: false,
    v4: false,            // banco já tem as colunas da atualização 4?
    abaMercado: 'lista',  // lista | casa
    verPagas: false, verComprados: false, desfazer: null,
    cdi: null,
    sheet: null,
    installEvt: null,
    pendingRender: false,
    msg: ''
  };
  const VIEWS = ['contas', 'mercado', 'desejos', 'reserva', 'ajustes'];

  // ---------------------------------------------------------------- cálculos
  function ativaNoMes(c, m) {
    if (m < c.inicio) return false;
    if (c.fim && m > c.fim) return false;
    if (c.recorrencia === 'unica') return m === c.inicio;
    if (c.recorrencia === 'parcelado') return diffMonths(c.inicio, m) < (Number(c.parcelas) || 1);
    return true;
  }
  function contasDoMes(m) {
    return S.data.contas.filter((c) => ativaNoMes(c, m)).map((c) => {
      const p = S.data.pagamentos.find((x) => x.conta_id === c.id && x.mes === m);
      const dia = Math.min(Number(c.dia) || 1, daysInMonth(m));
      return {
        ...c, dia, mes: m, pago: !!p && p.pago !== false, pagId: p ? p.id : null, ajustado: !!(p && p.ajustado),
        valorMes: p && p.valor != null ? Number(p.valor) : Number(c.valor),
        parcelaTxt: c.recorrencia === 'parcelado' ? `${diffMonths(c.inicio, m) + 1}/${c.parcelas}` : ''
      };
    });
  }
  function resumo(m) {
    const l = contasDoMes(m);
    const rec = l.filter((c) => c.natureza === 'receita');
    const des = l.filter((c) => c.natureza === 'despesa');
    const R = sum(rec, (c) => c.valorMes); const D = sum(des, (c) => c.valorMes);
    const aPagar = sum(des.filter((c) => !c.pago), (c) => c.valorMes);
    return { l, rec, des, R, D, sobra: R - D, aPagar, pago: D - aPagar };
  }
  // Saldo que passa de um mês para o seguinte
  const temSaldoCols = () => !!S.familia && Object.prototype.hasOwnProperty.call(S.familia, 'saldo_desde');
  function inicioSaldo() {
    const f = S.familia || {};
    if (/^\d{4}-\d{2}$/.test(String(f.saldo_desde || ''))) return f.saldo_desde;
    return S.data.contas.map((c) => c.inicio).filter(Boolean).sort()[0] || ym();
  }
  function saldoAnterior(m) {
    const base = inicioSaldo();
    if (m < base) return 0;
    let saldo = Number(S.familia?.saldo_inicial) || 0;
    let k = base; let n = 0;
    for (; k < m && n < 600; k = addMonths(k, 1), n++) saldo += resumo(k).sobra;
    return Math.round(saldo * 100) / 100;
  }
  function balanco(m) { const r = resumo(m); const ant = saldoAnterior(m); return { ...r, ant, final: Math.round((ant + r.sobra) * 100) / 100, base: inicioSaldo() }; }
  const nomeMes = (m) => MESES[Number(m.slice(5)) - 1];

  function prazo(c, m) {
    // dias até vencer: negativo = atrasada; null = mês futuro
    const hoje = ym();
    if (m > hoje) return null;
    if (m < hoje) return -999;
    return c.dia - new Date().getDate();
  }
  // Despesas em aberto que pedem atenção: atrasadas (de qualquer mês até 1 ano atrás) e as que vencem em até 3 dias
  function vencendo() {
    const hoje = ym(); const out = [];
    const inicios = S.data.contas.map((c) => c.inicio).sort();
    let m = inicios[0] && inicios[0] < hoje ? inicios[0] : hoje;
    if (diffMonths(m, hoje) > 12) m = addMonths(hoje, -12);
    for (; m <= hoje; m = addMonths(m, 1)) {
      for (const c of contasDoMes(m)) {
        if (c.natureza !== 'despesa' || c.pago) continue;
        const dias = prazo(c, m);
        if (dias !== null && dias <= 3) out.push({ ...c, dias });
      }
    }
    return out.sort((a, b) => a.mes.localeCompare(b.mes) || a.dias - b.dias);
  }
  const CATS = ['Alimentos', 'Carnes e frios', 'Hortifrúti', 'Padaria e laticínios', 'Bebidas', 'Higiene', 'Limpeza', 'Casa', 'Pet', 'Outros'];
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // Palavras que indicam a categoria ("=" na frente = palavra inteira)
  const CAT_KW = [
    ['Limpeza', ['agua sanitaria', 'detergente', 'sabao', 'amaciante', 'desinfetante', 'esponja', 'limpeza', 'alvejante', 'multiuso', 'saco de lixo', 'lustra', 'limpa', 'candida', 'bombril', '=pano']],
    ['Alimentos', ['leite condensado', 'creme de leite', 'leite em po', 'arroz', 'feijao', 'macarrao', 'massa', 'farinha', 'acucar', '=sal', 'oleo', 'azeite', 'cafe', 'molho', 'tempero', 'biscoito', 'bolacha', 'cereal', 'aveia', 'milho', 'ervilha', 'extrato', 'achocolatado', 'miojo', 'granola', '=mel', 'vinagre', 'maionese', 'ketchup', 'mostarda', 'atum', 'sardinha', '=ovo', '=ovos', 'chocolate', 'pipoca', 'lentilha', 'fuba', 'polvilho', 'gelatina', '=doce', 'salgadinho']],
    ['Carnes e frios', ['carne', 'frango', 'peixe', 'linguica', 'bacon', 'presunto', 'queijo', 'mortadela', 'salsicha', 'hamburguer', '=gado', 'costela', 'picanha', '=file', 'coxa', '=peito', 'patinho', 'alcatra', 'salame', 'calabresa']],
    ['Hortifrúti', ['fruta', 'verdura', 'legume', 'banana', '=maca', 'tomate', 'cebola', '=alho', 'batata', 'alface', 'cenoura', 'laranja', 'limao', 'mamao', '=uva', 'abacaxi', 'melancia', 'morango', 'couve', 'brocolis', 'pepino', 'abobrinha', 'hortifruti']],
    ['Padaria e laticínios', ['=pao', '=paes', 'leite', 'iogurte', 'manteiga', 'margarina', 'requeijao', '=bolo', '=nata', 'torrada']],
    ['Bebidas', ['=agua', 'suco', 'refrigerante', '=refri', 'cerveja', 'vinho', '=cha', 'energetico']],
    ['Higiene', ['sabonete', 'shampoo', 'xampu', 'condicionador', 'pasta de dente', 'creme dental', 'escova', 'papel higienico', 'desodorante', 'absorvente', 'fralda', 'barbeador', 'higiene', 'fio dental', 'algodao', 'cotonete']],
    ['Casa', ['lampada', 'pilha', '=vela', 'fosforo', 'papel toalha', 'guardanapo', 'papel aluminio']],
    ['Pet', ['racao', '=areia', '=pet', '=gato', 'cachorro']]
  ];
  function categoriaSugerida(nome) {
    const n = norm(nome);
    for (const [cat, kws] of CAT_KW) for (const k of kws) {
      const exato = k[0] === '='; const kw = exato ? k.slice(1) : k;
      if (new RegExp('(^|[^a-z])' + kw + (exato ? '($|[^a-z])' : '')).test(n)) return cat;
    }
    return 'Outros';
  }
  const catDe = (i) => (i.categoria && CATS.includes(i.categoria) ? i.categoria : categoriaSugerida(i.nome));
  const qtdDe = (i) => Math.max(1, parseInt(i.quantidade, 10) || 1);

  // CDI do Banco Central (série 12 = taxa diária; 4389 = taxa anual)
  const bcbDate = (iso) => dateBR(iso);
  async function fetchJSON(url, ms = 8000) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  async function loadCDI() {
    const fallback = Number(CFG.CDI_ANUAL_RESERVA) || 13.65;
    const cdi = { fonte: 'estimado', anual: fallback, daily: null };
    try {
      const a = await fetchJSON('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json');
      const v = parseFloat(String(a?.[0]?.valor).replace(',', '.'));
      if (v > 0) { cdi.anual = v; cdi.fonte = 'bcb'; }
    } catch { /* usa a reserva */ }
    const datas = [...S.data.aplicacoes.map((a) => a.data_base), ...S.data.aportes.map((a) => a.data)].filter(Boolean).sort();
    const ini = datas[0];
    if (ini && ini < todayISO()) {
      try {
        const rows = await fetchJSON(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=${bcbDate(ini)}&dataFinal=${bcbDate(todayISO())}`);
        cdi.daily = rows.map((r) => { const [d, mo, y] = r.data.split('/'); return [`${y}-${mo}-${d}`, parseFloat(String(r.valor).replace(',', '.'))]; });
      } catch { /* sem série diária: usa a taxa anual */ }
    }
    S.cdi = cdi;
  }
  function fator(fromISO, pct) {
    const p = (Number(pct) || 100) / 100;
    const hoje = todayISO();
    if (!fromISO || fromISO >= hoje) return 1;
    const cdi = S.cdi || { anual: Number(CFG.CDI_ANUAL_RESERVA) || 13.65 };
    if (cdi.daily && cdi.daily.length) {
      let f = 1;
      for (const [d, r] of cdi.daily) if (d > fromISO && d <= hoje) f *= 1 + (r / 100) * p;
      return f;
    }
    const dias = (new Date(hoje) - new Date(String(fromISO).slice(0, 10))) / 86400000;
    return Math.pow(1 + cdi.anual / 100, (dias / 365) * p);
  }
  function aplicacaoInfo(a) {
    const ap = S.data.aportes.filter((x) => x.aplicacao_id === a.id && String(x.criado_em || '') > String(a.base_atualizada_em || ''));
    const aportado = Number(a.saldo_base) + sum(ap, (x) => x.valor);
    const estimado = Number(a.saldo_base) * fator(a.data_base, a.pct_cdi) + sum(ap, (x) => Number(x.valor) * fator(x.data, a.pct_cdi));
    return { aportado, estimado, rendeu: estimado - aportado };
  }
  function reservaTotais() {
    const infos = S.data.aplicacoes.map((a) => ({ a, ...aplicacaoInfo(a) }));
    const estimado = sum(infos, (i) => i.estimado); const aportado = sum(infos, (i) => i.aportado);
    const mesAtual = ym();
    const aporteMes = sum(S.data.aportes.filter((x) => String(x.data).slice(0, 7) === mesAtual), (x) => x.valor);
    const meta = Number(S.familia?.meta_reserva) || 0; const plano = Number(S.familia?.aporte_mensal) || 0;
    return { infos, estimado, aportado, rendeu: estimado - aportado, aporteMes, meta, plano, falta: Math.max(0, plano - aporteMes) };
  }
  function projecao(saldo, plano, meses = 12) {
    const anual = S.cdi?.anual || Number(CFG.CDI_ANUAL_RESERVA) || 13.65;
    const r = Math.pow(1 + anual / 100, 1 / 12) - 1;
    const out = []; let s = saldo; let m = ym();
    for (let i = 0; i < meses; i++) { m = addMonths(m, 1); s = s * (1 + r) + plano; out.push({ m, v: s }); }
    return out;
  }

  // ---------------------------------------------------------------- dados
  async function loadAll() {
    const mb = await API.membership();
    S.user = mb.user; S.membro = mb.membro;
    if (!mb.membro) { S.phase = 'onboarding'; return; }
    S.familia = mb.familia; S.membros = mb.membros || [];
    const res = await Promise.all(TABLES.map((t) => t === 'desejos'
      ? API.select(t).then((r) => { S.semDesejos = false; return r; }).catch(() => { S.semDesejos = true; return []; })
      : API.select(t)));
    TABLES.forEach((t, i) => { S.data[t] = res[i] || []; });
    if (!S.v4) {
      S.v4 = (await API.temColunas('mercado_itens', 'categoria,quantidade,volta_em').catch(() => false))
        && (await API.temColunas('pagamentos', 'pago,ajustado').catch(() => false));
    }
    S.phase = 'app';
    // Itens "em casa" com data para voltar: quando o mês chega, voltam sozinhos para a lista
    if (S.v4) S.data.mercado_itens.filter((i) => !i.ativo && /^\d{4}-\d{2}$/.test(String(i.volta_em || '')) && i.volta_em <= ym())
      .forEach((i) => upd('mercado_itens', i.id, { ativo: true, volta_em: null }));
  }
  let reloadTimer = null;
  function scheduleReload() {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(async () => {
      try { await loadAll(); safeRender(); } catch (e) { console.warn(e); }
    }, 400);
  }
  // Alteração otimista: muda na tela já, grava em seguida
  async function mut(fn, rollbackMsg = 'Não consegui salvar. Confira a internet e tente de novo.') {
    try { await fn(); } catch (e) { console.error(e); toast(rollbackMsg); await loadAll().catch(() => {}); render(); }
  }
  // Colunas da atualização 4: enquanto o banco não tiver, o app não envia esses campos
  const V4_COLS = { mercado_itens: ['categoria', 'quantidade', 'volta_em'], pagamentos: ['pago', 'ajustado'] };
  const limpa = (t, row) => { if (S.v4 || !V4_COLS[t]) return row; const r = { ...row }; V4_COLS[t].forEach((k) => delete r[k]); return r; };
  const ins = (t, row) => { row.id = row.id || uuid(); row.familia_id = S.familia.id; row.criado_em = row.criado_em || new Date().toISOString(); S.data[t].push(row); return mut(() => API.insert(t, limpa(t, row))); };
  const upd = (t, id, patch) => {
    const r = S.data[t].find((x) => x.id === id); if (r) Object.assign(r, patch);
    const envio = limpa(t, patch); if (!Object.keys(envio).length) return Promise.resolve();
    return mut(() => API.update(t, id, envio));
  };
  const del = (t, id) => {
    S.data[t] = S.data[t].filter((x) => x.id !== id);
    if (t === 'contas') S.data.pagamentos = S.data.pagamentos.filter((p) => p.conta_id !== id);
    if (t === 'aplicacoes') S.data.aportes = S.data.aportes.filter((p) => p.aplicacao_id !== id);
    return mut(() => API.remove(t, id));
  };

  // ---------------------------------------------------------------- avisos
  let toastTimer;
  function toast(msg, desfazer) {
    const el = $('#toast');
    el.innerHTML = `<span>${h(msg)}</span>${desfazer ? '<button type="button" data-toast-undo>Desfazer</button>' : ''}`;
    el.hidden = false; S.desfazer = desfazer || null;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; S.desfazer = null; }, desfazer ? 5000 : 3200);
  }
  async function avisarVencimentos() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const v = vencendo(); if (!v.length) return;
    const key = 'casa-aviso-' + todayISO(); if (lsGet(key)) return; lsSet(key, '1');
    const atras = v.filter((c) => c.dias < 0).length;
    const title = atras ? `${atras} conta${atras > 1 ? 's' : ''} atrasada${atras > 1 ? 's' : ''}` : `${v.length} conta${v.length > 1 ? 's vencem' : ' vence'} em breve`;
    const body = v.slice(0, 4).map((c) => `${c.nome} · ${brl(c.valorMes)} · dia ${pad(c.dia)}/${c.mes.slice(5)}`).join('\n');
    try {
      const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'casa-vencimentos' });
      else new Notification(title, { body, icon: 'icons/icon-192.png' });
    } catch { /* sem aviso */ }
  }

  // ---------------------------------------------------------------- telas de entrada
  function authScreen() {
    const v = S.authView;
    const logo = `<div class="auth-logo"><img src="icons/icon.svg" alt=""><h1>Ca<span class="cif">$</span>a</h1><p>As contas da família num lugar só. O que um lança, o outro vê na hora.</p></div>`;
    const err = S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : '';
    if (v === 'signup') return `<div class="auth"><div class="auth-box">${logo}
      <form class="form" data-form="signup">
        <div class="field"><label for="su-nome">Seu nome</label><input class="input" id="su-nome" name="nome" autocomplete="given-name" required></div>
        <div class="field"><label for="su-email">E-mail</label><input class="input" id="su-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="su-senha">Senha (mínimo 6 caracteres)</label><input class="input" id="su-senha" name="senha" type="password" minlength="6" autocomplete="new-password" required></div>
        ${err}<button class="btn primary block" type="submit">Criar conta</button>
        <p class="hint">Ao criar a conta você concorda com a <a href="privacidade.html">política de privacidade e os termos de uso</a>.</p>
      </form>
      <button class="linkbtn" data-act="auth-view" data-v="login">Já tenho conta · Entrar</button></div></div>`;
    if (v === 'forgot') return `<div class="auth"><div class="auth-box">${logo}
      <form class="form" data-form="forgot">
        <div class="field"><label for="fg-email">E-mail da sua conta</label><input class="input" id="fg-email" name="email" type="email" autocomplete="email" required></div>
        ${err}<button class="btn primary block" type="submit">Enviar link para nova senha</button>
      </form>
      <button class="linkbtn" data-act="auth-view" data-v="login">Voltar para entrar</button></div></div>`;
    if (v === 'sent') return `<div class="auth"><div class="auth-box">${logo}
      <div class="card"><h2>Confira seu e-mail</h2><p class="muted" style="margin:0">${h(S.msg)}</p></div>
      <button class="btn primary block" data-act="auth-view" data-v="login">Ir para entrar</button></div></div>`;
    return `<div class="auth"><div class="auth-box">${logo}
      <form class="form" data-form="login">
        <div class="field"><label for="li-email">E-mail</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="li-senha">Senha</label><input class="input" id="li-senha" name="senha" type="password" autocomplete="current-password" required></div>
        ${err}<button class="btn primary block" type="submit">Entrar</button>
      </form>
      <div class="row"><button class="linkbtn" data-act="auth-view" data-v="signup">Criar conta</button><button class="linkbtn" data-act="auth-view" data-v="forgot">Esqueci a senha</button></div>
      <div class="row small"><a href="privacidade.html">Privacidade e termos de uso</a>${temaBtn()}</div>
    </div></div>`;
  }
  function recoveryScreen() {
    return `<div class="auth"><div class="auth-box"><div class="auth-logo"><img src="icons/icon.svg" alt=""><h1>Nova senha</h1></div>
      <form class="form" data-form="newpass">
        <div class="field"><label for="np">Nova senha (mínimo 6 caracteres)</label><input class="input" id="np" name="senha" type="password" minlength="6" autocomplete="new-password" required></div>
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <button class="btn primary block" type="submit">Salvar nova senha</button>
      </form></div></div>`;
  }
  function onboardingScreen() {
    const nome = S.user?.user_metadata?.nome || '';
    const criar = S.onboardTab === 'criar';
    return `<div class="auth"><div class="auth-box">
      <div class="auth-logo"><span class="label orange">Bem-vindo</span><h1 style="font-size:30px;line-height:1.15">Vamos criar a Ca$a da sua família</h1></div>
      <div class="seg" role="group" aria-label="Como começar">
        <button data-act="onb-tab" data-v="criar" aria-pressed="${criar}">Criar família</button>
        <button data-act="onb-tab" data-v="codigo" aria-pressed="${!criar}">Tenho um código</button>
      </div>
      ${criar ? `
      <div class="preview-name"><img src="icons/icon.svg" alt=""><span class="brand-name">Ca<span class="cif">$</span>a <small id="pv-sobrenome">Sua família</small></span></div>
      <form class="form" data-form="criar-familia">
        <div class="field"><label for="ob-sobrenome">Sobrenome da família</label><input class="input" id="ob-sobrenome" name="sobrenome" placeholder="Ex.: Silva" required data-live="sobrenome"></div>
        <div class="field"><label for="ob-nome">Seu nome</label><input class="input" id="ob-nome" name="nome" value="${h(nome)}" required></div>
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <button class="btn primary block" type="submit">Criar minha Ca$a</button>
        <p class="hint">Depois você pega o código de convite em Ajustes e manda para quem mora com você.</p>
      </form>` : `
      <form class="form" data-form="entrar-familia">
        <div class="field"><label for="ob-codigo">Código de convite</label><input class="input" id="ob-codigo" name="codigo" placeholder="Ex.: 7F3A2C" autocapitalize="characters" required style="text-transform:uppercase;letter-spacing:.15em;font-weight:700"></div>
        <div class="field"><label for="ob-nome2">Seu nome</label><input class="input" id="ob-nome2" name="nome" value="${h(nome)}" required></div>
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <button class="btn primary block" type="submit">Entrar na família</button>
        <p class="hint">Quem criou a família encontra o código em Ajustes.</p>
      </form>`}
      <button class="linkbtn" data-act="logout">Sair</button>
    </div></div>`;
  }

  // ---------------------------------------------------------------- app: estrutura
  function navLinks() {
    const items = [['contas', 'Contas', I.home], ['mercado', 'Mercado', I.cart], ['desejos', 'Desejos', I.gift], ['reserva', 'Reserva', I.trend]];
    return items.map(([v, l, ic]) => `<a class="navlink" href="#${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ic}<span>${l}</span></a>`).join('');
  }
  const temaEscuro = () => { const t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; };
  const temaBtn = () => temaEscuro()
    ? `<button class="iconbtn" data-act="tema-toggle" aria-label="Usar tema claro" title="Tema claro">${I.sun}</button>`
    : `<button class="iconbtn" data-act="tema-toggle" aria-label="Usar tema escuro" title="Tema escuro">${I.moon}</button>`;
  const vibrar = () => { try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* sem vibração */ } };
  // O que sobra no mês atual: fica no topo das outras telas, para nunca perder de vista
  function sobraPill() {
    if (S.view === 'contas' || S.view === 'ajustes') return '';
    const m = ym(); const b = balanco(m); if (!b.l.length && !b.ant) return '';
    return `<a class="sobra-pill" href="#contas" data-act="ir-hoje" aria-label="${b.final >= 0 ? 'Sobra' : 'Falta'} de ${nomeMes(m)}: ${brl(Math.abs(b.final))}. Abrir as contas">
      <span>${b.final >= 0 ? 'Sobra' : 'Falta'} de ${nomeMes(m)}</span><b class="num ${b.final >= 0 ? 'green' : 'danger'}">${brl(Math.abs(b.final))}</b></a>`;
  }
  function shell(inner) {
    const titulos = { contas: 'Contas', mercado: 'Lista de compras', desejos: 'Desejos', reserva: 'Reserva', ajustes: 'Ajustes' };
    const desejo = S.view === 'desejos' && !S.semDesejos;
    const fab = S.view === 'contas' ? `<button class="fab" data-act="novo" aria-label="Lançar conta, gasto ou entrada">${I.plus}<span>Lançar</span></button>`
      : desejo ? `<button class="fab" data-act="novo-desejo" aria-label="Novo desejo">${I.plus}<span>Desejo</span></button>` : '';
    return `${DEMO ? '<div class="demo-banner">Modo demonstração · dados de exemplo salvos só neste navegador</div>' : ''}
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><img src="icons/icon.svg" alt="">${brandName(S.familia?.sobrenome)}</div>
        <nav aria-label="Menu">${navLinks()}<a class="navlink" href="#ajustes" ${S.view === 'ajustes' ? 'aria-current="page"' : ''}>${I.gear}<span>Ajustes</span></a></nav>
        <div class="side-foot">${desejo ? `<button class="btn primary" data-act="novo-desejo">${I.plus} Novo desejo</button>` : `<button class="btn primary" data-act="novo">${I.plus} Lançar</button>`}<span>Olá, ${h(S.membro?.nome || '')}</span></div>
      </aside>
      <div class="content">
        <header class="topbar">
          <a class="brand" href="#contas"><img src="icons/icon.svg" alt="">${brandName(S.familia?.sobrenome)}</a>
          <h1>${titulos[S.view] || ''}</h1>
          <div class="actions">${sobraPill()}<a class="iconbtn" href="#ajustes" aria-label="Ajustes">${I.gear}</a></div>
          ${S.view === 'mercado' ? resumoMercadoFixo() : ''}
        </header>
        <main id="main">${inner}</main>
      </div>
    </div>
    <nav class="bottomnav" aria-label="Menu">${navLinks()}</nav>
    ${fab}`;
  }

  // ---------------------------------------------------------------- Contas (tela principal)
  // Uma conta só, igual em todo o app:
  //   Dinheiro do mês (o que sobrou do mês anterior + entradas) − Já pago − Falta pagar = Sobra no fim do mês
  function resumoMes(m) {
    const b = balanco(m);
    const atual = m === ym();
    // contas de meses anteriores que ficaram sem pagar aparecem no mês atual, para pagar daqui mesmo
    const atrasadas = atual ? vencendo().filter((c) => c.mes < m) : [];
    const abertas = b.des.filter((c) => !c.pago).sort((x, y) => (x.dia - y.dia) || (y.valorMes - x.valorMes));
    const pagas = b.des.filter((c) => c.pago).sort((x, y) => (x.dia - y.dia) || (y.valorMes - x.valorMes));
    const aPagar = [...atrasadas, ...abertas];
    const vAtras = sum(atrasadas, (c) => c.valorMes);
    const sobrouAntes = Math.round((b.ant + vAtras) * 100) / 100;   // o que veio do mês anterior, sem descontar o que ainda não foi pago
    return {
      b, atual, aPagar, pagas, receitas: b.rec.slice().sort((x, y) => (x.dia - y.dia) || (y.valorMes - x.valorMes)),
      sobrouAntes, mostraAntes: sobrouAntes !== 0 || m > b.base,
      dinheiro: Math.round((sobrouAntes + b.R) * 100) / 100,
      pago: sum(pagas, (c) => c.valorMes), falta: sum(aPagar, (c) => c.valorMes),
      sobra: b.final
    };
  }
  // Quando vence, em palavras: "vence hoje", "em 3 dias", "venceu há 2 dias"
  function quando(c) {
    const m = c.mes || S.mes;
    if (c.pago) return { txt: 'paga', cls: 'ok', g: 'paga' };
    const d = prazo(c, m);
    if (d === null) return { txt: `dia ${c.dia}`, cls: '', g: 'depois' };
    if (d < 0) return { txt: m < ym() ? `venceu ${pad(c.dia)}/${m.slice(5)}` : d === -1 ? 'venceu ontem' : `venceu há ${-d} dias`, cls: 'late', g: 'atrasada' };
    if (d === 0) return { txt: 'vence hoje', cls: 'soon', g: 'semana' };
    if (d === 1) return { txt: 'vence amanhã', cls: 'soon', g: 'semana' };
    if (d <= 7) return { txt: `em ${d} dias`, cls: 'soon', g: 'semana' };
    return { txt: `dia ${c.dia}`, cls: '', g: 'depois' };
  }
  function linhaConta(c) {
    const mesAttr = c.mes && c.mes !== S.mes ? ` data-mes="${c.mes}"` : '';
    const abre = `data-act="editar-conta" data-id="${c.id}"${mesAttr}`;
    if (c.natureza === 'receita') {
      const sub = [`dia ${c.dia}`, c.quem !== 'Casa' && c.quem, c.tipo !== 'Salário' && c.tipo, c.parcelaTxt && `parcela ${c.parcelaTxt}`].filter(Boolean).join(' · ');
      return `<div class="item">
        <span class="entra" aria-hidden="true"><i>${I.plus}</i></span>
        <div class="body" ${abre} role="button" tabindex="0" aria-label="Editar ${h(c.nome)}"><span class="title">${h(c.nome)}</span><span class="sub">${h(sub)}${c.ajustado ? ' · valor só deste mês' : ''}</span></div>
        <div class="end" ${abre}><span class="val num green">+ ${brl(c.valorMes)}</span></div>
      </div>`;
    }
    const q = quando(c);
    const sub = [c.tipo, c.quem !== 'Casa' && c.quem, c.parcelaTxt && `parcela ${c.parcelaTxt}`].filter(Boolean).join(' · ');
    return `<div class="item ${c.pago ? 'done' : ''} ${q.cls === 'late' ? 'late' : ''}">
      <button class="circ ${c.pago ? 'on' : ''}" data-act="pagar" data-id="${c.id}"${mesAttr} aria-pressed="${c.pago}" aria-label="${c.pago ? 'Desmarcar como paga' : 'Marcar como paga'}: ${h(c.nome)}"><i>${I.check}</i></button>
      <div class="body" ${abre} role="button" tabindex="0" aria-label="Editar ${h(c.nome)}"><span class="title">${h(c.nome)}</span><span class="sub">${h(sub)}${c.ajustado ? ' · valor só deste mês' : ''}</span></div>
      <div class="end" ${abre}><span class="val num">${brl(c.valorMes)}</span><span class="tag ${q.cls}">${q.txt}</span></div>
    </div>`;
  }
  // Ajuste do que sobrou do mês anterior: guarda a diferença como um lançamento "Ajuste de saldo" naquele mês
  const NOME_AJUSTE = 'Ajuste de saldo';
  const ajusteDoMes = (m) => S.data.contas.find((c) => c.nome === NOME_AJUSTE && c.recorrencia === 'unica' && c.inicio === m);
  function sheetSobra() {
    const d = S.sheet.draft;
    return `<div class="sheet-head"><h2>Quanto sobrou de ${nomeMes(d.mesAnt)}?</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="sobra">
        <p class="small muted" style="margin:0">Pelo que está lançado, ${d.atual >= 0 ? 'sobraram' : 'faltaram'} <b>${brl(Math.abs(d.atual))}</b>. Se no banco o valor é outro (teve um gasto que ninguém lançou, por exemplo), digite o valor certo.</p>
        <div class="valor-box"><label for="s-valor">Valor de verdade</label><input class="input bigvalue num ${d.sinal === 'menos' ? 'danger' : 'green'}" id="s-valor" name="valor" inputmode="numeric" data-money value="${fmtNum(Math.abs(d.atual))}"></div>
        <div class="seg" role="group" aria-label="Sobrou ou faltou">
          <button type="button" data-act="draft" data-k="sinal" data-v="mais" aria-pressed="${d.sinal !== 'menos'}">Sobrou</button>
          <button type="button" data-act="draft" data-k="sinal" data-v="menos" aria-pressed="${d.sinal === 'menos'}">Faltou</button>
        </div>
        <span class="hint">A diferença entra como "${NOME_AJUSTE}" em ${nomeMes(d.mesAnt)} e tudo se recalcula.</span>
        <div class="sheet-foot"><button class="btn primary" type="submit">Salvar</button></div>
      </form>`;
  }
  // Cartão do topo: quanto vai sobrar, com a barra de para onde vai o dinheiro
  function heroMes(r) {
    const mes = nomeMes(S.mes);
    const top = `<div class="hero-top">
        <div class="mes-nav"><button class="iconbtn" data-act="mes" data-v="-1" aria-label="Mês anterior">${I.left}</button><b>${monthLabel(S.mes)}</b><button class="iconbtn" data-act="mes" data-v="1" aria-label="Próximo mês">${I.right}</button></div>
        ${S.mes !== ym() ? '<button class="hoje-btn" data-act="ir-hoje">Voltar para hoje</button>' : ''}
      </div>`;
    if (!r) return `<section class="hero o1">${top}</section>`;
    const pos = r.sobra >= 0;
    const n = r.aPagar.length;
    const passado = S.mes < ym();
    let kick; let frase;
    if (!pos) { kick = passado && !n ? 'Faltou' : 'Vai faltar'; frase = 'o dinheiro do mês não cobre todas as contas'; }
    else if (!n) { kick = 'Sobra'; frase = r.pagas.length ? `todas as contas de ${mes} estão pagas` : `nenhuma conta para pagar em ${mes}`; }
    else { kick = 'Vai sobrar'; frase = `depois de pagar ${n === 1 ? 'a conta que falta' : `as ${n} contas que faltam`}`; }
    const cobre = Math.max(0, r.dinheiro - r.pago);
    const seg = pos
      ? [['s-pago', r.pago], ['s-falta', r.falta], ['s-sobra', r.sobra]]
      : [['s-pago', r.pago], ['s-falta', Math.min(r.falta, cobre)], ['s-estouro', -r.sobra]];
    const pctPago = (r.pago + r.falta) ? Math.round((r.pago / (r.pago + r.falta)) * 100) : 100;
    return `<section class="hero o1" aria-label="Resumo de ${mes}">${top}
      <div class="hero-valor"><span class="kick">${kick}</span><span class="v num ${pos ? 'green' : 'danger'}">${brl(Math.abs(r.sobra))}</span><span class="frase">${frase}</span></div>
      <div class="stack" role="img" aria-label="${pctPago}% das contas pagas">${seg.filter(([, v]) => v > 0.004).map(([c, v]) => `<span class="${c}" style="flex:${v.toFixed(2)} 1 0"></span>`).join('')}</div>
      <div class="legend">
        <div class="l-entra"><span>Dinheiro</span><b class="num">${brl(r.dinheiro)}</b></div>
        <div class="l-pago"><span>Já paguei</span><b class="num">${brl(r.pago)}</b></div>
        <div class="l-falta"><span>Falta pagar</span><b class="num ${r.falta > 0 ? 'orange' : ''}">${brl(r.falta)}</b></div>
      </div>
    </section>`;
  }
  function viewContas() {
    const r = resumoMes(S.mes);
    const mes = nomeMes(S.mes);
    const vazio = !r.b.l.length && !r.aPagar.length && !r.mostraAntes;
    if (vazio) {
      return `${heroMes(null)}<div class="card empty"><h2>Nada lançado em ${monthLabel(S.mes).toLowerCase()}</h2><p style="margin:0">Comece pelo salário e pelas contas fixas. O que se repete aparece sozinho nos próximos meses.</p>
        <div class="row" style="flex-wrap:wrap;justify-content:center"><button class="btn green" data-act="nova-conta" data-nat="receita">${I.plus} Dinheiro que entra</button><button class="btn primary" data-act="nova-conta">${I.plus} Conta para pagar</button></div></div>`;
    }
    const contas = (n) => `${n} conta${n === 1 ? '' : 's'}`;
    // contas a pagar separadas por urgência
    const grupos = [['Atrasadas', 'atrasada', 'late'], ['Próximos 7 dias', 'semana', ''], [S.mes > ym() ? 'No mês' : 'Mais para frente', 'depois', '']]
      .map(([t, g, cls]) => [t, r.aPagar.filter((c) => quando(c).g === g), cls]).filter(([, l]) => l.length);
    const lista = grupos.length > 1
      ? grupos.map(([t, l, cls]) => `<div class="sub-h ${cls}"><span>${t}</span><span class="num">${brl(sum(l, (c) => c.valorMes))}</span></div>${l.map(linhaConta).join('')}`).join('')
      : r.aPagar.map(linhaConta).join('');
    const dica = !lsGet('casa-dica-contas-v2') ? `<div class="notice tip o2"><span class="ic">${I.check}</span><p>Pagou uma conta? Toque no <b>círculo</b>. Para mudar valor ou data, toque no <b>nome</b>.</p><button class="btn mini" data-act="dica-ok">Entendi</button></div>` : '';
    const antes = nomeMes(addMonths(S.mes, -1));
    return `<div class="contas-cols">
      <div>
        ${heroMes(r)}
        ${dica}
        <section class="sec o5" aria-label="Dinheiro do mês">
          <div class="sec-h"><h2>Dinheiro do mês</h2><b class="num green">${brl(r.dinheiro)}</b></div>
          <div class="list">
            ${r.mostraAntes ? `<div class="item"><span class="entra ${r.sobrouAntes < 0 ? 'neg' : ''}" aria-hidden="true"><i>${r.sobrouAntes < 0 ? '−' : I.plus}</i></span>
              <div class="body" data-act="ajustar-sobra" role="button" tabindex="0" aria-label="Corrigir quanto ${r.sobrouAntes >= 0 ? 'sobrou' : 'faltou'} de ${antes}"><span class="title">${r.sobrouAntes >= 0 ? 'Sobrou' : 'Faltou'} de ${antes}</span><span class="sub">toque para corrigir</span></div>
              <div class="end" data-act="ajustar-sobra"><span class="val num ${r.sobrouAntes >= 0 ? 'green' : 'danger'}">${r.sobrouAntes >= 0 ? '+ ' : '− '}${brl(Math.abs(r.sobrouAntes))}</span></div></div>` : ''}
            ${r.receitas.map(linhaConta).join('')}
            ${!r.receitas.length ? `<button class="btn add" data-act="nova-conta" data-nat="receita">${I.plus} Lançar salário ou entrada</button>` : ''}
          </div>
        </section>
      </div>
      <div>
        <section class="sec o3" aria-label="Falta pagar">
          <div class="sec-h"><h2>Falta pagar<small>${contas(r.aPagar.length)}</small></h2><b class="num ${r.falta > 0 ? 'orange' : ''}">${brl(r.falta)}</b></div>
          <div class="list">${lista || `<div class="notice ok"><span class="ic">${I.check}</span><p><b>Tudo pago em ${mes}.</b></p></div>`}</div>
        </section>
        ${r.pagas.length ? `<section class="sec o4" aria-label="Já pago">
          <button class="sec-h toggle-h" data-act="ver-pagas" aria-expanded="${!!S.verPagas}"><span class="h2">Já pago<small>${contas(r.pagas.length)}</small>${I.down}</span><b class="num">${brl(r.pago)}</b></button>
          ${S.verPagas ? `<div class="list">${r.pagas.map(linhaConta).join('')}</div>` : ''}
        </section>` : ''}
      </div>
    </div>`;
  }
  // Botão "Lançar": escolhe o que lançar em palavras simples
  function sheetNovo() {
    return `<div class="sheet-head"><h2>O que você quer lançar?</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <div class="choices">
        <button class="choice" data-act="nova-conta"><span class="ic ic-orange">${I.receipt}</span><span><b>Conta para pagar</b><small>Luz, aluguel, cartão, parcela. Pode repetir todo mês.</small></span></button>
        <button class="choice" data-act="novo-gasto"><span class="ic ic-red">${I.bag}</span><span><b>Gasto que já fiz</b><small>Farmácia, gasolina, lanche. Já desconta do que sobra.</small></span></button>
        <button class="choice" data-act="nova-conta" data-nat="receita"><span class="ic ic-green">${I.wallet}</span><span><b>Dinheiro que entrou</b><small>Salário, extra, venda, Pix recebido.</small></span></button>
      </div>`;
  }

  // ---------------------------------------------------------------- Mercado
  // Carrinho: o item continua na lista, marcado. Fica guardado no banco (volta_em = "carrinho"),
  // então quem está em casa vê na hora o que já foi pego.
  const CARRINHO = 'carrinho';
  const carrinhoLocal = () => { try { return new Set(JSON.parse(lsGet('casa-carrinho') || '[]')); } catch { return new Set(); } };
  const noCarrinho = (i) => !!i.ativo && (S.v4 ? i.volta_em === CARRINHO : carrinhoLocal().has(i.id));
  function setCarrinho(i, on) {
    if (S.v4) return upd('mercado_itens', i.id, { volta_em: on ? CARRINHO : null });
    const s = carrinhoLocal(); if (on) s.add(i.id); else s.delete(i.id);
    lsSet('casa-carrinho', JSON.stringify([...s])); return Promise.resolve();
  }
  function mercadoTotais() {
    const itens = S.data.mercado_itens;
    const lista = itens.filter((i) => i.ativo);
    const cart = lista.filter(noCarrinho);
    const total = sum(lista, (i) => i.valor); const noCart = sum(cart, (i) => i.valor);
    const limite = Number(S.familia?.limite_mercado) || 0;
    return { itens, ativos: lista.length, nCart: cart.length, total, noCart, falta: total - noCart, limite, sobra: limite - total };
  }
  // Resumo da compra, fixo no topo enquanto a pessoa rola e digita preços
  function resumoMercadoFixo() {
    const t = mercadoTotais();
    const base = Math.max(t.limite, t.total, 0.01);
    const passou = t.limite > 0 && t.total > t.limite;
    const it = (n) => `${n} ${n === 1 ? 'item' : 'itens'}`;
    return `<div class="subbar" id="subbar-mercado" aria-live="polite"><div class="shop">
      <div class="shop-top"><div><span>No carrinho · ${it(t.nCart)}</span><b class="num orange">${brl(t.noCart)}</b></div><div class="r"><span>Lista toda · ${it(t.ativos)}</span><b class="num">${brl(t.total)}</b></div></div>
      <div class="stack" role="img" aria-label="${brl(t.noCart)} no carrinho de ${brl(t.total)} da lista">${[['s-falta', t.noCart], ['s-lista', t.falta], ['', Math.max(0, base - t.total)]].filter(([, v]) => v > 0.004).map(([c, v]) => `<span class="${c}" style="flex:${v.toFixed(2)} 1 0"></span>`).join('')}</div>
      <div class="shop-foot">${t.limite > 0
        ? `<span class="muted">Limite do mês ${brl(t.limite)}</span><b class="num ${passou ? 'danger' : 'green'}">${passou ? 'passou ' + brl(t.total - t.limite) : 'sobram ' + brl(t.sobra)}</b>`
        : '<span class="muted">Sem limite definido</span><a href="#ajustes">Definir limite</a>'}</div>
    </div></div>`;
  }
  function atualizaMercadoAoVivo() {
    const bar = $('#subbar-mercado'); if (bar) bar.outerHTML = resumoMercadoFixo();
    document.querySelectorAll('[data-subtotal]').forEach((el) => {
      el.textContent = brl(sum(S.data.mercado_itens.filter((i) => i.ativo && !noCarrinho(i) && catDe(i) === el.dataset.subtotal), (i) => i.valor));
    });
  }
  function opcoesVolta(sel) {
    const v = /^\d{4}-\d{2}$/.test(String(sel || '')) ? sel : '';
    let out = `<option value="" ${!v ? 'selected' : ''}>Fica aqui até acabar</option>`;
    let m = ym();
    for (let k = 0; k < 6; k++) { m = addMonths(m, 1); out += `<option value="${m}" ${m === v ? 'selected' : ''}>Volta para a lista em ${MESES[Number(m.slice(5)) - 1]}</option>`; }
    if (v && v > m) out += `<option value="${v}" selected>Volta em ${monthLabel(v).toLowerCase()}</option>`;
    return out;
  }
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
  function porCategoria(itens, linha, subtotal) {
    return CATS.map((cat) => [cat, itens.filter((i) => catDe(i) === cat).sort(porNome)]).filter(([, l]) => l.length)
      .map(([cat, l]) => `<div class="cat-h"><span>${cat}</span>${subtotal ? `<span class="num" data-subtotal="${cat}">${brl(sum(l, (i) => i.valor))}</span>` : `<span>${l.length}</span>`}</div>${l.map(linha).join('')}`).join('');
  }
  function viewMercado() {
    const emCasa = S.abaMercado === 'casa';
    const todos = S.data.mercado_itens;
    const lista = todos.filter((i) => i.ativo); const casa = todos.filter((i) => !i.ativo);
    const pegar = lista.filter((i) => !noCarrinho(i)); const cart = lista.filter(noCarrinho).sort(porNome);
    const linhaLista = (i) => {
      const q = qtdDe(i); const v = Number(i.valor) || 0; const pego = noCarrinho(i);
      return `<div class="item ${pego ? 'done' : ''}">
        <button class="circ cart ${pego ? 'on' : ''}" data-act="carrinho" data-id="${i.id}" aria-pressed="${pego}" aria-label="${pego ? 'Tirar do carrinho' : 'Coloquei no carrinho'}: ${h(i.nome)}"><i>${I.check}</i></button>
        <div class="body" data-act="editar-item" data-id="${i.id}" role="button" tabindex="0" aria-label="Editar ${h(i.nome)}"><span class="title">${h(i.nome)}</span>${q > 1 ? `<span class="sub num">${q} un${v ? ' · ' + brl(v / q) + ' cada' : ''}</span>` : ''}</div>
        <label class="preco ${v ? '' : 'vazio'}"><span>R$</span><input value="${v ? fmtNum(v) : ''}" placeholder="0,00" inputmode="numeric" data-money data-change="item-valor" data-id="${i.id}" aria-label="Preço de ${h(i.nome)}"></label>
      </div>`;
    };
    const linhaCasa = (i) => {
      const volta = /^\d{4}-\d{2}$/.test(String(i.volta_em || '')) ? i.volta_em : '';
      return `<div class="item nopad">
        <div class="body" data-act="editar-item" data-id="${i.id}" role="button" tabindex="0" aria-label="Editar ${h(i.nome)}"><span class="title">${h(i.nome)}</span><span class="sub">${volta ? 'volta para a lista em ' + nomeMes(volta) : 'fica aqui até acabar'}${Number(i.valor) ? ' · ' + brl(i.valor) : ''}</span></div>
        <button class="btn mini" data-act="item-acabou" data-id="${i.id}" aria-label="${h(i.nome)} acabou: voltar para a lista">Acabou</button>
      </div>`;
    };
    const abas = `<div class="seg strong" role="group" aria-label="Qual lista">
        <button data-act="aba-mercado" data-v="lista" aria-pressed="${!emCasa}">Para comprar (${lista.length})</button>
        <button data-act="aba-mercado" data-v="casa" aria-pressed="${emCasa}">Já tem em casa (${casa.length})</button>
      </div>`;
    const add = `<form class="addbar" data-form="item-novo">
        <input class="input" id="novo-item" name="nome" placeholder="${emCasa ? 'O que tem em casa…' : 'Adicionar item…'}" aria-label="Nome do novo item" required autocomplete="off">
        ${emCasa ? '' : '<input class="input v" id="novo-valor" name="valor" placeholder="R$ 0,00" inputmode="numeric" data-money aria-label="Preço (opcional)">'}
        <button class="btn primary" type="submit" aria-label="Adicionar item">${I.plus}</button>
      </form>`;
    const aviso = !S.v4 && !DEMO ? `<div class="notice tip"><span class="ic">${I.bell}</span><p class="small">Para guardar categoria, quantidade e o carrinho para toda a família, rode o arquivo <b>supabase/atualizacao-4-mercado-e-contas.sql</b> no Supabase.</p></div>` : '';
    if (emCasa) {
      return `${aviso}${abas}${add}<div class="list">${porCategoria(casa, linhaCasa, false) || '<div class="card empty"><span>Nada aqui ainda. Quando terminar as compras, os itens do carrinho vêm para cá. Toque em "Acabou" para devolver um item para a lista.</span></div>'}</div>`;
    }
    const corpo = !lista.length
      ? '<div class="card empty"><h2>Lista vazia</h2><span>Adicione o que vocês costumam comprar. O app separa por categoria sozinho.</span></div>'
      : `${pegar.length ? porCategoria(pegar, linhaLista, true) : `<div class="notice ok"><span class="ic">${I.check}</span><p><b>Tudo no carrinho!</b> Quando passar no caixa, toque em "Terminei as compras".</p></div>`}`;
    return `${aviso}${abas}${add}
      <div class="list">${corpo}</div>
      ${cart.length ? `<section class="cart-sec" aria-label="No carrinho">
        <div class="sec-h"><h2>${I.cart.replace('<svg', '<svg style="width:20px;height:20px;vertical-align:-3px;margin-right:6px"')}No carrinho<small>${cart.length} ${cart.length === 1 ? 'item' : 'itens'}</small></h2><b class="num orange">${brl(sum(cart, (i) => i.valor))}</b></div>
        <div class="list">${cart.map(linhaLista).join('')}</div>
        <button class="btn primary block" data-act="finalizar">${I.check} Terminei as compras</button>
      </section>` : (lista.length ? '<p class="hint" style="text-align:center">No mercado, toque no círculo de cada item que colocar no carrinho.</p>' : '')}`;
  }
  function sheetFinalizar() {
    const d = S.sheet.draft; const t = mercadoTotais(); const prox = addMonths(ym(), 1);
    const sobrou = t.ativos - t.nCart;
    return `<div class="sheet-head"><h2>Terminou as compras?</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <div class="valor-box"><span class="label">Total do carrinho</span><span class="big num orange">${brl(t.noCart)}</span><span class="hint">${t.nCart} ${t.nCart === 1 ? 'item' : 'itens'}${t.limite ? ` · limite do mês ${brl(t.limite)}` : ''}</span></div>
      <div class="field"><span class="lbl">Os itens do carrinho vão para "Já tem em casa" e…</span>
        <div class="seg" role="group" aria-label="Quando voltam para a lista">
          <button type="button" data-act="draft" data-k="volta" data-v="mes" aria-pressed="${d.volta !== 'nunca'}">Voltam em ${MESES[Number(prox.slice(5)) - 1]}</button>
          <button type="button" data-act="draft" data-k="volta" data-v="nunca" aria-pressed="${d.volta === 'nunca'}">Ficam até acabar</button>
        </div>
        <span class="hint">${d.volta === 'nunca' ? 'Eles só voltam para a lista quando alguém tocar em "Acabou".' : `No dia 1º de ${MESES[Number(prox.slice(5)) - 1]} eles voltam sozinhos para a lista de compras, com o preço de hoje.`}</span>
      </div>
      ${sobrou > 0 ? `<p class="hint" style="margin:0">${sobrou} ${sobrou === 1 ? 'item que não foi pego continua' : 'itens que não foram pegos continuam'} na lista.</p>` : ''}
      <div class="sheet-foot"><button class="btn primary" data-act="finalizar-ok">${I.check} Concluir compras</button></div>`;
  }
  function sheetItem() {
    const d = S.sheet.draft;
    const q = qtdDe(d);
    const cada = (Number(d.valor) || 0) / q;
    return `<div class="sheet-head"><h2>${h(d.nome) || 'Item'}</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="item">
        <div class="field"><label for="i-nome">Nome</label><input class="input" id="i-nome" name="nome" value="${h(d.nome)}" required autocomplete="off"></div>
        ${S.v4 ? `<div class="field"><label for="i-qtd">Quantidade</label>
          <div class="stepper"><button type="button" class="btn" data-act="qtd" data-v="-1" aria-label="Diminuir quantidade">−</button><input class="input" id="i-qtd" name="quantidade" inputmode="numeric" data-sel value="${q}"><button type="button" class="btn" data-act="qtd" data-v="1" aria-label="Aumentar quantidade">+</button></div>
        </div>` : ''}
        <div class="pair">
          ${S.v4 ? `<div class="field"><label for="i-cada">Preço de cada</label><input class="input" id="i-cada" name="cada" inputmode="numeric" data-money value="${fmtNum(cada)}"></div>` : ''}
          <div class="field"><label for="i-total">${S.v4 ? 'Total' : 'Preço'}</label><input class="input" id="i-total" name="valor" inputmode="numeric" data-money value="${fmtNum(d.valor)}"></div>
        </div>
        <div class="field"><span class="lbl">Onde está</span>
          <div class="seg" role="group" aria-label="Onde está">
            <button type="button" data-act="draft" data-k="onde" data-v="lista" aria-pressed="${d.onde !== 'casa'}">Para comprar</button>
            <button type="button" data-act="draft" data-k="onde" data-v="casa" aria-pressed="${d.onde === 'casa'}">Já tem em casa</button>
          </div>
          ${d.onde === 'casa' && S.v4 ? `<select class="input" name="volta" aria-label="Quando volta para a lista" style="margin-top:6px">${opcoesVolta(d.volta_em)}</select>` : ''}
        </div>
        ${S.v4 ? `<div class="field"><span class="lbl">Categoria</span><div class="chips">${CATS.map((c) => `<button type="button" class="chip" data-act="draft" data-k="categoria" data-v="${h(c)}" aria-pressed="${d.categoria === c}">${h(c)}</button>`).join('')}</div></div>` : ''}
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <div class="sheet-foot">
          <button class="btn primary" type="submit">Salvar</button>
          <button class="btn danger" type="button" data-act="apagar-item">${S.sheet.confirmDel ? 'Toque de novo para apagar' : 'Apagar item'}</button>
        </div>
      </form>`;
  }

  // ---------------------------------------------------------------- Desejos
  const PRIO = { alta: ['Alta', 0], media: ['Média', 1], baixa: ['Baixa', 2] };
  function desejosPendentes() {
    return S.data.desejos.filter((d) => !d.comprado)
      .sort((a, b) => (PRIO[a.prioridade]?.[1] ?? 1) - (PRIO[b.prioridade]?.[1] ?? 1) || (a.ordem || 0) - (b.ordem || 0) || String(a.criado_em).localeCompare(String(b.criado_em)));
  }
  // Sobra prevista no fim de cada mês, daqui a 24 meses (a mesma "Sobra" da tela de Contas)
  function sobrasPrevistas() {
    const out = []; let m = ym(); let saldo = balanco(m).final;
    out.push([m, saldo]);
    for (let i = 1; i < 24; i++) { m = addMonths(m, 1); saldo = Math.round((saldo + resumo(m).sobra) * 100) / 100; out.push([m, saldo]); }
    return out;
  }
  function mesesPara(valor, prev) {
    const v = Number(valor) || 0;
    if (!v) return { n: 0, tag: 'sem valor', cls: '', txt: 'Sem valor definido' };
    const i = prev.findIndex(([, f]) => f >= v);
    if (i === 0) return { n: 0, tag: 'cabe agora', cls: 'ok', txt: `<b class="green">Cabe na sobra de ${nomeMes(prev[0][0])}</b> (${brl(prev[0][1])})` };
    if (i > 0) return { n: i, tag: `em ${MESES[Number(prev[i][0].slice(5)) - 1].slice(0, 3)}${prev[i][0].slice(0, 4) !== ym().slice(0, 4) ? '/' + prev[i][0].slice(2, 4) : ''}`, cls: '', txt: `Pela sobra prevista, dá para comprar em <b class="green">${monthLabel(prev[i][0]).toLowerCase()}</b>` };
    return { n: null, tag: '+ 2 anos', cls: '', txt: 'Pela sobra prevista, ainda não cabe nos próximos 2 anos' };
  }
  const linkSeguro = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  function viewDesejos() {
    if (S.semDesejos) return `<div class="card empty"><h2>Falta um passo no banco de dados</h2><p style="margin:0">Para usar a lista de desejos, rode o arquivo <b>supabase/atualizacao-3-desejos.sql</b> no SQL Editor do Supabase e recarregue o app.</p></div>`;
    const pend = desejosPendentes();
    const comprados = S.data.desejos.filter((d) => d.comprado).sort((a, b) => String(b.comprado_em || '').localeCompare(String(a.comprado_em || '')));
    const total = sum(pend, (d) => d.valor);
    const prox = pend[0];
    const prev = sobrasPrevistas();
    // em ordem: cada desejo só cabe depois de comprar os que estão acima dele
    let acum = 0;
    const previsao = pend.map((d) => { acum += Number(d.valor) || 0; return mesesPara(Number(d.valor) ? acum : 0, prev); });
    const item = (d, i) => {
      const [plabel] = PRIO[d.prioridade] || PRIO.media;
      const mp = previsao[i];
      return `<div class="item" style="border-left:4px solid ${d.prioridade === 'alta' ? 'var(--accent)' : d.prioridade === 'baixa' ? 'var(--line)' : 'color-mix(in srgb, var(--accent) 45%, var(--line))'}">
        <button class="circ" data-act="desejo-comprado" data-id="${d.id}" aria-label="Marcar como comprado: ${h(d.nome)}"><i>${I.check}</i></button>
        <div class="body" data-act="editar-desejo" data-id="${d.id}" role="button" tabindex="0"><span class="title">${h(d.nome)}</span><span class="sub">Prioridade ${plabel.toLowerCase()}${d.quem && d.quem !== 'Casa' ? ' · ' + h(d.quem) : ''}${linkSeguro(d.link) ? ' · tem link' : ''}</span></div>
        <div class="end" data-act="editar-desejo" data-id="${d.id}"><span class="val num">${brl(d.valor)}</span><span class="tag ${mp.cls}">${mp.tag}</span></div>
        <span class="updown">${i > 0 ? `<button class="iconbtn sm" data-act="desejo-subir" data-id="${d.id}" aria-label="Subir ${h(d.nome)} na lista">${I.up}</button>` : ''}${i < pend.length - 1 ? `<button class="iconbtn sm" data-act="desejo-descer" data-id="${d.id}" aria-label="Descer ${h(d.nome)} na lista">${I.down}</button>` : ''}</span>
      </div>`;
    };
    const m = prox ? mesesPara(prox.valor, prev) : null;
    const pct = prox && Number(prox.valor) ? Math.max(0, Math.min(100, Math.round((Math.max(0, prev[0][1]) / Number(prox.valor)) * 100))) : 0;
    return `
      ${prox ? `<section class="wish-hero">
        <span class="label">Próximo da lista</span>
        <span class="mid">${h(prox.nome)}</span>
        <span class="big num">${brl(prox.valor)}</span>
        ${Number(prox.valor) ? `<div class="bar green" role="img" aria-label="A sobra de ${nomeMes(ym())} cobre ${pct}%"><span style="width:${pct}%"></span></div>
        <span class="small muted">A sobra de ${nomeMes(ym())} cobre <b class="${pct >= 100 ? 'green' : ''}">${pct}%</b></span>` : ''}
        <span class="small">${m.txt}</span>
        ${linkSeguro(prox.link) ? `<a class="small" href="${h(linkSeguro(prox.link))}" target="_blank" rel="noopener noreferrer">Abrir o link do produto</a>` : ''}
      </section>` : ''}
      <section class="sec">
        <div class="sec-h"><h2>Lista de desejos<small>${pend.length} ${pend.length === 1 ? 'item' : 'itens'}</small></h2><b class="num">${brl(total)}</b></div>
        <div class="list">${pend.map(item).join('') || `<div class="card empty"><span>Nenhum desejo na lista ainda. Anote o que vocês querem comprar e em que ordem.</span><button class="btn primary" data-act="novo-desejo">${I.plus} Adicionar desejo</button></div>`}</div>
        ${pend.length > 1 ? '<p class="hint" style="margin:0 4px">A previsão segue a ordem da lista: cada desejo conta depois de comprar os de cima.</p>' : ''}
      </section>
      ${comprados.length ? `<section class="sec">
        <button class="sec-h toggle-h" data-act="ver-comprados" aria-expanded="${!!S.verComprados}"><span class="h2">Já compramos<small>${comprados.length}</small>${I.down}</span><b class="num">${brl(sum(comprados, (d) => d.valor))}</b></button>
        ${S.verComprados ? `<div class="list">${comprados.map((d) => `<div class="item done">
          <button class="circ on" data-act="desejo-comprado" data-id="${d.id}" aria-label="Voltar para a lista: ${h(d.nome)}"><i>${I.check}</i></button>
          <div class="body" data-act="editar-desejo" data-id="${d.id}" role="button" tabindex="0"><span class="title">${h(d.nome)}</span><span class="sub">${d.comprado_em ? 'Comprado em ' + dateBR(d.comprado_em) : 'Comprado'}</span></div>
          <span class="val num">${brl(d.valor)}</span></div>`).join('')}</div>` : ''}
      </section>` : ''}`;
  }
  function sheetDesejo() {
    const d = S.sheet.draft; const editando = !!d.id;
    const chips = (arr, key) => arr.map(([v, l]) => `<button type="button" class="chip" data-act="draft" data-k="${key}" data-v="${h(v)}" aria-pressed="${d[key] === v}">${h(l)}</button>`).join('');
    return `<div class="sheet-head"><h2>${editando ? 'Editar desejo' : 'Novo desejo'}</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="desejo">
        <div class="valor-box"><label for="d-valor">Quanto custa (mais ou menos)</label><input class="input bigvalue num" id="d-valor" name="valor" inputmode="numeric" data-money value="${d.valor ? fmtNum(d.valor) : ''}" placeholder="0,00"></div>
        <div class="field"><label for="d-nome">O que é</label><input class="input" id="d-nome" name="nome" value="${h(d.nome)}" placeholder="Ex.: Ar-condicionado do quarto" required></div>
        <div class="field"><span class="lbl">Prioridade</span><div class="seg strong" role="group" aria-label="Prioridade">${[['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([v, l]) => `<button type="button" data-act="draft" data-k="prioridade" data-v="${v}" aria-pressed="${d.prioridade === v}">${l}</button>`).join('')}</div></div>
        <div class="field"><span class="lbl">Para quem</span><div class="chips">${chips(quemOpcoes().map((q) => [q, q]), 'quem')}</div></div>
        <div class="field"><label for="d-link">Link do produto (opcional)</label><input class="input" id="d-link" name="link" type="url" inputmode="url" value="${h(d.link)}" placeholder="https://..."></div>
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <div class="sheet-foot">
          <button class="btn primary" type="submit">Salvar</button>
          ${editando ? `<button class="btn danger" type="button" data-act="apagar-desejo">${S.sheet.confirmDel ? 'Toque de novo para apagar' : 'Apagar'}</button>` : ''}
        </div>
      </form>`;
  }

  // ---------------------------------------------------------------- Reserva
  function viewReserva() {
    const rv = reservaTotais();
    const proj = projecao(rv.estimado, rv.plano);
    const max = Math.max(rv.meta, ...proj.map((p) => p.v), 1);
    const goalPct = rv.meta ? (rv.meta / max) * 100 : 0;
    const cdi = S.cdi;
    const cdiTxt = cdi ? (cdi.fonte === 'bcb' ? `CDI hoje: ${fmtNum(cdi.anual)}% ao ano · fonte: Banco Central` : `CDI estimado: ${fmtNum(cdi.anual)}% ao ano (sem resposta do Banco Central agora)`) : 'Buscando o CDI no Banco Central…';
    const quando = proj.find((p) => p.v >= rv.meta);
    const apls = rv.infos.map((i) => `<div class="item nopad">
        <div class="body" data-act="editar-aplicacao" data-id="${i.a.id}" role="button" tabindex="0"><span class="title">${h(i.a.nome)}</span><span class="sub">${h(i.a.instituicao || '')}${i.a.instituicao ? ' · ' : ''}${fmtNum(i.a.pct_cdi)}% do CDI</span></div>
        <div class="end"><span class="val num blue">${brl(i.estimado)}</span><span class="sub num">rendeu ${brl(i.rendeu)}</span></div>
      </div>`).join('');
    const aportes = S.data.aportes.slice().sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 12).map((x) => {
      const a = S.data.aplicacoes.find((p) => p.id === x.aplicacao_id);
      return `<div class="item nopad"><div class="body" style="cursor:default"><span class="title">${h(a ? a.nome : 'Aplicação')}</span><span class="sub">${dateBR(x.data)}</span></div>
        <span class="val num blue">+${brl(x.valor)}</span><button class="iconbtn" data-act="aporte-del" data-id="${x.id}" aria-label="Apagar aporte de ${dateBR(x.data)}">${I.trash}</button></div>`;
    }).join('');
    return `
    <div class="grid">
      <section class="card blue-top">
        <span class="label">Total investido (estimado hoje)</span>
        <span class="big num blue">${brl(rv.estimado)}</span>
        <div class="pair">
          <div class="pill"><span class="small muted">Colocado</span><span class="v num blue">${brl(rv.aportado)}</span></div>
          <div class="pill"><span class="small muted">Rendeu</span><span class="v num blue">${brl(rv.rendeu)}</span></div>
        </div>
        <span class="small muted">${h(cdiTxt)}</span>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <button class="btn blue" data-act="novo-aporte" ${S.data.aplicacoes.length ? '' : 'disabled'}>${I.plus} Registrar aporte</button>
          <button class="btn ghost" data-act="nova-aplicacao">Nova aplicação</button>
        </div>
        ${rv.falta > 0 ? `<span class="small">Falta aportar <b class="blue num">${brl(rv.falta)}</b> em ${monthLabel(ym()).toLowerCase()} (meta: ${brl(rv.plano)}/mês).</span>` : `<span class="small green"><b>Aporte de ${monthLabel(ym()).toLowerCase()} feito.</b></span>`}
      </section>
      <section class="card">
        <div class="row"><h2>Projeção · 12 meses</h2><span class="small muted">+${brl(rv.plano)}/mês</span></div>
        <div class="chart" role="img" aria-label="Reserva estimada sobe de ${brl(proj[0].v)} para ${brl(proj[11].v)} em 12 meses">
          ${rv.meta ? `<div class="goal" style="bottom:${goalPct}%"><span>Meta ${brl(rv.meta)}</span></div>` : ''}
          ${proj.map((p) => `<div class="b" style="height:${(p.v / max) * 100}%" title="${monthLabel(p.m)}: ${brl(p.v)}"></div>`).join('')}
        </div>
        <div class="chart-x">${proj.map((p) => `<span>${monthShort(p.m)}</span>`).join('')}</div>
        <span class="small muted">${quando ? `Chega na meta em <b class="blue">${monthLabel(quando.m).toLowerCase()}</b>.` : 'Com esse aporte, a meta passa de 12 meses.'} Estimativa bruta, antes do imposto.</span>
      </section>
    </div>
    <section class="card"><h2>Onde está o dinheiro</h2><div class="list">${apls || '<span class="muted small">Nenhuma aplicação ainda. Toque em "Nova aplicação".</span>'}</div>
      <span class="hint">Toque numa aplicação para conferir o saldo pelo extrato do banco.</span></section>
    ${aportes ? `<section class="card"><h2>Últimos aportes</h2><div class="list">${aportes}</div></section>` : ''}`;
  }

  // ---------------------------------------------------------------- Ajustes
  function viewAjustes() {
    const f = S.familia || {};
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const tema = lsGet('casa-tema') || 'auto';
    return `
    <div class="grid">
      <form class="card form" data-form="ajustes-familia">
        <h2>Família</h2>
        <div class="field"><label for="aj-sob">Sobrenome</label><input class="input" id="aj-sob" name="sobrenome" value="${h(f.sobrenome)}" required></div>
        <div class="field"><label for="aj-nome">Seu nome</label><input class="input" id="aj-nome" name="nome" value="${h(S.membro?.nome)}" required></div>
        <div class="field"><label for="aj-lim">Limite do mercado por mês</label><input class="input" id="aj-lim" name="limite_mercado" inputmode="numeric" data-money value="${fmtNum(f.limite_mercado)}"></div>
        <div class="field"><label for="aj-ap">Aporte na reserva por mês</label><input class="input" id="aj-ap" name="aporte_mensal" inputmode="numeric" data-money value="${fmtNum(f.aporte_mensal)}"></div>
        <div class="field"><label for="aj-meta">Meta da reserva</label><input class="input" id="aj-meta" name="meta_reserva" inputmode="numeric" data-money value="${fmtNum(f.meta_reserva)}"></div>
        <button class="btn primary" type="submit">Salvar</button>
      </form>
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
        ${temSaldoCols() || DEMO ? `<form class="card form" data-form="ajustes-saldo">
          <h2>Saldo entre meses</h2>
          <span class="small muted">O que sobra (ou falta) num mês passa para o seguinte. Escolha a partir de quando começar a contar e quanto vocês já tinham nesse mês.</span>
          <div class="field"><label for="aj-desde">Começar a contar em</label><select class="input" id="aj-desde" name="saldo_desde">${opcoesMes(inicioSaldo())}</select></div>
          <div class="field"><label for="aj-saldo">Saldo que já tinham no começo desse mês</label><input class="input" id="aj-saldo" name="saldo_inicial" inputmode="numeric" data-money value="${fmtNum(f.saldo_inicial || 0)}"><span class="hint">Pode deixar zero. Se o saldo for negativo, lance a diferença como uma despesa no mês.</span></div>
          <button class="btn primary" type="submit">Salvar</button>
        </form>` : `<section class="card"><h2>Saldo entre meses</h2><span class="small">Para escolher a partir de quando a sobra passa de um mês para o outro, rode o arquivo <b>supabase/atualizacao-5-saldo-entre-meses.sql</b> no Supabase. Por enquanto a conta começa no primeiro mês com lançamentos.</span></section>`}
        <section class="card">
          <h2>Convidar alguém da casa</h2>
          <span class="small muted">Na tela de cadastro, a pessoa cria a conta, escolhe "Tenho um código" e digita:</span>
          <div class="row"><span class="mid" style="letter-spacing:.15em;user-select:all">${h(f.codigo_convite)}</span><button class="btn" data-act="copiar-codigo">Copiar</button></div>
          <span class="small muted">Na família: ${S.membros.map((m) => h(m.nome)).join(', ')}</span>
        </section>
        <section class="card">
          <h2>Avisos de vencimento</h2>
          <span class="small muted">Quando você abrir o app, ele avisa das contas que vencem em até 3 dias ou estão atrasadas.</span>
          ${perm === 'granted' ? '<b class="green small">Avisos ligados neste aparelho.</b>'
            : perm === 'denied' ? '<span class="small">Os avisos estão bloqueados neste navegador. Libere nas configurações do site.</span>'
            : perm === 'unsupported' ? '<span class="small">No iPhone, os avisos funcionam depois de adicionar o app à Tela de Início.</span>'
            : '<button class="btn primary" data-act="ativar-avisos">Ativar avisos</button>'}
        </section>
        <section class="card">
          <h2>Instalar no celular</h2>
          ${S.installEvt ? '<button class="btn primary" data-act="instalar">Instalar Ca$a</button>' : ''}
          <span class="small"><b>Android:</b> no Chrome ou no Firefox, menu ⋮ › "Instalar app" ou "Adicionar à tela inicial".</span>
          <span class="small"><b>iPhone:</b> no Safari, botão Compartilhar › "Adicionar à Tela de Início".</span>
          <span class="small"><b>PC:</b> é só abrir o endereço no navegador e salvar nos favoritos.</span>
        </section>
        <section class="card">
          <h2>Aparência</h2>
          <div class="seg" role="group" aria-label="Tema">
            <button data-act="tema" data-v="auto" aria-pressed="${tema === 'auto'}">Automático</button>
            <button data-act="tema" data-v="dark" aria-pressed="${tema === 'dark'}">Escuro</button>
            <button data-act="tema" data-v="light" aria-pressed="${tema === 'light'}">Claro</button>
          </div>
        </section>
        <section class="card">
          <h2>Sua conta</h2>
          <a class="small" href="privacidade.html">Privacidade e termos de uso</a>
          <button class="btn" data-act="logout">Sair da conta</button>
          ${S.confirmExcluir ? `
          <form class="form" data-form="excluir-usuario" style="border:1px solid var(--danger);border-radius:12px;padding:12px;gap:10px">
            <b class="danger">Isso apaga a sua conta para sempre.</b>
            <span class="small">Se você for a última pessoa da família, todas as contas, a lista e os investimentos também somem. Não dá para desfazer.</span>
            <div class="field"><label for="conf-excluir">Para confirmar, digite EXCLUIR</label><input class="input" id="conf-excluir" name="confirmacao" autocomplete="off" autocapitalize="characters"></div>
            <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn danger" type="submit">Excluir para sempre</button><button class="btn" type="button" data-act="cancelar-excluir-usuario">Cancelar</button></div>
          </form>` : '<button class="btn danger" data-act="excluir-usuario">Excluir minha conta e meus dados</button>'}
          <span class="hint">Se você for a última pessoa da família, todas as contas, a lista e os investimentos da família também são apagados.</span>
        </section>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- folhas (formulários)
  function quemOpcoes() {
    const set = new Set(['Casa', ...S.membros.map((m) => m.nome), ...S.data.contas.map((c) => c.quem)].filter(Boolean));
    return [...set];
  }
  const TIPOS = { despesa: ['Fixa', 'Cartão', 'Parcela', 'Mercado', 'Outros'], receita: ['Salário', 'Extra', 'Outros'] };
  // Mês sugerido para uma conta nova: se o dia já passou neste mês, a primeira vence no mês que vem
  function inicioSugerido(dia, natureza) {
    if (natureza === 'despesa' && S.mes === ym() && (Number(dia) || 0) < new Date().getDate()) return addMonths(S.mes, 1);
    return S.mes;
  }
  function hintInicio(d) {
    const dia = Math.max(1, Math.min(31, parseInt(d.dia, 10) || 1));
    const ini = d.inicio || S.mes;
    const data = `${pad(Math.min(dia, daysInMonth(ini)))}/${ini.slice(5)}/${ini.slice(0, 4)}`;
    if (d.natureza === 'receita') return `Entra pela primeira vez em ${data}.`;
    let t = `Primeiro vencimento: ${data}.`;
    if (!d.id && d.inicioAuto && ini !== S.mes) t += ` O dia ${dia} de ${MESES[Number(S.mes.slice(5)) - 1]} já passou, por isso começa em ${MESES[Number(ini.slice(5)) - 1]}. Se ainda vai pagar a de ${MESES[Number(S.mes.slice(5)) - 1]}, troque em "A partir de".`;
    return t;
  }
  function opcoesMes(sel) {
    const hoje = ym();
    let m = [sel, S.mes, addMonths(hoje, -12)].sort()[0];
    const fim = addMonths([hoje, S.mes, sel].sort()[2], 12);
    let out = '';
    for (; m <= fim; m = addMonths(m, 1)) out += `<option value="${m}" ${m === sel ? 'selected' : ''}>${monthLabel(m)}</option>`;
    return out;
  }
  function sheetConta() {
    const d = S.sheet.draft;
    const nat = d.natureza;
    const rec = nat === 'receita';
    const editando = !!d.id;
    const gasto = !editando && d.modo === 'gasto';
    const chips = (arr, key) => arr.map((v) => `<button type="button" class="chip" data-act="draft" data-k="${key}" data-v="${h(v)}" aria-pressed="${d[key] === v}">${h(v)}</button>`).join('');
    const rep = [['mensal', 'Todo mês'], ['unica', 'Só uma vez'], ['parcelado', 'Parcelado']];
    const podeEncerrar = editando && d.recorrencia !== 'unica' && S.mes > d.inicio;
    const escolheEscopo = editando && S.v4 && d.recorrencia !== 'unica';
    const mesCurto = monthShort(S.mes);
    const titulo = editando ? (rec ? 'Editar entrada' : 'Editar conta') : gasto ? 'Gasto que já fiz' : rec ? 'Dinheiro que entrou' : 'Nova conta';
    const cor = rec ? 'green' : gasto ? 'danger' : '';
    const mesSel = `<div class="field"><label for="c-inicio">${d.recorrencia === 'unica' ? 'Mês' : 'A partir de'}</label><select class="input" id="c-inicio" name="inicio">${opcoesMes(d.inicio || S.mes)}</select></div>`;
    return `<div class="sheet-head"><h2>${titulo}</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="conta">
        <div class="valor-box"><label for="c-valor">Valor${editando && d.recorrencia !== 'unica' ? ` em ${monthLabel(S.mes).toLowerCase()}` : ''}</label><input class="input bigvalue num ${cor}" id="c-valor" name="valor" inputmode="numeric" data-money value="${d.valor ? fmtNum(d.valor) : ''}" placeholder="0,00" required></div>
        ${escolheEscopo ? `<div class="field"><div class="seg" role="group" aria-label="Se mudar o valor, vale para">
            <button type="button" data-act="draft" data-k="escopo" data-v="mes" aria-pressed="${d.escopo === 'mes'}">Só em ${mesCurto}</button>
            <button type="button" data-act="draft" data-k="escopo" data-v="sempre" aria-pressed="${d.escopo !== 'mes'}">Todos os meses</button>
          </div><span class="hint">${d.escopo === 'mes' ? `Muda só ${monthLabel(S.mes).toLowerCase()}. Bom para luz, água e cartão.` : 'Vale para todos os meses que ainda não foram pagos.'}</span></div>` : ''}
        <div class="field"><label for="c-nome">${rec ? 'De onde veio' : gasto ? 'Com o quê' : 'Nome da conta'}</label><input class="input" id="c-nome" name="nome" value="${h(d.nome)}" placeholder="${rec ? 'Ex.: Salário' : gasto ? 'Ex.: Farmácia' : 'Ex.: Conta de luz'}" required autocomplete="off"></div>
        ${gasto ? `<div class="field"><label for="c-dia">Dia</label><input class="input" id="c-dia" name="dia" inputmode="numeric" data-sel value="${h(d.dia)}" required></div>`
          : `<div class="field"><span class="lbl">${rec ? 'Esse dinheiro entra' : 'Essa conta é'}</span>
          <div class="seg strong" role="group" aria-label="Repetir">${rep.map(([v, l]) => `<button type="button" data-act="draft" data-k="recorrencia" data-v="${v}" aria-pressed="${d.recorrencia === v}">${l}</button>`).join('')}</div></div>
        <div class="pair">
          <div class="field"><label for="c-dia">${rec ? 'Cai dia' : 'Vence dia'}</label><input class="input" id="c-dia" name="dia" inputmode="numeric" data-sel value="${h(d.dia)}" required></div>
          ${d.recorrencia === 'parcelado' ? `<div class="field"><label for="c-parc">Quantas parcelas</label><input class="input" id="c-parc" name="parcelas" inputmode="numeric" data-sel value="${h(d.parcelas || 2)}"></div>` : mesSel}
        </div>
        ${d.recorrencia === 'parcelado' ? mesSel : ''}
        <span class="hint" id="c-inicio-hint" style="margin-top:-6px">${hintInicio(d)}</span>`}
        ${editando || rec || gasto ? '' : `<div class="field"><span class="lbl">Já pagou a de ${monthLabel(d.inicio || S.mes).toLowerCase()}?</span>
          <div class="seg" role="group" aria-label="Já pagou">
            <button type="button" data-act="draft" data-k="jaPago" data-v="nao" aria-pressed="${d.jaPago !== 'sim'}">Ainda não</button>
            <button type="button" data-act="draft" data-k="jaPago" data-v="sim" aria-pressed="${d.jaPago === 'sim'}">Já paguei</button>
          </div></div>`}
        <button type="button" class="mais" data-act="mais" aria-expanded="${!!d.mais}">${d.mais ? 'Menos opções' : 'Mais opções'} ${I.down}</button>
        ${d.mais ? `<div class="mais-box">
          ${editando ? `<div class="field"><span class="lbl">É</span><div class="seg nat" role="group" aria-label="Tipo de lançamento">
            <button type="button" data-act="draft" data-k="natureza" data-v="despesa" aria-pressed="${!rec}">Conta / gasto</button>
            <button type="button" data-act="draft" data-k="natureza" data-v="receita" aria-pressed="${rec}">Dinheiro que entra</button>
          </div></div>` : ''}
          ${gasto ? mesSel : ''}
          <div class="field"><span class="lbl">Tipo</span><div class="chips">${chips(TIPOS[nat], 'tipo')}</div></div>
          <div class="field"><span class="lbl">De quem é</span><div class="chips">${chips(quemOpcoes(), 'quem')}</div></div>
        </div>` : ''}
        ${S.msg ? `<p class="error" role="alert">${h(S.msg)}</p>` : ''}
        <div class="sheet-foot">
          <button class="btn ${rec ? 'green' : 'primary'}" type="submit">${editando ? 'Salvar' : gasto ? 'Lançar gasto' : rec ? 'Lançar entrada' : 'Lançar conta'}</button>
          ${podeEncerrar ? `<button class="btn" type="button" data-act="encerrar-conta">Parar a partir de ${mesCurto}</button>` : ''}
          ${editando ? `<button class="btn danger" type="button" data-act="excluir-conta">${S.sheet.confirmDel ? 'Toque de novo para apagar' : 'Apagar de todos os meses'}</button>` : ''}
        </div>
      </form>`;
  }
  function sheetAporte() {
    const d = S.sheet.draft;
    return `<div class="sheet-head"><h2>Registrar aporte</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="aporte">
        <div class="field" style="align-items:center"><label for="a-valor">Valor colocado</label><input class="input bigvalue num blue" id="a-valor" name="valor" inputmode="numeric" data-money placeholder="0,00" value="${d.valor ? fmtNum(d.valor) : ''}" required></div>
        <div class="field"><label for="a-apl">Aplicação</label><select class="input" id="a-apl" name="aplicacao_id">${S.data.aplicacoes.map((a) => `<option value="${a.id}">${h(a.nome)}</option>`).join('')}</select></div>
        <div class="field"><label for="a-data">Data</label><input class="input" id="a-data" name="data" type="date" value="${todayISO()}" required></div>
        <div class="sheet-foot"><button class="btn blue" type="submit">Salvar aporte</button></div>
      </form>`;
  }
  function sheetAplicacao() {
    const d = S.sheet.draft; const editando = !!d.id;
    const info = editando ? aplicacaoInfo(d) : null;
    return `<div class="sheet-head"><h2>${editando ? 'Aplicação' : 'Nova aplicação'}</h2><button class="iconbtn" data-act="fechar" aria-label="Fechar">${I.x}</button></div>
      <form class="form" data-form="aplicacao">
        <div class="field"><label for="p-nome">Nome</label><input class="input" id="p-nome" name="nome" value="${h(d.nome)}" placeholder="Ex.: Reserva de emergência" required></div>
        <div class="two">
          <div class="field"><label for="p-inst">Onde (banco / produto)</label><input class="input" id="p-inst" name="instituicao" value="${h(d.instituicao)}" placeholder="Ex.: CDB do Nubank"></div>
          <div class="field"><label for="p-pct">% do CDI</label><input class="input" id="p-pct" name="pct_cdi" inputmode="decimal" value="${fmtNum(d.pct_cdi ?? 100)}"></div>
        </div>
        <div class="field"><label for="p-saldo">${editando ? 'Saldo no extrato hoje' : 'Quanto já tem aplicado hoje'}</label><input class="input" id="p-saldo" name="saldo" inputmode="numeric" data-money placeholder="${editando ? fmtNum(info.estimado) : '0,00'}" value="${editando ? '' : fmtNum(d.saldo_base || 0)}">
          <span class="hint">${editando ? `O app estima ${brl(info.estimado)}. Se o extrato mostrar outro valor, digite aqui e ele passa a contar a partir de hoje. Deixe vazio para não mudar.` : 'Os aportes que você registrar depois somam em cima desse valor.'}</span></div>
        <div class="sheet-foot">
          <button class="btn primary" type="submit">Salvar</button>
          ${editando ? `<button class="btn danger" type="button" data-act="excluir-aplicacao">${S.sheet.confirmDel ? 'Toque de novo para apagar' : 'Apagar'}</button>` : ''}
        </div>
      </form>`;
  }
  function renderSheet() {
    let root = $('#sheet-root');
    if (!root) { root = document.createElement('div'); root.id = 'sheet-root'; document.body.appendChild(root); }
    if (!S.sheet) { root.innerHTML = ''; document.body.style.overflow = ''; return; }
    const html = S.sheet.type === 'novo' ? sheetNovo() : S.sheet.type === 'finalizar' ? sheetFinalizar() : S.sheet.type === 'conta' ? sheetConta() : S.sheet.type === 'aporte' ? sheetAporte() : S.sheet.type === 'desejo' ? sheetDesejo() : S.sheet.type === 'item' ? sheetItem() : S.sheet.type === 'sobra' ? sheetSobra() : sheetAplicacao();
    root.innerHTML = `<div class="sheet-back" data-act="fechar-fora"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
    document.body.style.overflow = 'hidden';
  }
  function syncDraft() {
    const form = $('#sheet-root form'); if (!form || !S.sheet) return;
    const fd = new FormData(form);
    for (const [k, v] of fd.entries()) {
      if (k === 'valor') S.sheet.draft.valor = parseMoney(v);
      else if (k === 'saldo') S.sheet.draft.saldoTxt = v;
      else S.sheet.draft[k] = v;
    }
  }
  function openSheet(type, draft) { S.msg = ''; S.sheet = { type, draft, confirmDel: false }; const tt = $('#toast'); if (tt) tt.hidden = true; renderSheet(); setTimeout(() => { const f = $('#sheet-root input:not([type=hidden])'); if (f && matchMedia('(min-width: 900px)').matches) f.focus(); }, 30); }
  function closeSheet() { S.sheet = null; S.msg = ''; renderSheet(); if (S.pendingRender) render(); if (typeof checarVersao === 'function') setTimeout(checarVersao, 500); }

  // ---------------------------------------------------------------- render
  function render() {
    S.pendingRender = false;
    const app = $('#app');
    if (S.phase === 'loading') return;
    if (S.phase === 'auth') { app.innerHTML = authScreen(); return; }
    if (S.phase === 'recovery') { app.innerHTML = recoveryScreen(); return; }
    if (S.phase === 'onboarding') { app.innerHTML = onboardingScreen(); return; }
    const views = { contas: viewContas, mercado: viewMercado, desejos: viewDesejos, reserva: viewReserva, ajustes: viewAjustes };
    const scroll = window.scrollY;
    app.innerHTML = shell(views[S.view]());
    window.scrollTo(0, scroll);
    document.title = S.familia ? `Ca$a ${S.familia.sobrenome}` : 'Ca$a';
  }
  function safeRender() {
    const a = document.activeElement;
    if (S.sheet || (a && a.closest && a.closest('#app') && (a.tagName === 'INPUT' || a.tagName === 'SELECT'))) { S.pendingRender = true; return; }
    render();
  }
  document.addEventListener('focusout', () => { if (S.pendingRender && !S.sheet) setTimeout(safeRender, 50); });

  function aplicarTema() {
    const t = lsGet('casa-tema') || 'auto';
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
    const escuro = t === 'dark' || (t === 'auto' && !matchMedia('(prefers-color-scheme: light)').matches);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', escuro ? '#0D0D0D' : '#FFFFFF');
  }

  // ---------------------------------------------------------------- ações
  const actions = {
    'auth-view': (el) => { S.authView = el.dataset.v; S.msg = ''; render(); },
    'onb-tab': (el) => { S.onboardTab = el.dataset.v; S.msg = ''; render(); },
    logout: async () => { await API.signOut(); S.phase = 'auth'; S.authView = 'login'; S.familia = null; S.membro = null;  render(); },
    mes: (el) => { S.mes = addMonths(S.mes, Number(el.dataset.v)); render(); },
    novo: () => openSheet('novo', {}),
    'nova-conta': (el) => {
      const rec = el && el.dataset && el.dataset.nat === 'receita';
      const hoje = S.mes === ym() ? new Date().getDate() : 10;
      const nat = rec ? 'receita' : 'despesa';
      openSheet('conta', { modo: rec ? 'receita' : 'conta', natureza: nat, valor: 0, nome: '', dia: hoje, tipo: rec ? 'Salário' : 'Fixa', quem: 'Casa', recorrencia: 'mensal', parcelas: 2, inicio: inicioSugerido(hoje, nat), inicioAuto: true, jaPago: 'nao' });
    },
    mais: () => { syncDraft(); S.sheet.draft.mais = !S.sheet.draft.mais; renderSheet(); },
    'dica-ok': () => { lsSet('casa-dica-contas-v2', '1'); render(); },
    'ver-pagas': () => { S.verPagas = !S.verPagas; render(); },
    'ver-comprados': () => { S.verComprados = !S.verComprados; render(); },
    carrinho: (el) => {
      const i = S.data.mercado_itens.find((x) => x.id === el.dataset.id); if (!i) return;
      setCarrinho(i, !noCarrinho(i)); vibrar(); render();
    },
    finalizar: () => openSheet('finalizar', { volta: 'mes' }),
    'finalizar-ok': () => {
      const t = mercadoTotais();
      const prox = addMonths(ym(), 1); const volta = S.sheet.draft.volta === 'nunca' ? null : prox;
      const cart = S.data.mercado_itens.filter(noCarrinho);
      cart.forEach((i) => upd('mercado_itens', i.id, { ativo: false, volta_em: volta }));
      lsDel('casa-carrinho');
      closeSheet(); render(); vibrar();
      toast(`Compras concluídas: ${brl(t.noCart)}. ${cart.length} ${cart.length === 1 ? 'item foi' : 'itens foram'} para "Já tem em casa".`);
    },
    // Gasto do dia a dia: uma vez só, de hoje, já pago. Desconta na hora do disponível do mês
    'ajustar-sobra': () => {
      const r = resumoMes(S.mes);
      openSheet('sobra', { mesAnt: addMonths(S.mes, -1), atual: r.sobrouAntes, sinal: r.sobrouAntes < 0 ? 'menos' : 'mais' });
    },
    // Gasto que já foi feito: uma vez só, no mês que está na tela, já pago
    'novo-gasto': () => {
      const dia = S.mes === ym() ? new Date().getDate() : 1;
      openSheet('conta', { modo: 'gasto', natureza: 'despesa', valor: 0, nome: '', dia, tipo: 'Outros', quem: S.membro?.nome || 'Casa', recorrencia: 'unica', parcelas: 2, inicio: S.mes, inicioAuto: false, jaPago: 'sim' });
    },
    'ir-hoje': () => { S.mes = ym(); if (S.view === 'contas') render(); else location.hash = 'contas'; },
    'editar-conta': (el) => {
      const c = S.data.contas.find((x) => x.id === el.dataset.id); if (!c) return;
      // conta atrasada de outro mês: abre no mês dela
      if (el.dataset.mes && el.dataset.mes !== S.mes) { S.mes = el.dataset.mes; render(); }
      const cm = contasDoMes(S.mes).find((x) => x.id === c.id);
      const valor = cm ? cm.valorMes : Number(c.valor);
      openSheet('conta', { ...c, valor, valor0: valor, escopo: cm && cm.ajustado ? 'mes' : 'sempre' });
    },
    draft: (el) => {
      syncDraft();
      const k = el.dataset.k; const v = el.dataset.v;
      const d = S.sheet.draft;
      d[k] = v;
      if (k === 'natureza' && !TIPOS[v].includes(d.tipo)) d.tipo = TIPOS[v][0];
      if (S.sheet.type === 'conta' && !d.id && d.inicioAuto) d.inicio = inicioSugerido(d.dia, d.natureza);
      renderSheet();
    },
    fechar: () => closeSheet(),
    'fechar-fora': (el, ev) => { if (ev.target === el) closeSheet(); },
    pagar: (el) => {
      const id = el.dataset.id; const m = el.dataset.mes || S.mes;
      const c = trocaPago(id, m); if (!c) return;
      render(); vibrar();
      if (!c.pago) toast(m !== S.mes ? `${c.nome} paga (fica em ${nomeMes(m)}).` : `${c.nome} paga.`, () => { trocaPago(id, m); render(); });
    },
    'encerrar-conta': () => {
      const d = S.sheet.draft;
      upd('contas', d.id, { fim: addMonths(S.mes, -1) });
      closeSheet(); render(); toast(`${d.nome} não aparece mais a partir de ${monthLabel(S.mes).toLowerCase()}.`);
    },
    'excluir-conta': () => {
      if (!S.sheet.confirmDel) { syncDraft(); S.sheet.confirmDel = true; renderSheet(); return; }
      const d = S.sheet.draft; del('contas', d.id); closeSheet(); render(); toast('Conta apagada.');
    },
    'aba-mercado': (el) => { S.abaMercado = el.dataset.v; render(); },
    'item-casa': (el) => {
      const i = S.data.mercado_itens.find((x) => x.id === el.dataset.id); if (!i) return;
      upd('mercado_itens', i.id, { ativo: false, volta_em: null }); render();
      toast(`${i.nome} saiu da lista e foi para "Em casa".`);
    },
    'item-acabou': (el) => {
      const i = S.data.mercado_itens.find((x) => x.id === el.dataset.id); if (!i) return;
      upd('mercado_itens', i.id, { ativo: true, volta_em: null }); render();
      toast(`${i.nome} voltou para a lista de compras.`);
    },
    'editar-item': (el) => {
      const i = S.data.mercado_itens.find((x) => x.id === el.dataset.id); if (!i) return;
      openSheet('item', { ...i, valor: Number(i.valor) || 0, quantidade: qtdDe(i), categoria: catDe(i), onde: i.ativo ? 'lista' : 'casa', estavaNoCarrinho: noCarrinho(i) });
    },
    qtd: (el) => {
      syncDraft();
      const d = S.sheet.draft;
      const cada = parseMoney(d.cada);
      const q = Math.max(1, (parseInt(d.quantidade, 10) || 1) + Number(el.dataset.v));
      d.quantidade = q; d.valor = Math.round(q * cada * 100) / 100;
      renderSheet();
    },
    'apagar-item': () => {
      if (!S.sheet.confirmDel) { syncDraft(); S.sheet.confirmDel = true; renderSheet(); return; }
      const d = S.sheet.draft; del('mercado_itens', d.id); closeSheet(); render(); toast(`${d.nome} apagado.`);
    },
    'novo-aporte': () => openSheet('aporte', { valor: S.familia?.aporte_mensal || 0 }),
    'novo-desejo': () => openSheet('desejo', { nome: '', valor: 0, prioridade: 'media', quem: 'Casa', link: '' }),
    'editar-desejo': (el) => { const d = S.data.desejos.find((x) => x.id === el.dataset.id); if (d) openSheet('desejo', { ...d, valor: Number(d.valor) }); },
    'desejo-comprado': (el) => {
      const d = S.data.desejos.find((x) => x.id === el.dataset.id); if (!d) return;
      upd('desejos', d.id, d.comprado ? { comprado: false, comprado_em: null } : { comprado: true, comprado_em: todayISO() });
      render(); if (!d.comprado) return; toast(`${d.nome} foi para "Já compramos".`);
    },
    'desejo-subir': (el) => moverDesejo(el.dataset.id, -1),
    'desejo-descer': (el) => moverDesejo(el.dataset.id, 1),
    'apagar-desejo': () => {
      if (!S.sheet.confirmDel) { syncDraft(); S.sheet.confirmDel = true; renderSheet(); return; }
      del('desejos', S.sheet.draft.id); closeSheet(); render(); toast('Desejo apagado.');
    },
    'nova-aplicacao': () => openSheet('aplicacao', { nome: '', instituicao: '', pct_cdi: 100, saldo_base: 0 }),
    'editar-aplicacao': (el) => { const a = S.data.aplicacoes.find((x) => x.id === el.dataset.id); if (a) openSheet('aplicacao', { ...a }); },
    'excluir-aplicacao': () => {
      if (!S.sheet.confirmDel) { syncDraft(); S.sheet.confirmDel = true; renderSheet(); return; }
      del('aplicacoes', S.sheet.draft.id); closeSheet(); render(); toast('Aplicação apagada.');
    },
    'aporte-del': (el) => { del('aportes', el.dataset.id); render(); },
    'copiar-codigo': async () => {
      const code = S.familia?.codigo_convite || '';
      try { await navigator.clipboard.writeText(code); toast('Código copiado.'); } catch { toast('Código: ' + code); }
    },
    'ativar-avisos': async () => {
      try { await Notification.requestPermission(); } catch { /* sem suporte */ }
      render(); avisarVencimentos();
    },
    instalar: async () => { if (!S.installEvt) return; S.installEvt.prompt(); await S.installEvt.userChoice.catch(() => {}); S.installEvt = null; render(); },
    tema: (el) => { lsSet('casa-tema', el.dataset.v); aplicarTema(); render(); },
    'tema-toggle': () => { lsSet('casa-tema', temaEscuro() ? 'light' : 'dark'); aplicarTema(); render(); },
    'excluir-usuario': () => { S.confirmExcluir = true; render(); const f = $('#conf-excluir'); if (f) f.focus(); },
    'cancelar-excluir-usuario': () => { S.confirmExcluir = false; render(); }
  };
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-toast-undo]')) {
      const f = S.desfazer; S.desfazer = null; $('#toast').hidden = true; if (f) f(); return;
    }
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const fn = actions[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A') ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && S.sheet) closeSheet();
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-act]')) { ev.preventDefault(); ev.target.click(); }
  });
  // Ao tocar num campo de valor ou número, seleciona tudo: é só digitar por cima
  const selecionavel = (el) => el && el.matches && el.matches('input[data-money], input[data-sel]');
  document.addEventListener('focusin', (ev) => {
    const el = ev.target; if (!selecionavel(el)) return;
    el.dataset.recemFocado = '1';
    try { el.select(); } catch { /* sem seleção */ }
  });
  // O clique que deu o foco colocaria o cursor no meio do texto: refaz a seleção uma vez
  document.addEventListener('click', (ev) => {
    const el = ev.target; if (!selecionavel(el) || !el.dataset.recemFocado) return;
    delete el.dataset.recemFocado;
    try { el.select(); } catch { /* sem seleção */ }
  });
  document.addEventListener('focusout', (ev) => { if (selecionavel(ev.target)) delete ev.target.dataset.recemFocado; });
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset.live === 'sobrenome') { const pv = $('#pv-sobrenome'); if (pv) pv.textContent = el.value.trim() || 'Sua família'; }
    // Campo de dinheiro: digita só os números e a vírgula entra sozinha (2890 vira 28,90)
    if (el.matches('input[data-money]')) {
      const dg = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
      el.value = dg ? fmtNum(parseInt(dg, 10) / 100) : '';
    }
    if (el.dataset.change === 'item-valor') {
      const it = S.data.mercado_itens.find((x) => x.id === el.dataset.id);
      if (it) { it.valor = parseMoney(el.value); atualizaMercadoAoVivo(); }
    }
    if (S.sheet && S.sheet.type === 'conta' && el.id === 'c-dia') {
      const d = S.sheet.draft; d.dia = el.value;
      if (!d.id && d.inicioAuto) { d.inicio = inicioSugerido(d.dia, d.natureza); const sel = $('#c-inicio'); if (sel) sel.value = d.inicio; }
      const hint = $('#c-inicio-hint'); if (hint) hint.textContent = hintInicio(d);
    }
    if (S.sheet && S.sheet.type === 'item' && ['i-qtd', 'i-cada', 'i-total'].includes(el.id)) {
      const q = Math.max(1, parseInt($('#i-qtd')?.value, 10) || 1);
      const cadaEl = $('#i-cada'); const totEl = $('#i-total');
      if (cadaEl && totEl) {
        if (el.id === 'i-total') cadaEl.value = fmtNum(parseMoney(totEl.value) / q);
        else totEl.value = fmtNum(Math.round(q * parseMoney(cadaEl.value) * 100) / 100);
      }
    }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset.change === 'item-valor') {
      const v = parseMoney(el.value); upd('mercado_itens', el.dataset.id, { valor: v }); el.value = fmtNum(v);
      atualizaMercadoAoVivo();
      S.pendingRender = true; setTimeout(safeRender, 0);
    }
    if (el.dataset.change === 'item-volta') {
      upd('mercado_itens', el.dataset.id, { volta_em: el.value || null });
      S.pendingRender = true; setTimeout(safeRender, 0);
    }
    if (S.sheet && S.sheet.type === 'conta' && el.id === 'c-inicio') {
      const d = S.sheet.draft; d.inicio = el.value; d.inicioAuto = false;
      const hint = $('#c-inicio-hint'); if (hint) hint.textContent = hintInicio(d);
    }
  });

  // Marca ou desmarca uma conta como paga num mês. Devolve a conta como estava antes.
  function trocaPago(id, m) {
    const c = contasDoMes(m).find((x) => x.id === id); if (!c) return null;
    const p = S.data.pagamentos.find((x) => x.conta_id === id && x.mes === m);
    if (c.pago) { if (p && p.ajustado) upd('pagamentos', p.id, { pago: false }); else if (p) del('pagamentos', p.id); }
    else if (p) upd('pagamentos', p.id, { pago: true });
    else ins('pagamentos', { conta_id: id, mes: m, valor: c.valorMes, pago: true, ajustado: false });
    return c;
  }
  function moverDesejo(id, dir) {
    const lista = desejosPendentes();
    const i = lista.findIndex((d) => d.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= lista.length) return;
    // renumera a lista inteira e troca os dois de lugar (passa para a prioridade do vizinho)
    const nova = lista.slice(); [nova[i], nova[j]] = [nova[j], nova[i]];
    const prioVizinho = lista[j].prioridade;
    nova.forEach((d, k) => {
      const patch = {};
      if ((d.ordem || 0) !== k + 1) patch.ordem = k + 1;
      if (d.id === id && d.prioridade !== prioVizinho) patch.prioridade = prioVizinho;
      if (Object.keys(patch).length) upd('desejos', d.id, patch);
    });
    render();
  }

  const forms = {
    async login(fd) { await API.signIn(fd.get('email').trim(), fd.get('senha')); await boot(); },
    async signup(fd) {
      const logged = await API.signUp(fd.get('email').trim(), fd.get('senha'), fd.get('nome').trim());
      if (logged) { await boot(); return; }
      S.authView = 'sent'; S.msg = `Enviamos um link de confirmação para ${fd.get('email').trim()}. Abra o e-mail, confirme e depois entre com sua senha.`; render();
    },
    async forgot(fd) {
      await API.resetPassword(fd.get('email').trim());
      S.authView = 'sent'; S.msg = 'Se esse e-mail tiver conta, chega um link para criar uma nova senha.'; render();
    },
    async newpass(fd) { await API.updatePassword(fd.get('senha')); S.msg = ''; toast('Senha alterada.'); await boot(); },
    async 'criar-familia'(fd) { await API.criarFamilia(fd.get('sobrenome').trim(), fd.get('nome').trim()); await boot(); },
    async 'entrar-familia'(fd) { await API.entrarFamilia(fd.get('codigo').trim(), fd.get('nome').trim()); await boot(); },
    async conta(fd) {
      syncDraft();
      const d = S.sheet.draft;
      const valor = parseMoney(fd.get('valor'));
      const dia = Math.max(1, Math.min(31, parseInt(fd.get('dia'), 10) || 10));
      const nome = String(fd.get('nome') || '').trim();
      if (!nome) { S.msg = 'Escreva a descrição.'; renderSheet(); return; }
      if (!(valor > 0)) { S.msg = 'Digite um valor maior que zero.'; renderSheet(); return; }
      const inicio = /^\d{4}-\d{2}$/.test(String(d.inicio || '')) ? d.inicio : S.mes;
      const row = {
        nome, dia, natureza: d.natureza, tipo: d.tipo, quem: d.quem, recorrencia: d.recorrencia, inicio,
        parcelas: d.recorrencia === 'parcelado' ? Math.max(1, parseInt(fd.get('parcelas'), 10) || 2) : null
      };
      if (!d.id) {
        const nova = { ...row, valor, fim: null };
        const salvo = ins('contas', nova);
        if (d.jaPago === 'sim' && d.natureza === 'despesa') {
          // marca o primeiro mês como pago (grava depois que a conta existir no banco)
          const pg = { id: uuid(), familia_id: S.familia.id, conta_id: nova.id, mes: inicio, valor, pago: true, ajustado: false, criado_em: new Date().toISOString() };
          S.data.pagamentos.push(pg);
          salvo.then(() => mut(() => API.insert('pagamentos', limpa('pagamentos', pg))));
        }
      }
      else {
        const p = S.data.pagamentos.find((x) => x.conta_id === d.id && x.mes === S.mes);
        const mudou = Math.abs(valor - Number(d.valor0 ?? d.valor)) > 0.004;
        const soMes = mudou && S.v4 && d.recorrencia !== 'unica' && d.escopo === 'mes';
        if (mudou && !soMes) row.valor = valor;
        upd('contas', d.id, row);
        if (soMes) {
          if (p) upd('pagamentos', p.id, { valor, ajustado: true });
          else ins('pagamentos', { conta_id: d.id, mes: S.mes, valor, pago: false, ajustado: true });
        } else if (mudou && p) {
          if (p.ajustado && p.pago === false) del('pagamentos', p.id);
          else upd('pagamentos', p.id, { valor, ajustado: false });
        }
      }
      const fora = inicio > S.mes;
      closeSheet(); render();
      toast(fora ? `${d.id ? 'Conta atualizada' : 'Conta lançada'}: aparece a partir de ${monthLabel(inicio).toLowerCase()}.` : (d.id ? 'Conta atualizada.' : 'Conta lançada.'));
    },
    async aporte(fd) {
      const valor = parseMoney(fd.get('valor'));
      if (!(valor > 0)) { toast('Digite o valor do aporte.'); return; }
      ins('aportes', { aplicacao_id: fd.get('aplicacao_id'), data: fd.get('data') || todayISO(), valor });
      closeSheet(); render(); toast('Aporte registrado.');
      loadCDI().then(safeRender);
    },
    async sobra(fd) {
      syncDraft();
      const d = S.sheet.draft;
      const alvo = (d.sinal === 'menos' ? -1 : 1) * parseMoney(fd.get('valor'));
      const delta = Math.round((alvo - d.atual) * 100) / 100;
      if (Math.abs(delta) < 0.005) { closeSheet(); return; }
      const aj = ajusteDoMes(d.mesAnt);
      const atualAj = aj ? (aj.natureza === 'receita' ? 1 : -1) * Number(aj.valor) : 0;
      const novo = Math.round((atualAj + delta) * 100) / 100;
      const natureza = novo >= 0 ? 'receita' : 'despesa';
      const valor = Math.abs(novo);
      if (aj) {
        const p = S.data.pagamentos.find((x) => x.conta_id === aj.id && x.mes === d.mesAnt);
        if (valor < 0.005) del('contas', aj.id);
        else {
          upd('contas', aj.id, { natureza, valor, tipo: natureza === 'receita' ? 'Extra' : 'Outros' });
          if (natureza === 'despesa' && !p) ins('pagamentos', { conta_id: aj.id, mes: d.mesAnt, valor, pago: true, ajustado: false });
          else if (p) upd('pagamentos', p.id, { valor, pago: true });
        }
      } else {
        const nova = { nome: NOME_AJUSTE, valor, natureza, tipo: natureza === 'receita' ? 'Extra' : 'Outros', quem: 'Casa', dia: daysInMonth(d.mesAnt), recorrencia: 'unica', inicio: d.mesAnt, parcelas: null, fim: null };
        const salvo = ins('contas', nova);
        if (natureza === 'despesa') {
          const pg = { id: uuid(), familia_id: S.familia.id, conta_id: nova.id, mes: d.mesAnt, valor, pago: true, ajustado: false, criado_em: new Date().toISOString() };
          S.data.pagamentos.push(pg);
          salvo.then(() => mut(() => API.insert('pagamentos', limpa('pagamentos', pg))));
        }
      }
      closeSheet(); render();
      toast(`Pronto: ${alvo >= 0 ? 'sobraram' : 'faltaram'} ${brl(Math.abs(alvo))} de ${nomeMes(d.mesAnt)}.`);
    },
    async desejo(fd) {
      syncDraft();
      const d = S.sheet.draft;
      const nome = String(fd.get('nome') || '').trim();
      if (!nome) { S.msg = 'Escreva o que vocês querem comprar.'; renderSheet(); return; }
      const link = String(fd.get('link') || '').trim();
      if (link && !linkSeguro(link)) { S.msg = 'O link precisa começar com https://'; renderSheet(); return; }
      const row = { nome, valor: parseMoney(fd.get('valor')), prioridade: d.prioridade || 'media', quem: d.quem || 'Casa', link };
      if (d.id) upd('desejos', d.id, row);
      else { row.ordem = (Math.max(0, ...S.data.desejos.map((x) => Number(x.ordem) || 0)) + 1); row.comprado = false; ins('desejos', row); }
      closeSheet(); render(); toast(d.id ? 'Desejo atualizado.' : 'Desejo adicionado.');
    },
    async aplicacao(fd) {
      const d = S.sheet.draft;
      const row = { nome: String(fd.get('nome')).trim(), instituicao: String(fd.get('instituicao') || '').trim(), pct_cdi: parseMoney(fd.get('pct_cdi')) || 100 };
      const saldoTxt = String(fd.get('saldo') || '').trim();
      if (!d.id || saldoTxt) Object.assign(row, { saldo_base: parseMoney(saldoTxt), data_base: todayISO(), base_atualizada_em: new Date().toISOString() });
      if (d.id) upd('aplicacoes', d.id, row); else ins('aplicacoes', row);
      closeSheet(); render(); toast('Aplicação salva.');
    },
    async 'item-novo'(fd, form) {
      const nome = String(fd.get('nome') || '').trim(); if (!nome) return;
      const igual = S.data.mercado_itens.find((x) => norm(x.nome) === norm(nome));
      if (igual) { toast(`${igual.nome} já está em "${igual.ativo ? 'Para comprar' : 'Já tem em casa'}".`); return; }
      const cat = categoriaSugerida(nome);
      const naLista = S.abaMercado !== 'casa';
      ins('mercado_itens', { nome, valor: parseMoney(fd.get('valor')), ativo: naLista, categoria: cat, quantidade: 1, volta_em: null });
      form.reset(); render();
      const f = $('#novo-item'); if (f) f.focus();
      toast(naLista ? `${nome} entrou em ${cat}.` : `${nome} guardado em "Já tem em casa".`);
    },
    async item(fd) {
      syncDraft();
      const d = S.sheet.draft;
      const nome = String(fd.get('nome') || '').trim();
      if (!nome) { S.msg = 'Escreva o nome do item.'; renderSheet(); return; }
      const naLista = d.onde !== 'casa';
      const patch = { nome, valor: parseMoney(fd.get('valor')), ativo: naLista, categoria: CATS.includes(d.categoria) ? d.categoria : categoriaSugerida(nome), quantidade: Math.max(1, parseInt(fd.get('quantidade'), 10) || 1) };
      if (naLista) patch.volta_em = d.estavaNoCarrinho && S.v4 ? CARRINHO : null;
      else patch.volta_em = S.v4 ? (String(fd.get('volta') || '') || null) : null;
      upd('mercado_itens', d.id, patch);
      closeSheet(); render(); toast('Item atualizado.');
    },
    async 'excluir-usuario'(fd) {
      if (String(fd.get('confirmacao') || '').trim().toUpperCase() !== 'EXCLUIR') { toast('Digite EXCLUIR para confirmar.'); return; }
      S.confirmExcluir = false;
      await API.excluirConta();
      S.phase = 'auth'; S.authView = 'login'; S.familia = null; S.membro = null;
      TABLES.forEach((t) => { S.data[t] = []; });
      render(); toast('Sua conta foi excluída.');
    },
    async 'ajustes-saldo'(fd) {
      const desde = String(fd.get('saldo_desde') || '');
      const patch = { saldo_desde: /^\d{4}-\d{2}$/.test(desde) ? desde : null, saldo_inicial: parseMoney(fd.get('saldo_inicial')) };
      Object.assign(S.familia, patch);
      await mut(() => API.updateFamilia(S.familia.id, patch));
      render(); toast(`Saldo contado a partir de ${monthLabel(inicioSaldo()).toLowerCase()}.`);
    },
    async 'ajustes-familia'(fd) {
      const patch = {
        sobrenome: String(fd.get('sobrenome')).trim() || S.familia.sobrenome,
        limite_mercado: parseMoney(fd.get('limite_mercado')),
        aporte_mensal: parseMoney(fd.get('aporte_mensal')),
        meta_reserva: parseMoney(fd.get('meta_reserva'))
      };
      Object.assign(S.familia, patch);
      const nome = String(fd.get('nome')).trim();
      await mut(() => API.updateFamilia(S.familia.id, patch));
      if (nome && nome !== S.membro.nome) {
        S.membro.nome = nome; const m = S.membros.find((x) => x.user_id === S.membro.user_id); if (m) m.nome = nome;
        await mut(() => API.updateMembro(S.membro.user_id, { nome }));
      }
      render(); toast('Ajustes salvos.');
    }
  };
  const ERROS = [
    [/invalid login/i, 'E-mail ou senha não conferem.'],
    [/email not confirmed/i, 'Confirme seu e-mail antes de entrar (veja a caixa de entrada e o spam).'],
    [/already registered|already been registered/i, 'Já existe uma conta com esse e-mail. Tente entrar.'],
    [/password should be/i, 'A senha precisa ter pelo menos 6 caracteres.'],
    [/rate limit/i, 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'],
    [/failed to fetch|network/i, 'Sem conexão com a internet.']
  ];
  const traduzErro = (e) => { const m = String(e?.message || e || ''); for (const [re, t] of ERROS) if (re.test(m)) return t; return m || 'Algo deu errado. Tente de novo.'; };
  document.addEventListener('submit', async (ev) => {
    const form = ev.target; const name = form.dataset.form; if (!forms[name]) return;
    ev.preventDefault();
    const btn = form.querySelector('[type=submit]'); if (btn) btn.disabled = true;
    try { S.msg = ''; await forms[name](new FormData(form), form); }
    catch (e) { console.error(e); S.msg = traduzErro(e); if (S.sheet) renderSheet(); else render(); }
    finally { if (btn && btn.isConnected) btn.disabled = false; }
  });

  // ---------------------------------------------------------------- navegação
  function route() {
    const v = location.hash.replace('#', '');
    S.view = VIEWS.includes(v) ? v : 'contas';
    S.confirmExcluir = false;
    if (S.sheet) closeSheet();
    if (S.phase === 'app') { render(); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; if (S.view === 'ajustes') safeRender(); });

  // ---------------------------------------------------------------- início
  let subscribed = false;
  async function boot() {
    S.msg = '';
    const session = await API.session();
    if (!session) { S.phase = 'auth'; render(); return; }
    await loadAll();
    if (S.phase === 'app') {
      const v = location.hash.replace('#', ''); S.view = VIEWS.includes(v) ? v : 'contas';
      // Abre no mês mais antigo que ainda tem conta sem pagar; senão, no mês atual
      // Abre sempre no mês atual (as contas atrasadas de meses anteriores aparecem nele)
      if (!contasDoMes(S.mes).length && !vencendo().length) {
        const futuros = S.data.contas.map((c) => c.inicio).filter((m) => m > S.mes).sort();
        if (futuros.length) S.mes = futuros[0];
      }
      if (!subscribed) { API.subscribe(() => scheduleReload()); subscribed = true; }
      loadCDI().then(() => { if (S.view === 'reserva') safeRender(); });
      setTimeout(avisarVencimentos, 1500);
    }
    render();
  }
  if (API) API.onAuth((ev) => {
    if (ev === 'PASSWORD_RECOVERY') { S.phase = 'recovery'; render(); }
    if (ev === 'SIGNED_OUT') { S.phase = 'auth'; render(); }
  });
  // Versão nova publicada? Recarrega a página (sem atrapalhar quem está preenchendo algo)
  let versaoAtual = null; let precisaRecarregar = false;
  async function checarVersao() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = (await r.json()).versao;
      if (!versaoAtual) { versaoAtual = v; return; }
      if (v && v !== versaoAtual) precisaRecarregar = true;
    } catch { /* sem internet */ }
    if (precisaRecarregar && !S.sheet && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) location.reload();
  }
  checarVersao();
  setInterval(checarVersao, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    checarVersao();
    if (S.phase === 'app') scheduleReload();
  });

  aplicarTema();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const telaSemConexao = (msg) => {
    $('#app').innerHTML = `<div class="auth"><div class="auth-box"><div class="auth-logo"><img src="icons/icon.svg" alt=""><h1 style="font-size:32px">Sem conexão</h1>
      <p>${h(msg)}</p></div><button class="btn primary block" id="tentar-de-novo">Tentar de novo</button></div></div>`;
    const b = $('#tentar-de-novo'); if (b) b.addEventListener('click', () => location.reload());
  };
  if (SEM_BIBLIOTECA) {
    telaSemConexao('Não consegui carregar o app agora. Confira o Wi-Fi ou os dados móveis e tente de novo. Suas contas estão guardadas e não mudaram.');
  } else {
    boot().catch((e) => {
      console.error(e);
      const m = traduzErro(e);
      telaSemConexao(/conex|internet|fetch|network/i.test(m) ? 'Não consegui falar com o servidor agora. Confira o Wi-Fi ou os dados móveis e tente de novo. Suas contas estão guardadas e não mudaram.' : m);
    });
  }
})();
