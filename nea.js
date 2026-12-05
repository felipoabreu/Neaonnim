// ---------- Recortes públicos: retira das bases os recortes institucionais ----------
dash.loader('territorios', {
  description: 'Mantém só Estado, regiões intermediárias, regiões imediatas e municípios (IBGE) e retira os recortes e colunas institucionais da base de origem.',
  fn: ({answer}) => answer
    .filter((r) => ['Estado', 'Região intermediária', 'Região imediata', 'Município'].includes(r.nivel))
    .map((r) => { const o = Object.assign({}, r); delete o.cod_go; delete o.cod_un; delete o.go; delete o.unidade; return o; })
});
dash.loader('idpec', {
  description: 'Mantém só Estado, regiões intermediárias, regiões imediatas e municípios (IBGE).',
  fn: ({answer}) => answer.filter((r) => ['Estado', 'Região intermediária', 'Região imediata', 'Município'].includes(r.nivel))
});
// Nas demais bases, o território é identificado pelo código IBGE: 2 dígitos (Estado), 4 (região intermediária), 6 (região imediata) ou 7 (município).
['serie', 'segmentos', 'empresas_grupo', 'triangulo', 'gasto_hist', 'pnab', 'governanca'].forEach((id) => {
  dash.loader(id, {
    description: 'Mantém só os territórios com código IBGE (Estado, regiões e municípios).',
    fn: ({answer}) => answer.filter((r) => [2, 4, 6, 7].includes(String(r.cod).length))
  });
});

// ---------- Utilidades ----------
const NO = window.NO = {};
NO.loc = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['R$ ', '']});
NO.int = NO.loc.format(',.0f');
NO.dec1 = NO.loc.format(',.1f');
NO.dec2 = NO.loc.format(',.2f');
NO.pct = (v) => v == null ? '—' : NO.dec1(v).replace(/,0$/, ',0') + '%';
NO.brl = (v) => v == null ? '—' : 'R$ ' + NO.int(v);
NO.brl2 = (v) => v == null ? '—' : 'R$ ' + NO.dec2(v);
NO.curto = (v) => {
  if (v == null) return '—';
  const a = Math.abs(v);
  if (a >= 1e9) return NO.dec1(v / 1e9) + ' bi';
  if (a >= 1e6) return NO.dec1(v / 1e6) + ' mi';
  if (a >= 1e4) return NO.dec1(v / 1e3) + ' mil';
  return NO.int(v);
};
NO.t = () => +(dash.params().t || 35);
NO.terr = () => dash.data('territorios');
NO.row = (cod) => { const r = NO.terr(); return r.status === 'ok' ? r.data.find((d) => d.cod === cod) : null; };
NO.nome = (row) => {
  if (!row) return '—';
  if (row.nivel === 'Região intermediária') return 'região intermediária de ' + row.nome;
  if (row.nivel === 'Região imediata') return 'região imediata de ' + row.nome;
  return row.nome;
};
NO.nomeCurto = (row) => {
  if (!row) return '—';
  if (row.nivel === 'Região intermediária') return 'Região intermediária de ' + row.nome;
  if (row.nivel === 'Região imediata') return 'Região imediata de ' + row.nome;
  return row.nome;
};
NO.cores = {jab: '#5E1E3A', ouro: '#D9A21B', oliva: '#6B7A2E', carvao: '#1C1A19', suave: '#8C8278', linha: '#3A3530', linho: '#F5EEE1',
  t: '#D9A21B', est: '#A89D8F', vazio: '#2E2A26', jabClaro: '#B0567D', olivaClaro: '#9AAA4E'};
NO.areaCor = {Consumo: NO.cores.ouro, Cultura: NO.cores.jabClaro, 'Mídia': NO.cores.olivaClaro, Tecnologia: NO.cores.linho};

// Escreve um valor de território num elemento marcado
NO.kv = (el, source, cod, fmt, field) => {
  const r = dash.data(source);
  el.setAttribute('data-where', 'cod=' + cod);
  if (r.status === 'loading') { el.textContent = '—'; return null; }
  el.classList.remove('dash-skeleton');
  if (r.status !== 'ok') { el.textContent = '—'; return null; }
  const row = r.data.find((d) => d.cod === cod);
  const v = row ? row[field || el.getAttribute('data-field')] : null;
  el.textContent = v == null ? '—' : fmt(v);
  return v;
};

