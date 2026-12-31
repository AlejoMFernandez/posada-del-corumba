// Posada del Corumbá · La Paloma — intro, ola viva, reservas, unidades, Rocha mes a mes, galería
import { olaViva } from './ola.js?v=1';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const html = document.documentElement;
const celu = () => matchMedia('(max-width: 767px)').matches;
const raton = matchMedia('(hover:hover) and (pointer:fine)').matches;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = ms => new Promise(r => setTimeout(r, ms));
const WA = '59899177061';

const UNIDADES = [
  { id: 'duplex', nombre: 'Dúplex', un: 'un dúplex', el: 'el dúplex', cap: 5, capTxt: '4 a 5 personas', m: '43 m²', fotos: 7, precio: 65,
    linea: 'Dos plantas, dos dormitorios, terraza con hamaca y parrillero propio.' },
  { id: 'mono', nombre: 'Monoambiente', un: 'un monoambiente', el: 'el monoambiente', cap: 3, capTxt: '2 a 3 personas', m: '35 m²', fotos: 15, precio: 55,
    linea: 'Cama doble y sofá cama, dos terrazas de madera, cocina y barbacoa.' },
  { id: 'esquina', nombre: 'Apart de la Esquina', un: 'el Apart de la Esquina', el: 'el Apart de la Esquina', cap: 4, capTxt: '4 personas', m: '43 m²', fotos: 8, precio: 75,
    linea: 'Galería que rodea la casa, jardín propio y estufa a leña.' },
];
const CATS = [
  { id: 'casa', nombre: 'La casa', n: 11 }, { id: 'jardin', nombre: 'El jardín', n: 4 }, { id: 'playa', nombre: 'Playa', n: 9 }, { id: 'surf', nombre: 'Surf', n: 7 },
  { id: 'laguna', nombre: 'Laguna y fauna', n: 12 }, { id: 'polonio', nombre: 'Cabo Polonio', n: 5 }, { id: 'paseos', nombre: 'Paseos', n: 9 }, { id: 'atardeceres', nombre: 'Atardeceres', n: 5 },
];

/* ---------- utilidades ---------- */
let LQIP = {};
const lqipListo = Promise.race([fetch('img/lqip.json').then(r => r.ok ? r.json() : {}).then(m => { LQIP = m || {}; }).catch(() => {}), espera(900)]);
const previa = src => { const d = LQIP[src.replace(/-l\.webp$/, '-s.webp')] || LQIP[src]; return d ? `<span class="foto__previa" style="background-image:url('${d}')"></span>` : ''; };
function foto(src, alt, { lazy = true, srcset, sizes } = {}) {
  const f = document.createElement('div'); f.className = 'foto';
  const i = new Image(); i.alt = alt || ''; i.decoding = 'async'; i.draggable = false; i.width = 1200; i.height = 900;
  if (lazy) i.loading = 'lazy';
  if (srcset) { i.srcset = srcset; i.sizes = sizes || '100vw'; }
  i.onload = () => f.classList.add('ok');
  const pv = previa(src); if (pv) { f.insertAdjacentHTML('afterbegin', pv); f.classList.add('con-previa'); }
  i.src = src; f.append(i);
  if (i.complete && i.naturalWidth) f.classList.add('ok');
  return f;
}
// arrastre con mouse en filas con scroll-snap (fluido, desde cualquier punto)
function arrastrable(pista, alClick) {
  let x0 = 0, s0 = 0, movio = false, activo = false, id = null;
  pista.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    activo = true; movio = false; x0 = e.clientX; s0 = pista.scrollLeft; id = e.pointerId;
  });
  pista.addEventListener('pointermove', e => {
    if (!activo || e.pointerId !== id) return;
    const dx = e.clientX - x0;
    if (!movio && Math.abs(dx) > 5) { movio = true; pista.classList.add('arrastrando'); pista.setPointerCapture(id); }
    if (movio) pista.scrollLeft = s0 - dx;
  });
  const fin = e => {
    if (!activo) return; activo = false;
    if (movio) {
      const hijos = [...pista.children]; const w = hijos[0]?.getBoundingClientRect().width || pista.clientWidth; const dx = e.clientX - x0;
      let i = Math.round(s0 / w); if (Math.abs(dx) > w * 0.12) i += dx < 0 ? 1 : -1;
      i = Math.max(0, Math.min(i, hijos.length - 1));
      pista.classList.remove('arrastrando');
      pista.scrollTo({ left: i * w, behavior: 'smooth' });
    } else if (alClick && e.type === 'pointerup') alClick(e);
  };
  pista.addEventListener('pointerup', fin); pista.addEventListener('pointercancel', fin);
  pista.addEventListener('click', e => { if (movio) { e.preventDefault(); e.stopPropagation(); } }, true);
  pista.addEventListener('dragstart', e => e.preventDefault());
}
const indice = p => Math.round(p.scrollLeft / Math.max(1, p.clientWidth));
function toast(t) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3400);
}


