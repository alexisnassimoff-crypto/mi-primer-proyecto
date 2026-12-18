/* ============================================================
   Dieta — la app
   Cargás cada comida del día y la app te dice si cumple el plan de Ari,
   cuántos «libres» y «con carbo» te quedan en la semana, y te da una
   estrella por cada día cumplido. Ideas dentro del plan, con o sin IA.
   Todo vive en localStorage; con la clave de Pendientes se respalda en
   Airtable por /api/dieta y la IA responde por la misma dirección.
   ============================================================ */
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => (n < 10 ? '0' : '') + n;
const hoy = () => Plan.ymd(new Date());
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = s => { const d = Plan.deYmd(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
const fechaCorta = s => { const d = Plan.deYmd(s); return d.getDate() + '/' + (d.getMonth() + 1); };
const fechaDia = s => { const d = Plan.deYmd(s); return cap(DIAS[d.getDay()]) + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
function fechaRel(s) { const h = hoy(); return s === h ? 'Hoy' : s === Plan.sumarDias(h, -1) ? 'Ayer' : cap(fechaLarga(s)); }
const fmtKg = n => Number(n).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nombreDe = cid => (Plan.comida(cid) || { nombre: cid }).nombre;
const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };

/* ---------- Íconos ---------- */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  chevL: '<path d="M15 18l-6-6 6-6"/>', chevR: '<path d="M9 18l6-6-6-6"/>', chevD: '<path d="M6 9l6 6 6-6"/>',
  star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  fork: '<path d="M5 2v7a3 3 0 0 0 6 0V2M8 2v20M18 2c-2.5 1-3 5-3 8v4h3v8"/>',
  coffee: '<path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  scale: '<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12l3-4M3 12v6a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8zM5 2l.6 1.6L7.2 4.2 5.6 4.8 5 6.4 4.4 4.8 2.8 4.2l1.6-.6z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6M20.5 9A9 9 0 0 0 5.6 5.6L1 10M23 14l-4.6 4.4A9 9 0 0 1 3.5 15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5V4.5A2.5 2.5 0 0 1 6.5 2H20v15H6.5A2.5 2.5 0 0 0 4 19.5z"/>',
  msg: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.4 8.4 0 0 1-3.6-.8L3 21l1.9-5.4A8.4 8.4 0 0 1 3 11.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 9 8.4z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',
  chart: '<path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V18h6v-1.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>'
};
const icon = n => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
const ICONO_COMIDA = { desayuno: 'sun', almuerzo: 'fork', merienda: 'coffee', cena: 'moon', extra: 'alert' };
function hydrateIcons(root) { $$('[data-icon]', root).forEach(s => { s.outerHTML = icon(s.dataset.icon); }); }

/* ---------- Estado ---------- */
const DB_KEY = 'dieta.estado', CLAVE_KEY = 'pendientes.clave', LAST_KEY = 'dieta.ultimaCopia', THEME_KEY = 'dieta.tema';
let state = load();
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(DB_KEY) || 'null'); } catch (e) { s = null; }
  const base = { comidas: [], pesos: [], tombs: [], pesoTombs: [], ajustes: { objetivo: Plan.OBJETIVO, inicio: hoy(), nombre: 'Ale' }, ajustesAt: 0, ajustesSy: 0 };
  if (!s || typeof s !== 'object') return base;
  const out = Object.assign(base, s);
  out.ajustes = Object.assign({ objetivo: Plan.OBJETIVO, inicio: hoy(), nombre: 'Ale' }, s.ajustes || {});
  ['comidas', 'pesos', 'tombs', 'pesoTombs'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
  return out;
}
function persist() { try { localStorage.setItem(DB_KEY, JSON.stringify(state)); } catch (e) { toast('No se pudo guardar en este navegador'); } }
/* Lo que me dijo Ari: las reglas (si nunca se tocaron, las de siempre) y la configuración que arman */
const reglas = () => (Array.isArray(state.ajustes.reglas) ? state.ajustes.reglas : Plan.REGLAS_BASE.map(r => Object.assign({}, r)));
const aplicarReglas = () => Plan.usar(Plan.config(reglas()));
/* Avisos en el iPhone (salen por el calendario de Pendientes) */
const AVISOS_DEF = { on: true, merienda: '16:30', noche: '21:45' };
const avisos = () => Object.assign({}, AVISOS_DEF, state.ajustes.avisos || {});
aplicarReglas();
const byId = id => state.comidas.find(c => c.id === id) || null;
const comidasDe = f => state.comidas.filter(c => c.fecha === f);
const semana = f => Plan.evaluarSemana(state.comidas, Plan.lunesDe(f));
const dia = (f, ev) => Plan.evaluarDia(state.comidas, f, ev || semana(f));
const pesosOrd = () => state.pesos.slice().sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.createdAt || 0) - (b.createdAt || 0)));
const objetivo = () => Number(state.ajustes.objetivo) || Plan.OBJETIVO;
const inicio = () => (/^\d{4}-\d{2}-\d{2}$/.test(state.ajustes.inicio || '') ? state.ajustes.inicio : hoy());
/* la fecha de la sesión con Ari: la que anotaste, o un mes desde el inicio */
const limite = () => (/^\d{4}-\d{2}-\d{2}$/.test(state.ajustes.sesion || '') ? state.ajustes.sesion : Plan.sumarDias(inicio(), Plan.PLAZO_DIAS));
/* Etapas: cada sesión con Ari arranca una etapa nueva (las estrellas vuelven a cero) */
const etapa = () => Number(state.ajustes.etapa) || 1;
const etapas = () => (Array.isArray(state.ajustes.etapas) ? state.ajustes.etapas : []);
/* Lo que mide Ari además del peso. baja: si bajar es bueno. tol: cambio que cuenta como «se mantuvo».
   obj: la clave del objetivo en los ajustes. at: el campo en la tabla Peso de Airtable. */
const MEDIDAS = [
  /* el InBody varía cerca de 1 kg de músculo entre mediciones: hasta ahí, «se mantuvo» */
  { k: 'musculo', nombre: 'Músculo', corto: 'músculo', u: ' kg', baja: false, tol: 1, min: 10, max: 100, obj: 'objMusculo', ej: '34,5', at: 'fldcCPUKBMlMYTILe' },
  { k: 'grasa', nombre: 'Grasa', corto: 'grasa', u: '%', baja: true, tol: 0, min: 3, max: 60, obj: 'objGrasa', ej: '21,2', at: 'fldzlm54S6MNTuXlV' },
  { k: 'cresta', nombre: 'Crestas', corto: 'crestas', u: ' mm', baja: true, tol: 0, min: 2, max: 90, obj: 'objCresta', ej: '25', at: 'fldKl9jgpWLJiBW67' },
  { k: 'triceps', nombre: 'Tríceps', corto: 'tríceps', u: ' mm', baja: true, tol: 2, min: 2, max: 90, obj: 'objTriceps', ej: '15', at: 'fldUIsevm7DnSbGqo' }
];
const objComp = () => MEDIDAS.reduce((o, m) => { o[m.k] = Number(state.ajustes[m.obj]) || 0; return o; }, {});
const medidasTexto = (p, sep) => MEDIDAS.filter(m => p[m.k]).map(m => m.corto + ' ' + fmt1(p[m.k]) + m.u).join(sep || ', ');
const objTexto = () => MEDIDAS.filter(m => objComp()[m.k]).map(m => m.corto + ' ' + fmt1(objComp()[m.k]) + m.u).join(', ');
/* «mié 16/12 14:30» */
const sesionTexto = () => DIAS[Plan.deYmd(limite()).getDay()].slice(0, 3) + ' ' + fechaCorta(limite()) + (state.ajustes.sesionHora ? ' ' + state.ajustes.sesionHora : '');
const primera = () => state.comidas.reduce((m, c) => (c.fecha < m ? c.fecha : m), inicio());
const fmt1 = n => Number(n).toLocaleString('es-AR', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 1, maximumFractionDigits: 1 });
/* dónde está Ale, en una línea para la IA */
function objetivosTexto() {
  const ps = pesosOrd(), ult = ps[ps.length - 1], c = objComp(), L = [];
  L.push('Etapa ' + etapa() + ' (desde el ' + fechaCorta(inicio()) + '). Próxima sesión con Ari: ' + sesionTexto() + ', objetivo ' + objetivo() + ' kg' + (objTexto() ? ' (' + objTexto() + ')' : '') + '. Meta final: ' + metaTexto() + '. En el medio no se pesa.');
  if (ult) L.push('Última medición: ' + fmtKg(ult.kg) + ' kg el ' + fechaCorta(ult.fecha) + (medidasTexto(ult) ? ', ' + medidasTexto(ult) : '') + (ps.length > 1 ? '; arrancó en ' + fmtKg(ps[0].kg) + ' kg el ' + fechaCorta(ps[0].fecha) + (medidasTexto(ps[0]) ? ' (' + medidasTexto(ps[0]) + ')' : '') : '') + '. Crestas = pliegue de la cresta ilíaca (los flotadores); tríceps = pliegue del tríceps, en milímetros.');
  etapas().forEach(e => L.push('Etapa ' + e.n + ': del ' + fechaCorta(e.inicio) + ' al ' + fechaCorta(e.fin) + ', objetivo ' + e.objetivo + ' kg.'));
  return L.join(' ');
}
const meta = () => { const a = Number(state.ajustes.metaMin), b = Number(state.ajustes.metaMax); return a > 0 && b >= a ? [a, b] : Plan.META; };
const metaTexto = () => { const m = meta(); return m[0] === m[1] ? m[0] + ' kg' : 'entre ' + m[0] + ' y ' + m[1] + ' kg'; };

const ui = { view: 'inicio', dia: null, ia: false, apiOk: false, ideasComida: null, ideasSemilla: 0, ideasIa: null, checkComida: null, checkRes: null, pop: false };

/* ---------- Tema ---------- */
function applyTheme() {
  const t = lsGet(THEME_KEY);
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
  requestAnimationFrame(() => { const m = $('#metaTheme'); if (m) m.content = getComputedStyle(document.body).backgroundColor; });
}