// Dica flutuante dentro do gráfico
NO.tip = (el) => {
  let tip = el.querySelector('.no-tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'no-tip'; tip.hidden = true; el.appendChild(tip); }
  return {
    show(ev, parts) {
      tip.replaceChildren();
      parts.forEach((p, i) => { const s = document.createElement(i === 0 ? 'b' : 'div'); s.textContent = p; tip.appendChild(s); });
      tip.hidden = false;
      const box = el.getBoundingClientRect();
      let x = ev.clientX - box.left + 12, y = ev.clientY - box.top + 12;
      if (x + tip.offsetWidth > box.width) x = Math.max(0, ev.clientX - box.left - tip.offsetWidth - 12);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    },
    hide() { tip.hidden = true; }
  };
};
NO.falha = (el, r) => {
  if (r.status === 'loading') return true;
  if (r.status !== 'ok') {
    el.replaceChildren();
    const p = document.createElement('p'); p.className = 'no-erro';
    p.textContent = r.status === 'error' ? 'Esta base não carregou.' : '—';
    el.appendChild(p); return true;
  }
  return false;
};

// Barras horizontais
NO.barras = (el, rows, o) => {
  el.replaceChildren();
  if (!rows.length) { const p = document.createElement('p'); p.className = 'no-erro'; p.textContent = 'Sem dados para este território.'; el.appendChild(p); return; }
  const W = el.clientWidth || 400, rowH = 26, H = rows.length * rowH + 8;
  const maxLab = Math.min(W * 0.48, 230);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
  const tmp = svg.append('g');
  const fits = (txt) => { const t = tmp.append('text').text(txt); const w = t.node().getComputedTextLength(); t.remove(); return w; };
  let lw = 0; rows.forEach((d) => { lw = Math.max(lw, fits(o.label(d))); });
  lw = Math.min(lw, maxLab) + 10;
  const valW = 64;
  const x = d3.scaleLinear().domain([0, d3.max(rows, o.value) || 1]).range([0, Math.max(40, W - lw - valW)]);
  const tip = NO.tip(el);
  const g = svg.selectAll('g.b').data(rows).join('g').attr('class', 'b').attr('transform', (d, i) => `translate(0,${i * rowH})`);
  g.append('text').attr('x', lw - 10).attr('y', rowH / 2).attr('dy', '.35em').attr('text-anchor', 'end').each(function (d) {
    let s = o.label(d); this.textContent = s;
    while (this.getComputedTextLength() > lw - 12 && s.length > 4) { s = s.slice(0, -2); this.textContent = s + '…'; }
  });
  g.append('rect').attr('x', lw).attr('y', 5).attr('height', rowH - 10).attr('rx', 2)
    .attr('width', (d) => Math.max(1, x(o.value(d) || 0))).style('fill', (d) => o.color(d));
  g.append('text').attr('class', 'no-val').attr('x', (d) => lw + x(o.value(d) || 0) + 6).attr('y', rowH / 2).attr('dy', '.35em').text((d) => o.fmt(o.value(d)));
  g.append('rect').attr('x', 0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
    .on('pointermove', (ev, d) => tip.show(ev, o.tip(d))).on('pointerleave', () => tip.hide());
};

// Linhas: território x Estado
NO.linhas = (el, series, o) => {
  el.replaceChildren();
  const pts = series.flatMap((s) => s.pts);
  if (!pts.length) { const p = document.createElement('p'); p.className = 'no-erro'; p.textContent = 'Sem dados para este território.'; el.appendChild(p); return; }
  const W = el.clientWidth || 400, H = 260, m = {t: 16, r: 16, b: 28, l: 52};
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
  const anos = Array.from(new Set(pts.map((p) => p.x))).sort();
  const x = d3.scalePoint().domain(anos).range([m.l, W - m.r]).padding(0.2);
  const y = d3.scaleLinear().domain([0, d3.max(pts, (p) => p.y) * 1.15 || 1]).nice().range([H - m.b, m.t]);
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSizeOuter(0));
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(o.tick)).call((g) => g.select('.domain').remove());
  series.forEach((s) => {
    svg.append('path').datum(s.pts).attr('fill', 'none').style('stroke', s.cor).attr('stroke-width', s.tracejado ? 2 : 3)
      .attr('stroke-dasharray', s.tracejado ? '5 4' : null).attr('d', d3.line().x((p) => x(p.x)).y((p) => y(p.y)));
    svg.selectAll(null).data(s.pts).join('circle').attr('cx', (p) => x(p.x)).attr('cy', (p) => y(p.y)).attr('r', s.tracejado ? 3 : 4).style('fill', s.cor);
  });
  const ult = series[0].pts[series[0].pts.length - 1];
  if (ult) svg.append('text').attr('class', 'no-val').attr('x', x(ult.x)).attr('y', y(ult.y) - 10).attr('text-anchor', 'middle').text(o.fmt(ult.y));
  const tip = NO.tip(el);
  svg.selectAll('rect.hit').data(anos).join('rect').attr('class', 'hit').attr('x', (a) => x(a) - x.step() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointermove', (ev, a) => tip.show(ev, [String(a)].concat(series.map((s) => { const p = s.pts.find((q) => q.x === a); return s.nome + ': ' + (p ? o.fmt(p.y) : '—'); }))))
    .on('pointerleave', () => tip.hide());
};

// ---------- Filtros ----------
dash.onData(() => {
  const cod = NO.t(), row = NO.row(cod);
  document.querySelectorAll('#sel-nivel').forEach((s) => { s.value = row ? row.nivel : (dash.params().n || 'Estado'); });
  document.querySelectorAll('#sel-ind').forEach((s) => { s.value = dash.params().m || 'cri_part_emp'; });
  document.querySelectorAll('#lead-estado').forEach((s) => { s.hidden = cod !== 35; });
  document.querySelectorAll('#lead-terr').forEach((s) => { s.hidden = cod === 35; });
  document.querySelectorAll('#i-rank-w').forEach((s) => { s.hidden = !(row && row.nivel === 'Município'); });
  document.querySelectorAll('.no-lg-e').forEach((s) => { s.hidden = cod === 35; });
});
document.querySelectorAll('#sel-nivel').forEach((s) => s.addEventListener('change', () => {
  const nivel = s.value, r = NO.terr();
  if (nivel === 'Estado' || r.status !== 'ok') { dash.setParams({t: '35'}); return; }
  const atual = NO.row(NO.t()) || {};
  let alvo = null;
  if (nivel === 'Região intermediária' && atual.cod_rgint) alvo = atual.cod_rgint;
  if (nivel === 'Região imediata' && atual.cod_rgi) alvo = atual.cod_rgi;
  if (nivel === 'Município') alvo = 3552205;
  let ok = r.data.find((d) => d.cod === alvo && d.nivel === nivel);
  if (!ok) ok = r.data.filter((d) => d.nivel === nivel).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))[0];
  if (ok) dash.setParams({t: String(ok.cod)});
}));
document.querySelectorAll('#sel-ind').forEach((s) => s.addEventListener('change', () => dash.setParams({m: s.value})));