/* ---------- kit: estadías por WhatsApp + panel ---------- */
let kit = null, kitListo = null;
const cargarKit = () => kitListo ||= import('../kit/kit.js?v=1').then(m => m.initKit({ config: 'cliente.json', badge: false }))
  .then(k => { kit = k; pintarCal(); pintarCuenta(); return k; }).catch(e => { console.error('[corumba] kit', e); kitListo = null; });
addEventListener('load', () => setTimeout(cargarKit, 1500), { once: true });

/* ---------- reservas ---------- */
const R = { suite: 'duplex', llegada: null, salida: null, mes: null, hover: null, pers: 2, ropa: false };
const ROPA = 2.5;
const fmt = f => { const [y, m, d] = f.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = dt => dt.toISOString().slice(0, 10);
const sumarDias = (f, n) => { const d = fmt(f); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const hoyUY = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montevideo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); return p; };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const corta = f => { const d = fmt(f); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`; };
const noches = (a, b) => Math.round((fmt(b) - fmt(a)) / 864e5);
const nochesEntre = (a, b) => { const r = []; for (let f = a; f < b; f = sumarDias(f, 1)) r.push(f); return r; };
const ocupadas = () => { try { return kit?.estadias?.ocupadas(R.suite) || new Set(); } catch (_) { return new Set(); } };
const sumarMes = (ym, k) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); };
const plata = n => 'U$S ' + n.toLocaleString('es-UY', { minimumFractionDigits: n % 1 ? 2 : 0 });
const uni = id => UNIDADES.find(x => x.id === id);
const mayus = t => t[0].toUpperCase() + t.slice(1);
// temporada publicada en su web: 12 de abril al 30 de noviembre. El resto se consulta (o se carga en el panel).
function cotizar() {
  if (!R.llegada || !R.salida) return null;
  try { const q = kit?.estadias?.cotizar(R.suite, R.llegada, R.salida); if (q) return { n: q.noches, total: q.total }; } catch (_) {}
  const ns = nochesEntre(R.llegada, R.salida); const baja = ns.every(f => f.slice(5) >= '04-12' && f.slice(5) <= '11-30');
  return { n: ns.length, total: baja ? ns.length * uni(R.suite).precio : null };
}
function armarReserva() {
  const lista = $('[data-res-casas]');
  lista.innerHTML = UNIDADES.map(s => `
    <button type="button" class="casa" data-casa="${s.id}" aria-pressed="false">
      <span class="foto casa__foto con-previa">${previa(`img/u/${s.id}-1-s.webp`)}<img src="img/u/${s.id}-1-s.webp" alt="" width="184" height="156" loading="lazy" decoding="async"></span>
      <span class="casa__tx"><b>${s.nombre}</b><small>${s.capTxt}</small></span>
    </button>`).join('') + '<a class="enlace" href="#unidades" data-ver-unidad>Ver fotos y detalle</a>';
  $$('.casa__foto img', lista).forEach(i => { const ok = () => i.parentElement.classList.add('ok'); i.complete && i.naturalWidth ? ok() : (i.onload = ok); });
  lista.addEventListener('click', e => { const b = e.target.closest('[data-casa]'); if (b) elegir(b.dataset.casa); });
  const base = hoyUY(); R.mes = base.slice(0, 7);
  const [y, m, d] = base.split('-').map(Number); if (new Date(Date.UTC(y, m, 0)).getUTCDate() - d < 7) R.mes = sumarMes(R.mes, 1);
  $('[data-cal]').addEventListener('click', e => {
    const mv = e.target.closest('[data-cal-mes]');
    if (mv) { R.mes = sumarMes(R.mes, +mv.dataset.calMes); pintarCal(); return; }
    const c = e.target.closest('[data-f]'); if (!c || c.disabled) return;
    const f = c.dataset.f;
    if (!R.llegada || R.salida || f <= R.llegada) { R.llegada = f; R.salida = null; }
    else {
      const occ = ocupadas();
      if (nochesEntre(R.llegada, f).some(n => occ.has(n))) { toast('Hay noches ocupadas en el medio. Probá otras fechas u otra casa.'); R.llegada = occ.has(f) ? null : f; R.salida = null; }
      else R.salida = f;
    }
    R.hover = null; pintarCal(); pintarCuenta();
  });
  if (raton) $('[data-cal]').addEventListener('pointerover', e => {
    if (!R.llegada || R.salida) return;
    const c = e.target.closest('[data-f]'); const f = c && !c.disabled ? c.dataset.f : null;
    if (f === R.hover) return; R.hover = f; marcarRango();
  });
  $$('[data-pers]').forEach(b => b.addEventListener('click', () => { R.pers = Math.max(1, Math.min(uni(R.suite).cap, R.pers + +b.dataset.pers)); pintarCuenta(); }));
  $('[data-ropa]').addEventListener('change', e => { R.ropa = e.target.checked; pintarCuenta(); });
  $('[data-res-ir]').addEventListener('click', reservar);
  elegir('duplex', false);
}
// al pasar el mouse solo cambian las clases: el calendario no se vuelve a dibujar
function marcarRango() {
  $$('[data-f]').forEach(c => { const f = c.dataset.f; c.classList.toggle('is-prev', !!R.hover && f > R.llegada && f < R.hover); c.classList.toggle('is-fin', f === (R.salida || (R.hover > R.llegada ? R.hover : null))); });
}
function elegir(id, avisar = true) {
  R.suite = id; R.pers = Math.min(R.pers, uni(id).cap);
  $$('[data-casa]').forEach(b => b.setAttribute('aria-pressed', b.dataset.casa === id));
  $('[data-ver-unidad]').dataset.verUnidad = id;
  if (R.llegada && R.salida && nochesEntre(R.llegada, R.salida).some(n => ocupadas().has(n))) { R.salida = null; if (avisar) toast('Esa casa está ocupada esas noches. Elegí otras fechas.'); }
  pintarCal(); pintarCuenta();
}
function pintarCal() {
  const cal = $('[data-cal]'); if (!cal || !R.mes) return;
  const base = hoyUY(); const occ = ocupadas(); const meses = [R.mes, sumarMes(R.mes, 1)];
  const fin = R.salida || (R.llegada && R.hover && R.hover > R.llegada ? R.hover : null);
  $('[data-cal-tits]', cal).innerHTML = meses.map((ym, i) => { const [y, m] = ym.split('-').map(Number); return `<span class="cal__tit${i ? ' cal__tit--2' : ''}">${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} ${y}</span>`; }).join('');
  $('[data-cal-meses]', cal).innerHTML = meses.map(ym => {
    const [y, m] = ym.split('-').map(Number); const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const off = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    let celdas = '<span></span>'.repeat(off);
    for (let d = 1; d <= dias; d++) {
      const f = `${ym}-${String(d).padStart(2, '0')}`; const o = occ.has(f); const pasado = f < base;
      const cls = ['cal__d'];
      if (f === base) cls.push('is-hoy'); if (o) cls.push('is-occ');
      if (f === R.llegada) cls.push('is-ini'); if (f === fin) cls.push('is-fin');
      if (R.llegada && fin && f > R.llegada && f < fin) cls.push(R.salida ? 'is-in' : 'is-prev');
      const elegible = !pasado && (!o || (R.llegada && !R.salida && f > R.llegada));
      celdas += `<button type="button" class="${cls.join(' ')}" data-f="${f}" ${elegible ? '' : 'disabled'} aria-pressed="${f === R.llegada || f === R.salida}" aria-label="${corta(f)}${o ? ' · ocupada' : ''}">${d}</button>`;
    }
    return `<div class="cal__mes"><div class="cal__sem">${['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal__grid">${celdas}</div></div>`;
  }).join('');
  $('[data-cal-mes="-1"]', cal).disabled = R.mes <= base.slice(0, 7);
  const ayuda = $('[data-res-ayuda]');
  ayuda.textContent = !R.llegada ? 'Tocá el día que llegás' : !R.salida ? 'Ahora, el día que te vas' : 'Listo, mirá la cuenta';
}

