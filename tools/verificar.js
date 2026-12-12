// Comprueba toda la web y da un resumen corto.
// Uso: npm run verificar  ·  con Lighthouse: npm run completo
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { spawnSync, spawn } = require('child_process');
const { RAIZ, servidor, navegador, espera, rutaChrome } = require('./lib.js');
const version = require('./version.js');
const axeFuente = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const fallos = [];
function res(nombre, ok, detalle) {
  console.log(`${ok ? 'OK ' : 'MAL'} ${nombre}${detalle ? ' · ' + detalle : ''}`);
  if (!ok) fallos.push(nombre);
}
const nodo = (args) => spawnSync(process.execPath, args, { cwd: __dirname, encoding: 'utf8', maxBuffer: 5e7 });

async function pagina(b, { w = 1440, h = 900, tema = 'light', mov = 'reduce', intro = false } = {}) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: tema }, { name: 'prefers-reduced-motion', value: mov }]);
  if (!intro) await p.evaluateOnNewDocument(() => { try { sessionStorage.setItem('pa-intro', '1'); } catch (e) { /* sin almacenamiento */ } });
  return p;
}

(async () => {
  // 1. Archivos
  const js = [];
  for (const f of ['js/main.js', 'data/videos.js']) {
    try { new vm.Script(fs.readFileSync(path.join(RAIZ, f), 'utf8')); } catch (e) { js.push(f + ': ' + e.message); }
  }
  res('Sintaxis JavaScript', !js.length, js.join(' | '));

  const bin = path.join(path.dirname(require.resolve('html-validate/package.json')), 'bin', 'html-validate.mjs');
  const hv = nodo([bin, '--config', '.htmlvalidate.json', ...version.PAGINAS.map((f) => '../' + f)]);
  res('HTML válido', hv.status === 0, hv.status === 0 ? '' : (hv.stdout + hv.stderr).trim().split('\n').slice(0, 8).join(' / '));

  const v = version.calcular(), vs = version.actual();
  const alDia = vs.length === 12 && vs.every((x) => x === v);
  res('Versión ?v= al día', alDia, alDia ? '' : 'ejecuta: npm run version');

  const seo = require('./datos-seo.js').alDia(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'));
  res('Datos para Google al día', seo, seo ? '' : 'ejecuta: npm run seo');

  const srv = await servidor(), b = await navegador(), errores = [];
  const vigilar = (p) => {
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(srv.url)) errores.push(r.status() + ' ' + r.url().replace(srv.url, '')); });
  };

  // 2. Tamaños y accesibilidad
  const desb = [], viol = [];
  for (const w of [320, 390, 768, 1024, 1440, 1920]) {
    for (const tema of ['light', 'dark']) {
      const p = await pagina(b, { w, tema });
      vigilar(p);
      await p.goto(srv.url, { waitUntil: 'networkidle0' });
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) desb.push(`${w}px +${o}`);
      if (w === 390 || w === 1440) {
        await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await p.evaluate(axeFuente);
        const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
        r.violations.forEach((x) => viol.push(`${w}/${tema} ${x.id}: ${x.nodes[0].target}`));
      }
      await p.close();
    }
  }
  res('Sin scroll horizontal (320-1920 px)', !desb.length, desb.join(', '));
  res('Accesibilidad axe (claro y oscuro)', !viol.length, viol.slice(0, 6).join(' | '));

  // Páginas legales
  const legal = [];
  for (const f of version.PAGINAS.slice(1)) {
    for (const tema of ['light', 'dark']) {
      const q = await pagina(b, { w: 390, tema });
      vigilar(q);
      await q.goto(srv.url + f, { waitUntil: 'networkidle0' });
      await q.evaluate(axeFuente);
      const r = await q.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
      r.violations.forEach((x) => legal.push(`${f}/${tema} ${x.id}`));
      const o = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) legal.push(`${f} desborda ${o}px`);
      await q.close();
    }
  }
  // Webs de muestra
  const muestras = [];
  for (const f of fs.readdirSync(path.join(RAIZ, 'muestras'))) {
    for (const w of [320, 390, 1280]) {
      const q = await pagina(b, { w });
      vigilar(q);
      await q.goto(`${srv.url}muestras/${f}/index.html`, { waitUntil: 'networkidle0' });
      await q.evaluate(axeFuente);
      const r = await q.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
      r.violations.forEach((x) => muestras.push(`${f}/${w} ${x.id}`));
      const o = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) muestras.push(`${f} desborda ${o}px a ${w}`);
      await q.close();
    }
  }
  res('Webs de muestra accesibles', !muestras.length, muestras.slice(0, 6).join(' | '));
  res('Páginas legales accesibles', !legal.length, legal.slice(0, 6).join(' | '));

  // 3. Animaciones
  let p = await pagina(b, { w: 1280, h: 800, mov: 'no-preference' });
  vigilar(p);
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await espera(1800);
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= alto; y += 350) { await p.evaluate((n) => window.scrollTo(0, n), y); await espera(70); }
  await espera(1600);
  const ocultos = await p.evaluate(() => [...document.querySelectorAll('.reveal, .reveal-clip, .reveal-up')].filter((n) => !n.classList.contains('is-visible')).length);
  res('Todo aparece al bajar', ocultos === 0, ocultos ? ocultos + ' bloques sin aparecer' : '');
  await p.close();

  // Transición del menú
  p = await pagina(b, { w: 1280, h: 800, mov: 'no-preference' });
  vigilar(p);
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await espera(1800);
  await p.click('.nav-list a[href="#precios"]');
  await espera(300);
  const durante = await p.evaluate(() => getComputedStyle(document.querySelector('.nav-cortina')).visibility);
  await espera(2300);
  const llegada = await p.evaluate(() => {
    const s = document.getElementById('precios'), c = document.querySelector('.nav-cortina');
    return { top: Math.round(s.getBoundingClientRect().top), hash: location.hash, foco: document.activeElement.id, cortina: getComputedStyle(c).visibility,
      cabecera: !document.querySelector('.site-header').classList.contains('is-hidden'), actual: (document.querySelector('.nav-list [aria-current]') || {}).textContent,
      ocultos: [...s.querySelectorAll('.reveal, .words-reveal')].filter((n) => n.getBoundingClientRect().top < innerHeight && !n.classList.contains('is-visible')).length };
  });
  const navOk = durante === 'visible' && Math.abs(llegada.top - 64) < 12 && llegada.hash === '#precios' && llegada.foco === 'precios' && llegada.cortina === 'hidden' && llegada.cabecera && llegada.actual === 'Precios' && !llegada.ocultos;
  res('Transición del menú', navOk, navOk ? '' : JSON.stringify({ durante, ...llegada }));
  await p.close();

  p = await pagina(b, { w: 390, h: 844, mov: 'no-preference' });
  vigilar(p);
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await espera(1500);
  await p.click('.nav-toggle');
  await espera(300);
  const anchoMenu = await p.evaluate(() => Math.round(document.getElementById('menu-principal').getBoundingClientRect().width));
  res('Menú móvil a todo el ancho', anchoMenu === 390, anchoMenu + ' px');
  await p.click('.nav-list a[href="#faq"]');
  await espera(2400);
  const movil = await p.evaluate(() => ({ abierto: !!document.querySelector('.nav-list.is-open'), bloqueo: document.documentElement.classList.contains('menu-abierto'), top: Math.round(document.getElementById('faq').getBoundingClientRect().top) }));
  res('Transición del menú en móvil', !movil.abierto && !movil.bloqueo && Math.abs(movil.top - 64) < 12, JSON.stringify(movil));
  await p.close();

  p = await pagina(b, { w: 1280, h: 800 });
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await p.click('.nav-list a[href="#precios"]');
  await espera(350);
  const reducido = await p.evaluate(() => ({ cortina: getComputedStyle(document.querySelector('.nav-cortina')).visibility, llego: document.getElementById('precios').getBoundingClientRect().top < 120 }));
  res('Sin cortina con «reducir movimiento»', reducido.cortina === 'hidden' && reducido.llego, JSON.stringify(reducido));
  await p.close();

  p = await pagina(b, { intro: true });
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await espera(300);
  const activas = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  const conIntro = await p.evaluate(() => document.documentElement.classList.contains('intro'));
  res('«Reducir movimiento» respetado', activas === 0 && !conIntro, activas ? activas + ' animaciones activas' : '');
  await p.close();

  // 4. Si el JavaScript principal no carga
  p = await pagina(b, { w: 390, mov: 'no-preference' });
  await p.setRequestInterception(true);
  p.on('request', (r) => (r.url().includes('/js/main.js') ? r.abort() : r.continue()));
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  await espera(1800);
  const sinJs = await p.evaluate(() => ({
    menu: getComputedStyle(document.querySelector('.nav-list')).display !== 'none',
    ocultos: [...document.querySelectorAll('.reveal, .reveal-clip, .reveal-up')].filter((n) => getComputedStyle(n).opacity === '0').length,
  }));
  res('Funciona si falla el JavaScript', sinJs.menu && sinJs.ocultos === 0, sinJs.menu && !sinJs.ocultos ? '' : JSON.stringify(sinJs));
  await p.close();

  // 5. Teclado y formulario (no se envía nada)
  p = await pagina(b, { w: 1280, h: 800 });
  vigilar(p);
  await p.goto(srv.url, { waitUntil: 'networkidle0' });
  const sinFoco = [];
  let pasos = 0;
  for (; pasos < 140; pasos++) {
    await p.keyboard.press('Tab');
    const f = await p.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      return { t: e.tagName + ' ' + (e.id || e.textContent.trim().slice(0, 24)), ok: getComputedStyle(e).outlineStyle !== 'none' || !!e.closest('.video-media') };
    });
    if (!f) break;
    if (!f.ok) sinFoco.push(f.t);
  }
  res('Teclado con foco visible', !sinFoco.length, `${pasos} paradas${sinFoco.length ? ' · sin foco: ' + sinFoco.slice(0, 5).join(', ') : ''}`);
  await p.$eval('#form-contacto button[type=submit]', (e) => e.click());
  await espera(200);
  const form = await p.evaluate(() => ({ foco: document.activeElement.id, inv: document.querySelectorAll('#form-contacto [aria-invalid=true]').length }));
  res('Formulario avisa de los errores', form.foco === 'resumen-errores' && form.inv === 5, form.inv === 5 ? '' : JSON.stringify(form));
  await p.close();

  res('Sin errores de consola ni archivos rotos', !errores.length, [...new Set(errores)].slice(0, 5).join(' | '));
  await b.close();

  // 5b. «Monta tu pack» lleva la elección al formulario, pestañas de Ideas y precios iguales en todas partes
  {
    const b2 = await navegador(), q = await pagina(b2, { w: 1280, h: 800 });
    await q.goto(srv.url, { waitUntil: 'networkidle0' });
    const pack = await q.evaluate(() => {
      const fallos = [], $ = (s) => document.querySelector(s), tx = (s) => $(s).textContent.replace(/\s+/g, ' ').trim();
      const casos = [['video', 'Básico', '49 €', 'Pack Básico', 'Demo gratis'], ['video', 'Redes', '149 €', 'Pack Redes', 'Demo gratis'], ['video', 'Mensual', '249 € al mes', 'Pack Mensual', 'Demo gratis'], ['web', 'Redes', '149 €', 'Web', 'Web'],
        ['ambos', 'Básico', '198 €', 'Web + pack Básico', 'Vídeo y web'], ['ambos', 'Mensual', '149 € y 249 € al mes', 'Web + pack Mensual', 'Vídeo y web'], ['ambos', 'Redes', '269 €', 'Local completo (web + pack Redes)', 'Vídeo y web']];
      casos.forEach(([que, n, precio, interes, tipo]) => {
        $('input[name="montar-pack"][value="' + n + '"]').click(); $('input[name="montar-que"][value="' + que + '"]').click();
        $('#montar-pedir').click();
        const r = [tx('#montar-precio') + (tx('#montar-extra') ? ' ' + tx('#montar-extra') : ''), $('#interes').value, $('input[name="tipo"]:checked').value];
        if (r[0] !== precio || r[1] !== interes || r[2] !== tipo) fallos.push(que + '/' + n + ': ' + r.join(' · '));
      });
      const m = $('#monta-tu-pack').dataset, html = document.body.textContent.replace(/\s+/g, ' ');
      const tarjetas = [...document.querySelectorAll('#lista-packs .plan-precio, .web-pack .plan-precio')].map((n) => n.textContent.replace(/\D/g, '')).sort().join();
      if (tarjetas !== [m.basico, m.redes, m.mensual, m.web].sort().join()) fallos.push('tarjetas ' + tarjetas);
      ['Básico desde ' + m.basico, 'Redes desde ' + m.redes, 'Mensual desde ' + m.mensual, 'desde ' + m.completo + ' €, en lugar de ' + (+m.web + +m.redes)].forEach((s) => { if (!html.includes(s)) fallos.push('falta en preguntas: ' + s); });
      return { fallos, m: { ...m } };
    });
    const cond = fs.readFileSync(path.join(RAIZ, 'condiciones.html'), 'utf8');
    [['Básico', 'basico'], ['Redes', 'redes'], ['Mensual', 'mensual'], ['Web', 'web'], ['Local completo', 'completo']].forEach(([n, k]) => { if (!new RegExp('<td>' + n + '</td>.*Desde ' + pack.m[k] + ' €').test(cond)) pack.fallos.push('condiciones: ' + n); });
    res('Monta tu pack y precios iguales', !pack.fallos.length, pack.fallos.join(' | '));
    await q.focus('#tab-bar');
    const pest = [];
    for (const t of ['ArrowRight', 'End', 'ArrowRight', 'ArrowLeft', 'Home']) { await q.keyboard.press(t); pest.push(await q.evaluate(() => document.activeElement.id.slice(4) + ':' + [...document.querySelectorAll('.ideas-panel:not([hidden])')].map((n) => n.id.slice(6)).join())); }
    res('Pestañas de Ideas con teclado', pest.join(' ') === 'peluqueria:peluqueria tienda:tienda bar:bar tienda:tienda bar:bar', pest.join(' '));
    const ojo = await q.evaluate(() => ({ wa: [...document.querySelectorAll('[data-whatsapp]')].filter((a) => !/^https:\/\/wa\.me\/\d{11}\?text=/.test(a.href) || a.hidden).length, trampa: document.querySelector('[name="_gotcha"]').getClientRects().length }));
    res('WhatsApp visible y trampa antispam oculta', !ojo.wa && !ojo.trampa, JSON.stringify(ojo));
    await b2.close();
  }

  // 6. Lighthouse (solo con --completo)
  if (process.argv.includes('--completo')) {
    for (const modo of ['movil', 'escritorio']) {
      const sal = path.join(os.tmpdir(), `pulseads-lh-${modo}.json`);
      const cli = path.join(path.dirname(require.resolve('lighthouse/package.json')), 'cli', 'index.js');
      // Debe ser asíncrono: el servidor local vive en este mismo proceso
      await new Promise((fin) => {
        spawn(process.execPath, [cli, srv.url, "--quiet", "--chrome-flags=--headless=new", "--output=json", `--output-path=${sal}`,
          "--only-categories=performance,accessibility,best-practices,seo"].concat(modo === "escritorio" ? ["--preset=desktop"] : []),
        { cwd: __dirname, stdio: "ignore", env: { ...process.env, CHROME_PATH: rutaChrome() } }).on("close", fin);
      });
      const r = JSON.parse(fs.readFileSync(sal, 'utf8'));
      const n = Object.values(r.categories).map((c) => Math.round(c.score * 100));
      res(`Lighthouse ${modo} (rendimiento/accesibilidad/prácticas/SEO)`, n.every((x) => x >= 95), `${n.join(' / ')} · LCP ${r.audits['largest-contentful-paint'].displayValue}`);
    }
  }

  srv.cerrar();
  console.log(fallos.length ? `\nHAY ${fallos.length} PROBLEMA(S): ${fallos.join(', ')}` : '\nTODO CORRECTO');
  process.exit(fallos.length ? 1 : 0);
})().catch((e) => { console.error('Error en las pruebas:', e.message); process.exit(2); });