dash.draw('sel-terr', (sel) => {
  const r = NO.terr(), cod = NO.t(), row = NO.row(cod);
  const nivel = row ? row.nivel : 'Estado';
  const lista = r.status === 'ok' ? r.data.filter((d) => d.nivel === nivel).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')) : [];
  sel.replaceChildren(...lista.map((d) => new Option(d.nome, String(d.cod))));
  sel.value = String(cod);
  sel.onchange = () => dash.setParams({t: sel.value});
});

// ---------- Abertura ----------
dash.draw('lead-e-part', (el) => NO.kv(el, 'territorios', 35, NO.pct));
dash.draw('lead-e-ul', (el) => NO.kv(el, 'territorios', 35, NO.int));
dash.draw('lead-nome', (el) => { el.textContent = NO.nome(NO.row(NO.t())); });
dash.draw('lead-part', (el) => NO.kv(el, 'territorios', NO.t(), NO.pct));
dash.draw('lead-sp', (el) => NO.kv(el, 'territorios', 35, NO.pct));

// ---------- 01 Quem cria ----------
const sinal = (el, v) => {
  el.classList.remove('no-up', 'no-down');
  if (v == null) return;
  el.classList.add(v >= 0 ? 'no-up' : 'no-down');
  el.textContent = (v > 0 ? '+' : '') + NO.dec1(v) + '%';
};
dash.draw('k-emp', (el) => NO.kv(el, 'territorios', NO.t(), NO.int));
dash.draw('k-emp-var', (el) => sinal(el, NO.kv(el, 'territorios', NO.t(), NO.int)));
dash.draw('k-ul', (el) => NO.kv(el, 'territorios', NO.t(), NO.int));
dash.draw('k-ul-var', (el) => sinal(el, NO.kv(el, 'territorios', NO.t(), NO.int)));
dash.draw('k-part', (el) => NO.kv(el, 'territorios', NO.t(), NO.pct));
dash.draw('k-part-sp', (el) => NO.kv(el, 'territorios', 35, NO.pct));
dash.draw('k-rem', (el) => NO.kv(el, 'territorios', NO.t(), NO.brl));
dash.draw('k-rem-sp', (el) => NO.kv(el, 'territorios', 35, NO.brl));
dash.draw('k-ql', (el) => NO.kv(el, 'territorios', NO.t(), NO.dec2));