function pintarCuenta() {
  const s = uni(R.suite), q = cotizar(), filas = $('[data-c-filas]');
  $('[data-c-tit]').textContent = q ? `${q.n} ${q.n === 1 ? 'noche' : 'noches'} en ${s.un}` : mayus(s.un);
  $('[data-c-fechas]').textContent = q ? `${mayus(corta(R.llegada))} al ${corta(R.salida)}` : R.llegada ? `Llegás el ${corta(R.llegada)}. Falta la salida` : 'Elegí llegada y salida';
  $('[data-pers-n]').textContent = R.pers;
  $('[data-pers="-1"]').disabled = R.pers <= 1; $('[data-pers="1"]').disabled = R.pers >= s.cap;
  const ropa = q && R.ropa ? q.n * R.pers * ROPA : 0;
  const fila = (a, b, c = '') => `<p class="${c}"><span>${a}</span><b>${b}</b></p>`;
  filas.innerHTML = !q ? `<p class="cuenta__nota">De mediados de abril a fin de noviembre, ${plata(s.precio)} la noche. En verano te pasamos la tarifa por WhatsApp.</p>`
    : q.total != null ? fila(`${plata(q.total / q.n)} × ${q.n} ${q.n === 1 ? 'noche' : 'noches'}`, plata(q.total)) + (ropa ? fila('Ropa blanca', plata(ropa)) : '') + fila('Total', plata(q.total + ropa), 'total') + '<p class="cuenta__nota">Se paga al llegar.</p>'
    : '<p class="cuenta__nota cuenta__nota--fuerte">La tarifa de estas noches te la confirmamos por WhatsApp, con las fechas ya cargadas.</p>' + (ropa ? fila('Ropa blanca', plata(ropa)) : '');
  $('[data-res-ir]').textContent = q && q.total == null ? 'Pedir tarifa por WhatsApp' : 'Pedir por WhatsApp';
}
async function reservar() {
  if (!R.llegada || !R.salida) {
    toast(R.llegada ? 'Tocá en el calendario el día que te vas.' : 'Tocá en el calendario el día que llegás y el que te vas.');
    $('[data-cal]').scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
  }
  const k = await cargarKit();
  if (k?.estadias) {
    k.estadias.abrir({ habitacion: R.suite, llegada: R.llegada, salida: R.salida });
    // el popup del kit arranca en 2 personas: le pasamos las que ya eligió y la ropa blanca
    const pop = $('.kit-pop .kit-est') || $('.kit-est--pop'); if (!pop) return;
    const dif = R.pers - 2; for (let i = 0; i < Math.abs(dif); i++) $(`[data-hues="${dif > 0 ? 1 : -1}"]`, pop)?.click();
    if (R.ropa) { const c = $('[name=comentario]', pop); if (c) { c.value = 'Con ropa blanca'; c.dispatchEvent(new Event('input', { bubbles: true })); } }
    if (celu()) setTimeout(() => $('.kit-est__datos', pop)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 450);
  } else window.open(`https://wa.me/${WA}?text=${encodeURIComponent(`¡Hola! Quiero reservar ${uni(R.suite).el} del ${corta(R.llegada)} al ${corta(R.salida)}, somos ${R.pers}.`)}`, '_blank', 'noopener');
}
// si pidió ropa blanca, el mensaje de WhatsApp lo dice (el kit arma el texto justo después de este aviso)
document.addEventListener('kit:estadia', ({ detail: est }) => {
  if (!R.ropa || !est) return;
  const nombre = est.nombre; est.nombre = `${nombre} y sumamos ropa blanca (${plata(est.noches * est.huespedes * ROPA)} aparte)`;
  setTimeout(() => { est.nombre = nombre; });
});
function irAReservar(casa, mes) {
  if (casa) elegir(casa);
  if (mes) { R.mes = mes; pintarCal(); }
  $('#reservas').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- unidades ---------- */
function armarUnidades() {
  const grid = $('[data-unidades]'); if (!grid) return;
  UNIDADES.forEach((u, k) => {
    const card = document.createElement('article'); card.className = 'u-card rv'; card.id = `unidad-${u.id}`; card.style.setProperty('--d', `${k * 0.1}s`);
    card.dataset.cap = u.cap;
    card.innerHTML = `<div class="carru">
        <span class="carru__cont">1 / ${u.fotos}</span>
        <div class="carru__pista" role="group" aria-roledescription="carrusel" aria-label="Fotos de ${u.nombre}"></div>
        <div class="carru__puntos" aria-hidden="true">${'<i></i>'.repeat(u.fotos)}</div>
        <button type="button" class="carru__fl carru__fl--ant" aria-label="Foto anterior" disabled>‹</button>
        <button type="button" class="carru__fl carru__fl--sig" aria-label="Foto siguiente">›</button>
      </div>
      <h3>${u.nombre}</h3><p class="u-card__cap">${u.capTxt} · ${u.m}</p>
      <p class="u-card__linea">${u.linea}</p><p class="u-card__precio">${plata(u.precio)} la noche fuera de temporada</p>
      <div class="u-card__acc"><button type="button" class="gota" data-ver-fechas="${u.id}">Ver fechas</button><button type="button" class="enlace u-card__fotos">Ver las ${u.fotos} fotos</button></div>`;
    const pista = $('.carru__pista', card);
    for (let i = 1; i <= u.fotos; i++) pista.append(foto(`img/u/${u.id}-${i}-s.webp`, `${u.nombre}, foto ${i}`, { lazy: true, srcset: `img/u/${u.id}-${i}-s.webp 760w, img/u/${u.id}-${i}-l.webp 1280w`, sizes: '(max-width:719px) 92vw, (max-width:1099px) 46vw, 400px' }));
    const cont = $('.carru__cont', card), puntos = $$('.carru__puntos i', card), ant = $('.carru__fl--ant', card), sig = $('.carru__fl--sig', card);
    const pintar = () => { const i = indice(pista); cont.textContent = `${i + 1} / ${u.fotos}`; puntos.forEach((p, j) => p.classList.toggle('on', j === i)); ant.disabled = i === 0; sig.disabled = i === u.fotos - 1; };
    pintar();
    let raf; pista.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(pintar); }, { passive: true });
    const ir = d => pista.scrollTo({ left: (indice(pista) + d) * pista.clientWidth, behavior: 'smooth' });
    ant.addEventListener('click', () => ir(-1)); sig.addEventListener('click', () => ir(1));
    const abrir = () => !$('[data-visor]').hidden || abrirVisor(Array.from({ length: u.fotos }, (_, i) => ({ s: `img/u/${u.id}-${i + 1}-l.webp`, alt: `${u.nombre}, foto ${i + 1}` })), indice(pista), { titulo: `${u.nombre} · ${u.capTxt}`, texto: u.linea, suite: u.id });
    arrastrable(pista, abrir);
    pista.addEventListener('click', e => { if (!raton && !e.defaultPrevented) abrir(); });
    $('.u-card__fotos', card).addEventListener('click', abrir);
    grid.append(card);
  });
  $$('[data-cuantos]').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    $$('[data-cuantos]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const n = +b.dataset.cuantos;
    $$('.u-card').forEach(c => { const entra = n <= +c.dataset.cap; c.classList.toggle('apagada', on && !entra); c.classList.toggle('marcada', on && entra); });
  }));
}


