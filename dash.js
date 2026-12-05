/*
 * dash.js — motor leve do Painel Nea Onnim para hospedagem estática (GitHub Pages).
 * Lê as bases em /dados, guarda os filtros no endereço da página (?t=...&m=...)
 * e redesenha cada parte marcada com data-draw quando os dados ou os filtros mudam.
 * Não precisa de servidor nem de instalação: basta publicar a pasta.
 */
(function () {
  const BASES = {
    territorios: 'dados/territorios.json',
    serie: 'dados/serie.json',
    segmentos: 'dados/segmentos.json',
    empresas_grupo: 'dados/empresas_grupo.json',
    tridente: 'dados/tridente.json',
    triangulo: 'dados/triangulo.json',
    gasto_hist: 'dados/gasto_hist.json',
    pnab: 'dados/pnab.json',
    idpec: 'dados/idpec.json',
    governanca: 'dados/governanca.json',
    geo: 'dados/geo.json',
    fontes: 'dados/fontes.json'
  };
  const estado = {};
  const loaders = {};
  const draws = {};
  const ouvintes = [];
  let agendado = false;

  const lerParams = () => {
    const p = {};
    new URLSearchParams(location.search).forEach((v, k) => { p[k] = v; });
    return p;
  };
  let params = lerParams();

  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; desenhar(); });
  }

  function carregar(id) {
    estado[id] = {status: 'loading', data: id === 'geo' ? null : []};
    fetch(BASES[id])
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((json) => {
        let d = loaders[id] ? loaders[id]({answer: json}) : json;
        if (Array.isArray(d)) d.columns = d.length ? Object.keys(d[0]) : [];
        estado[id] = {status: 'ok', data: d};
      })
      .catch((e) => { estado[id] = {status: 'error', data: id === 'geo' ? null : [], message: e.message}; })
      .finally(agendar);
  }

  function desenharUm(nome) {
    const fn = draws[nome];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + nome + '"]').forEach((el) => {
      if (el.closest('[hidden]')) return;
      try { fn(el); } catch (e) { console.error('[painel] ' + nome, e); }
    });
  }

  function desenhar() {
    ouvintes.forEach((f) => { try { f(); } catch (e) { console.error('[painel]', e); } });
    Object.keys(draws).forEach(desenharUm);
  }

  window.dash = {
    data(id) {
      if (!BASES[id]) return {status: 'missing', data: []};
      if (!estado[id]) carregar(id);
      const s = estado[id];
      return {status: s.status, data: s.data, message: s.message, columns: s.data && s.data.columns};
    },
    loader(id, o) { loaders[id] = o.fn; },
    onData(fn) { ouvintes.push(fn); agendar(); },
    draw(nome, fn) { if (fn) { draws[nome] = fn; agendar(); } else desenharUm(nome); },
    params() { return Object.assign({}, params); },
    setParams(p) {
      Object.keys(p).forEach((k) => { if (p[k] == null || p[k] === '') delete params[k]; else params[k] = String(p[k]); });
      const q = new URLSearchParams(params).toString();
      history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
      agendar();
    },
    resetParams() { params = {}; history.replaceState(null, '', location.pathname); agendar(); },
    setLink() {},
    refresh() {}
  };

  // Redesenha quando a largura da janela muda (celular, tablet, monitor).
  let largura = window.innerWidth, espera;
  window.addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(() => { if (window.innerWidth !== largura) { largura = window.innerWidth; agendar(); } }, 150);
  });
  window.addEventListener('popstate', () => { params = lerParams(); agendar(); });
})();