// ---------- 02 Série ----------
dash.draw('leg-serie', (el) => { el.textContent = NO.nomeCurto(NO.row(NO.t())); });
dash.draw('leg-gasto', (el) => { el.textContent = NO.nomeCurto(NO.row(NO.t())); });
dash.draw('ch-serie', (el) => {
  const r = dash.data('serie'); if (NO.falha(el, r)) return;
  const cod = NO.t();
  const pts = (c) => r.data.filter((d) => d.cod === c && d.cri_part_emp != null && d.ano <= 2024).sort((a, b) => a.ano - b.ano).map((d) => ({x: d.ano, y: d.cri_part_emp}));
  const row = NO.row(cod);
  const series = [{nome: NO.nomeCurto(row), cor: NO.cores.t, pts: pts(cod)}];
  if (cod !== 35) series.push({nome: 'Estado de São Paulo', cor: NO.cores.est, tracejado: true, pts: pts(35)});
  NO.linhas(el, series, {aria: 'Parte do emprego formal em atividades criativas por ano, 2019 a 2024', fmt: NO.pct, tick: (v) => NO.dec1(v) + '%'});
});

// ---------- 03 Segmentos e grupos ----------
dash.draw('ch-seg', (el) => {
  const r = dash.data('segmentos'); if (NO.falha(el, r)) return;
  const cod = NO.t();
  const rows = r.data.filter((d) => d.cod === cod && d.ano === 2024 && d.emp != null).sort((a, b) => b.emp - a.emp);
  NO.barras(el, rows, {aria: 'Empregos por segmento criativo em 2024', label: (d) => d.segmento, value: (d) => d.emp, color: (d) => NO.areaCor[d.area] || NO.cores.suave, fmt: NO.curto,
    tip: (d) => [d.segmento, 'Área: ' + d.area, 'Empregos: ' + NO.int(d.emp), 'Estabelecimentos: ' + NO.int(d.ul)]});
});
dash.draw('ch-grupo', (el) => {
  const r = dash.data('empresas_grupo'); if (NO.falha(el, r)) return;
  const cod = NO.t();
  const rows = r.data.filter((d) => d.cod === cod).sort((a, b) => b.ativas - a.ativas);
  NO.barras(el, rows, {aria: 'Empresas criativas ativas por grupo de atividade', label: (d) => d.grupo, value: (d) => d.ativas, color: () => NO.cores.olivaClaro, fmt: NO.curto,
    tip: (d) => [d.grupo, 'Ativas: ' + NO.int(d.ativas), 'Abertas em 2025: ' + NO.int(d.criadas), 'Fechadas em 2025: ' + NO.int(d.fechadas), 'Parte das criativas do território: ' + NO.pct(d.part_pct)]});
});

// ---------- 04 Tridente ----------
const triRow = () => {
  const r = dash.data('triangulo'); if (r.status !== 'ok') return null;
  return r.data.find((d) => d.cod === NO.t() && String(d.base).indexOf('Emprego formal') === 0) || null;
};
['esp', 'inc', 'apo'].forEach((k) => {
  const campo = {esp: 'especializados', inc: 'incorporados', apo: 'apoio'}[k];
  dash.draw('tri-' + k, (el) => {
    const row = triRow();
    if (row) el.setAttribute('data-where', 'cod=' + row.cod + '&base=' + row.base);
    el.textContent = row && row[campo] != null ? NO.int(row[campo]) : '—';
  });
});
dash.draw('ch-tri', (el) => {
  const r = dash.data('triangulo'); if (NO.falha(el, r)) return;
  el.replaceChildren();
  const row = triRow(); if (!row) return;
  const partes = [['Especializados', row.comp_especializados, NO.cores.jabClaro], ['Incorporados', row.comp_incorporados, NO.cores.linho], ['Apoio', row.comp_apoio, NO.cores.oliva]];
  const W = el.clientWidth || 400, H = 56;
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Composição do tridente criativo no território');
  const tot = d3.sum(partes, (p) => p[1] || 0) || 1;
  let x0 = 0; const tip = NO.tip(el);
  partes.forEach((p) => {
    const w = (p[1] || 0) / tot * W;
    svg.append('rect').attr('x', x0).attr('y', 0).attr('width', Math.max(0, w - 2)).attr('height', 32).style('fill', p[2])
      .on('pointermove', (ev) => tip.show(ev, [p[0], NO.pct(p[1]) + ' do tridente']))
      .on('pointerleave', () => tip.hide());
    svg.append('text').attr('class', 'no-val').attr('x', x0).attr('y', 50).text(p[0] + ' ' + NO.pct(p[1]));
    x0 += w;
  });
});
dash.draw('tri-renda', (el) => {
  const r = dash.data('tridente');
  const row = r.status === 'ok' ? r.data.find((d) => d.escopo === 'SP' && d.categoria === 'especializados') : null;
  el.textContent = row ? NO.brl(row.renda_media) : '—';
});