/* ---------- WOW: Rocha, mes a mes ---------- */
const LUGARES = [
  { id: 'playa', n: 'Playa Serena', d: 'a 150 m', cat: 'playa', alt: 'Reposeras y sombrillas en la playa', x: 34.7, y: 58, nivel: [3, 3, 3, 2, 1, 1, 1, 1, 1, 2, 2, 3], l: m => m <= 2 || m === 11 ? 'Días de playa' : m >= 4 && m <= 8 ? 'Para caminar abrigado' : 'Para caminar sin apuro' },
  { id: 'surf', n: 'La ola de Corumbá', d: 'a 150 m', cat: 'surf', alt: 'Surfista en la rompiente', x: 54.2, y: 31, nivel: Array(12).fill(2), l: () => 'Rompe todo el año' },
  { id: 'ballenas', n: 'Ballenas', d: 'desde la costa', cat: 'laguna', foto: 3, alt: 'Ballena asomando del agua', x: 71.5, y: 64, nivel: [0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 1, 0], l: m => m >= 6 && m <= 9 ? 'Pasan cerca de la orilla' : m === 10 ? 'Quedan las últimas' : 'Vuelven en julio' },
  { id: 'laguna', n: 'Laguna de Rocha', d: 'a 2 km', cat: 'laguna', alt: 'Flamenco y cisnes en la laguna', x: 13.2, y: 29, nivel: [1, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1], l: m => m >= 1 && m <= 4 ? 'Camarones, de noche' : m >= 5 && m <= 7 ? 'Las aves, en su mejor momento' : 'Flamencos y cisnes' },
  { id: 'polonio', n: 'Cabo Polonio', d: 'a 50 km', cat: 'polonio', alt: 'El faro de Cabo Polonio', x: 88.5, y: 27, nivel: [2, 2, 2, 2, 1, 1, 1, 1, 3, 3, 3, 2], l: m => m >= 8 && m <= 10 ? 'Primavera entre dunas' : 'Lobos marinos y faro' },
];
const FRASES = ['Mes de playa, de la mañana a la noche.', 'Playa de día y pesca de camarón de noche.', 'La playa sigue y la laguna se llena de faroles.', 'Tardes tibias y camarones en la laguna.', 'Último mes del camarón. Rocha queda para vos.', 'La laguna junta aves y la ola no para.', 'Llegan las primeras ballenas.', 'Ballenas desde la orilla y noches de abrigo.', 'Ballenas y primavera en el Polonio.', 'Últimas semanas fuertes de ballenas.', 'Sol largo, playa vacía y Cabo Polonio.', 'Vuelve la playa y se abren las reposeras.'];
function armarMeses() {
  const cont = $('[data-lugares]'), tira = $('[data-meses]'), ir = $('[data-mes-ir]');
  const escala = [.38, .5, .7, 1];
  cont.innerHTML = LUGARES.map((l, i) => `<button type="button" class="lugar" data-lugar="${l.id}" style="--x:${l.x}%;--y:${l.y}%;--i:${i}" aria-label="${l.n}, ${l.d}. Ver fotos">
      <span class="lugar__foto"><img src="img/w-${l.id}.webp" alt="${l.alt}" width="560" height="560" loading="lazy" decoding="async" draggable="false"></span>
      <span class="lugar__tx"><b>${l.n}</b> <small>${l.d}</small><i></i></span></button>`).join('');
  tira.innerHTML = MESES.map((m, i) => `<button type="button" data-m="${i}" aria-label="${m}" aria-pressed="false">${mayus(m.slice(0, 3))}</button>`).join('');
  let mes = +hoyUY().slice(5, 7) - 1, solo = !quieto, aLaVista = false;
  const pintar = () => {
    $('[data-mes-nombre]').textContent = mayus(MESES[mes]) + '.'; $('[data-mes-frase]').textContent = FRASES[mes];
    $$('button', tira).forEach((b, i) => b.setAttribute('aria-pressed', i === mes));
    ir.textContent = `Ver fechas de ${MESES[mes]}`;
    LUGARES.forEach((l, i) => { const el = cont.children[i], n = l.nivel[mes]; el.style.setProperty('--e', escala[n]); el.dataset.n = n; $('i', el).textContent = l.l(mes); });
  };
  tira.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; solo = false; mes = +b.dataset.m; pintar(); });
  cont.addEventListener('click', e => { const b = e.target.closest('[data-lugar]'); if (!b) return; solo = false; const l = LUGARES.find(x => x.id === b.dataset.lugar); const c = CATS.find(x => x.id === l.cat); abrirVisor(fotosDe(c), l.foto || 0, { titulo: c.nombre }); });
  ir.addEventListener('click', () => { solo = false; const [y, m] = hoyUY().split('-').map(Number); const a = mes + 1 < m ? y + 1 : y; irAReservar(null, `${a}-${String(mes + 1).padStart(2, '0')}`); });
  new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; if (aLaVista) $('#meses').classList.add('visto'); }, { threshold: .3 }).observe($('[data-mapa-r]'));
  setInterval(() => { if (solo && aLaVista && !document.hidden && $('[data-visor]').hidden) { mes = (mes + 1) % 12; pintar(); } }, 3200);
  pintar();
}