/* ---------- Aviso flotante ---------- */
let toastTimer = null;
function toast(msg, o) {
  o = o || {};
  const t = $('#toast');
  /* con una hoja abierta, lo de afuera no se puede tocar: el aviso va dentro de la hoja */
  const host = $$('dialog[open]').pop() || document.body;
  if (t.parentElement !== host) host.appendChild(t);
  t.className = 'toast' + (o.star ? ' is-star' : '');
  t.innerHTML = '<span class="toast__msg">' + esc(msg) + '</span>' + (o.action ? '<span class="toast__acts"><button type="button" id="toastAct">' + esc(o.action) + '</button></span>' : '');
  const pop = 'showPopover' in t;
  /* si ya estaba a la vista, se vuelve a abrir para quedar arriba de cualquier hoja abierta después */
  if (pop) { t.setAttribute('popover', 'manual'); t.hidden = false; try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch (e) {} } else t.hidden = false;
  const hide = () => { if (pop) { try { t.hidePopover(); } catch (e) {} } t.hidden = true; };
  if (o.action) $('#toastAct').onclick = () => { hide(); if (o.onAction) o.onAction(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, o.ms || (o.action ? 6000 : 3200));
}

/* ---------- Navegación y hojas ---------- */
function go(view, extra, replace) {
  const st = { view, dia: extra || null, from: ui.view };
  ui.view = view; ui.dia = extra || null;
  if (replace) history.replaceState(st, ''); else history.pushState(st, '');
  render(); window.scrollTo(0, 0);
}
function openSheet(d) { if (d.open) return; history.pushState({ view: ui.view, dia: ui.dia, sheet: d.id }, ''); d.showModal(); const b = $('.sheet__body', d); if (b) b.scrollTop = 0; const f = $('[tabindex="-1"]', d); if (f) f.focus(); }
/* se cierra ya (así lo que venga después, como un aviso, no queda adentro) y se saca su paso del historial */
function closeSheet(d) { if (!d.open) return; const propio = history.state && history.state.sheet === d.id; d.close(); if (propio) history.back(); if (ui.recargar) setTimeout(recargarSiSePuede, 600); }
window.addEventListener('popstate', () => {
  const st = history.state || { view: 'inicio' };
  $$('dialog[open]').forEach(d => { if (st.sheet !== d.id) d.close(); });
  if (st.sheet) { const d = $('#' + st.sheet); if (d && !d.open) { history.back(); return; } }
  ui.view = st.view || 'inicio'; ui.dia = st.dia || null;
  render();
});

/* ---------- Cabecera ---------- */
function setHeader(title, sub, back) {
  $('#viewTitle').textContent = title;
  $('#viewSub').textContent = sub || '';
  const b = $('#btnBack'); b.hidden = !back; if (back) $('#btnBackTxt').textContent = back;
  $$('.tab[data-go]').forEach(t => { if (t.dataset.go === ui.view) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  $('#btnAsk').hidden = !(ui.ia && sync.on);
}

/* ---------- Render ---------- */
function render() {
  renderSyncUi();
  if (ui.view === 'historial') return renderHistorial();
  if (ui.view === 'dia' && ui.dia) return renderDia(ui.dia);
  if (ui.view === 'peso') return renderPeso();
  if (ui.view === 'informe') return renderInforme();
  return renderInicio();
}

const tag = (t, txt) => '<span class="tag tag--' + t + '">' + esc(txt) + '</span>';
function tipoCorto(c) {
  const t = Plan.tipo(c.comida, c.tipo), n = nombreDe(c.comida);
  if (c.comida === 'extra') return 'Extra';
  if (!t || t.id === 'nova') return n + ': me salí';
  if (t.id === 'plan') return c.comida === 'desayuno' ? 'Huevos' : c.comida === 'merienda' ? 'Merienda plan' : n + ' prote y vegetales';
  if (t.id === 'nada') return 'Sin ' + (c.comida === 'desayuno' ? 'desayunar' : c.comida === 'almuerzo' ? 'almorzar' : c.comida === 'merienda' ? 'merendar' : 'cenar');
  return n + ' ' + t.nombre.toLowerCase();
}
/* «sábado al mediodía»: los libres fijos de esa comida en esa semana */
function fijosDe(fecha, cid) {
  const c = (semana(fecha).cupos[cid] || []).find(x => x.tipo === 'libre');
  return (c && c.reservas.map(r => r.nombre).join(' y el del ')) || 'finde';
}
function textoDia(d, esHoy) {
  if (d.estrella) return { t: esHoy ? '¡Día cumplido!' : 'Día cumplido', s: esHoy ? 'Una estrella más. Felicitate.' : 'Con estrella.' };
  if (d.fallas.length) {
    const partes = [];
    d.fallas.forEach(f => {
      const n = nombreDe(f.comida).toLowerCase();
      const p = f.comida === 'extra' ? 'un extra' : f.estado === 'excedido' ? (f.tipo === 'libre' && f.motivo === 'reserva' ? n + ' libre: ese era el del ' + fijosDe(d.fecha, f.comida) : 'el ' + (f.tipo === 'libre' ? 'libre' : 'con carbo') + ' de ' + n + ' de la semana ya estaba usado') : f.estado === 'nada' ? 'sin ' + n : n + ' fuera del plan';
      if (partes.indexOf(p) < 0) partes.push(p);
    });
    return { t: esHoy ? 'Hoy no suma estrella' : 'Sin estrella', s: cap(partes.join(', ')) + '.' + (esHoy ? ' Lo que viene, firme.' : '') };
  }
  if (!d.cargadas) return { t: esHoy ? 'Todavía no cargaste nada' : 'Sin cargar', s: esHoy ? 'Arrancá con el desayuno.' : '' };
  const faltan = d.faltan.map(c => nombreDe(c).toLowerCase());
  if (!faltan.length && !d.porComida.merienda.length) faltan.push('merienda (si merendás)');
  const libres = ['desayuno', 'almuerzo', 'cena'].filter(c => !Plan.obligatoria(c, d.fecha) && !d.porComida[c].length);
  const total = 4 - libres.length;
  return { t: 'Vas bien: ' + d.cargadas + ' de ' + total, s: (faltan.length ? 'Falta: ' + faltan.join(', ') + '.' : '') + (libres.length ? ' Hoy ' + libres.map(c => nombreDe(c).toLowerCase()).join(' y ') + (libres.length > 1 ? ' no hacen' : ' no hace') + ' falta' + (Plan.esSabado(d.fecha) ? ' (Shabat).' : '.') : '') };
}
function dayCardHtml(fecha) {
  const ev = semana(fecha), d = dia(fecha, ev), esHoy = fecha === hoy(), tx = textoDia(d, esHoy);
  const starCls = d.estrella ? 'is-on' : d.fallas.length ? 'is-off' : '';
  let h = '<div class="card day"><div class="day__head"><span class="day__star ' + starCls + '" id="dayStar">' + icon(d.estrella ? 'star' : d.fallas.length ? 'x' : 'star') + '</span>' +
    '<div><div class="day__t">' + esc(tx.t) + '</div>' + (tx.s ? '<div class="day__s">' + esc(tx.s) + '</div>' : '') + '</div></div><ul class="meals">';
  Plan.COMIDAS.filter(c => c.id !== 'extra').forEach(c => {
    const filas = d.porComida[c.id];
    if (!filas.length) {
      h += '<li><button type="button" class="meal" data-cargar="' + c.id + '"><span class="meal__ic">' + icon(ICONO_COMIDA[c.id]) + '</span><span class="meal__b"><span class="meal__n">' + esc(c.nombre) + '</span><span class="meal__t is-empty">Cargar</span></span><span class="meal__e">' + icon('chevR') + '</span></button></li>';
      return;
    }
    filas.forEach(f => {
      const st = ev.estados[f.id], t = Plan.tipo(f.comida, f.tipo);
      const cls = st === 'ok' ? 'is-ok' : st === 'excedido' || st === 'nova' || st === 'nada' ? 'is-bad' : '';
      const cq = st === 'ok' && t && t.cupo ? (ev.cupos[c.id] || []).find(x => x.tipo === t.id) : null;
      const etiqueta = st === 'ok' ? (f.tipo === 'plan' ? '' : cq ? tag(f.tipo, cq.usado + ' de ' + cq.cupo) : '') : st === 'excedido' ? tag('excedido', ev.motivos[f.id] === 'reserva' ? 'Era del finde' : 'Cupo usado') : st === 'nada' ? (c.obligatoria ? tag('nada', 'No comí') : '') : tag('nova', 'Fuera del plan');
      h += '<li><button type="button" class="meal ' + cls + '" data-editar="' + f.id + '"><span class="meal__ic">' + icon(ICONO_COMIDA[c.id]) + '</span><span class="meal__b"><span class="meal__n">' + esc(c.nombre) + (f.hora ? ' · ' + esc(f.hora) : '') + '</span>' +
        '<span class="meal__t">' + esc(t ? t.nombre : 'Me salí') + '</span>' + (f.que ? '<span class="meal__q">' + esc(f.que) + '</span>' : '') + '</span><span class="meal__e">' + (etiqueta || icon(st === 'ok' ? 'check' : 'chevR')) + '</span></button></li>';
    });
  });
  d.porComida.extra.forEach(f => {
    h += '<li><button type="button" class="meal is-bad" data-editar="' + f.id + '"><span class="meal__ic">' + icon('alert') + '</span><span class="meal__b"><span class="meal__n">Extra' + (f.hora ? ' · ' + esc(f.hora) : '') + '</span><span class="meal__t">' + esc(f.que || 'Postre, fruta o picoteo') + '</span></span><span class="meal__e">' + tag('nova', 'Fuera del plan') + '</span></button></li>';
  });
  h += '</ul><button type="button" class="extrarow" data-cargar="extra">' + icon('plus') + 'Anotar un extra (postre, fruta, picoteo)</button></div>';
  return h;
}
function weekHtml(fecha) {
  const lunes = Plan.lunesDe(fecha), h = hoy();
  let estrellas = 0, out = '<div class="week">';
  for (let i = 0; i < 7; i++) {
    const f = Plan.sumarDias(lunes, i), d = Plan.deYmd(f), futuro = f > h;
    const ev = futuro ? null : dia(f), previa = f < inicio(); /* de la etapa anterior: se ve, no cuenta */
    if (ev && ev.estrella && !previa) estrellas++;
    const cls = (f === h ? ' is-today' : '') + (previa ? ' is-prev' : '') + (futuro ? ' is-future' : ev.estrella ? ' is-star' : ev.fallas.length ? ' is-bad' : ev.cargadas ? ' is-part' : '');
    out += '<button type="button" class="wd' + cls + '" data-dia="' + f + '"' + (futuro ? ' disabled' : '') + ' aria-label="' + esc(cap(fechaLarga(f))) + '"><span class="wd__l">' + 'LMMJVSD'.charAt(i) + '</span><span class="wd__n">' + d.getDate() + '</span><span class="wd__s">' + icon(!futuro && ev.fallas.length && !ev.estrella ? 'x' : 'star') + '</span></button>';
  }
  out += '</div><div class="week__foot"><span><b>' + estrellas + '</b> ' + (estrellas === 1 ? 'estrella' : 'estrellas') + ' esta semana</span><span>' + fechaCorta(lunes) + ' al ' + fechaCorta(Plan.sumarDias(lunes, 6)) + '</span></div>';
  return out;
}
function cupoTexto(c) {
  const pend = c.reservas.filter(r => r.pendiente).map(r => r.nombre), partes = [];
  if (c.quedan) partes.push((c.quedan === 1 ? 'queda 1' : 'quedan ' + c.quedan));
  if (pend.length) partes.push((c.quedan ? 'y el del ' : 'el del ') + pend.join(' y el del '));
  return partes.length ? partes.join(' ') : 'no queda';
}
function cuposHtml(fecha) {
  const ev = semana(fecha);
  let h = '<div class="cupos"><div class="cupos__k">Te quedan esta semana</div>';
  ['almuerzo', 'cena'].forEach(cid => {
    h += '<div class="cupo"><span class="cupo__k">' + esc(nombreDe(cid)) + '</span><span class="cupo__v">' + ev.cupos[cid].map(c => {
      const algo = c.quedan || c.reservas.some(r => r.pendiente);
      return '<span class="tag tag--' + c.tipo + (algo ? '' : ' is-out') + '">' + esc(c.nombre) + ': ' + esc(cupoTexto(c)) + '</span>';
    }).join('') + '</span></div>';
  });
  return h + '</div>';
}
/* ---------- Tus patrones e informe para Ari ---------- */
/* los patrones miran todo el historial (más datos, mejores pistas); el informe, una etapa */
const analisis = () => Plan.analizar(state.comidas, primera() <= hoy() ? primera() : hoy(), hoy());
function etapaInfo(n) {
  const e = etapas().find(x => x.n === n);
  if (e) return { n, desde: e.inicio, fin: e.fin, sesion: e.sesion, objetivo: e.objetivo, actual: false };
  return { n: etapa(), desde: inicio() <= hoy() ? inicio() : hoy(), fin: null, sesion: limite(), objetivo: objetivo(), actual: true };
}
const analisisEtapa = et => Plan.analizar(state.comidas, et.desde, hoy(), et.fin);
/* peso, músculo y grasa al arrancar y al cerrar el período */
function compTexto(desde, hasta) {
  const ps = pesosOrd(), a = ps.filter(p => p.fecha <= desde).pop() || ps.find(p => p.fecha >= desde), b = ps.filter(p => p.fecha <= hasta).pop();
  if (!a || !b || a === b) return b ? 'Peso: ' + fmtKg(b.kg) + ' kg' + (medidasTexto(b) ? ', ' + medidasTexto(b) : '') + ' (' + fechaCorta(b.fecha) + ').' : '';
  const d = (x, y) => (y - x > 0 ? '+' : '') + fmt1(y - x);
  return 'Peso: ' + fmtKg(a.kg) + ' → ' + fmtKg(b.kg) + ' kg (' + d(a.kg, b.kg) + ')' + MEDIDAS.filter(m => a[m.k] && b[m.k]).map(m => ' · ' + m.corto + ' ' + fmt1(a[m.k]) + ' → ' + fmt1(b[m.k]) + m.u + ' (' + d(a[m.k], b[m.k]) + ')').join('') + '.';
}
const IAINF_KEY = 'dieta.iaInforme';
/* lo último que escribió la IA (se guarda en el teléfono para no pedirlo de nuevo cada vez) */
function iaInforme() { try { const v = JSON.parse(lsGet(IAINF_KEY) || 'null'); return v && v.fecha ? v : null; } catch (e) { return null; } }
function patronesHtml(a, conInforme) {
  const falta = 7 - a.total;
  let h = '<section class="section"><div class="section__h"><span>Tus patrones</span><span class="section__sub">' + a.total + (a.total === 1 ? ' día' : ' días') + '</span></div><div class="card patrones">';
  if (falta > 0) h += '<p class="empty">Con una semana de datos la app te muestra dónde aflojás y qué te funciona. ' + (falta === 1 ? 'Falta 1 día.' : 'Faltan ' + falta + ' días.') + '</p>';
  else h += '<ul class="pats">' + a.patrones.map(p => '<li class="pat pat--' + p.tono + '">' + icon(p.tono === 'ok' ? 'check' : 'alert') + '<span>' + esc(p.texto) + '</span></li>').join('') + '</ul>';
  const inf = iaInforme();
  if (inf && inf.para_ale && inf.para_ale.length) h += '<div class="ai" style="margin:0 16px;padding-bottom:14px"><div class="ai__k">' + icon('sparkles') + 'Lo que ve la IA · ' + esc(fechaCorta(inf.fecha)) + '</div><ul class="pats">' + inf.para_ale.map(t => '<li class="pat pat--ia">' + icon('bulb') + '<span>' + esc(t) + '</span></li>').join('') + '</ul></div>';
  if (iaOn() && a.total >= 3) h += '<div style="padding:0 16px 14px"><button type="button" class="btn btn--secondary btn--block" data-ia-informe' + (ui.informeBusy ? ' disabled' : '') + '>' + icon('sparkles') + (ui.informeBusy ? 'Mirando tu historial…' : inf ? 'Que la IA vuelva a mirar' : 'Que la IA mire tus patrones') + '</button></div>';
  h += '</div>';
  if (conInforme) h += '<div class="actions" style="margin-top:12px"><button type="button" class="btn btn--primary btn--block" data-go="informe" data-inf-actual>' + icon('chart') + 'Informe para la sesión con Ari</button></div>';
  return h + '</section>';
}
/* Todo en texto: para mandarle a Ari por WhatsApp y para que la IA lo lea */
function informeTexto(a, conIa, et) {
  et = et || etapaInfo(etapa());
  const inf0 = conIa ? iaInforme() : null, inf = inf0 && (inf0.etapa || 1) === et.n ? inf0 : null, L = [];
  L.push('Informe de alimentación de ' + (state.ajustes.nombre || 'Ale') + ' · etapa ' + et.n + ' · del ' + fechaCorta(a.desde) + ' al ' + fechaCorta(a.hasta));
  L.push('Objetivo para la sesión del ' + fechaCorta(et.sesion) + ': ' + et.objetivo + ' kg. Meta final: ' + metaTexto() + '.');
  const comp = compTexto(a.desde, et.sesion); if (comp) L.push(comp);
  L.push('Días con estrella (plan cumplido): ' + a.conEstrella + ' de ' + a.total + ' (' + a.pct + '%). Mejor racha: ' + a.rachaMax + ' días. Racha actual: ' + a.racha + '.');
  L.push('Extras: ' + a.extras + '. Días sin cargar del todo: ' + (a.sinCerrar + a.sinCargar) + '.');
  if (inf && inf.para_ari) L.push('', 'Resumen: ' + inf.para_ari);
  L.push('', 'Por semana (lunes a domingo):');
  a.semanas.forEach(w => L.push('• Semana del ' + fechaCorta(w.lunes) + ': ' + w.estrellas + ' de ' + w.dias + ' con estrella · con carbo ' + w.carbo + ' · libres ' + w.libre + ' · fuera del plan ' + w.fuera + ' · extras ' + w.extras));
  if (a.patrones.length) { L.push('', 'Patrones:'); a.patrones.forEach(p => L.push('• ' + p.texto)); }
  const tropiezos = a.fallas.filter(x => x.estado !== 'falta');
  if (tropiezos.length) { L.push('', 'Dónde aflojó:'); tropiezos.forEach(x => L.push('• ' + fechaDia(x.fecha) + ', ' + nombreDe(x.comida).toLowerCase() + ': ' + (x.que ? '«' + x.que + '» ' : '') + '(' + motivoTexto(x) + ')')); }
  L.push('', 'Reglas que sigue:'); reglas().forEach(r => L.push('• ' + r.texto));
  L.push('', 'Día por día:');
  a.dias.forEach(d => {
    const cs = Plan.COMIDAS.map(c => d.porComida[c.id].map(x => nombreDe(c.id) + ': ' + (x.que || tipoCorto(x)) + (x.tipo === 'carbo' || x.tipo === 'libre' ? ' [' + (x.tipo === 'carbo' ? 'con carbo' : 'libre') + ']' : '')).join('; ')).filter(Boolean);
    L.push('• ' + fechaDia(d.fecha) + (d.estrella ? ' ★' : '') + ' — ' + (cs.length ? cs.join(' · ') : 'sin cargar'));
  });
  return L.join('\n');
}
const motivoTexto = x => (x.estado === 'excedido' ? (x.motivo === 'reserva' ? 'usó un libre del finde' : 'cupo de la semana ya usado') : x.estado === 'nada' ? 'no comió' : x.comida === 'extra' ? 'extra' : 'fuera del plan');
function renderInforme() {
  const et = etapaInfo(ui.informeEtapa || etapa()), a = analisisEtapa(et), inf0 = iaInforme(), inf = inf0 && (inf0.etapa || 1) === et.n ? inf0 : null;
  setHeader('Informe para Ari', 'Etapa ' + et.n + ' · del ' + fechaCorta(a.desde) + ' al ' + fechaCorta(a.hasta) + ' · sesión del ' + fechaCorta(et.sesion), history.state && history.state.from === 'historial' ? 'Historial' : 'Inicio');
  let h = '';
  if (etapas().length) h += '<div class="seg no-print" role="radiogroup" aria-label="Etapa" style="margin:0 0 12px">' + etapas().map(e => e.n).concat([etapa()]).map(n => '<button type="button" role="radio" aria-checked="' + (n === et.n) + '" data-inf-etapa="' + n + '">Etapa ' + n + (n === etapa() ? ' (ahora)' : '') + '</button>').join('') + '</div>';
  const comp = compTexto(a.desde, et.sesion);
  if (comp) h += '<div class="card inf__card" style="margin-bottom:12px"><p class="inf__p">' + esc(comp) + '</p></div>';
  h += '<div class="actions no-print" style="margin-top:0;grid-template-columns:1fr 1fr"><button type="button" class="btn btn--primary" data-informe-mandar>' + icon('share') + 'Mandar</button><button type="button" class="btn btn--secondary" data-informe-pdf>' + icon('printer') + 'PDF</button></div>';
  h += '<section class="section"><div class="stats inf__stats"><div class="stat"><div class="stat__v">' + icon('star') + a.conEstrella + '<small>/' + a.total + '</small></div><div class="stat__k">días con estrella (' + a.pct + '%)</div></div>' +
    '<div class="stat"><div class="stat__v">' + a.rachaMax + '</div><div class="stat__k">mejor racha</div></div>' +
    '<div class="stat"><div class="stat__v">' + a.extras + '</div><div class="stat__k">extras</div></div>' +
    '<div class="stat"><div class="stat__v">' + (a.sinCerrar + a.sinCargar) + '</div><div class="stat__k">días sin cargar del todo</div></div></div></section>';
  h += '<section class="section"><div class="section__h"><span>Resumen para Ari</span></div><div class="card inf__card">' +
    (inf && inf.para_ari ? '<p class="inf__p">' + esc(inf.para_ari) + '</p><p class="inf__k no-print">' + icon('sparkles') + 'Lo escribió la IA el ' + esc(fechaCorta(inf.fecha)) + '</p>' : '<p class="inf__p inf__k">' + (iaOn() ? 'Todavía no hay resumen escrito.' : 'Conectá el respaldo en Ajustes para que la IA escriba el resumen.') + '</p>') +
    (iaOn() && a.total ? '<button type="button" class="linkbtn no-print" data-ia-informe="etapa"' + (ui.informeBusy ? ' disabled' : '') + '>' + icon('sparkles') + (ui.informeBusy ? 'Escribiendo…' : inf ? 'Volver a escribirlo' : 'Escribirlo con la IA') + '</button>' : '') + '</div></section>';
  h += '<section class="section"><div class="section__h"><span>Por semana</span><span class="section__sub">lunes a domingo</span></div><div class="card"><table class="inf__t"><thead><tr><th>Semana</th><th>★</th><th>Carbo</th><th>Libres</th><th>Fuera</th><th>Extras</th></tr></thead><tbody>' +
    a.semanas.map(w => '<tr><td>' + fechaCorta(w.lunes) + '</td><td>' + w.estrellas + '/' + w.dias + '</td><td>' + w.carbo + '</td><td>' + w.libre + '</td><td>' + w.fuera + '</td><td>' + w.extras + '</td></tr>').join('') + '</tbody></table></div></section>';
  if (a.patrones.length) h += '<section class="section"><div class="section__h"><span>Patrones</span></div><div class="card"><ul class="pats">' + a.patrones.map(p => '<li class="pat pat--' + p.tono + '">' + icon(p.tono === 'ok' ? 'check' : 'alert') + '<span>' + esc(p.texto) + '</span></li>').join('') + '</ul></div></section>';
  const tropiezos = a.fallas.filter(x => x.estado !== 'falta');
  h += '<section class="section"><div class="section__h"><span>Dónde aflojó</span><span class="section__sub">' + tropiezos.length + '</span></div><div class="card">' +
    (tropiezos.length ? '<ul class="list">' + tropiezos.map(x => '<li class="inf__f"><span class="inf__d">' + esc(fechaDia(x.fecha)) + '</span><span><b>' + esc(nombreDe(x.comida)) + '</b>' + (x.que ? ': ' + esc(x.que) : '') + '<small>' + esc(motivoTexto(x)) + '</small></span></li>').join('') + '</ul>' : '<p class="empty">Ningún tropiezo en el período.</p>') + '</div></section>';
  h += '<section class="section"><div class="section__h"><span>Lo que más come</span></div><div class="card inf__card">' + ['desayuno', 'almuerzo', 'merienda', 'cena'].map(c => a.repetidas[c].length ? '<p class="inf__p"><b>' + esc(nombreDe(c)) + ':</b> ' + a.repetidas[c].slice(0, 3).map(r => esc(r.que) + (r.n > 1 ? ' (' + r.n + ')' : '')).join(' · ') + '</p>' : '').join('') + '</div></section>';
  h += '<section class="section"><div class="section__h"><span>Reglas que sigue</span></div><div class="card inf__card">' + reglas().map(r => '<p class="inf__p">• ' + esc(r.texto) + '</p>').join('') + '</div></section>';
  h += '<section class="section"><div class="section__h"><span>Día por día</span></div><div class="card"><ul class="list">' + a.dias.slice().reverse().map(d =>
    '<li class="inf__dia"><div class="inf__dh"><b>' + esc(fechaDia(d.fecha)) + '</b>' + (d.estrella ? '<span class="inf__star">' + icon('star') + '</span>' : d.fallas.length ? '<span class="inf__x">sin estrella</span>' : '') + '</div>' +
    Plan.COMIDAS.map(c => d.porComida[c.id].map(x => '<p><span>' + esc(nombreDe(c.id)) + '</span>' + esc(x.que || tipoCorto(x)) + (x.tipo === 'carbo' || x.tipo === 'libre' ? ' <i>' + (x.tipo === 'carbo' ? 'con carbo' : 'libre') + '</i>' : '') + '</p>').join('')).join('') + (d.cargadas || d.extras ? '' : '<p class="inf__k">Sin cargar</p>') + '</li>').join('') + '</ul></div></section>';
  $('#main').innerHTML = h;
}
async function pedirInforme(deEtapa) {
  if (ui.informeBusy) return;
  ui.informeBusy = true; render();
  try {
    /* desde el informe: la etapa elegida; desde los patrones: todo el historial */
    const et = deEtapa ? etapaInfo(ui.informeEtapa || etapa()) : { n: etapa(), desde: primera(), fin: null, sesion: limite(), objetivo: objetivo() };
    const a = deEtapa ? analisisEtapa(et) : analisis();
    const r = await ia({ accion: 'informe', datos: informeTexto(a, false, et) + '\n\nConfiguración: ' + Plan.configTexto() });
    lsSet(IAINF_KEY, JSON.stringify({ fecha: hoy(), etapa: et.n, para_ari: r.para_ari, para_ale: r.para_ale }));
    toast('Listo: la IA miró tu historial.');
  } catch (e) { toast(iaMsg(e)); }
  ui.informeBusy = false; render();
}
async function mandarInforme() {
  const et = etapaInfo(ui.informeEtapa || etapa()), texto = informeTexto(analisisEtapa(et), true, et);
  try { if (navigator.share) { await navigator.share({ title: 'Informe para Ari', text: texto }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texto); toast('Copiado: pegalo en el chat con Ari.'); } catch (e) { location.href = 'https://wa.me/?text=' + encodeURIComponent(texto.slice(0, 6000)); }
}

/* Camino a la sesión con Ari: cuántos días faltan y cómo venís. El peso no se mide en el medio,
   así que lo que se puede ver es la constancia: cada día con estrella es lo que te lleva. */
/* si hoy es el día que más te cuesta, te lo dice */
function diaFlojoHtml(h) {
  const a = analisis(), dow = Plan.deYmd(h).getDay();
  if (a.diaFlojo !== dow || dia(h).estrella) return '';
  const w = a.porDow[dow];
  return '<p class="camino__o">' + icon('alert') + '<span><b>Hoy es ' + Plan.DIAS[dow] + ':</b> tu día más flojo (' + w.estrellas + ' de ' + w.dias + ' con estrella). Anticipate a la tarde.</span></p>';
}
function caminoHtml(h) {
  const ses = limite(), faltan = Plan.diasEntre(h, ses), ini = inicio();
  const hasta = Plan.diasEntre(ini, h) >= 0 ? h : ini;
  const ayer = Plan.sumarDias(hasta, -1), hoyEstrella = dia(hasta).estrella;
  const cerrados = Math.max(0, Plan.diasEntre(ini, hasta)) + (hoyEstrella ? 1 : 0);
  const est = Plan.estrellas(state.comidas, ini, hoyEstrella ? hasta : ayer);
  const pct = cerrados ? Math.round(est / cerrados * 100) : 0, r = Plan.racha(state.comidas, h, inicio());
  const total = Math.max(1, Plan.diasEntre(ini, ses)), hechos = Math.min(total, Math.max(0, Plan.diasEntre(ini, h)));
  let msg;
  if (faltan < 0) msg = 'La sesión ya pasó: poné la próxima en Ajustes → Objetivo y fechas.';
  else if (!cerrados) msg = etapa() > 1 ? 'Etapa ' + etapa() + ': las estrellas arrancan de cero. Mismo proceso, misma constancia: lo que funcionó, se sostiene.' : 'Cada día con estrella te acerca. Arrancá hoy.';
  else if (pct >= 90) msg = 'Así se llega. Con esta constancia vas a la sesión con lo mejor posible. No aflojes ahora: lo que queda es lo que más se nota.';
  else if (pct >= 70) msg = 'Vas bien. Cada día con estrella que sumes de acá a la sesión se ve en la balanza.';
  else msg = 'Todavía estás a tiempo: lo que cuenta son los días que quedan. Hoy, estrella.';
  const rTxt = r >= 2 ? '<p class="camino__r">' + icon('star') + '<span><b>' + r + ' días seguidos.</b> ' + (r >= 7 ? 'Eso ya es un hábito. Cuidalo como un tesoro.' : 'No cortes la racha hoy.') + '</span></p>' : '';
  return '<section class="section"><div class="section__h"><span>' + (etapa() > 1 ? 'Etapa ' + etapa() + ' · camino a la sesión' : 'Camino a la sesión') + '</span><span class="section__sub">Ari · ' + esc(cap(sesionTexto())) + '</span></div>' +
    '<div class="card camino"><div class="camino__top"><div><span class="camino__n">' + Math.max(0, faltan) + '</span><span class="camino__u">' + (faltan === 1 ? 'día' : 'días') + '</span></div>' +
    '<div class="camino__obj">Objetivo <b>' + objetivo() + ' kg</b><br>' + MEDIDAS.filter(m => objComp()[m.k]).map(m => cap(m.corto) + ' <b>' + fmt1(objComp()[m.k]) + m.u + '</b>').join('<br>') + (objTexto() ? '<br>' : '') + 'Meta final <b>' + (meta()[0] === meta()[1] ? meta()[0] : meta()[0] + ' a ' + meta()[1]) + ' kg</b></div></div>' +
    '<div class="bar"><div class="bar__f" style="width:' + Math.round(hechos / total * 100) + '%"></div></div>' +
    '<div class="bar__l"><span>' + fechaCorta(ini) + '</span><span>' + hechos + ' de ' + total + ' días</span><span>' + fechaCorta(ses) + '</span></div>' +
    (cerrados ? '<p class="camino__s"><b>' + est + ' de ' + cerrados + '</b> días con estrella (' + pct + '%).</p>' : '') + rTxt +
    diaFlojoHtml(h) + '<p class="camino__m">' + esc(msg) + '</p><p class="camino__p">En el medio no te pesás: el peso se ve en la sesión.</p>' +
    '<button type="button" class="linkbtn" data-go="informe" style="margin-top:6px">' + icon('chart') + 'Informe para la sesión</button></div></section>';
}
function renderInicio() {
  const h = hoy();
  setHeader('Hoy', cap(fechaLarga(h)), null);
  const r = Plan.racha(state.comidas, h, inicio()), tot = Plan.estrellas(state.comidas, inicio() < h ? inicio() : h, h);
  const diasPlan = Plan.diasEntre(inicio(), h) + 1;
  const vacio = !state.comidas.length && !state.pesos.length;
  let html = vacio ? '<div class="card welcome"><h2>Hola, Ale.</h2><p>Acá anotás lo que comés en cada comida y la app ve cómo cuenta en el plan. Si cumplís el plan de Ari, el día gana una estrella. Primero ' + objetivo() + ' kg para la próxima sesión; la meta, ' + metaTexto() + '.</p><button type="button" class="btn btn--secondary btn--block" data-plan>' + icon('book') + 'Ver el plan de Ari</button></div><div style="height:14px"></div>' : '';
  html += '<div class="frase">' + icon('star') + '<div><p class="frase__q">' + esc(Plan.frase(h)) + '</p><span class="frase__k">Ari</span></div></div>';
  html += dayCardHtml(h);
  html += '<section class="section"><div class="section__h"><span>Esta semana</span><span class="section__sub">Lunes a domingo</span></div><div class="card">' + weekHtml(h) + cuposHtml(h) + '</div></section>';
  html += '<section class="section"><div class="stats"><div class="stat"><div class="stat__v">' + icon('star') + r + '</div><div class="stat__k">' + (r === 1 ? 'día seguido' : 'días seguidos') + '</div></div><div class="stat"><div class="stat__v">' + tot + '</div><div class="stat__k">' + (tot === 1 ? 'estrella' : 'estrellas') + ' en ' + diasPlan + (diasPlan === 1 ? ' día' : ' días') + '</div></div></div></section>';
  html += '<section class="section"><div class="card"><button type="button" class="entry" data-ideas>' + icon('bulb') + '<span>¿Qué como?<small>Ideas dentro del plan' + (ui.ia && sync.on ? ', con la IA' : '') + '</small></span>' + icon('chevR') + '</button>' +
    '<button type="button" class="entry" data-check>' + icon('help') + '<span>¿Esto va?<small>Preguntá antes de comer</small></span>' + icon('chevR') + '</button>' +
    '<button type="button" class="entry" data-reglas>' + icon('book') + '<span>Lo que me dijo Ari<small>' + reglas().length + (reglas().length === 1 ? ' regla' : ' reglas') + ': agregá o cambiá</small></span>' + icon('chevR') + '</button></div></section>';
  html += caminoHtml(h);
  $('#main').innerHTML = html;
  if (ui.pop) { ui.pop = false; const s = $('#dayStar'); if (s) s.classList.add('is-pop'); }
}
function renderDia(fecha) {
  setHeader(fechaRel(fecha), cap(fechaLarga(fecha)), history.state && history.state.from === 'historial' ? 'Historial' : 'Inicio');
  $('#main').innerHTML = dayCardHtml(fecha) + '<section class="section"><div class="section__h"><span>Esa semana</span><span class="section__sub">Lunes a domingo</span></div><div class="card">' + weekHtml(fecha) + cuposHtml(fecha) + '</div></section>';
}
function renderHistorial() {
  const h = hoy();
  let desde = inicio() < Plan.lunesDe(h) ? inicio() : Plan.lunesDe(h); /* siempre la semana entera */
  state.comidas.forEach(c => { if (c.fecha < desde) desde = c.fecha; });
  if (Plan.diasEntre(desde, h) > 180) desde = Plan.sumarDias(h, -180);
  setHeader('Historial', 'Desde el ' + fechaCorta(desde), null);
  let html = '', f = h, semanaAct = null, cuerpo = '', estrellas = 0, dias = 0;
  const cerrar = () => { if (semanaAct) html += '<section class="section"><div class="section__h"><span>Semana del ' + fechaCorta(semanaAct) + '</span><span class="section__sub">' + estrellas + ' de ' + dias + '</span></div><div class="card">' + cuerpo + '</div></section>'; };
  while (f >= desde) {
    const l = Plan.lunesDe(f);
    if (l !== semanaAct) { cerrar(); semanaAct = l; cuerpo = ''; estrellas = 0; dias = 0; }
    const ev = dia(f); dias++; if (ev.estrella) estrellas++;
    const cls = ev.estrella ? ' is-star' : ev.fallas.length ? ' is-bad' : '';
    const partes = Plan.COMIDAS.map(c => ev.porComida[c.id].map(x => tipoCorto(x)).join(', ')).filter(Boolean);
    cuerpo += '<button type="button" class="hday' + cls + '" data-dia="' + f + '"><span class="hday__s">' + icon(ev.fallas.length && !ev.estrella ? 'x' : 'star') + '</span><span class="hday__b"><span class="hday__d">' + esc(f === h ? 'Hoy' : fechaDia(f)) + '</span><span class="hday__m">' + esc(partes.length ? partes.join(' · ') : 'Sin cargar') + '</span></span>' + icon('chevR') + '</button>';
    f = Plan.sumarDias(f, -1);
  }
  cerrar();
  $('#main').innerHTML = patronesHtml(analisis(), true) + (html || '<div class="card empty">Todavía no hay días cargados.</div>');
}
function chartHtml(ps) {
  if (ps.length < 2) return '';
  const W = 320, H = 120, P = { l: 30, r: 10, t: 10, b: 18 }, obj = objetivo();
  const vals = ps.map(p => p.kg).concat([obj]);
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (max - min < 2) { max += 1; min -= 1; }
  const x = i => P.l + (W - P.l - P.r) * (ps.length === 1 ? 0 : i / (ps.length - 1));
  const y = v => P.t + (H - P.t - P.b) * (1 - (v - min) / (max - min));
  const pts = ps.map((p, i) => x(i).toFixed(1) + ',' + y(p.kg).toFixed(1)).join(' ');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución del peso">' +
    '<line class="goal" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(obj).toFixed(1) + '" y2="' + y(obj).toFixed(1) + '"/>' +
    '<text x="0" y="' + (y(obj) + 4).toFixed(1) + '">' + obj + '</text>' +
    '<polyline class="ln" points="' + pts + '"/>' +
    ps.map((p, i) => '<circle class="dot' + (i === ps.length - 1 ? ' is-last' : '') + '" cx="' + x(i).toFixed(1) + '" cy="' + y(p.kg).toFixed(1) + '" r="3.5"/>').join('') +
    '<text x="' + P.l + '" y="' + (H - 4) + '">' + fechaCorta(ps[0].fecha) + '</text><text x="' + (W - P.r) + '" y="' + (H - 4) + '" text-anchor="end">' + fechaCorta(ps[ps.length - 1].fecha) + '</text></svg>';
}
/* músculo y grasa: lo que Ari mira (bajar grasa sin perder músculo) */
function compHtml(ps) {
  const c = objComp(), dif = (a, b) => (b - a > 0 ? '+' : '') + fmt1(b - a);
  const celdas = MEDIDAS.map(m => {
    const con = ps.filter(p => p[m.k]); if (!con.length) return '';
    const ult = con[con.length - 1], pri = con[0], v = ult[m.k], a = pri[m.k], obj = c[m.k];
    const cambio = con.length < 2 ? '' : Math.abs(v - a) <= m.tol ? '<span class="comp__d is-ok">se mantuvo (' + dif(a, v) + ')</span>' :
      '<span class="comp__d ' + ((v - a < 0) === m.baja ? 'is-ok' : 'is-bad') + '">' + dif(a, v) + ' desde el ' + fechaCorta(pri.fecha) + '</span>';
    return '<div class="comp__c"><span class="comp__k">' + m.nombre + '</span><span class="comp__v">' + fmt1(v) + '<small>' + m.u + '</small></span>' + cambio + (obj ? '<span class="comp__o">objetivo ' + fmt1(obj) + m.u + '</span>' : '') + '</div>';
  }).filter(Boolean);
  return celdas.length ? '<div class="comp">' + celdas.join('') + '</div>' : '';
}
function renderPeso() {
  setHeader('Peso', 'Etapa ' + etapa() + ': ' + objetivo() + ' kg para la sesión del ' + sesionTexto() + ' · meta final ' + metaTexto(), 'Inicio');
  const ps = pesosOrd(), obj = objetivo();
  let html = '';
  if (!ps.length) {
    html = '<div class="card empty">Todavía no hay pesadas. Ari pidió no pesarse en el medio: cargá el peso del día de la sesión (y el de arranque, si lo sabés). Desde ahí se mide cuánto falta para ' + obj + ' y después para la meta de ' + metaTexto() + '.</div>';
  } else {
    const ult = ps[ps.length - 1], pri = ps.filter(p => p.fecha <= inicio()).pop() || ps[0], baj = Math.round((pri.kg - ult.kg) * 10) / 10, falta = Math.round((ult.kg - obj) * 10) / 10;
    const total = pri.kg - obj, prog = total > 0 ? Math.max(0, Math.min(1, (pri.kg - ult.kg) / total)) : 1;
    const dias = Plan.diasEntre(hoy(), limite());
    html = '<div class="card peso"><div class="peso__big"><span class="peso__v">' + fmtKg(ult.kg) + '</span><span class="peso__u">kg</span></div>' +
      '<p class="peso__s">' + (falta > 0 ? 'Faltan <b>' + fmtKg(falta) + ' kg</b> para ' + obj : '<b>¡Llegaste al objetivo!</b>') + (ps.length > 1 ? (baj > 0 ? ' · bajaste ' + fmtKg(baj) + ' desde el ' + fechaCorta(pri.fecha) : baj < 0 ? ' · subiste ' + fmtKg(-baj) + ' desde el ' + fechaCorta(pri.fecha) : ' · igual que el ' + fechaCorta(pri.fecha)) : '') + (dias > 0 ? ' · quedan ' + dias + ' días' : dias === 0 ? ' · hoy vence el plazo' : '') + '</p>' +
      '<div class="bar"><div class="bar__f" style="width:' + Math.round(prog * 100) + '%"></div></div><div class="bar__l"><span>' + fmtKg(pri.kg) + '</span><span>' + Math.round(prog * 100) + '%</span><span>' + obj + '</span></div>' +
      compHtml(ps) + chartHtml(ps) + '</div>';
  }
  html += '<div class="actions"><button type="button" class="btn btn--primary btn--block" data-pesar>' + icon('scale') + 'Pesarme</button></div>';
  if (ps.length) {
    html += '<section class="section"><div class="section__h"><span>Pesadas</span></div><div class="card"><ul class="list">';
    ps.slice().reverse().forEach((p, i, arr) => {
      const prev = arr[i + 1], dif = prev ? Math.round((p.kg - prev.kg) * 10) / 10 : 0;
      html += '<li class="pay"><span class="pay__d">' + esc(fechaCorta(p.fecha)) + '</span><span class="pay__t">' + fmtKg(p.kg) + ' kg' + (medidasTexto(p) ? '<small class="pay__s">' + esc(medidasTexto(p, ' · ')) + '</small>' : '') + '</span><span class="pay__a ' + (dif < 0 ? 'is-down' : dif > 0 ? 'is-up' : '') + '">' + (prev ? (dif > 0 ? '+' : '') + fmtKg(dif) : '') + '</span><button type="button" class="del" data-borrar-peso="' + p.id + '" aria-label="Borrar esta pesada">' + icon('trash') + '</button></li>';
    });
    html += '</ul></div></section>';
  }
  $('#main').innerHTML = html;
}

/* ---------- Cargar / editar una comida ----------
   Primero qué comiste (con lo que ya cargaste otras veces a mano), y la app decide cómo cuenta:
   la IA lo clasifica; sin IA, tocás cómo fue. Siempre queda el registro real. */
let form = null;
function openForm(o) {
  o = o || {};
  const fecha = o.fecha || (ui.view === 'dia' && ui.dia ? ui.dia : hoy());
  if (o.directo && o.comida && o.tipo) { guardarComida({ id: o.id, fecha, comida: o.comida, tipo: o.tipo, que: o.que || '' }); return; }
  let id = o.id || null, que = o.que || '', tipo = o.tipo || null, comida = o.comida || Plan.comidaAhora(new Date().getHours());
  if (id) { const c = byId(id); if (c) { que = que || c.que || ''; tipo = tipo || c.tipo; comida = c.comida; } else id = null; }
  if (!id && comida !== 'extra') { const ya = comidasDe(fecha).find(x => x.comida === comida); if (ya) { id = ya.id; que = que || ya.que || ''; tipo = ya.tipo; } }
  form = { id, fecha, comida, tipo, que, queDe: id ? que : (tipo ? que : null), tipoDe: tipo, elegir: !!id || !iaOn(), segm: !!o.elegir, busy: false };
  renderForm();
  openSheet($('#formSheet'));
  setTimeout(() => { const i = $('#f_que'); if (i && !form.id) i.focus(); }, 350);
}
/* lo que cargaste otras veces para esa comida, lo más reciente primero */
function recientes(cid) {
  const out = [], vistos = new Set();
  state.comidas.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).forEach(c => {
    const q = String(c.que || '').trim(); if (c.comida !== cid || !q) return;
    const k = q.toLowerCase(); if (vistos.has(k) || (form && form.id === c.id)) return;
    vistos.add(k); out.push({ que: q, tipo: c.tipo });
  });
  return out.slice(0, 6);
}
function renderForm() {
  const esHoy = form.fecha === hoy(), cid = form.comida, extra = cid === 'extra';
  $('#formTitle').textContent = (form.id ? 'Cambiar ' + nombreDe(cid).toLowerCase() : 'Cargar') + (esHoy ? '' : ' · ' + fechaCorta(form.fecha));
  $('#formErr').textContent = '';
  let html = '';
  if (form.segm) {
    const del = comidasDe(form.fecha);
    html += '<div class="seg seg--5" role="radiogroup" aria-label="Comida">' + Plan.COMIDAS.map(c => '<button type="button" role="radio" aria-checked="' + (cid === c.id) + '" data-comida="' + c.id + '">' + esc(c.nombre) + (c.id !== 'extra' && del.some(x => x.comida === c.id) ? ' ✓' : '') + '</button>').join('') + '</div>';
  }
  const ph = extra ? 'Un alfajor, una banana, unas papas fritas…' : cid === 'desayuno' ? '2 huevos revueltos y 2 claras, café' : cid === 'almuerzo' ? 'Pollo a la plancha con ensalada' : cid === 'merienda' ? 'Pan turco con pastrón y tomate' : 'Merluza al horno con calabaza';
  html += '<div class="q"><label class="q__label" for="f_que">' + (extra ? '¿Qué fue?' : '¿Qué comiste?') + '<small>' + (extra ? 'Anotalo tal cual: el registro honesto es lo que sirve.' : 'Con detalle, así queda el registro real de lo que comés.') + '</small></label>' +
    '<input class="q__input" id="f_que" type="text" value="' + esc(form.que) + '" placeholder="' + esc(ph) + '" autocapitalize="sentences" autocomplete="off" enterkeyhint="done" maxlength="200">';
  const rec = recientes(cid);
  if (rec.length) html += '<div class="recent"><span class="recent__k">Lo de otras veces</span>' + rec.map((r, i) => '<button type="button" class="chip--btn" data-rec="' + i + '">' + esc(r.que) + '</button>').join('') + '</div>';
  html += '</div>';
  if (!extra) {
    if (form.elegir) {
      const otras = state.comidas.filter(c => c.id !== form.id), ev = Plan.evaluarSemana(otras, Plan.lunesDe(form.fecha));
      html += '<div class="q"><label class="q__label">¿Cómo fue?<small>' + (form.id ? 'Tocá otra opción para cambiarla.' : 'Tocá una y queda guardada.') + '</small></label><div class="opts opts--1">' + Plan.TIPOS[cid].map(t => {
        let cupo = '';
        if (t.id === 'nada' && !Plan.obligatoria(cid, form.fecha)) cupo = '<span class="opt__c">' + (Plan.esSabado(form.fecha) && cid === 'desayuno' ? 'Hoy es Shabat: está bien' : 'Hoy no hace falta: está bien') + '</span>';
        if (t.cupo) {
          const d = Plan.disponible(otras, form.fecha, cid, t.id);
          if (d.fijo) cupo = d.ok ? '<span class="opt__c">Es tu libre del ' + esc(d.fijo.nombre) + '</span>' : '<span class="opt__c is-out">El del ' + esc(d.fijo.nombre) + ' ya está cargado</span>';
          else if (d.ok) cupo = '<span class="opt__c">' + (d.quedan === 1 ? 'Te queda 1 esta semana' : 'Te quedan ' + d.quedan + ' esta semana') + '</span>';
          else if (d.pendientes && d.pendientes.length) cupo = '<span class="opt__c is-out">No: ese es el libre del ' + esc(d.pendientes[0].nombre) + '. Hoy no suma estrella</span>';
          else cupo = '<span class="opt__c is-out">Ya usaste el de esta semana: no sumaría estrella</span>';
        }
        return '<button type="button" class="opt opt--big" data-tipo="' + t.id + '" aria-pressed="' + (form.tipo === t.id) + '"><span class="opt__n">' + esc(t.nombre) + (t.cupo ? tag(t.id, Plan.cupoDe(cid, t.id) + ' por semana') : '') + '</span><span class="opt__d">' + esc(t.detalle) + '</span>' + cupo + '</button>';
      }).join('') + '</div></div>';
    } else {
      html += '<p class="note" style="margin-top:16px">' + icon('sparkles') + ' Tocá <b>Listo</b> y la app ve sola cómo cuenta en el plan. <button type="button" class="linkbtn" data-elegir style="min-height:0;display:inline">Prefiero elegirlo yo</button></p>';
    }
  }
  if (form.id) html += '<div class="actions"><button type="button" class="btn btn--danger btn--block" data-borrar>' + icon('trash') + 'Borrar esta comida</button></div>';
  $('#formBody').innerHTML = html;
  const save = $('#btnSave');
  save.disabled = form.busy;
  save.textContent = form.busy ? 'Pensando…' : 'Listo';
}
async function listoForm() {
  if (form.busy) return;
  const inp = $('#f_que'); if (inp) form.que = inp.value.trim().slice(0, 200);
  const base = { id: form.id, fecha: form.fecha, comida: form.comida, que: form.que };
  if (form.comida === 'extra') { guardarComida(Object.assign(base, { tipo: 'nova' })); return; }
  /* ya se sabe cómo cuenta: el texto no cambió (o se cambió sin IA: queda el tipo y los botones a mano).
     Si corregiste el texto de una comida ya cargada, la IA la vuelve a clasificar. */
  if (form.tipo && (form.que === form.queDe || (form.id && !iaOn()))) { guardarComida(Object.assign(base, { tipo: form.tipo })); return; }
  if (!form.que) { $('#formErr').textContent = form.elegir ? 'Escribí qué comiste y tocá cómo fue.' : 'Escribí qué comiste.'; return; }
  if (!iaOn()) { form.elegir = true; renderForm(); $('#formErr').textContent = 'Tocá cómo fue.'; return; }
  form.busy = true; renderForm();
  try {
    const r = await ia({ accion: 'clasificar', comida: form.comida, texto: form.que });
    form.busy = false;
    guardarComida(Object.assign(base, { tipo: r.tipo, nota: r.nota, cambiar: true }));
  } catch (e) {
    form.busy = false; form.elegir = true; renderForm();
    $('#formErr').textContent = (e && e.code === 'red' ? 'Sin conexión.' : 'No pude verlo solo.') + ' Tocá cómo fue.';
  }
}
function guardarComida(o) {
  const now = Date.now(), antes = dia(o.fecha), antesEst = semana(o.fecha).estados;
  let c = o.id ? byId(o.id) : null;
  if (!c && o.comida !== 'extra') c = comidasDe(o.fecha).find(x => x.comida === o.comida) || null; /* una por comida y día */
  if (c) Object.assign(c, { fecha: o.fecha, comida: o.comida, tipo: o.tipo, que: o.que != null ? o.que : (c.que || ''), updatedAt: now });
  else {
    const d = new Date();
    c = { id: uid(), fecha: o.fecha, comida: o.comida, tipo: o.tipo, que: o.que || '', hora: o.fecha === hoy() ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '', createdAt: now, updatedAt: now };
    state.comidas.push(c);
  }
  persist();
  $$('dialog[open]').forEach(d => closeSheet(d));
  const despuesEst = semana(c.fecha).estados, despues = dia(c.fecha), estado = despuesEst[c.id];
  const otraExcedida = Object.keys(despuesEst).find(id => id !== c.id && despuesEst[id] === 'excedido' && antesEst[id] !== 'excedido');
  if (despues.estrella && !antes.estrella) { ui.pop = true; }
  render();
  const t = Plan.tipo(c.comida, c.tipo), como = t ? t.nombre.toLowerCase() : 'me salí';
  const cambiar = o.cambiar ? { action: 'Cambiar', onAction: () => openForm({ id: c.id, fecha: c.fecha, comida: c.comida }) } : {};
  const POS = ['Bien ahí.', 'Una más cumplida.', 'Así se hace.', 'Firme.', 'Eso es comer bien.'];
  if (despues.estrella && !antes.estrella) toast('⭐ ¡Día cumplido! ' + (o.cambiar ? 'Contó como ' + como + '.' : 'Una estrella más.'), Object.assign({ star: true, ms: 5000 }, cambiar));
  else if (c.comida === 'extra') toast('Anotado. Lo importante es que lo cargaste. Ahora: no, gracias.');
  else if (otraExcedida) { const o2 = byId(otraExcedida); toast('Anotado. Con esta, ' + (o2.tipo === 'libre' ? 'el libre' : 'el con carbo') + ' que cargaste ' + (o2.fecha === hoy() ? 'hoy' : 'el ' + fechaDia(o2.fecha).toLowerCase()) + ' queda sin cupo: ese día no suma estrella.', { ms: 5500 }); }
  else if (o.cambiar && estado === 'ok') toast('Contó como ' + como + '. ' + (o.nota || POS[Math.floor(Math.random() * POS.length)]), Object.assign({ ms: 5000 }, cambiar));
  else if (estado === 'ok') toast(c.tipo === 'nada' ? (c.comida === 'desayuno' && Plan.esSabado(c.fecha) ? 'Listo. Shabat shalom.' : 'Listo.') : POS[Math.floor(Math.random() * POS.length)]);
  else if (estado === 'excedido' && semana(c.fecha).motivos[c.id] === 'reserva') toast('Ese libre era el del ' + fijosDe(c.fecha, c.comida) + '. Hoy no suma estrella; tu permitido sigue en pie.', Object.assign({ ms: 6000 }, cambiar));
  else if (estado === 'excedido') toast('Contó como ' + como + ', y ese cupo ya estaba usado esta semana: hoy no suma estrella.', Object.assign({ ms: 5500 }, cambiar));
  else if (estado === 'nada') toast('Anotado. Ari pide las 4 comidas.', cambiar);
  else toast((o.cambiar ? 'Contó como fuera del plan. ' : 'Anotado. ') + 'Mañana se arranca firme otra vez.', Object.assign({ ms: 5000 }, cambiar));
  queueSync();
}
function borrarComida(id) {
  const c = byId(id); if (!c) return;
  state.comidas = state.comidas.filter(x => x.id !== id);
  if (c._sy || c._rid) state.tombs.push({ id, rid: c._rid, at: Date.now() });
  persist(); render(); queueSync();
  toast('Comida borrada', { action: 'Deshacer', onAction: () => {
    state.tombs = state.tombs.filter(t => t.id !== id);
    c.updatedAt = Date.now(); c._sy = 0; state.comidas.push(c);
    persist(); render(); queueSync();
  } });
}

/* ---------- Pesarme ---------- */
function openPeso() {
  const ps = pesosOrd(), ult = ps[ps.length - 1];
  $('#pesoErr').textContent = '';
  $('#pesoBody').innerHTML = '<div class="q"><div class="field field--big"><label class="field__l" for="p_kg">Kilos</label><input id="p_kg" type="text" inputmode="decimal" placeholder="' + (ult ? fmtKg(ult.kg) : '84,0') + '" enterkeyhint="done" autocomplete="off"></div>' +
    '<div class="field" style="margin-top:14px"><label class="field__l" for="p_fecha">Fecha</label><input id="p_fecha" type="date" value="' + hoy() + '" max="' + hoy() + '"></div>' +
    '<p class="note" style="margin-top:14px">Si te midió Ari (InBody y pliegues), cargá también. Son opcionales:</p>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">' + MEDIDAS.map(m => '<label class="field"><span class="field__l">' + m.nombre + ' (' + m.u.trim() + ')</span><input id="p_' + m.k + '" type="text" inputmode="decimal" placeholder="' + (ult && ult[m.k] ? fmt1(ult[m.k]) : m.ej) + '" autocomplete="off"></label>').join('') + '</div>' +
    (ult ? '<p class="note" style="margin-top:14px">Última pesada: <b>' + fmtKg(ult.kg) + ' kg</b> el ' + fechaCorta(ult.fecha) + '.</p>' : '') + '</div>';
  openSheet($('#pesoSheet'));
  setTimeout(() => { const i = $('#p_kg'); if (i) i.focus(); }, 350);
}
function guardarPeso() {
  const kg = Math.round(parseFloat(String($('#p_kg').value).replace(',', '.')) * 10) / 10, fecha = $('#p_fecha').value;
  if (!(kg >= 30 && kg <= 300)) { $('#pesoErr').textContent = 'Poné los kilos, por ejemplo 84,5.'; return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy()) { $('#pesoErr').textContent = 'Revisá la fecha.'; return; }
  const ps = pesosOrd(), ant = ps.filter(p => p.fecha < fecha).pop(), now = Date.now();
  const dec = id => { const v = Math.round(parseFloat(String(($('#' + id) || {}).value || '').replace(',', '.')) * 10) / 10; return v > 0 ? v : null; };
  const med = {};
  for (const m of MEDIDAS) {
    const v = dec('p_' + m.k); if (!v) continue;
    if (!(v >= m.min && v <= m.max)) { $('#pesoErr').textContent = 'Revisá ' + m.corto + ': va en ' + (m.u === '%' ? 'porcentaje' : m.u.trim() === 'kg' ? 'kilos' : 'milímetros') + ', por ejemplo ' + m.ej + '.'; return; }
    med[m.k] = v;
  }
  let p = state.pesos.find(x => x.fecha === fecha);
  if (p) Object.assign(p, { kg, updatedAt: now }, med); else { p = Object.assign({ id: uid(), fecha, kg, createdAt: now, updatedAt: now }, med); state.pesos.push(p); }
  persist(); closeSheet($('#pesoSheet')); render(); queueSync();
  const obj = objetivo(), falta = Math.round((kg - obj) * 10) / 10;
  if (falta <= 0) toast('⭐ ' + fmtKg(kg) + ' kg. ¡Llegaste al objetivo!', { star: true, ms: 5000 });
  else if (ant && kg < ant.kg) toast('Bajaste ' + fmtKg(ant.kg - kg) + ' kg. Faltan ' + fmtKg(falta) + ' para ' + obj + '.', { ms: 4500 });
  else toast('Anotado: ' + fmtKg(kg) + ' kg. Faltan ' + fmtKg(falta) + ' para ' + obj + '.', { ms: 4500 });
}
function borrarPeso(id) {
  const p = state.pesos.find(x => x.id === id); if (!p) return;
  state.pesos = state.pesos.filter(x => x.id !== id);
  if (p._sy || p._rid) state.pesoTombs.push({ id, rid: p._rid, at: Date.now() });
  persist(); render(); queueSync();
  toast('Pesada borrada', { action: 'Deshacer', onAction: () => { state.pesoTombs = state.pesoTombs.filter(t => t.id !== id); p.updatedAt = Date.now(); p._sy = 0; state.pesos.push(p); persist(); render(); queueSync(); } });
}

/* ---------- IA ---------- */
const IA_MSG = {
  'sin-ia': 'Falta la clave de IA en Vercel.', 'ia-clave': 'La clave de IA no anda. Revisala en Vercel.', 'ia-ocupada': 'La IA está ocupada. Probá en un ratito.',
  'ia-red': 'Sin conexión.', 'red': 'Sin conexión.', 'ia': 'La IA no pudo responder. Probá de nuevo.', 'clave': 'Conectá el respaldo en Ajustes para usar esto.',
  'sin-configurar': 'Falta configurar el respaldo en Vercel.', 'sin-api': 'La IA no está disponible acá.', 'pedido': 'No entendí el pedido.'
};
const iaOn = () => ui.ia && sync.on;
const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
async function ia(body) {
  let r, j = null;
  try {
    r = await fetch('/api/dieta', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Clave': encodeURIComponent(lsGet(CLAVE_KEY)) }, body: JSON.stringify(Object.assign({ tz: localTz(), reglas: reglas().map(r => ({ texto: r.texto, cambios: r.cambios })), objetivos: objetivosTexto() }, body)) });
  } catch (e) { const er = new Error('red'); er.code = 'red'; throw er; }
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || !j.ok) { const er = new Error('ia'); er.code = (j && j.error) || (r.status === 404 ? 'sin-api' : 'ia'); throw er; }
  return j;
}
const iaMsg = e => IA_MSG[e && e.code] || IA_MSG.ia;
function ultimasTexto(dias) {
  const out = [];
  for (let i = 0; i < (dias || 5); i++) {
    const f = Plan.sumarDias(hoy(), -i), cs = comidasDe(f);
    if (!cs.length) continue;
    out.push(fechaRel(f) + ': ' + cs.map(c => nombreDe(c.comida).toLowerCase() + ' ' + (c.que ? '«' + c.que + '»' : '') + ' (' + tipoCorto(c).toLowerCase() + ')').join('; '));
  }
  return out.join('\n');
}
function datosTexto() {
  const h = hoy(), ps = pesosOrd(), L = [];
  L.push(objetivosTexto() + ' Quedan ' + Plan.diasEntre(h, limite()) + ' días para la sesión.');
  L.push('Pesos: ' + (ps.length ? ps.map(p => fechaCorta(p.fecha) + ' ' + fmtKg(p.kg) + ' kg').join(', ') : 'todavía no se pesó') + '.');
  L.push('Racha: ' + Plan.racha(state.comidas, h, inicio()) + ' días seguidos con estrella en esta etapa. Estrellas en esta etapa: ' + Plan.estrellas(state.comidas, inicio() < h ? inicio() : h, h) + '.');
  const ev = semana(h);
  L.push('Cupos de esta semana (desde el lunes ' + fechaCorta(ev.lunes) + '): ' + ['almuerzo', 'cena'].map(cid => nombreDe(cid) + ': ' + ev.cupos[cid].map(c => c.nombre.toLowerCase() + ' ' + cupoTexto(c)).join(', ')).join('; ') + '. ' + Plan.configTexto());
  const pat = analisis().patrones;
  if (pat.length) L.push('Patrones que ve la app: ' + pat.map(p => p.texto).join(' '));
  L.push('Comidas de los últimos 21 días:');
  for (let i = 0; i < 21; i++) {
    const f = Plan.sumarDias(h, -i), d = dia(f), cs = comidasDe(f);
    if (!cs.length && f !== h) continue;
    L.push('- ' + fechaDia(f) + ': ' + (cs.length ? cs.map(c => nombreDe(c.comida).toLowerCase() + (c.que ? ' «' + c.que + '»' : '') + ' [' + tipoCorto(c).toLowerCase() + (semana(f).estados[c.id] === 'excedido' ? ', cupo ya usado' : '') + ']').join('; ') : 'sin cargar') + (d.estrella ? ' → estrella' : d.fallas.length ? ' → sin estrella' : ''));
  }
  return L.join('\n');
}

/* ¿Qué como? */
function openIdeas(cid) {
  ui.ideasComida = cid || Plan.comidaAhora(new Date().getHours());
  if (ui.ideasComida === 'extra') ui.ideasComida = 'cena';
  ui.ideasSemilla = Math.floor(Math.random() * 100000); ui.ideasIa = null;
  renderIdeas(); openSheet($('#ideasSheet'));
}
function segHtml(actual, attr) {
  return '<div class="seg" role="radiogroup" aria-label="Comida">' + Plan.COMIDAS.filter(c => c.id !== 'extra').map(c => '<button type="button" role="radio" aria-checked="' + (actual === c.id) + '" data-' + attr + '="' + c.id + '">' + esc(c.nombre) + '</button>').join('') + '</div>';
}
/* los cupos para la IA: lo que queda para usar cualquier día y los libres fijos que faltan */
function cuposIa() {
  const ev = semana(hoy()), out = {};
  ['almuerzo', 'cena'].forEach(cid => { out[cid] = ev.cupos[cid].map(c => ({ tipo: c.tipo, quedan: c.quedan, fijos: c.reservas.filter(r => r.pendiente).map(r => r.nombre) })); });
  out.hoy = DIAS[Plan.deYmd(hoy()).getDay()];
  return out;
}
function cupolineHtml(cid) {
  if (cid !== 'almuerzo' && cid !== 'cena') return '';
  const ev = semana(hoy());
  return '<p class="cupoline">Esta semana: ' + ev.cupos[cid].map(c => '<b>' + esc(c.nombre.toLowerCase()) + '</b> ' + esc(cupoTexto(c))).join(' · ') + '.</p>';
}
function ideaHtml(x, cid) {
  return '<li class="idea"><span class="idea__t">' + esc(cap(x.titulo)) + '</span><span class="idea__d">' + esc(x.detalle) + '</span><span class="idea__a">' + tag(x.tipo, x.tipo === 'plan' ? 'Plan' : x.tipo === 'carbo' ? 'Con carbo' : 'Libre') + '<button type="button" class="chip--btn" data-cargar-idea data-tipo="' + x.tipo + '" data-que="' + esc(cap(x.titulo)) + '" data-comida="' + cid + '">Cargar</button></span></li>';
}
function renderIdeas(busy) {
  const cid = ui.ideasComida;
  const lista = ui.ideasIa ? ui.ideasIa.sugerencias : Plan.ideas(cid, ui.ideasSemilla);
  let html = segHtml(cid, 'ideas-comida') + cupolineHtml(cid);
  html += '<ul class="ideas">' + lista.map(x => ideaHtml(x, cid)).join('') + '</ul>';
  if (ui.ideasIa && ui.ideasIa.nota) html += '<p class="ai__nota" style="margin-top:10px">' + esc(ui.ideasIa.nota) + '</p>';
  html += '<div class="chips chips--acts">' + (ui.ideasIa ? '<button type="button" class="chip--btn" data-ideas-local>Volver a las ideas de siempre</button>' : '<button type="button" class="chip--btn" data-otras-ideas>Otras ideas</button>') + '</div>';
  html += '<div class="ai"><div class="ai__k">' + icon('sparkles') + 'Pedirle ideas a la IA</div>';
  if (iaOn()) {
    html += '<input class="q__input" id="i_pedido" type="text" placeholder="¿Tenés algo en la heladera o ganas de algo?" autocapitalize="sentences" enterkeyhint="send" maxlength="300" value="' + esc(ui.ideasPedido || '') + '">' +
      '<button type="button" class="btn btn--secondary btn--block" data-ideas-ia' + (busy ? ' disabled' : '') + '>' + icon('sparkles') + (busy ? 'Pensando…' : 'Dame ideas') + '</button>' +
      '<p class="note">Siempre dentro del plan de Ari, mirando lo que comiste estos días y los cupos que te quedan.</p>';
  } else {
    html += '<p class="note">' + (sync.on ? 'La IA no está disponible ahora.' : 'Conectá el respaldo en Ajustes (la misma clave que usás en Pendientes) y vas a poder pedirle ideas a la IA con lo que tengas en la heladera.') + '</p>';
  }
  html += '</div>';
  $('#ideasBody').innerHTML = html;
}
async function pedirIdeas() {
  const inp = $('#i_pedido'); ui.ideasPedido = inp ? inp.value.trim() : '';
  renderIdeas(true);
  try {
    const r = await ia({ accion: 'sugerir', comida: ui.ideasComida, pedido: ui.ideasPedido, semana: cuposIa(), ultimas: ultimasTexto(5) });
    if (!r.sugerencias || !r.sugerencias.length) throw new Error('ia');
    ui.ideasIa = r;
  } catch (e) { toast(iaMsg(e)); }
  renderIdeas(false);
}

/* ¿Esto va? */
function openCheck(cid) {
  ui.checkComida = cid || Plan.comidaAhora(new Date().getHours());
  if (ui.checkComida === 'extra') ui.checkComida = 'cena';
  ui.checkRes = null; ui.checkTexto = '';
  renderCheck(); openSheet($('#checkSheet'));
}
function renderCheck(busy) {
  const cid = ui.checkComida;
  let html = segHtml(cid, 'check-comida') + cupolineHtml(cid);
  if (iaOn()) {
    html += '<div class="q"><label class="q__label" for="c_texto">¿Qué querés comer?<small>Decilo como sea: «milanesa con puré», «sushi», «una tostada con queso».</small></label>' +
      '<input class="q__input" id="c_texto" type="text" value="' + esc(ui.checkTexto || '') + '" placeholder="Milanesa con puré" autocapitalize="sentences" enterkeyhint="send" maxlength="400"></div>' +
      '<div class="actions" style="margin-top:14px"><button type="button" class="btn btn--primary btn--block" data-check-ia' + (busy ? ' disabled' : '') + '>' + (busy ? 'Pensando…' : 'Preguntar') + '</button></div>';
    const r = ui.checkRes;
    if (r) {
      html += '<div class="verdict ' + (r.va ? 'is-ok' : 'is-no') + '"><div class="verdict__h">' + icon(r.va ? 'check' : 'x') + '<span>' + (r.va ? 'Va' : 'No va') + '</span>' + tag(r.tipo, r.tipo === 'plan' ? 'Plan' : r.tipo === 'carbo' ? 'Con carbo' : r.tipo === 'libre' ? 'Libre' : 'Fuera del plan') + '</div>' +
        '<p class="verdict__t">' + esc(r.veredicto) + '</p>' + (r.alternativa ? '<p class="verdict__alt"><b>Mejor así:</b> ' + esc(r.alternativa) + '</p>' : '') +
        '<div class="chips chips--acts" style="margin-top:4px">' + (r.va ? '<button type="button" class="chip--btn" data-cargar-idea data-comida="' + cid + '" data-tipo="' + r.tipo + '" data-que="' + esc(ui.checkTexto) + '">Cargarlo así</button>' : '') +
        (r.alternativa ? '<button type="button" class="chip--btn" data-cargar-alt data-comida="' + cid + '" data-que="' + esc(r.alternativa) + '">Comer la alternativa</button>' : '') + '</div></div>';
    }
  } else {
    html += '<p class="note" style="margin-top:16px">' + (sync.on ? 'La IA no está disponible ahora. Mientras tanto, la regla: proteína y vegetales va siempre; con carbo y libre solo si queda cupo; postres, frutas y extras no van.' : 'Para preguntar hace falta la IA: conectá el respaldo en Ajustes con la misma clave que usás en Pendientes.') + '</p>';
  }
  $('#checkBody').innerHTML = html;
}
async function preguntarCheck() {
  const inp = $('#c_texto'); ui.checkTexto = inp ? inp.value.trim() : '';
  if (!ui.checkTexto) { toast('Escribí qué querés comer.'); return; }
  renderCheck(true);
  try { ui.checkRes = await ia({ accion: 'evaluar', comida: ui.checkComida, texto: ui.checkTexto, semana: semana(hoy()).cupos }); }
  catch (e) { toast(iaMsg(e)); }
  renderCheck(false);
}

/* Preguntale a la dieta */
const PREGUNTAS = ['¿Cómo vengo esta semana?', '¿Qué me conviene cenar hoy?', '¿Cuánto bajé desde que arranqué?', '¿Qué me queda de permitidos?'];
function openAsk() {
  $('#askAnswer').innerHTML = '';
  $('#askChips').innerHTML = PREGUNTAS.map(q => '<button type="button" class="chip--btn" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('');
  openSheet($('#askSheet'));
}
async function preguntar(q) {
  q = (q || $('#askInput').value).trim();
  if (!q) return;
  $('#askInput').value = q;
  $('#askAnswer').innerHTML = '<div class="ask__q">' + esc(q) + '</div><div class="ask__a is-busy">Pensando…</div>';
  try { const r = await ia({ accion: 'preguntar', pregunta: q, datos: datosTexto() }); $('#askAnswer').innerHTML = '<div class="ask__q">' + esc(q) + '</div><div class="ask__a">' + esc(r.respuesta) + '</div>'; }
  catch (e) { $('#askAnswer').innerHTML = '<div class="ask__q">' + esc(q) + '</div><div class="ask__a is-err">' + esc(iaMsg(e)) + '</div>'; }
}

/* ---------- Lo que me dijo Ari ----------
   Escribís la regla como te sale; la IA la pasa en limpio y dice qué cambia (cupos, libres fijos,
   comidas que un día no hacen falta). Desde ahí vale para las estrellas y para todo lo que dice la IA. */
const reglasUi = { busy: false, nueva: null, texto: '' };
function openReglas() { reglasUi.nueva = null; reglasUi.busy = false; renderReglas(); openSheet($('#reglasSheet')); }
function reglaHtml(r, i, nueva) {
  const cambios = (r.cambios || []).map(Plan.cambioTexto);
  return '<li class="regla' + (nueva ? ' is-new' : '') + '"><div class="regla__b"><p class="regla__t">' + esc(r.texto) + '</p>' +
    (cambios.length ? '<p class="regla__c">' + icon('star') + esc(cambios.join(' · ')) + '</p>' : '<p class="regla__c is-ia">' + icon('sparkles') + 'La IA la tiene en cuenta siempre</p>') + '</div>' +
    (nueva ? '' : '<button type="button" class="del" data-borrar-regla="' + i + '" aria-label="Borrar esta regla">' + icon('trash') + '</button>') + '</li>';
}
function renderReglas() {
  const lista = reglas(), n = reglasUi.nueva;
  let h = '<p class="note" style="margin-top:6px">Lo que te diga Ari (o una regla tuya), escrito como te sale. La app lo aplica desde ese momento: en las estrellas y en todo lo que te sugiere la IA.</p>';
  if (n) {
    h += '<div class="verdict is-ok" style="margin-top:14px"><div class="verdict__h">' + icon('check') + '<span>Entendí</span></div><ul class="reglas">' + reglaHtml(n, -1, true) + '</ul>' +
      (n.resumen ? '<p class="verdict__t">' + esc(n.resumen) + '</p>' : '') + (n.duda ? '<p class="verdict__alt"><b>Una duda:</b> ' + esc(n.duda) + '</p>' : '') +
      '<div class="actions" style="margin-top:4px"><button type="button" class="btn btn--primary btn--block" data-regla-ok>Guardar la regla</button><button type="button" class="btn btn--secondary btn--block" data-regla-otra>Corregir</button></div></div>';
  } else {
    h += '<div class="q"><label class="q__label" for="r_texto">Ari me dijo que…</label><textarea class="q__input" id="r_texto" rows="3" placeholder="Los domingos el almuerzo puede ser con carbo" autocapitalize="sentences" style="min-height:96px;resize:vertical">' + esc(reglasUi.texto) + '</textarea>' +
      '<div class="actions" style="margin-top:12px"><button type="button" class="btn btn--primary btn--block" data-regla-nueva' + (reglasUi.busy ? ' disabled' : '') + '>' + (reglasUi.busy ? 'Entendiendo…' : 'Agregar') + '</button></div>' +
      (iaOn() ? '' : '<p class="note" style="margin-top:10px">Sin la IA conectada la regla se guarda como texto: la vas a ver acá, pero no cambia las estrellas. Conectá el respaldo en Ajustes para que la app la entienda.</p>') + '</div>';
  }
  h += '<section class="section"><div class="section__h"><span>Tus reglas</span><span class="section__sub">' + lista.length + '</span></div><ul class="reglas card">' + lista.map((r, i) => reglaHtml(r, i)).join('') + '</ul></section>';
  if (Array.isArray(state.ajustes.reglas)) h += '<button type="button" class="linkbtn" data-reglas-base style="margin-top:12px">Volver a las reglas de siempre</button>';
  $('#reglasBody').innerHTML = h;
}
function guardarReglas(lista, msg) {
  state.ajustes.reglas = lista; state.ajustesAt = Date.now();
  aplicarReglas(); persist(); queueSync(); render(); renderReglas();
  if (msg) toast(msg);
}
async function nuevaRegla() {
  const inp = $('#r_texto'), texto = inp ? inp.value.trim() : '';
  reglasUi.texto = texto;
  if (!texto) { toast('Escribí qué te dijo Ari.'); return; }
  if (!iaOn()) { reglasUi.nueva = { id: 'r' + Date.now().toString(36), texto, cambios: [], at: Date.now() }; renderReglas(); return; }
  reglasUi.busy = true; renderReglas();
  try {
    const r = await ia({ accion: 'regla', texto });
    reglasUi.nueva = { id: 'r' + Date.now().toString(36), texto: r.texto || texto, resumen: r.resumen, duda: r.duda, cambios: r.cambios || [], at: Date.now() };
  } catch (e) { toast(iaMsg(e)); }
  reglasUi.busy = false; renderReglas();
}

/* ---------- El plan de Ari ---------- */
function openPlan() {
  $('#planBody').innerHTML = '<div class="plan"><h3>La alimentación</h3><ul>' + Plan.PLAN_TEXTO.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' +
    '<h3>Lo que me dijo Ari después</h3><ul>' + reglas().map(r => '<li>' + esc(r.texto) + '</li>').join('') + '</ul>' +
    '<h3>Para la cabeza</h3><ul class="frases">' + Plan.FRASES.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
    '<h3>Las estrellas</h3><p>Un día gana la estrella cuando el desayuno, el almuerzo y la cena están cargados y dentro del plan, la merienda (si la cargaste) también, y no hubo extras. Los «con carbo» y los «libres» cuentan por semana, de lunes a domingo; si ya usaste el cupo, el siguiente no suma.</p></div>';
  openSheet($('#planSheet'));
}

/* ---------- Ajustes ---------- */
function syncBoxHtml() {
  if (sync.on) {
    const hace = sync.last ? Math.round((Date.now() - sync.last) / 60000) : null;
    const est = sync.busy ? 'Guardando…' : sync.err ? ({ red: 'Sin conexión. Se guarda acá y sube cuando vuelva.', token: 'El token de Airtable no anda. Revisalo en Vercel.', base: 'No encuentro la base en Airtable.', campos: 'Airtable no aceptó los datos.', limite: 'Airtable está ocupado. Vuelve a probar solo.', 'sin-api': 'Acá no hay respaldo (no es Vercel).', 'sin-configurar': 'Falta configurar el respaldo en Vercel.' }[sync.err] || 'No se pudo guardar en Airtable.') : 'Conectado' + (hace !== null ? ' · última copia ' + (hace < 1 ? 'recién' : hace < 60 ? 'hace ' + hace + ' min' : 'hace ' + Math.round(hace / 60) + ' h') : '');
    return '<div class="sync-status ' + (sync.err ? 'is-err' : 'is-ok') + '">' + icon(sync.err ? 'alert' : 'check') + '<span>' + esc(est) + '</span></div>' +
      '<div class="actions" style="margin-top:4px"><button type="button" class="btn btn--secondary btn--block" data-sync-now>' + icon('refresh') + 'Sincronizar ahora</button><button type="button" class="btn btn--danger btn--block" data-sync-off>Desconectar</button></div>' +
      '<p class="set__note">Tus comidas y pesadas quedan en la base «Pendientes» de Airtable (tablas Comidas y Peso), y la IA de ideas se activa con esta clave.</p>';
  }
  return '<p class="set__note">Con la misma clave que usás en Pendientes, lo que cargás se guarda en Airtable y se activa la IA (ideas y «¿Esto va?»). Sin clave, la app anda igual, solo en este teléfono.</p>' +
    '<label class="field" for="s_clave"><span class="field__l">Clave</span><input id="s_clave" type="password" autocomplete="current-password" enterkeyhint="go"></label>' +
    '<button type="button" class="btn btn--primary btn--block" data-sync-on>Conectar</button>' + (sync.err === 'clave' ? '<p class="form-err">La clave no coincide.</p>' : '');
}
function renderSettings() {
  const t = lsGet(THEME_KEY) || 'auto';
  /* las secciones abiertas siguen abiertas al volver a dibujar */
  const abiertas = $$('#settingsBody details').map(d => d.id + ':' + d.open), ab = id => { const x = abiertas.find(a => a.indexOf(id + ':') === 0); return x ? x.endsWith('true') : id === 'set-sync'; };
  $('#settingsBody').innerHTML =
    '<details class="set" id="set-sync"' + (ab('set-sync') ? ' open' : '') + '><summary>Respaldo e IA ' + icon('chevR') + '</summary><div class="set__body" id="syncBox">' + syncBoxHtml() + '</div></details>' +
    '<details class="set" id="set-obj"' + (ab('set-obj') ? ' open' : '') + '><summary>Objetivo y fechas ' + icon('chevR') + '</summary><div class="set__body">' +
    '<label class="field"><span class="field__l">Objetivo para la sesión (kg)</span><input id="s_obj" type="text" inputmode="decimal" value="' + String(objetivo()).replace('.', ',') + '" autocomplete="off"></label>' +
    '<div style="display:grid;grid-template-columns:3fr 2fr;gap:10px"><label class="field"><span class="field__l">Sesión con Ari</span><input id="s_sesion" type="date" value="' + limite() + '" min="' + hoy() + '"></label>' +
    '<label class="field"><span class="field__l">Hora</span><input id="s_sesion_h" type="time" value="' + esc(state.ajustes.sesionHora || '') + '"></label></div>' +
    '<p class="set__note">' + (state.ajustes.sesion ? 'Cuando la fijes, cambiala acá.' : 'Por ahora, un mes desde que empezaste. Cuando fijes el día con Ari, ponelo acá.') + '</p>' +
    '<div class="field"><span class="field__l">Meta final (kg)</span><div style="display:flex;gap:10px;align-items:center"><input id="s_meta1" type="text" inputmode="decimal" value="' + meta()[0] + '" autocomplete="off" aria-label="Desde" style="flex:1"><span>a</span><input id="s_meta2" type="text" inputmode="decimal" value="' + meta()[1] + '" autocomplete="off" aria-label="Hasta" style="flex:1"></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + MEDIDAS.map(m => '<label class="field"><span class="field__l">' + m.nombre + ' objetivo (' + m.u.trim() + ')</span><input id="s_o_' + m.k + '" type="text" inputmode="decimal" value="' + (objComp()[m.k] ? fmt1(objComp()[m.k]) : '') + '" autocomplete="off"></label>').join('') + '</div>' +
    '<label class="field"><span class="field__l">La etapa ' + etapa() + ' empezó el</span><input id="s_inicio" type="date" value="' + inicio() + '" max="' + hoy() + '"></label>' +
    '<p class="set__note">Desde ese día se cuentan las estrellas y la racha.</p>' +
    '<button type="button" class="btn btn--secondary btn--block" data-nueva-etapa>' + icon('refresh') + 'Empezar la etapa ' + (etapa() + 1) + ' (después de la sesión)</button>' +
    '<p class="set__note">Guarda la etapa ' + etapa() + ' para el informe y pone las estrellas en cero desde hoy.</p></div></details>' +
    '<details class="set" id="set-avisos"' + (ab('set-avisos') ? ' open' : '') + '><summary><span class="set__end">Avisos en el iPhone <small>' + (avisos().on ? 'prendidos' : 'apagados') + '</small></span>' + icon('chevR') + '</summary><div class="set__body">' +
    '<label class="switch"><span>Avisarme</span><input type="checkbox" id="s_avisos"' + (avisos().on ? ' checked' : '') + '></label>' +
    '<label class="field"><span class="field__l">Antes de la merienda (y si falta el almuerzo)</span><input id="s_av_mer" type="time" value="' + esc(avisos().merienda) + '"></label>' +
    '<label class="field"><span class="field__l">A la noche, si falta cargar algo</span><input id="s_av_noc" type="time" value="' + esc(avisos().noche) + '"></label>' +
    '<p class="set__note">Llegan por el calendario de Pendientes que tenés suscripto en el iPhone. También: el viernes a las 17, antes de Shabat, y el sábado a las 21:15 para cargar lo de Shabat. En Shabat no suena nada. Si cargaste todo, el aviso de la noche desaparece solo.</p><p class="set__note">Si no suenan: en el Calendario del iPhone, en la suscripción de Pendientes, apagá «Eliminar alarmas».</p></div></details>' +
    '<button type="button" class="set set--btn" data-reglas>' + icon('book') + 'Lo que me dijo Ari</button>' +
    '<button type="button" class="set set--btn" data-plan>' + icon('book') + 'El plan de Ari</button>' +
    '<button type="button" class="set set--btn" data-informe>' + icon('chart') + 'Informe para Ari</button>' +
    '<button type="button" class="set set--btn" data-go-peso>' + icon('scale') + 'Peso (para el pesaje de fin de mes)</button>' +
    '<div class="set set--row"><span>Aspecto</span><div class="seg3" role="radiogroup" aria-label="Aspecto"><button type="button" role="radio" aria-checked="' + (t === 'auto') + '" data-theme="auto">Auto</button><button type="button" role="radio" aria-checked="' + (t === 'light') + '" data-theme="light">Claro</button><button type="button" role="radio" aria-checked="' + (t === 'dark') + '" data-theme="dark">Oscuro</button></div></div>' +
    '<button type="button" class="set set--btn" data-export>' + icon('download') + 'Guardar una copia (.json)</button>' +
    '<button type="button" class="set set--btn" data-import>' + icon('upload') + 'Restaurar una copia</button>' +
    '<button type="button" class="set set--btn set--danger" data-wipe>' + icon('trash') + 'Borrar todo</button>' +
    '<p class="set__note" style="padding-top:14px">Para tenerla como app en el iPhone: en Safari, Compartir → «Agregar a inicio».</p>';
}
/* Después de cada sesión con Ari: la etapa que termina queda guardada y las estrellas vuelven a cero */
function nuevaEtapa() {
  const h = hoy(), n = etapa();
  if (!confirm('¿Empezar la etapa ' + (n + 1) + ' hoy? La etapa ' + n + ' queda guardada para el informe y las estrellas arrancan de cero.')) return;
  const lista = etapas().filter(e => e.n !== n).concat([{ n, inicio: inicio(), fin: Plan.sumarDias(h, -1), sesion: state.ajustes.sesion && state.ajustes.sesion <= h ? state.ajustes.sesion : h, objetivo: objetivo() }]);
  Object.assign(state.ajustes, { etapas: lista, etapa: n + 1, inicio: h, sesion: Plan.sumarDias(h, 28) });
  state.ajustesAt = Date.now(); persist(); queueSync(); renderSettings(); render();
  toast('Etapa ' + (n + 1) + ' en marcha. Poné la fecha de la próxima sesión y el objetivo nuevo.', { ms: 6000 });
}
function renderSyncBox() { const b = $('#syncBox'); if (b && !(document.activeElement && document.activeElement.id === 's_clave')) b.innerHTML = syncBoxHtml(); }
async function connectSync() {
  const inp = $('#s_clave'), v = inp ? inp.value.trim() : '';
  if (!v) { toast('Escribí la clave.'); return; }
  lsSet(CLAVE_KEY, v); sync.on = true; sync.err = null;
  state.comidas.forEach(c => { c._sy = 0; delete c._rid; }); state.pesos.forEach(p => { p._sy = 0; delete p._rid; }); state.ajustesSy = 0; state.ajustesAt = state.ajustesAt || Date.now();
  persist(); renderSyncBox(); renderSyncUi();
  await runSync(true);
  if (sync.on) { toast('Respaldo conectado.'); pingIa(); } 
  renderSyncBox(); render();
}
function disconnectSync() {
  sync.on = false; sync.err = null; lsSet(CLAVE_KEY, ''); lsSet(LAST_KEY, ''); sync.last = 0; ui.ia = false;
  renderSyncBox(); renderSyncUi(); render();
}
function exportar() {
  const blob = new Blob([JSON.stringify({ app: 'dieta', version: 1, exportado: new Date().toISOString(), comidas: state.comidas, pesos: state.pesos, ajustes: state.ajustes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dieta-' + hoy() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function importar(file) {
  const rd = new FileReader();
  rd.onload = () => {
    let j = null; try { j = JSON.parse(rd.result); } catch (e) { j = null; }
    if (!j || !Array.isArray(j.comidas)) { toast('Ese archivo no es una copia de Dieta.'); return; }
    const now = Date.now();
    j.comidas.forEach(c => { if (!c || !c.id || !c.fecha || !c.comida) return; const l = byId(c.id); const n = { id: c.id, fecha: c.fecha, comida: c.comida, tipo: c.tipo, que: String(c.que || ''), hora: String(c.hora || ''), createdAt: c.createdAt || now, updatedAt: now }; if (l) Object.assign(l, n, { _sy: 0 }); else state.comidas.push(n); });
    (j.pesos || []).forEach(p => { if (!p || !p.id || !p.fecha || !(p.kg > 0)) return; const l = state.pesos.find(x => x.id === p.id); const n = { id: p.id, fecha: p.fecha, kg: Number(p.kg), createdAt: p.createdAt || now, updatedAt: now }; if (l) Object.assign(l, n, { _sy: 0 }); else state.pesos.push(n); });
    if (j.ajustes && typeof j.ajustes === 'object') { state.ajustes = Object.assign(state.ajustes, j.ajustes); state.ajustesAt = now; }
    persist(); render(); queueSync(); toast('Copia restaurada.');
  };
  rd.readAsText(file);
}
function wipe() {
  if (!confirm('¿Borrar todas las comidas y pesadas de este teléfono' + (sync.on ? ' y del respaldo' : '') + '? No se puede deshacer.')) return;
  const now = Date.now();
  state.comidas.forEach(c => { if (c._rid || c._sy) state.tombs.push({ id: c.id, rid: c._rid, at: now }); });
  state.pesos.forEach(p => { if (p._rid || p._sy) state.pesoTombs.push({ id: p.id, rid: p._rid, at: now }); });
  state.comidas = []; state.pesos = [];
  persist(); render(); queueSync(); toast('Todo borrado.');
}

/* ---------- Respaldo en Airtable ---------- */
const AT = {
  C: { que: 'flddTZbEV9Td45abs', fecha: 'fldN05RuxFWnmqbRc', comida: 'fld0pmDejT8PLBBsj', tipo: 'fldkXAvUuAeOdnbAk', hora: 'fldxnIUPrkH27sRfP', notas: 'fldpF2lGNvZE9p17p', deleted: 'fldppPmHxiO1xQXVf', id: 'fld5odv4a76csI2xZ', createdAt: 'fldsuws5mjzlZr8jQ', updatedAt: 'fldUwG4k2PY7XgD3j' },
  W: { fecha: 'fldplC5JDCk9Ufe5d', kg: 'fldNobmS2DvCJ69Jr', musculo: 'fldcCPUKBMlMYTILe', grasa: 'fldzlm54S6MNTuXlV', cresta: 'fldKl9jgpWLJiBW67', triceps: 'fldUIsevm7DnSbGqo', notas: 'fldfG7DKjI1Q9oHkB', deleted: 'fldJ0GpJPb9jC7QOI', id: 'fldCSK0bbgVun6Kw5', createdAt: 'flduXz5taz4SGq18x', updatedAt: 'fldi6R3mP1wSOIgVq' },
  A: { key: 'fldstgTm03EQOalcw', value: 'fldxCu4LteLCoAW1W', updatedAt: 'fldDu7pTNb9iNeThq' }
};
const invertir = o => { const r = {}; Object.keys(o).forEach(k => { r[o[k]] = k; }); return r; };
const TIPO_DE = invertir(Plan.TIPO_AT), COMIDA_DE = invertir(Plan.COMIDA_AT);
const sync = { on: !!lsGet(CLAVE_KEY), busy: false, again: null, last: Number(lsGet(LAST_KEY)) || 0, pulled: 0, err: null, timer: null };
const iso = ms => (ms ? new Date(ms).toISOString() : null);
const dirty = x => !x._sy || (x.updatedAt || 0) > x._sy;
const cHash = f => [AT.C.que, AT.C.fecha, AT.C.comida, AT.C.tipo, AT.C.hora].map(k => (f[k] == null ? '' : String(f[k]))).join('\u0001');
const wHash = f => [AT.W.fecha, AT.W.kg, AT.W.musculo, AT.W.grasa, AT.W.cresta, AT.W.triceps, AT.W.notas].map(k => (f[k] == null ? '' : String(f[k]))).join('\u0001');
function comidaFields(c) {
  const C = AT.C, f = {}, t = Plan.tipo(c.comida, c.tipo);
  f[C.que] = c.que || (t ? t.nombre : ''); f[C.fecha] = c.fecha; f[C.comida] = Plan.COMIDA_AT[c.comida] || 'Extra'; f[C.tipo] = Plan.TIPO_AT[c.tipo] || 'Me salí'; f[C.hora] = c.hora || '';
  f[C.deleted] = false; f[C.id] = c.id; f[C.createdAt] = iso(c.createdAt || Date.now()); f[C.updatedAt] = iso(c.updatedAt || Date.now());
  return f;
}
function comidaFromRecord(r, base) {
  const C = AT.C, f = r.fields || {};
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(f[C.fecha] || '')) ? f[C.fecha] : null;
  const comida = COMIDA_DE[String(f[C.comida] || '').trim()];
  if (!fecha || !comida) return null;
  let tipo = TIPO_DE[String(f[C.tipo] || '').trim()];
  if (comida === 'extra') tipo = 'nova';
  if (!Plan.tipo(comida, tipo)) tipo = 'nova';
  const t = Plan.tipo(comida, tipo);
  let que = String(f[C.que] || '').trim();
  if (t && que === t.nombre) que = '';
  const hm = /^(\d{1,2}):(\d{2})/.exec(String(f[C.hora] || '').trim());
  return Object.assign({}, base || {}, {
    id: f[C.id] || (base && base.id) || uid(), fecha, comida, tipo, que: que.slice(0, 200), hora: hm ? pad(+hm[1]) + ':' + hm[2] : '',
    createdAt: Date.parse(f[C.createdAt]) || Date.parse(r.creado) || (base && base.createdAt) || Date.now(),
    updatedAt: Date.parse(f[C.updatedAt]) || (base && base.updatedAt) || 0, _rid: r.rid
  });
}
function pesoFields(p) {
  const W = AT.W, f = {};
  f[W.fecha] = p.fecha; f[W.kg] = Number(p.kg); MEDIDAS.forEach(m => { f[W[m.k]] = p[m.k] > 0 ? Number(p[m.k]) : null; }); f[W.notas] = p.notas || ''; f[W.deleted] = false; f[W.id] = p.id; f[W.createdAt] = iso(p.createdAt || Date.now()); f[W.updatedAt] = iso(p.updatedAt || Date.now());
  return f;
}
function pesoFromRecord(r, base) {
  const W = AT.W, f = r.fields || {};
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(f[W.fecha] || '')) ? f[W.fecha] : null, kg = Number(f[W.kg]);
  if (!fecha || !(kg >= 30 && kg <= 300)) return null;
  const num = v => (Number(v) > 0 ? Math.round(Number(v) * 10) / 10 : null);
  return Object.assign({}, base || {}, { id: f[W.id] || (base && base.id) || uid(), fecha, kg: Math.round(kg * 10) / 10, musculo: num(f[W.musculo]), grasa: num(f[W.grasa]), cresta: num(f[W.cresta]), triceps: num(f[W.triceps]), notas: String(f[W.notas] || '').slice(0, 300),
    createdAt: Date.parse(f[W.createdAt]) || Date.parse(r.creado) || (base && base.createdAt) || Date.now(), updatedAt: Date.parse(f[W.updatedAt]) || (base && base.updatedAt) || 0, _rid: r.rid });
}
/* mezcla genérica: lo de allá entra si acá no hay cambios sin subir; lo borrado allá se borra acá */
function mergeLista(rows, lista, tombs, K, desde, hash, setHash) {
  const seen = new Set(), tombIds = new Set(tombs.map(t => t.id));
  let changed = false;
  rows.forEach(r => {
    const f = r.fields || {}, id = f[K.id], h = hash(f), deleted = !!f[K.deleted], rAt = Date.parse(f[K.updatedAt]) || 0;
    if (!id) {
      if (deleted) return;
      const it = desde(r); if (!it) return;
      it.updatedAt = Date.now(); it._sy = 0; setHash(it, h); lista.push(it); seen.add(it.id); changed = true;
      return;
    }
    seen.add(id);
    if (tombIds.has(id)) return;
    const local = lista.find(x => x.id === id);
    if (!local) {
      if (deleted) return;
      const it = desde(r); if (!it) return;
      it._sy = it.updatedAt; setHash(it, h); lista.push(it); changed = true;
      return;
    }
    local._rid = r.rid;
    const d = dirty(local);
    if (deleted) { if (!d || rAt >= (local.updatedAt || 0)) { lista.splice(lista.indexOf(local), 1); changed = true; } return; }
    if (h === local._h) return;
    if (!d || rAt > (local.updatedAt || 0)) {
      const it = desde(r, local); if (!it) return;
      it.updatedAt = Math.max(rAt, local.updatedAt || 0); it._sy = it.updatedAt; setHash(it, h);
      lista[lista.indexOf(local)] = it; changed = true;
    }
  });
  lista.slice().forEach(it => {
    if (!it._sy || seen.has(it.id)) return;
    if (dirty(it)) { delete it._rid; it._sy = 0; } else { lista.splice(lista.indexOf(it), 1); changed = true; }
  });
  return changed;
}
function mergeAjustes(rows) {
  const A = AT.A, row = (rows || []).find(r => r.fields && r.fields[A.key] === 'dieta');
  if (!row) { if ((state.ajustesAt || 0) <= (state.ajustesSy || 0)) state.ajustesAt = Math.max(Date.now(), (state.ajustesSy || 0) + 1); return false; }
  state._ajustesRid = row.rid;
  const at = Date.parse(row.fields[A.updatedAt]) || 0;
  let v = null; try { v = JSON.parse(row.fields[A.value] || '{}'); } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return false;
  const localDirty = (state.ajustesAt || 0) > (state.ajustesSy || 0) && state.ajustesSy;
  if (localDirty || at <= (state.ajustesSy || 0)) return false;
  if (typeof v.objetivo === 'number' && v.objetivo > 0) state.ajustes.objetivo = v.objetivo;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v.inicio || '')) state.ajustes.inicio = v.inicio;
  if (typeof v.sesion === 'string') state.ajustes.sesion = /^\d{4}-\d{2}-\d{2}$/.test(v.sesion) ? v.sesion : '';
  if (typeof v.metaMin === 'number' && typeof v.metaMax === 'number' && v.metaMin > 0 && v.metaMax >= v.metaMin) { state.ajustes.metaMin = v.metaMin; state.ajustes.metaMax = v.metaMax; }
  if (typeof v.nombre === 'string') state.ajustes.nombre = v.nombre;
  if (typeof v.etapa === 'number' && v.etapa >= 1) state.ajustes.etapa = v.etapa;
  if (Array.isArray(v.etapas)) state.ajustes.etapas = v.etapas.filter(e => e && e.n >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(e.inicio || '') && /^\d{4}-\d{2}-\d{2}$/.test(e.fin || '')).map(e => ({ n: e.n, inicio: e.inicio, fin: e.fin, sesion: /^\d{4}-\d{2}-\d{2}$/.test(e.sesion || '') ? e.sesion : e.fin, objetivo: Number(e.objetivo) || 0 }));
  MEDIDAS.forEach(m => { if (typeof v[m.obj] === 'number') state.ajustes[m.obj] = v[m.obj]; });
  if (typeof v.sesionHora === 'string') state.ajustes.sesionHora = /^\d{2}:\d{2}$/.test(v.sesionHora) ? v.sesionHora : '';
  if (Array.isArray(v.reglas)) { state.ajustes.reglas = v.reglas.map(Plan.limpiarRegla).filter(Boolean); aplicarReglas(); }
  if (v.avisos && typeof v.avisos === 'object') state.ajustes.avisos = { on: v.avisos.on !== false, merienda: /^\d{2}:\d{2}$/.test(v.avisos.merienda || '') ? v.avisos.merienda : AVISOS_DEF.merienda, noche: /^\d{2}:\d{2}$/.test(v.avisos.noche || '') ? v.avisos.noche : AVISOS_DEF.noche };
  state.ajustesAt = state.ajustesSy = at;
  return true;
}
function mergeRemote(data) {
  const setH = (it, h) => { it._h = h; };
  let changed = mergeLista(data.comidas || [], state.comidas, state.tombs, AT.C, comidaFromRecord, cHash, setH);
  changed = mergeLista(data.pesos || [], state.pesos, state.pesoTombs, AT.W, pesoFromRecord, wHash, setH) || changed;
  changed = mergeAjustes(data.ajustes || []) || changed;
  return changed;
}
async function api(method, body, keepalive) {
  let r, j = null;
  const payload = body ? JSON.stringify(body) : undefined;
  try {
    r = await fetch('/api/dieta', { method, cache: 'no-store', keepalive: !!(keepalive && payload && payload.length < 60000), headers: { 'Content-Type': 'application/json', 'X-Clave': encodeURIComponent(lsGet(CLAVE_KEY)) }, body: payload });
  } catch (e) { const er = new Error('red'); er.code = 'red'; throw er; }
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j) { const er = new Error('api'); er.code = (j && j.error) || (r.status === 404 ? 'sin-api' : 'red'); throw er; }
  return j;
}
async function pushDirty(keepalive) {
  const C = AT.C, W = AT.W, A = AT.A;
  const comidas = state.comidas.filter(dirty), pesos = state.pesos.filter(dirty);
  const ajustesDirty = (state.ajustesAt || 0) > (state.ajustesSy || 0);
  if (!comidas.length && !pesos.length && !state.tombs.length && !state.pesoTombs.length && !ajustesDirty) return false;
  const sentC = {}, sentW = {};
  const filasC = comidas.map(c => { sentC[c.id] = c.updatedAt || 0; return { rid: c._rid || undefined, fields: comidaFields(c) }; })
    .concat(state.tombs.map(t => { const f = {}; f[C.id] = t.id; f[C.deleted] = true; f[C.updatedAt] = iso(t.at); return { rid: t.rid || undefined, fields: f }; }));
  const filasW = pesos.map(p => { sentW[p.id] = p.updatedAt || 0; return { rid: p._rid || undefined, fields: pesoFields(p) }; })
    .concat(state.pesoTombs.map(t => { const f = {}; f[W.id] = t.id; f[W.deleted] = true; f[W.updatedAt] = iso(t.at); return { rid: t.rid || undefined, fields: f }; }));
  const ajustes = [];
  const ajustesAt = state.ajustesAt || 0;
  if (ajustesDirty) { const f = {}; f[A.key] = 'dieta'; f[A.value] = JSON.stringify({ objetivo: objetivo(), inicio: inicio(), sesion: state.ajustes.sesion || '', metaMin: meta()[0], metaMax: meta()[1], nombre: state.ajustes.nombre || 'Ale', tz: localTz(),
    etapa: etapa(), etapas: etapas(), sesionHora: state.ajustes.sesionHora || '', objMusculo: objComp().musculo, objGrasa: objComp().grasa, objCresta: objComp().cresta, objTriceps: objComp().triceps,
    reglas: reglas().map(r => ({ id: r.id, texto: r.texto, resumen: r.resumen || '', cambios: r.cambios || [], base: !!r.base, at: r.at || 0 })), avisos: avisos() }); f[A.updatedAt] = iso(ajustesAt); ajustes.push({ rid: state._ajustesRid, fields: f }); }
  const CHUNK = 150;
  const n = Math.max(1, Math.ceil(Math.max(filasC.length, filasW.length) / CHUNK));
  for (let i = 0; i < n; i++) {
    const res = await api('POST', { comidas: filasC.slice(i * CHUNK, (i + 1) * CHUNK), pesos: filasW.slice(i * CHUNK, (i + 1) * CHUNK), ajustes: i === 0 ? ajustes : [] }, keepalive);
    (res.comidas || []).forEach(r => {
      const f = r.fields || {}, id = f[C.id]; if (!id) return;
      if (f[C.deleted]) { state.tombs = state.tombs.filter(t => t.id !== id); return; }
      const c = byId(id); if (!c) return;
      c._rid = r.rid; c._h = cHash(f); if (sentC[id] !== undefined) c._sy = Math.max(c._sy || 0, sentC[id]);
    });
    (res.pesos || []).forEach(r => {
      const f = r.fields || {}, id = f[W.id]; if (!id) return;
      if (f[W.deleted]) { state.pesoTombs = state.pesoTombs.filter(t => t.id !== id); return; }
      const p = state.pesos.find(x => x.id === id); if (!p) return;
      p._rid = r.rid; p._h = wHash(f); if (sentW[id] !== undefined) p._sy = Math.max(p._sy || 0, sentW[id]);
    });
    if (i === 0 && ajustesDirty) { state.ajustesSy = ajustesAt; const r = (res.ajustes || [])[0]; if (r) state._ajustesRid = r.rid; }
    persist();
  }
  return true;
}
/* Si bajó un cambio de la comida que estás mirando (y no tocaste el texto), el formulario se pone al día */
function refrescarForm() {
  if (!form || !form.id || !$('#formSheet').open || form.busy) return;
  const c = byId(form.id); if (!c) return;
  const inp = $('#f_que'), escrito = inp ? inp.value.trim() : form.que;
  if (escrito !== (form.queDe || '')) return; /* estás escribiendo: no se pisa */
  if (c.tipo === form.tipo && (c.que || '') === (form.queDe || '')) return;
  form.tipo = c.tipo; form.que = form.queDe = c.que || '';
  renderForm();
}
async function runSync(full, keepalive) {
  if (!sync.on) return;
  if (sync.busy) { if (full || !sync.again) sync.again = full ? 'full' : 'push'; return; }
  sync.busy = true; renderSyncUi();
  try {
    if (full) {
      const data = await api('GET');
      sync.pulled = Date.now();
      if (mergeRemote(data)) { persist(); render(); refrescarForm(); }
    }
    await pushDirty(keepalive);
    sync.last = Date.now(); lsSet(LAST_KEY, String(sync.last)); sync.err = null;
  } catch (e) {
    sync.err = e && e.code ? e.code : 'red';
    if (sync.err === 'clave') { sync.on = false; lsSet(CLAVE_KEY, ''); ui.ia = false; render(); }
  } finally {
    sync.busy = false; renderSyncUi(); renderSyncBox();
    const again = sync.again; sync.again = null;
    if (again && sync.on) setTimeout(() => runSync(again === 'full'), 400);
  }
}
function queueSync() { if (!sync.on) return; clearTimeout(sync.timer); sync.timer = setTimeout(() => runSync(false), 800); }
function renderSyncUi() {
  const b = $('#btnSync'); if (!b) return;
  b.hidden = !sync.on;
  b.className = 'icon-btn sync-btn' + (sync.busy ? ' is-busy' : sync.err ? ' is-err' : ' is-ok');
  b.innerHTML = icon(sync.err && !sync.busy ? 'alert' : 'cloud');
  b.setAttribute('aria-label', sync.busy ? 'Guardando en Airtable' : sync.err ? 'Problema con el respaldo' : 'Respaldo al día');
}
function pingIa() {
  fetch('/api/dieta?ping=1', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => { ui.apiOk = !!(j && j.ok); ui.ia = !!(j && j.ia); render(); }).catch(() => {});
}

/* ---------- Eventos ---------- */
function buscarVersion() { try { if (ui.sw) ui.sw.update(); } catch (e) { /* sin conexión */ } recargarSiSePuede(); }
function recargarSiSePuede() { if (ui.recargar && !document.querySelector('dialog[open]')) location.reload(); }
function init() {
  applyTheme();
  hydrateIcons(document);
  history.replaceState({ view: 'inicio' }, '');
  render();

  /* teclado del iPhone: las hojas se acomodan */
  if (window.visualViewport) {
    const vv = window.visualViewport, f = () => { document.documentElement.style.setProperty('--kb', Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px'); document.documentElement.style.setProperty('--vvt', vv.offsetTop + 'px'); };
    vv.addEventListener('resize', f); vv.addEventListener('scroll', f); f();
  }

  $$('dialog').forEach(d => {
    d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
    d.addEventListener('click', e => { if (e.target === d) closeSheet(d); else if (e.target.closest('[data-close]')) closeSheet(d); });
  });

  $('#btnBack').addEventListener('click', () => history.back());
  $('#btnSettings').addEventListener('click', () => { renderSettings(); openSheet($('#settingsSheet')); });
  $('#btnAsk').addEventListener('click', openAsk);
  $('#btnSync').addEventListener('click', () => { runSync(true); toast(sync.err ? 'Reintentando…' : 'Sincronizando…'); });
  $('#btnNew').addEventListener('click', () => openForm({ fecha: ui.view === 'dia' && ui.dia ? ui.dia : hoy(), comida: ui.view === 'dia' ? null : Plan.comidaAhora(new Date().getHours()), elegir: true }));
  $$('.tab[data-go]').forEach(t => t.addEventListener('click', () => { if (ui.view !== t.dataset.go) go(t.dataset.go, null, true); else window.scrollTo({ top: 0, behavior: 'smooth' }); }));

  $('#main').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cargar) openForm({ fecha: ui.view === 'dia' && ui.dia ? ui.dia : hoy(), comida: b.dataset.cargar });
    else if (b.dataset.editar) { const c = byId(b.dataset.editar); if (c) openForm(c); }
    else if (b.dataset.dia) go('dia', b.dataset.dia);
    else if (b.dataset.go) { if (b.dataset.go === 'informe') ui.informeEtapa = etapa(); go(b.dataset.go); }
    else if (b.hasAttribute('data-ia-informe')) pedirInforme(b.dataset.iaInforme === 'etapa');
    else if (b.dataset.infEtapa) { ui.informeEtapa = +b.dataset.infEtapa; render(); }
    else if (b.hasAttribute('data-informe-mandar')) mandarInforme();
    else if (b.hasAttribute('data-informe-pdf')) window.print();
    else if (b.hasAttribute('data-ideas')) openIdeas();
    else if (b.hasAttribute('data-check')) openCheck();
    else if (b.hasAttribute('data-plan')) openPlan();
    else if (b.hasAttribute('data-reglas')) openReglas();
    else if (b.hasAttribute('data-pesar')) openPeso();
    else if (b.dataset.borrarPeso) borrarPeso(b.dataset.borrarPeso);
  });

  /* formulario */
  $('#formBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.comida) {
      const inp = $('#f_que'); if (inp) form.que = inp.value.trim();
      const cid = b.dataset.comida, ya = cid !== 'extra' ? comidasDe(form.fecha).find(x => x.comida === cid) : null;
      form.comida = cid; form.id = ya ? ya.id : null; form.tipo = ya ? ya.tipo : null; form.tipoDe = form.tipo; form.queDe = ya ? (ya.que || '') : null;
      if (ya && !form.que) form.que = ya.que || '';
      form.elegir = !!ya || !iaOn();
      renderForm();
    } else if (b.dataset.rec) {
      const r = recientes(form.comida)[+b.dataset.rec]; if (!r) return;
      form.que = r.que; form.queDe = r.que; form.tipo = r.tipo; form.tipoDe = r.tipo;
      const inp = $('#f_que'); if (inp) inp.value = r.que;
      if (!form.id && !form.elegir) listoForm(); else renderForm();
    } else if (b.dataset.tipo) { const inp = $('#f_que'); if (inp) form.que = inp.value.trim(); guardarComida({ id: form.id, fecha: form.fecha, comida: form.comida, tipo: b.dataset.tipo, que: form.que }); }
    else if (b.hasAttribute('data-elegir')) { const inp = $('#f_que'); if (inp) form.que = inp.value.trim(); form.elegir = true; renderForm(); }
    else if (b.hasAttribute('data-borrar')) { const id = form.id; closeSheet($('#formSheet')); borrarComida(id); }
  });
  $('#formBody').addEventListener('input', e => { if (e.target.id === 'f_que') { form.que = e.target.value; if (form.que.trim() !== form.queDe && !form.id) form.tipo = null; } });
  $('#comidaForm').addEventListener('submit', e => { e.preventDefault(); listoForm(); });

  /* peso */
  $('#pesoForm').addEventListener('submit', e => { e.preventDefault(); guardarPeso(); });

  /* ideas */
  $('#ideasBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ideasComida) { ui.ideasComida = b.dataset.ideasComida; ui.ideasIa = null; renderIdeas(); }
    else if (b.hasAttribute('data-otras-ideas')) { ui.ideasSemilla = Math.floor(Math.random() * 100000); renderIdeas(); }
    else if (b.hasAttribute('data-ideas-local')) { ui.ideasIa = null; renderIdeas(); }
    else if (b.hasAttribute('data-ideas-ia')) pedirIdeas();
    else if (b.hasAttribute('data-cargar-idea')) openForm({ comida: b.dataset.comida, tipo: b.dataset.tipo, que: b.dataset.que, directo: true });
  });
  $('#ideasBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'i_pedido') { e.preventDefault(); pedirIdeas(); } });

  /* ¿esto va? */
  $('#checkBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.checkComida) { ui.checkComida = b.dataset.checkComida; ui.checkRes = null; renderCheck(); }
    else if (b.hasAttribute('data-check-ia')) preguntarCheck();
    else if (b.hasAttribute('data-cargar-alt')) openForm({ comida: b.dataset.comida, tipo: 'plan', que: b.dataset.que });
    else if (b.hasAttribute('data-cargar-idea')) openForm({ comida: b.dataset.comida, tipo: b.dataset.tipo, que: b.dataset.que, directo: true });
  });
  $('#checkBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'c_texto') { e.preventDefault(); preguntarCheck(); } });
  $('#checkBody').addEventListener('input', e => { if (e.target.id === 'c_texto') ui.checkTexto = e.target.value; });

  /* lo que me dijo Ari */
  $('#reglasBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-regla-nueva')) nuevaRegla();
    else if (b.hasAttribute('data-regla-ok')) { const n = reglasUi.nueva; reglasUi.nueva = null; reglasUi.texto = ''; guardarReglas(reglas().concat([{ id: n.id, texto: n.texto, resumen: n.resumen || '', cambios: n.cambios, at: n.at }]), 'Regla guardada. Desde ahora vale.'); }
    else if (b.hasAttribute('data-regla-otra')) { reglasUi.nueva = null; renderReglas(); const i = $('#r_texto'); if (i) i.focus(); }
    else if (b.dataset.borrarRegla) {
      const antes = reglas(), i = +b.dataset.borrarRegla, r = antes[i]; if (!r) return;
      guardarReglas(antes.filter((x, j) => j !== i));
      toast('Regla borrada', { action: 'Deshacer', onAction: () => guardarReglas(antes) });
    } else if (b.hasAttribute('data-reglas-base')) {
      if (confirm('¿Volver a las reglas de siempre? Se borran las que agregaste.')) guardarReglas(Plan.REGLAS_BASE.map(r => Object.assign({}, r)), 'Listo: las reglas de siempre.');
    }
  });
  $('#reglasBody').addEventListener('input', e => { if (e.target.id === 'r_texto') reglasUi.texto = e.target.value; });

  /* preguntar */
  $('#askForm').addEventListener('submit', e => { e.preventDefault(); preguntar(); });
  $('#askChips').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) preguntar(b.dataset.q); });

  /* ajustes */
  $('#settingsBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-sync-on')) connectSync();
    else if (b.hasAttribute('data-sync-off')) disconnectSync();
    else if (b.hasAttribute('data-sync-now')) { runSync(true); renderSyncBox(); }
    else if (b.hasAttribute('data-plan')) openPlan();
    else if (b.hasAttribute('data-reglas')) openReglas();
    else if (b.hasAttribute('data-informe')) { ui.informeEtapa = etapa(); closeSheet($('#settingsSheet')); setTimeout(() => go('informe'), 50); }
    else if (b.hasAttribute('data-go-peso')) { closeSheet($('#settingsSheet')); setTimeout(() => go('peso'), 50); }
    else if (b.dataset.theme) { lsSet(THEME_KEY, b.dataset.theme === 'auto' ? '' : b.dataset.theme); applyTheme(); renderSettings(); }
    else if (b.hasAttribute('data-nueva-etapa')) nuevaEtapa();
    else if (b.hasAttribute('data-export')) exportar();
    else if (b.hasAttribute('data-import')) $('#importFile').click();
    else if (b.hasAttribute('data-wipe')) wipe();
  });
  $('#settingsBody').addEventListener('change', e => {
    if (e.target.id === 's_obj') { const v = Math.round(parseFloat(String(e.target.value).replace(',', '.')) * 2) / 2; if (v >= 30 && v <= 300) { state.ajustes.objetivo = v; state.ajustesAt = Date.now(); persist(); queueSync(); render(); } }
    if (e.target.id === 's_sesion') { const v = e.target.value; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { state.ajustes.sesion = v; state.ajustesAt = Date.now(); persist(); queueSync(); renderSettings(); render(); } }
    if (e.target.id === 's_meta1' || e.target.id === 's_meta2') {
      const n = v => Math.round(parseFloat(String(v).replace(',', '.')) * 2) / 2;
      const a = n($('#s_meta1').value), b = n($('#s_meta2').value);
      if (a >= 30 && b >= a && b <= 300) { state.ajustes.metaMin = a; state.ajustes.metaMax = b; state.ajustesAt = Date.now(); persist(); queueSync(); render(); }
    }
    if (e.target.id === 's_avisos' || e.target.id === 's_av_mer' || e.target.id === 's_av_noc') {
      const hm = v => (/^\d{2}:\d{2}$/.test(v) ? v : null);
      state.ajustes.avisos = { on: $('#s_avisos').checked, merienda: hm($('#s_av_mer').value) || AVISOS_DEF.merienda, noche: hm($('#s_av_noc').value) || AVISOS_DEF.noche };
      state.ajustesAt = Date.now(); persist(); queueSync(); renderSettings();
      if (e.target.id === 's_avisos') toast(state.ajustes.avisos.on ? 'Avisos prendidos. Llegan en un rato, cuando el Calendario se actualice.' : 'Avisos apagados.');
    }
    if (/^s_o_/.test(e.target.id)) {
      const n = v => { const x = Math.round(parseFloat(String(v).replace(',', '.')) * 10) / 10; return x > 0 ? x : 0; };
      MEDIDAS.forEach(m => { const i = $('#s_o_' + m.k); if (i) state.ajustes[m.obj] = n(i.value); });
      state.ajustesAt = Date.now(); persist(); queueSync(); render();
    }
    if (e.target.id === 's_sesion_h') { const v = e.target.value; state.ajustes.sesionHora = /^\d{2}:\d{2}$/.test(v) ? v : ''; state.ajustesAt = Date.now(); persist(); queueSync(); render(); }
    if (e.target.id === 's_inicio') { const v = e.target.value; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= hoy()) { state.ajustes.inicio = v; state.ajustesAt = Date.now(); persist(); queueSync(); renderSettings(); render(); } }
  });
  $('#settingsSheet').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 's_clave') { e.preventDefault(); connectSync(); } });
  $('#importFile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) importar(f); e.target.value = ''; });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { render(); if (sync.on && Date.now() - sync.pulled > 60000) runSync(true); buscarVersion(); }
    else if (sync.on) runSync(false, true);
  });
  /* con la app abierta, baja lo que cambió (en otro teléfono, en Airtable) cada minuto */
  setInterval(() => { if (document.visibilityState === 'visible' && sync.on && !sync.busy && Date.now() - sync.pulled > 55000) runSync(true); }, 15000);
  window.addEventListener('online', () => { if (sync.on) runSync(true); });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  if (location.protocol.indexOf('http') === 0) {
    pingIa();
    if (sync.on) runSync(true);
    if ('serviceWorker' in navigator) {
      /* versión nueva publicada: la app se recarga sola (si no tenés una hoja abierta; si no, al cerrarla) */
      const habia = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!habia) return; ui.recargar = true; recargarSiSePuede(); });
      navigator.serviceWorker.register('sw.js').then(r => { ui.sw = r; }).catch(() => {});
    }
  }
}
document.addEventListener('DOMContentLoaded', init);