// ---------- 05 Mapa ----------
dash.draw('ch-mapa', (el) => {
  const g = dash.data('geo'), r = NO.terr();
  if (g.status === 'loading' || r.status === 'loading') return;
  if (NO.falha(el, g.status !== 'ok' ? g : r)) return;
  el.replaceChildren();
  const campo = dash.params().m || 'cri_part_emp';
  const rotulos = {cri_part_emp: ['Parte do emprego formal criativo', NO.pct], cri_ul_10mil: ['Estabelecimentos criativos por 10 mil hab.', NO.dec1], ql_criativo_2024: ['Quociente locacional criativo', NO.dec2], idpec: ['IDPEC-SP', NO.dec1]};
  const [rot, fmt] = rotulos[campo];
  const mun = new Map(r.data.filter((d) => d.nivel === 'Município').map((d) => [d.cod, d]));
  const vals = Array.from(mun.values()).map((d) => d[campo]).filter((v) => v != null).sort(d3.ascending);
  const lo = d3.quantile(vals, 0.02), hi = d3.quantile(vals, 0.98);
  const cor = d3.scaleSequential(d3.interpolateRgbBasis(['#3A302C', '#7A2C4E', '#D9A21B'])).domain([lo, hi]).clamp(true);
  const cod = NO.t(), sel = NO.row(cod);
  const dest = (d) => sel && ((sel.nivel === 'Município' && d.cod === cod) || (sel.nivel === 'Região intermediária' && d.cod_rgint === cod) || (sel.nivel === 'Região imediata' && d.cod_rgi === cod));
  // A malha vem com os polígonos no sentido inverso ao que o d3 espera: sem isso, cada município vira "o mundo menos o município".
  if (!NO.geo || NO.geoSrc !== g.data) {
    NO.geoSrc = g.data;
    NO.geo = {type: 'FeatureCollection', features: g.data.features.map((f) => {
      if (!f.geometry || d3.geoArea(f) <= 2 * Math.PI) return f;
      const inv = (rings) => rings.map((r) => r.slice().reverse());
      const c = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(inv) : inv(f.geometry.coordinates);
      return {type: 'Feature', properties: f.properties, geometry: {type: f.geometry.type, coordinates: c}};
    })};
  }
  const W = el.clientWidth || 600, H = Math.max(320, Math.round(W * 0.6));
  const proj = d3.geoMercator().fitSize([W, H - 40], NO.geo);
  const path = d3.geoPath(proj);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Mapa dos municípios paulistas: ' + rot);
  const tip = NO.tip(el);
  const feats = NO.geo.features;
  svg.append('g').selectAll('path').data(feats).join('path').attr('d', path)
    .style('fill', (f) => { const d = mun.get(f.properties.cod); return d && d[campo] != null ? cor(d[campo]) : NO.cores.vazio; })
    .style('stroke', NO.cores.carvao).attr('stroke-width', 0.4).style('cursor', 'pointer')
    .on('pointermove', (ev, f) => { const d = mun.get(f.properties.cod); if (d) tip.show(ev, [d.nome, rot + ': ' + (d[campo] == null ? '—' : fmt(d[campo])), 'Região imediata de ' + (d.rgi || '—')]); })
    .on('pointerleave', () => tip.hide())
    .on('click', (ev, f) => { if (mun.get(f.properties.cod)) dash.setParams({t: String(f.properties.cod)}); });
  const sf = feats.filter((f) => { const d = mun.get(f.properties.cod); return d && dest(d); });
  svg.append('g').selectAll('path').data(sf).join('path').attr('d', path).attr('fill', 'none').style('stroke', NO.cores.linho).attr('stroke-width', 1.6).style('pointer-events', 'none');
  // legenda
  const lw = Math.min(260, W - 20), lg = svg.append('g').attr('transform', `translate(0,${H - 28})`);
  const id = 'no-grad-' + campo;
  const gr = svg.append('defs').append('linearGradient').attr('id', id);
  d3.range(0, 1.01, 0.25).forEach((t) => gr.append('stop').attr('offset', t * 100 + '%').attr('stop-color', cor(lo + t * (hi - lo))));
  lg.append('rect').attr('width', lw).attr('height', 10).attr('rx', 2).attr('fill', `url(#${id})`);
  lg.append('text').attr('y', 24).text(fmt(lo));
  lg.append('text').attr('x', lw).attr('y', 24).attr('text-anchor', 'end').text(fmt(hi));
});