/* ---------- galería por lugar ---------- */
const fotosDe = c => Array.from({ length: c.n }, (_, i) => ({ s: `img/c/${c.id}-${i + 1}-l.webp`, m: `img/c/${c.id}-${i + 1}-s.webp`, alt: `${c.nombre}, foto ${i + 1}` }));
function armarGaleria() {
  const cats = $('[data-cats]'), mos = $('[data-mosaico]');
  cats.innerHTML = CATS.map((c, k) => `<button type="button" class="chip" role="tab" aria-selected="${!k}">${c.nombre}</button>`).join('');
  const pintar = k => {
    const c = CATS[k], fs = fotosDe(c), cuantas = celu() ? fs.length : Math.min(5, fs.length);
    $$('button', cats).forEach((b, j) => b.setAttribute('aria-selected', j === k));
    mos.innerHTML = ''; mos.scrollLeft = 0; mos.dataset.n = cuantas; mos.classList.remove('entra'); void mos.offsetWidth; mos.classList.add('entra');
    fs.slice(0, cuantas).forEach((f, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mosaico__f'; b.setAttribute('aria-label', `Ver ${f.alt} en grande`); b.dataset.i = i;
      b.append(foto(i === 0 && !celu() ? f.s : f.m, f.alt)); mos.append(b);
    });
    if (!celu()) mos.lastElementChild.insertAdjacentHTML('beforeend', `<span class="mosaico__mas">Ver las ${fs.length} fotos</span>`);
    mos._fs = fs; mos._t = c.nombre;
  };
  cats.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pintar($$('button', cats).indexOf(b)); b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } });
  mos.addEventListener('click', e => { const b = e.target.closest('.mosaico__f'); if (b && !e.defaultPrevented) abrirVisor(mos._fs, +b.dataset.i, { titulo: mos._t }); });
  arrastrable(mos); pintar(0);
  let era = celu(); addEventListener('resize', () => { if (celu() !== era) { era = celu(); pintar($$('button', cats).findIndex(b => b.getAttribute('aria-selected') === 'true')); } });
}

/* ---------- visor ---------- */
let visorPrevio = null, visorFotos = [];
function abrirVisor(fotos, desde = 0, { titulo = '', texto = '', suite = null } = {}) {
  const v = $('[data-visor]'), pista = $('[data-visor-pista]', v); visorFotos = fotos;
  $('[data-visor-tit]', v).textContent = titulo;
  pista.innerHTML = ''; fotos.forEach((f, i) => pista.append(foto(f.s, f.alt, { lazy: Math.abs(i - desde) > 1 })));
  const pie = $('[data-visor-pie]', v); pie.innerHTML = '';
  if (texto) { const p = document.createElement('p'); p.textContent = texto; pie.append(p); }
  if (suite) { const b = document.createElement('button'); b.type = 'button'; b.className = 'gota gota--sol'; b.textContent = 'Ver fechas'; b.dataset.verFechas = suite; pie.append(b); }
  visorPrevio = document.activeElement;
  v.hidden = false; html.classList.add('visor-abierto');
  requestAnimationFrame(() => { pista.scrollLeft = desde * pista.clientWidth; contarVisor(); $('[data-visor-x]', v).focus({ preventScroll: true }); });
}
function contarVisor() { const v = $('[data-visor]'), p = $('[data-visor-pista]', v), i = indice(p); $('[data-visor-cont]', v).textContent = `${i + 1} / ${visorFotos.length}`; $('[data-visor-ant]', v).disabled = i === 0; $('[data-visor-sig]', v).disabled = i === visorFotos.length - 1; }
function cerrarVisor() { const v = $('[data-visor]'); if (v.hidden) return; v.hidden = true; html.classList.remove('visor-abierto'); visorPrevio?.focus?.({ preventScroll: true }); }
(function prepararVisor() {
  const v = $('[data-visor]'); if (!v) return; const p = $('[data-visor-pista]', v);
  const ir = d => p.scrollTo({ left: (indice(p) + d) * p.clientWidth, behavior: 'smooth' });
  $('[data-visor-x]', v).addEventListener('click', cerrarVisor);
  $('[data-visor-ant]', v).addEventListener('click', () => ir(-1));
  $('[data-visor-sig]', v).addEventListener('click', () => ir(1));
  let raf; p.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { contarVisor(); const i = indice(p); $$('.foto img', p).slice(i, i + 2).forEach(im => (im.loading = 'eager')); }); }, { passive: true });
  arrastrable(p);
  document.addEventListener('keydown', e => { if (v.hidden) return; if (e.key === 'Escape') cerrarVisor(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); });
})();