// ---------- Como citar: data de acesso no formato ABNT (ex.: 3 dez. 2026) ----------
dash.draw('hoje', (el) => {
  const m = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  const d = new Date();
  el.textContent = d.getDate() + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
});

// ---------- 06 Sustenta ----------
dash.draw('ch-gasto', (el) => {
  const r = dash.data('gasto_hist'); if (NO.falha(el, r)) return;
  const cod = NO.t();
  const pts = (c) => r.data.filter((d) => d.cod === c && d.esfera === 'Prefeituras' && d.cult_pc_real != null).sort((a, b) => a.ano - b.ano).map((d) => ({x: d.ano, y: d.cult_pc_real}));
  const series = [{nome: NO.nomeCurto(NO.row(cod)), cor: NO.cores.t, pts: pts(cod)}];
  if (cod !== 35) series.push({nome: 'Estado de São Paulo', cor: NO.cores.est, tracejado: true, pts: pts(35)});
  NO.linhas(el, series, {aria: 'Gasto das prefeituras com cultura por habitante, 2014 a 2024', fmt: NO.brl2, tick: (v) => 'R$ ' + NO.int(v)});
});
const SNC = [['snc_adesao', 'Adesão ao SNC'], ['snc_orgao_gestor', 'Órgão gestor de cultura'], ['snc_conselho_lei', 'Conselho de cultura em lei'], ['snc_fundo_lei', 'Fundo de cultura em lei'], ['snc_lei_sistema', 'Lei do sistema municipal'], ['snc_plano_vigente', 'Plano de cultura vigente'], ['snc_conselho_ativo', 'Conselho ativo'], ['snc_formacao', 'Programa de formação']];
dash.draw('snc-sub', (el) => {
  const row = NO.row(NO.t());
  el.textContent = row && row.nivel === 'Município' ? 'Componentes que o município já tem (MinC, até fev. 2026)' : 'Parte dos municípios com cada componente (MinC, até fev. 2026)';
});
dash.draw('ch-snc', (el) => {
  const r = dash.data('governanca'); if (NO.falha(el, r)) return;
  const cod = NO.t(), row = r.data.find((d) => d.cod === cod), mun = (NO.row(cod) || {}).nivel === 'Município';
  const rows = row ? SNC.map(([k, rot]) => ({k, rot, v: row[k]})).filter((d) => d.v != null) : [];
  NO.barras(el, rows, {aria: 'Componentes do Sistema Nacional de Cultura', label: (d) => d.rot, value: (d) => d.v, color: () => NO.cores.t,
    fmt: (v) => mun ? (v >= 100 ? 'Sim' : 'Não') : NO.pct(v), tip: (d) => [d.rot, mun ? (d.v >= 100 ? 'Sim' : 'Não') : NO.pct(d.v) + ' dos municípios']});
});
const pnabRow = (el) => {
  const r = dash.data('pnab'); if (r.status !== 'ok') return null;
  const row = r.data.find((d) => d.cod === NO.t() && d.esfera === 'Prefeituras') || null;
  if (row) el.setAttribute('data-where', 'cod=' + row.cod + '&esfera=Prefeituras');
  return row;
};
dash.draw('p-c1', (el) => { const row = pnabRow(el); el.textContent = row ? NO.brl(row.valor_c1) : '—'; });
dash.draw('p-exec', (el) => { const row = pnabRow(el); el.textContent = row ? NO.pct(row.exec_pct_c1) : '—'; });
dash.draw('p-c2', (el) => { const row = pnabRow(el); el.textContent = row ? NO.brl(row.valor_c2_anual) : '—'; });
dash.draw('p-c2pc', (el) => { const row = pnabRow(el); el.textContent = row ? NO.brl2(row.pc_c2_anual) : '—'; });

// ---------- 07 IDPEC ----------
dash.draw('i-val', (el) => NO.kv(el, 'idpec', NO.t(), NO.dec1));
dash.draw('i-faixa', (el) => NO.kv(el, 'idpec', NO.t(), String));
dash.draw('i-rank', (el) => NO.kv(el, 'idpec', NO.t(), NO.int));
dash.draw('ch-dim', (el) => {
  const r = dash.data('idpec'); if (NO.falha(el, r)) return;
  el.replaceChildren();
  const row = r.data.find((d) => d.cod === NO.t()), sp = r.data.find((d) => d.cod === 35);
  if (!row) return;
  const dims = [['d1_capacidades_humanas', 'Capacidades humanas'], ['d2_atratividade_conectividade', 'Atratividade e conectividade'], ['d3_ambiente_cultural_empreend', 'Ambiente cultural e empreendedor']];
  const W = el.clientWidth || 400, rowH = 62, H = dims.length * rowH;
  const x = d3.scaleLinear().domain([0, 100]).range([0, W - 50]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Dimensões do IDPEC-SP no território e no Estado');
  const tip = NO.tip(el);
  dims.forEach(([k, rot], i) => {
    const g = svg.append('g').attr('transform', `translate(0,${i * rowH})`);
    g.append('text').attr('y', 14).style('fill', NO.cores.linho).style('font-weight', 600).text(rot);
    g.append('rect').attr('y', 24).attr('width', x(100)).attr('height', 16).attr('rx', 2).style('fill', NO.cores.vazio);
    g.append('rect').attr('y', 24).attr('width', x(row[k] || 0)).attr('height', 16).attr('rx', 2).style('fill', NO.cores.t);
    if (sp && NO.t() !== 35) g.append('rect').attr('x', x(sp[k]) - 1.5).attr('y', 19).attr('width', 3).attr('height', 26).style('fill', NO.cores.linho);
    g.append('text').attr('class', 'no-val').attr('x', x(row[k] || 0) + 6).attr('y', 37).text(NO.dec1(row[k]));
    g.append('rect').attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('pointermove', (ev) => tip.show(ev, [rot, 'Território: ' + NO.dec1(row[k]), 'Estado: ' + (sp ? NO.dec1(sp[k]) : '—')]))
      .on('pointerleave', () => tip.hide());
  });
});

// ---------- 08 Lado a lado ----------
NO.CMP_IND = [
  ['pop_2025', 'População (2025)', (v) => NO.int(v)],
  ['cri_emp', 'Empregos criativos', (v) => NO.int(v)],
  ['cri_ul', 'Estabelecimentos criativos', (v) => NO.int(v)],
  ['cri_part_emp', 'Parte do emprego formal criativo', NO.pct],
  ['cri_var_emp', 'Variação dos empregos criativos, 2022–2024', (v) => (v > 0 ? '+' : '') + NO.dec1(v) + '%'],
  ['cri_ul_10mil', 'Estabelecimentos criativos por 10 mil hab.', NO.dec1],
  ['cri_rem_media', 'Remuneração média mensal', NO.brl],
  ['ql_criativo_2024', 'Quociente locacional criativo', NO.dec2],
  ['pib_criativo_part_pct', 'Parte do PIB em atividades criativas', NO.pct],
  ['idpec', 'IDPEC-SP (0 a 100)', NO.dec1],
  ['gc_mun_pc_2024', 'Gasto municipal com cultura por hab., 2024', NO.brl2],
  ['pnab_c2_anual_pc', 'PNAB ciclo 2 por hab. ao ano', NO.brl2]
];
NO.cmpList = () => {
  const base = String(dash.params().cmp || '3550308,3509502,35').split(',').map(Number).filter(Boolean);
  const out = [];
  [NO.t()].concat(base).forEach((c) => { if (!out.includes(c) && NO.row(c)) out.push(c); });
  return out.slice(0, 6);
};
NO.cmpSet = (list) => dash.setParams({cmp: list.filter((c) => c !== NO.t()).join(',')});

dash.onData(() => {
  document.querySelectorAll('#sel-cmpi').forEach((s) => { s.value = dash.params().cmpi || 'cri_part_emp'; });
});
document.querySelectorAll('#sel-cmpi').forEach((s) => s.addEventListener('change', () => dash.setParams({cmpi: s.value})));

dash.draw('cmp-add', (sel) => {
  const r = NO.terr(), lista = r.status === 'ok' ? NO.cmpList() : [];
  sel.replaceChildren(new Option(lista.length >= 6 ? 'Limite de seis territórios' : 'Escolha um território…', ''));
  sel.disabled = lista.length >= 6;
  if (r.status !== 'ok') return;
  ['Estado', 'Região intermediária', 'Região imediata', 'Município'].forEach((nv) => {
    const g = document.createElement('optgroup'); g.label = nv;
    r.data.filter((d) => d.nivel === nv && !lista.includes(d.cod)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
      .forEach((d) => g.appendChild(new Option(d.nome, String(d.cod))));
    if (g.children.length) sel.appendChild(g);
  });
  sel.value = '';
  sel.onchange = () => { if (sel.value) NO.cmpSet(NO.cmpList().concat([+sel.value])); };
});

dash.draw('cmp-chips', (el) => {
  el.replaceChildren();
  if (NO.terr().status !== 'ok') return;
  NO.cmpList().forEach((c) => {
    const row = NO.row(c), foco = c === NO.t();
    const chip = document.createElement('span');
    chip.className = 'no-chip' + (foco ? ' no-chip-foco' : '') + (c === 35 ? ' no-chip-sp' : '');
    const nome = document.createElement('span'); nome.textContent = NO.nomeCurto(row) + (foco ? ' · em foco' : '');
    chip.appendChild(nome);
    if (!foco) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '×';
      b.setAttribute('aria-label', 'Retirar ' + row.nome + ' da comparação');
      b.addEventListener('click', () => NO.cmpSet(NO.cmpList().filter((x) => x !== c)));
      chip.appendChild(b);
    }
    el.appendChild(chip);
  });
});

dash.draw('ch-cmp', (el) => {
  const r = NO.terr(); if (NO.falha(el, r)) return;
  const campo = dash.params().cmpi || 'cri_part_emp';
  const ind = NO.CMP_IND.find((i) => i[0] === campo) || NO.CMP_IND[3];
  const rows = NO.cmpList().map((c) => NO.row(c)).filter((d) => d && d[campo] != null).sort((a, b) => b[campo] - a[campo]);
  const foco = NO.t();
  NO.barras(el, rows, {aria: 'Comparação entre territórios: ' + ind[1], label: (d) => NO.nomeCurto(d), value: (d) => d[campo],
    color: (d) => d.cod === foco ? NO.cores.t : d.cod === 35 ? NO.cores.est : NO.cores.jabClaro, fmt: ind[2],
    tip: (d) => [NO.nomeCurto(d), ind[1] + ': ' + ind[2](d[campo])]});
});

dash.draw('t-cmp', (tb) => {
  tb.replaceChildren();
  const r = NO.terr(); if (r.status !== 'ok') return;
  const lista = NO.cmpList().map((c) => NO.row(c)).filter(Boolean), foco = NO.t();
  const thead = document.createElement('thead'), hr = document.createElement('tr');
  const h0 = document.createElement('th'); h0.textContent = 'Indicador'; hr.appendChild(h0);
  lista.forEach((d) => { const th = document.createElement('th'); th.textContent = NO.nomeCurto(d); if (d.cod === foco) th.className = 'no-col-foco'; hr.appendChild(th); });
  thead.appendChild(hr); tb.appendChild(thead);
  const tbody = document.createElement('tbody');
  NO.CMP_IND.forEach(([k, rot, fmt]) => {
    const tr = document.createElement('tr');
    const td0 = document.createElement('td'); td0.textContent = rot; tr.appendChild(td0);
    lista.forEach((d) => {
      const td = document.createElement('td');
      td.setAttribute('data-source', 'territorios'); td.setAttribute('data-field', k); td.setAttribute('data-where', 'cod=' + d.cod);
      if (d.cod === foco) td.className = 'no-col-foco';
      td.textContent = d[k] == null ? '—' : fmt(d[k]);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  tb.appendChild(tbody);
});

// ---------- 09 Fontes ----------
dash.draw('t-fontes', (tb) => {
  const r = dash.data('fontes'); tb.replaceChildren();
  if (r.status !== 'ok') return;
  r.data.forEach((d) => {
    const tr = document.createElement('tr');
    const td1 = document.createElement('td');
    if (/^https?:\/\//.test(d.endereco || '')) { const a = document.createElement('a'); a.href = d.endereco; a.target = '_blank'; a.rel = 'noopener'; a.textContent = d.fonte; td1.appendChild(a); } else td1.textContent = d.fonte;
    tr.appendChild(td1);
    [d.base, d.periodo, d.coletado_em ? d.coletado_em.split('-').reverse().join('/') : '—'].forEach((v) => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
    tb.appendChild(tr);
  });
});