/* ---------- popups, menú y dock ---------- */
let scrollGuardado = 0, abierto = null;
const dock = $('#dock');
function abrirPop(id) {
  const p = $('#' + id); if (!p) return;
  scrollGuardado = scrollY; abierto = p; p.hidden = false;
  document.body.style.cssText = `position:fixed;top:-${scrollGuardado}px;left:0;right:0`;
  dock.classList.add('oculto'); $('.cerrar', p)?.focus({ preventScroll: true });
}
function cerrarPop(irA) {
  if (!abierto) return;
  abierto.hidden = true; abierto = null; document.body.style.cssText = ''; scrollTo({ top: scrollGuardado, behavior: 'instant' });
  actualizarDock(); if (irA) setTimeout(() => $(irA)?.scrollIntoView({ behavior: 'smooth' }), 30);
}
document.addEventListener('click', e => {
  const vf = e.target.closest('[data-ver-fechas]'); if (vf) { e.preventDefault(); cerrarVisor(); return irAReservar(vf.dataset.verFechas); }
  const vu = e.target.closest('[data-ver-unidad]'); if (vu) { e.preventDefault(); return $(`#unidad-${vu.dataset.verUnidad}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  const a = e.target.closest('[data-abre]'); if (a) return abrirPop(a.dataset.abre);
  if (e.target.closest('[data-cierra]')) return cerrarPop();
  const link = e.target.closest('.menu a[href^="#"]'); if (link) { e.preventDefault(); return cerrarPop(link.getAttribute('href')); }
  if (e.target.closest('[data-ir-reservar]')) { e.preventDefault(); irAReservar(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarPop(); });
let heroVisible = true, tapa = new Set();
const sol = $('.dock__sol'), cerca = $('#cerca'), solCerca = $('.cerca__sol');
function actualizarDock() { if (!abierto) dock.classList.toggle('oculto', heroVisible || [...tapa].some(e => innerWidth < 1024 || e.matches('#meses,#llegar'))); }
new IntersectionObserver(([en]) => { heroVisible = en.intersectionRatio > .25; actualizarDock(); }, { threshold: [0, .25, .5] }).observe($('#inicio'));
const ioTapa = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? tapa.add(e.target) : tapa.delete(e.target)); actualizarDock(); }, { rootMargin: '0px 0px -8% 0px' });
['.cuenta', '#meses', '#llegar', '.pie'].forEach(s => ioTapa.observe($(s)));
let pend = false;
const alScroll = () => {
  pend = false; if (quieto) return;
  sol.style.transform = `rotate(${scrollY * .28}deg)`;
  const r = cerca.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) { const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .85))); solCerca.style.transform = `translate3d(0,${(1 - p) * 62}%,0) rotate(${(1 - p) * -70}deg)`; }
};
addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(alScroll); } }, { passive: true });

/* ---------- intro: el sol rueda, frena, crece y se vuelve el hero ---------- */
async function intro() {
  const solI = $('.intro__sol'), capa = $('#intro'), ola = $('#ola').getBoundingClientRect(), k = celu() ? .8 : 1;
  const u = ola.width / 452, lado = 712 * u, x = ola.left + (98 - 140) * u, y = ola.top + (13 - 212) * u;
  Object.assign(solI.style, { width: `${lado}px`, height: `${lado}px`, left: `${x}px`, top: `${y}px`, visibility: 'visible' });
  const chico = Math.min(innerWidth * .46, 280) / lado, dx = innerWidth / 2 - (x + lado / 2), dy = innerHeight / 2 - (y + lado / 2);
  const en = (px, py, e, r) => `translate(${px}px,${py}px) scale(${e}) rotate(${r}deg)`;
  await Promise.race([document.fonts.ready, espera(600)]);
  await solI.animate([{ transform: en(dx - innerWidth * .8, dy, chico, -420) }, { transform: en(dx, dy, chico, 0) }], { duration: 720 * k, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'both' }).finished;
  await espera(130 * k);
  capa.animate([{ backgroundColor: '#fff' }, { backgroundColor: '#FF6600' }], { duration: 480 * k, easing: 'ease-in', fill: 'both' });
  await solI.animate([{ transform: en(dx, dy, chico, 0) }, { transform: en(0, 0, 1, 0) }], { duration: 520 * k, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }).finished;
  html.classList.remove('con-intro'); html.classList.add('abierto');
}

/* ---------- arranque ---------- */
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); } }), { threshold: .12 });
const abierta = html.classList.contains('con-intro') ? intro().catch(() => {}).then(() => { html.classList.remove('con-intro'); html.classList.add('abierto'); }) : Promise.resolve(html.classList.add('abierto'));
olaViva($('#ola'), { quieta: quieto, cuando: abierta }).catch(e => console.warn('[corumba] ola quieta', e.message));
armarMeses();
lqipListo.then(() => { armarReserva(); armarUnidades(); armarGaleria(); $$('.rv').forEach(el => io.observe(el)); io.observe(cerca); alScroll(); });
actualizarDock();
