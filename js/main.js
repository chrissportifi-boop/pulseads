/* =========================================================
   PulseAds · JavaScript mínimo
   0. Animaciones  1. Menú móvil  2. Vídeos de ejemplo  3. Formulario
   ========================================================= */
(function () {
  'use strict';

  // Email al que llegan los mensajes del formulario
  var CONTACT_EMAIL = 'ceigiggm@gmail.com';
  // Formspree: pega aquí el ID de tu formulario de Formspree, p. ej. 'xyzabcde'
  // (es lo que va detrás de https://formspree.io/f/ en la web de Formspree).
  // Con el ID puesto, los mensajes llegan directamente a CONTACT_EMAIL.
  // Si lo dejas vacío (''), el formulario abre el programa de correo del visitante (mailto).
  var FORMSPREE_ID = 'xljbbava';
  // WhatsApp: pon aquí el número con prefijo y sin espacios ni +, p. ej. '34600111222'.
  // Si lo cambias, cambia también los enlaces wa.me de index.html. Si lo dejas vacío, los botones se esconden.
  var WHATSAPP_NUMERO = '34639721362';
  var WHATSAPP_TEXTO = 'Hola, me gustaría pedir una demo gratis de PulseAds para mi local.';

  /* ---------- 0. Animaciones ----------
     Va primero: si algo de más abajo fallara, el contenido nunca se queda invisible.
     Nada se mueve solo de forma continua: todo ocurre una vez al aparecer o va ligado al scroll.
     Con "reducir movimiento" no se activa nada de esto y todo se ve tal cual. */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var observeReveal = function (n) { n.classList.add('is-visible'); };
  var navAnimada = false, saltoActivo = false;

  // Parte un texto en palabras (spans) sin cambiar lo que leen los lectores de pantalla
  function splitWords(node, wrapClass) {
    if (!node || node.dataset.split) return [];
    // Solo texto y palabras en rojo (<em>); con cualquier otra etiqueta no se parte
    var words = [];
    for (var c = 0; c < node.childNodes.length; c++) {
      var hijo = node.childNodes[c];
      var enRojo = hijo.nodeName === 'EM' && !hijo.children.length;
      if (hijo.nodeType !== 3 && !enRojo) return [];
      hijo.textContent.split(/\s+/).forEach(function (t) { if (t) words.push({ t: t, em: enRojo }); });
    }
    node.textContent = '';
    var spans = [];
    words.forEach(function (pal, i) {
      var w = pal.t;
      var outer = document.createElement('span');
      outer.className = wrapClass;
      var inner = document.createElement('span');
      if (pal.em) inner.appendChild(document.createElement('em')).textContent = w;
      else inner.textContent = w;
      inner.style.setProperty('--w', i);
      outer.appendChild(inner);
      node.appendChild(outer);
      if (i < words.length - 1) node.appendChild(document.createTextNode(' '));
      spans.push(outer);
    });
    node.dataset.split = '1';
    return spans;
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('reveal-on');

    var highlight = document.querySelector('.js-highlight');
    var hlWords = [];

    // Números que cuentan hasta su valor al aparecer
    function countUp(el) {
      var end = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(end) || el.dataset.counted) return;
      el.dataset.counted = '1';
      var start = null, dur = 1200;
      function tick(t) {
        if (!start) start = t;
        var p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      }
      el.textContent = '0';
      requestAnimationFrame(tick);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var t = entry.target;
        t.classList.add('is-visible');
        t.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    var targets = '.reveal, .reveal-clip, .reveal-up';
    document.querySelectorAll(targets).forEach(function (n) { io.observe(n); });

    // Partir los textos animados cuando el navegador esté libre (no retrasa la carga)
    function setupWords() {
      // Titulares: cada palabra sube desde una máscara
      document.querySelectorAll('.display, .h2-light').forEach(function (h) {
        if (splitWords(h, 'wl').length) { h.classList.add('words-reveal'); io.observe(h); }
      });
      // Frase destacada: las palabras se van "encendiendo" al bajar
      hlWords = splitWords(highlight, 'hw');
      requestFrame();
    }
    if (window.requestIdleCallback) requestIdleCallback(setupWords, { timeout: 1500 });
    else setTimeout(setupWords, 200);
    observeReveal = function (n) { io.observe(n); };
    // Si algo recibe el foco con teclado antes de aparecer, se muestra al momento
    document.addEventListener('focusin', function (e) {
      var r = e.target.closest && e.target.closest('.reveal, .reveal-clip, .reveal-up');
      if (r) r.classList.add('is-visible');
    });

    // Efectos ligados al scroll (un único bucle con requestAnimationFrame)
    var header = document.querySelector('.site-header');
    var progress = document.querySelector('.scroll-progress');
    var parallax = Array.prototype.slice.call(document.querySelectorAll('[data-speed]'));
    var lastY = window.scrollY, ticking = false;

    function onFrame() {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      var max = document.documentElement.scrollHeight - vh;

      if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

      // Cabecera: se esconde al bajar y vuelve al subir (nunca si tiene el foco o el menú abierto)
      if (header) {
        var hide = !saltoActivo && y > lastY && y > vh * 0.6 && !header.contains(document.activeElement) && !document.querySelector('.nav-list.is-open');
        header.classList.toggle('is-hidden', hide);
      }
      lastY = y;

      // Parallax suave
      parallax.forEach(function (el) {
        var speed = parseFloat(el.getAttribute('data-speed'));
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var offset = (r.top + r.height / 2 - vh / 2) * speed;
        el.style.setProperty('--py', offset.toFixed(1) + 'px');
      });

      // Elementos que crecen hasta su tamaño al llegar al centro de la pantalla
      // (se buscan en cada fotograma porque los vídeos se añaden después)
      document.querySelectorAll('.js-scale').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.75)));
        el.style.setProperty('--sc', (0.86 + p * 0.14).toFixed(3));
      });

      // Frase destacada
      if (hlWords.length) {
        var hr = highlight.getBoundingClientRect();
        var hp = (vh * 0.85 - hr.top) / (hr.height + vh * 0.35);
        var lit = Math.round(Math.max(0, Math.min(1, hp)) * hlWords.length);
        hlWords.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      }
    }
    // Brillo de la portada que sigue al ratón (solo con ratón, nunca en táctil)
    var heroSec = document.getElementById('inicio');
    if (heroSec && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var gx = 70, gy = 40, glowTick = false;
      heroSec.addEventListener('pointermove', function (e) {
        var r = heroSec.getBoundingClientRect();
        gx = ((e.clientX - r.left) / r.width) * 100;
        gy = ((e.clientY - r.top) / r.height) * 100;
        if (!glowTick) {
          glowTick = true;
          requestAnimationFrame(function () {
            glowTick = false;
            heroSec.style.setProperty('--gx', gx.toFixed(1) + '%');
            heroSec.style.setProperty('--gy', gy.toFixed(1) + '%');
          });
        }
      });
      heroSec.addEventListener('pointerenter', function () { heroSec.classList.add('has-glow'); });
      heroSec.addEventListener('pointerleave', function () { heroSec.classList.remove('has-glow'); });
    }

    /* Transición entre apartados: una cortina cubre la pantalla, la página salta sin que se
       vea y la sección de destino aparece al levantarse. Dura algo más de un segundo. */
    var cortina = document.querySelector('.nav-cortina');
    var cortinaTexto = cortina && cortina.querySelector('.nav-cortina-texto span');
    var NOMBRES = { inicio: 'Inicio', estudio: 'El estudio', ejemplos: 'Trabajos', servicios: 'Servicios', webs: 'Webs', proceso: 'Método', precios: 'Precios', locales: 'Ideas', nosotros: 'Equipo', faq: 'Preguntas', contacto: 'Contacto' };
    var ENTRA = 500, ESPERA = 150, SALE = 640;
    navAnimada = !!cortina;

    function posicionDe(sec) {
      if (sec.id === 'inicio') return 0;
      var extra = sec.classList.contains('section-tight-top') ? 24 : 0;
      return Math.max(0, sec.getBoundingClientRect().top + window.scrollY - header.offsetHeight - extra);
    }
    function colocarEn(sec, modo) {
      window.scrollTo({ top: posicionDe(sec), behavior: modo });
      sec.setAttribute('tabindex', '-1');
      sec.focus({ preventScroll: true });       // el teclado y los lectores de pantalla siguen desde aquí
    }
    // Vuelve a ocultar lo que se ve en el destino para que aparezca cuando se levanta la cortina
    function prepararEntrada(sec) {
      var vh = window.innerHeight;
      var els = Array.prototype.filter.call(sec.querySelectorAll('.reveal, .reveal-clip, .words-reveal'), function (n) {
        var r = n.getBoundingClientRect();
        return r.top < vh && r.bottom > 0;
      });
      sec.classList.add('re-entrada');
      els.forEach(function (n) { n.classList.remove('is-visible'); });
      void sec.offsetWidth;
      sec.classList.remove('re-entrada');
      return els;
    }
    function mostrarEntrada(sec, els) {
      els.forEach(function (n, i) {
        n.style.transitionDelay = (i * 70) + 'ms';
        n.classList.add('is-visible');
        setTimeout(function () { n.style.transitionDelay = ''; }, 1800);
      });
      if (sec.id === 'inicio') {           // la portada repite la entrada del nombre
        root.classList.remove('intro');
        sec.querySelectorAll('.hero-wordmark .ch, .hero-in').forEach(function (n) {
          n.style.animation = 'none';
          void n.offsetWidth;
          n.style.animation = '';
        });
      }
    }
    function irA(sec) {
      if (saltoActivo) return;
      var menuAbierto = !!document.querySelector('.nav-list.is-open');
      var lejos = Math.abs(posicionDe(sec) - window.scrollY) > window.innerHeight * 0.9;
      history.pushState(null, '', '#' + sec.id);

      if (!lejos && !menuAbierto) {        // apartado cercano: desplazamiento suave, sin cortina
        colocarEn(sec, 'smooth');
        return;
      }
      saltoActivo = true;
      header.classList.remove('is-hidden');
      cortinaTexto.textContent = NOMBRES[sec.id] || '';
      cortina.classList.add('entra');
      setTimeout(function () {
        if (menuAbierto) setMenu(false);
        colocarEn(sec, 'instant');
        lastY = window.scrollY;
        var els = prepararEntrada(sec);
        setTimeout(function () {
          cortina.classList.remove('entra');
          cortina.classList.add('sale');
          setTimeout(function () { mostrarEntrada(sec, els); }, 170);
          setTimeout(function () {
            cortina.classList.remove('sale');
            lastY = window.scrollY;
            saltoActivo = false;
          }, SALE);
        }, ESPERA);
      }, ENTRA);
    }
    if (cortina) {
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a || e.defaultPrevented || a.classList.contains('skip-link')) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var sec = document.getElementById(a.getAttribute('href').slice(1));
        if (!sec || sec.tagName !== 'SECTION') return;
        e.preventDefault();
        irA(sec);
      });
    }

    function requestFrame() { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }
    window.addEventListener('scroll', requestFrame, { passive: true });
    window.addEventListener('resize', requestFrame);
    onFrame();
  } else {
    document.querySelectorAll('.reveal, .reveal-clip, .reveal-up').forEach(function (n) { n.classList.add('is-visible'); });
  }

  /* ---------- 0b. Botón flotante "Pide tu anuncio" (móvil) ----------
     Visible tras la portada y oculto cuando se ve el formulario o el pie. Solo entra en el
     orden de tabulación mientras está visible. */
  // Barra de contacto rápido: se esconde en la portada, en Precios y Contacto (que ya tienen
  // sus propios botones) y en el pie, para no tapar nunca otros botones.
  var quickBar = document.querySelector('.quick-bar');
  var heroEl = document.getElementById('inicio');
  if (quickBar && heroEl && 'IntersectionObserver' in window) {
    var pastHero = false, tapado = {};
    var updateBar = function () {
      var show = pastHero && !Object.keys(tapado).some(function (k) { return tapado[k]; });
      quickBar.classList.toggle('is-shown', show);
    };
    new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting; updateBar(); }).observe(heroEl);
    ['precios', 'contacto'].forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) new IntersectionObserver(function (e) { tapado[id] = e[0].isIntersecting; updateBar(); }, { rootMargin: '0px 0px -25% 0px' }).observe(sec);
    });
    var pie = document.querySelector('.site-footer');
    if (pie) new IntersectionObserver(function (e) { tapado.pie = e[0].isIntersecting; updateBar(); }).observe(pie);
    updateBar();
  }

  /* ---------- 0c. WhatsApp y servicio elegido ---------- */
  if (WHATSAPP_NUMERO) {
    document.querySelectorAll('[data-whatsapp]').forEach(function (a) {
      a.href = 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(a.getAttribute('data-whatsapp') || WHATSAPP_TEXTO);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  } else {
    document.querySelectorAll('[data-whatsapp]').forEach(function (a) { a.hidden = true; });
  }
  // Los botones de la página dejan elegida su opción en el formulario, que también se puede
  // cambiar a mano con «¿Qué necesitas?». Un pack concreto se recuerda en un aviso.
  var campoInteres = document.getElementById('interes');
  var yaElegido = false;
  function elegirInteres(valor) {
    if (!campoInteres) return;
    yaElegido = true;
    // Un pack concreto: «Pack …» (solo vídeos) o una combinación de web y vídeos («Monta tu pack»)
    var esPack = ['Demo gratis', 'Web', 'Vídeo y web'].indexOf(valor) < 0;
    var tipo = !esPack ? valor : /^Pack /.test(valor) ? 'Demo gratis' : 'Vídeo y web';
    campoInteres.value = valor === 'Local completo' ? 'Local completo (web + pack Redes)' : valor;
    document.querySelectorAll('input[name="tipo"]').forEach(function (r) { r.checked = r.value === tipo; });
    var aviso = document.getElementById('form-interes');
    if (aviso) {
      aviso.hidden = !esPack;
      aviso.textContent = esPack ? 'Has elegido: ' + campoInteres.value + '. Te responderemos con un presupuesto cerrado.' : '';
    }
    var enviar = document.querySelector('#form-contacto button[type="submit"]');
    if (enviar) enviar.textContent = valor === 'Demo gratis' ? 'Pedir mi demo gratis' : /^Pack /.test(valor) ? 'Pedir el ' + valor : esPack ? 'Pedir ' + valor.replace('Web', 'web') : valor === 'Web' ? 'Pedir mi web' : 'Pedir vídeo y web';
  }
  document.addEventListener('click', function (e) {
    var enlace = e.target.closest && e.target.closest('[data-interes]');
    if (enlace) elegirInteres(enlace.getAttribute('data-interes'));
  });
  document.querySelectorAll('input[name="tipo"]').forEach(function (r) {
    r.addEventListener('change', function () { elegirInteres(r.value); });
  });

  /* ---------- 0c2. Monta tu pack: enseña el precio de partida y lleva la elección al formulario ----------
     Los precios salen de los atributos data- del bloque #monta-tu-pack (index.html). */
  var montar = document.getElementById('monta-tu-pack');
  if (montar) {
    var euros = function (n) { return n + '\u00a0€'; };
    var precio = function (k) { return +montar.getAttribute('data-' + k); };
    var packs = {
      'Básico': { precio: precio('basico'), detalle: '1 vídeo de hasta 30 segundos, en el formato que elijas.' },
      'Redes': { precio: precio('redes'), detalle: '4 vídeos de hasta 30 segundos, en vertical y en cuadrado.' },
      'Mensual': { precio: precio('mensual'), detalle: '8 vídeos al mes, en todos los formatos y sin permanencia.' }
    };
    var poner = function (id, texto) { document.getElementById('montar-' + id).textContent = texto; };
    var elegido = function (nombre) { return montar.querySelector('input[name="' + nombre + '"]:checked').value; };
    var pintarPack = function () {
      var que = elegido('montar-que'), nombre = elegido('montar-pack'), pack = packs[nombre], web = precio('web');
      var ahorro = 0, r;
      if (que === 'web') {
        r = ['Pack Web', euros(web), '', 'Pago único, con el dominio y el alojamiento del primer año.', 'Web', 'Quiero mi web'];
      } else if (que === 'video') {
        r = ['Pack ' + nombre, euros(pack.precio), nombre === 'Mensual' ? 'al\u00a0mes' : '', pack.detalle, 'Pack ' + nombre, 'Quiero el pack ' + nombre];
      } else if (nombre === 'Redes') {
        ahorro = web + pack.precio - precio('completo');
        r = ['Local completo: web + pack Redes', euros(precio('completo')), '', 'Por separado, desde ' + euros(web + pack.precio) + '. No se acumula con la oferta de lanzamiento.', 'Local completo', 'Quiero Local completo'];
      } else if (nombre === 'Mensual') {
        r = ['Web + pack Mensual', euros(web), 'y ' + euros(pack.precio) + ' al\u00a0mes', 'La web se paga una vez; los 8 vídeos, cada mes y sin permanencia.', 'Web + pack Mensual', 'Quiero web y pack Mensual'];
      } else {
        r = ['Web + pack Básico', euros(web + pack.precio), '', 'La web, con dominio y alojamiento del primer año, y 1 vídeo.', 'Web + pack Básico', 'Quiero web y pack Básico'];
      }
      poner('nombre', r[0]); poner('precio', r[1]); poner('extra', r[2]); poner('detalle', r[3]); poner('pedir', r[5]);
      document.getElementById('montar-pedir').setAttribute('data-interes', r[4]);
      document.getElementById('montar-cuantos').hidden = que === 'web';
      var pegatina = document.getElementById('montar-ahorro');
      pegatina.hidden = !ahorro;
      pegatina.textContent = 'Ahorras ' + euros(ahorro);
    };
    montar.querySelector('.montar-opciones').hidden = false;
    montar.addEventListener('change', pintarPack);
    pintarPack();
  }
  // Al volver atrás, el navegador puede reponer los botones marcados sin avisar: se recalcula todo
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) return;
    if (montar) pintarPack();
    var tipo = document.querySelector('input[name="tipo"]:checked');
    if (tipo && !yaElegido) elegirInteres(tipo.value);
  });

  /* ---------- 0c3. Ideas por tipo de local: pestañas (flechas, Inicio y Fin con el teclado) ---------- */
  var tablist = document.querySelector('.ideas-tabs');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var activarTab = function (tab, foco) {
      tabs.forEach(function (t) {
        var si = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', String(si));
        t.tabIndex = si ? 0 : -1;
        panel.hidden = !si;
      });
      if (foco) tab.focus();
    };
    tabs.forEach(function (t, i) {
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', function () { activarTab(t); });
      t.addEventListener('keydown', function (e) {
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        activarTab(tabs[(n + tabs.length) % tabs.length], true);
      });
    });
    tablist.hidden = false;
    tablist.parentNode.classList.add('con-tabs');
    activarTab(tabs[0]);
  }

  /* ---------- 0d. Vídeo de la portada ----------
     Se carga cuando la página ya está lista. Se reproduce solo y sin sonido un máximo de 5 segundos
     (nunca si se pide reducir el movimiento o ahorrar datos); el botón lo pone entero y con sonido.
     Para no gastar datos, lo que se reproduce solo es un recorte de 5 segundos (videos/portada-…). */
  var heroMovil = document.getElementById('hero-movil');
  var heroPlay = document.getElementById('hero-play');
  if (heroMovil && heroPlay) {
    var heroTxt = heroPlay.querySelector('.hero-play-txt');
    var heroVideo = null, heroSolo = false;
    var HERO_ENTERO = 'videos/hamburgueseria-brasa21.mp4', HERO_CORTO = 'videos/portada-hamburgueseria.mp4';
    var crearHeroVideo = function (src) {
      if (heroVideo) return heroVideo;
      heroVideo = document.createElement('video');
      heroVideo.playsInline = true;
      heroVideo.setAttribute('playsinline', '');
      heroVideo.setAttribute('aria-label', 'Vídeo: anuncio de muestra de una hamburguesería');
      heroVideo.preload = 'auto';
      heroVideo.poster = 'img/portada-anuncio-560.webp';
      heroVideo.src = src;
      heroVideo.addEventListener('playing', function () { heroMovil.classList.add('con-video'); });
      heroVideo.addEventListener('timeupdate', function () {
        if (heroSolo && heroVideo.currentTime > 4.6) { heroSolo = false; heroVideo.pause(); }
      });
      var pintar = function () {
        var sonando = !heroVideo.paused && !heroSolo;
        heroPlay.classList.toggle('en-marcha', sonando);
        heroTxt.textContent = sonando ? 'Pausar' : 'Ver con sonido';
      };
      ['play', 'pause', 'ended'].forEach(function (ev) { heroVideo.addEventListener(ev, pintar); });
      heroMovil.insertBefore(heroVideo, heroPlay);
      return heroVideo;
    };
    heroPlay.hidden = false;
    heroPlay.addEventListener('click', function () {
      var v = crearHeroVideo(HERO_ENTERO);
      if (!v.paused && !heroSolo) { v.pause(); return; }
      heroSolo = false;
      if (v.getAttribute('src') !== HERO_ENTERO) {   // la primera vez, entero; el primer fotograma es negro y se salta
        v.src = HERO_ENTERO;
        v.addEventListener('loadedmetadata', function () { v.currentTime = 0.1; }, { once: true });
      } else if (v.error) v.load();
      else if (v.ended) v.currentTime = 0;
      v.muted = false;
      heroPlay.classList.add('en-marcha');
      heroTxt.textContent = 'Pausar';
      var p = v.play();
      if (p && p.catch) p.catch(function () {   // sin conexión o bloqueado: el botón vuelve a su sitio
        if (!v.paused && !v.error) return;
        v.pause();
        heroPlay.classList.remove('en-marcha');
        heroTxt.textContent = 'Ver con sonido';
      });
    });
    var ahorro = navigator.connection && navigator.connection.saveData;
    if (!reduceMotion && !ahorro) {
      var arrancar = function () {
        setTimeout(function () {
          if (heroVideo || window.scrollY > window.innerHeight) return;
          var v = crearHeroVideo(HERO_CORTO);
          v.muted = true;
          heroSolo = true;
          var p = v.play();
          if (p && p.catch) p.catch(function () { heroSolo = false; });
        }, 1600);
      };
      if (document.readyState === 'complete') arrancar(); else window.addEventListener('load', arrancar);
    }
    // Al salir de la portada se para
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { if (!e[0].isIntersecting && heroVideo) heroVideo.pause(); }).observe(heroMovil);
    }
  }

  /* ---------- 1. Menú móvil ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('menu-principal');
  var mobileQuery = window.matchMedia('(max-width: 63.99rem)');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    root.classList.toggle('menu-abierto', open);
  }

  if (toggle && menu) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // Al elegir una sección, se cierra el menú
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && mobileQuery.matches && !navAnimada) setMenu(false);
    });
    // Escape cierra el menú y devuelve el foco al botón
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    // Si el foco sale del menú (Tab), se cierra: sin trampas de teclado
    document.querySelector('.site-nav').addEventListener('focusout', function (e) {
      if (mobileQuery.matches && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
    });
    mobileQuery.addEventListener('change', function () { setMenu(false); });
  }

  /* ---------- 1b. Indicador del apartado actual en el menú ---------- */
  var enlacesMenu = {};
  document.querySelectorAll('.nav-list a[href^="#"]:not(.btn)').forEach(function (a) { enlacesMenu[a.getAttribute('href').slice(1)] = a; });
  var marcaMenu = document.createElement('span');
  marcaMenu.className = 'nav-marca';
  marcaMenu.setAttribute('aria-hidden', 'true');
  var navPrincipal = document.querySelector('.site-nav');
  if (navPrincipal) navPrincipal.appendChild(marcaMenu);
  var enlaceActivo = null;

  function colocarMarca() {
    if (!enlaceActivo || mobileQuery.matches) { marcaMenu.classList.remove('is-on'); return; }
    var n = navPrincipal.getBoundingClientRect(), r = enlaceActivo.getBoundingClientRect();
    marcaMenu.style.width = (r.width - 26) + 'px';
    marcaMenu.style.transform = 'translateX(' + (r.left - n.left + 13) + 'px)';
    marcaMenu.classList.add('is-on');
  }
  function marcarApartado(id) {
    var nuevo = enlacesMenu[id] || null;
    if (nuevo === enlaceActivo) return;
    if (enlaceActivo) enlaceActivo.removeAttribute('aria-current');
    if (nuevo) nuevo.setAttribute('aria-current', 'location');
    enlaceActivo = nuevo;
    colocarMarca();
  }
  if ('IntersectionObserver' in window) {
    var espia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) marcarApartado(e.target.id); });
    }, { rootMargin: '-45% 0px -54% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (s) { espia.observe(s); });
    window.addEventListener('resize', colocarMarca);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(colocarMarca);
  }

  /* ---------- 2. Vídeos de ejemplo (datos en data/videos.js) ---------- */
  var list = document.getElementById('lista-videos');
  var videos = window.PULSEADS_VIDEOS || [];

  // Crea un elemento con atributos y texto de forma segura (sin innerHTML con datos)
  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  function renderVideo(v, i) {
    var vertical = v.formato === 'vertical';
    var item = el('li', { 'class': 'video-card reveal' + (v.destacado ? ' is-featured' : '') });
    var media = el('div', { 'class': 'video-media js-scale' + (vertical ? ' is-vertical' : '') });

    if (v.archivo) {
      // Reproductor nativo: sin autoplay, silenciado, solo metadatos al cargar.
      // Los subtítulos están disponibles en el botón CC del reproductor.
      var video = el('video', {
        controls: '', muted: '', playsinline: '', preload: 'metadata',
        width: vertical ? '720' : '1280', height: vertical ? '1280' : '720'
      });
      video.muted = true;
      if (v.poster) video.setAttribute('poster', v.poster);
      video.appendChild(el('source', { src: v.archivo, type: 'video/mp4' }));
      if (v.subtitulos) {
        video.appendChild(el('track', { kind: 'captions', src: v.subtitulos, srclang: 'es', label: 'Español' }));
      }
      video.setAttribute('aria-label', 'Vídeo: ' + v.titulo);
      media.appendChild(video);
    } else {
      // Marcador de posición (9:16 o 16:9) claramente identificado
      var ph = el('div', { 'class': 'video-placeholder', role: 'img', 'aria-label': 'Marcador de posición: vídeo pendiente de subir' });
      ph.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
      ph.appendChild(el('p', { 'aria-hidden': 'true' }, 'Vídeo pendiente'));
      ph.appendChild(el('small', { 'aria-hidden': 'true' }, 'Marcador ' + (vertical ? '9:16' : '16:9') + ' · se sustituirá por el vídeo'));
      media.appendChild(ph);
    }

    var body = el('div', { 'class': 'video-body' });
    // Fila superior: número de pieza, año y etiqueta de muestra
    var top = el('div', { 'class': 'video-top' });
    top.appendChild(el('span', {}, (i + 1 < 10 ? '0' : '') + (i + 1) + (v.anio ? ' · ' + v.anio : '')));
    top.appendChild(el('span', { 'class': 'badge' }, 'Pieza de muestra'));
    body.appendChild(top);
    if (v.categoria) body.appendChild(el('p', { 'class': 'video-category' }, v.categoria));
    body.appendChild(el('h3', {}, v.titulo));
    if (v.resumen) body.appendChild(el('p', { 'class': 'video-resumen' }, v.resumen));

    // Descripción, ficha y transcripción quedan plegadas en «Ver detalles» para acortar la sección
    var mas = el('details', { 'class': 'video-more' });
    var masSum = el('summary', {}, 'Ver detalles');
    masSum.appendChild(el('span', { 'class': 'visually-hidden' }, ' de «' + v.titulo + '»'));
    mas.appendChild(masSum);
    var masBody = el('div', { 'class': 'video-more-body' });
    mas.appendChild(masBody);
    body.appendChild(mas);
    var cuerpo = body;
    body = masBody;
    if (v.descripcion) body.appendChild(el('p', {}, v.descripcion));

    // Ficha técnica como lista de definiciones (etiqueta → valor)
    if (v.ficha && v.ficha.length) {
      var dl = el('dl', { 'class': 'video-specs' });
      v.ficha.forEach(function (row) {
        var div = el('div');
        div.appendChild(el('dt', {}, row[0]));
        div.appendChild(el('dd', {}, row[1]));
        dl.appendChild(div);
      });
      body.appendChild(dl);
    }

    if (v.transcripcion) {
      var det = el('details', { 'class': 'transcript' });
      var sum = el('summary', {}, 'Ver transcripción');
      sum.appendChild(el('span', { 'class': 'visually-hidden' }, ' de «' + v.titulo + '»'));
      det.appendChild(sum);
      det.appendChild(el('p', { 'class': 'transcript-text' }, v.transcripcion));
      body.appendChild(det);
    }

    item.appendChild(media);
    item.appendChild(cuerpo);
    return item;
  }

  if (list) {
    videos.forEach(function (v, i) {
      var card = renderVideo(v, i);
      list.appendChild(card);
      observeReveal(card);
    });
  }

  /* ---------- 2b. Carruseles en móvil (vídeos y packs) ----------
     Se pasan con el dedo o con las flechas; en ordenador las flechas se ocultan. */
  var carrusel = window.matchMedia('(max-width: 55.99rem)');
  var suave = window.matchMedia('(prefers-reduced-motion: no-preference)');
  document.querySelectorAll('.carrusel-nav[data-para]').forEach(function (nav) {
    var lista = document.getElementById(nav.getAttribute('data-para'));
    var tarjetas = lista ? lista.children : [];
    if (tarjetas.length < 2) return;
    var ahora = nav.querySelector('.carrusel-now');
    var botones = nav.querySelectorAll('.carrusel-btn');
    var actual = 0;
    nav.querySelector('.carrusel-total').textContent = tarjetas.length;
    var indice = function () {
      var paso = tarjetas[1].offsetLeft - tarjetas[0].offsetLeft;
      return paso ? Math.max(0, Math.min(tarjetas.length - 1, Math.round(lista.scrollLeft / paso))) : 0;
    };
    var pintar = function () {
      var i = indice();
      if (i !== actual) {
        // El vídeo que sale de la pantalla se pausa
        var v = tarjetas[actual].querySelector('video');
        if (v && !v.paused) v.pause();
        actual = i;
      }
      ahora.textContent = i + 1;
      botones[0].disabled = i === 0;
      botones[1].disabled = i === tarjetas.length - 1;
    };
    botones.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Math.max(0, Math.min(tarjetas.length - 1, indice() + Number(b.getAttribute('data-dir'))));
        lista.scrollTo({ left: tarjetas[i].offsetLeft - tarjetas[0].offsetLeft, behavior: suave.matches ? 'smooth' : 'auto' });
      });
    });
    var esperando = false;
    lista.addEventListener('scroll', function () {
      if (esperando) return;
      esperando = true;
      requestAnimationFrame(function () { esperando = false; pintar(); });
    }, { passive: true });
    var modo = function () { nav.hidden = !carrusel.matches; pintar(); };
    if (carrusel.addEventListener) carrusel.addEventListener('change', modo);
    modo();
  });

  /* ---------- 3. Formulario de contacto con validación accesible ---------- */
  var form = document.getElementById('form-contacto');

  if (form) {
    var summary = document.getElementById('resumen-errores');
    var status = document.getElementById('estado-formulario');
    var submitted = false;

    // Reglas y mensajes de error claros para cada campo
    var rules = {
      nombre: function (v) { return v ? '' : 'Escribe tu nombre.'; },
      local: function (v) { return v ? '' : 'Escribe el nombre de tu local.'; },
      email: function (v, input) {
        if (!v) return 'Escribe tu email.';
        if (input.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
          return 'El email no parece correcto. Revisa que tenga @ y un dominio, como nombre@milocal.es.';
        }
        return '';
      },
      mensaje: function (v) {
        if (!v) return 'Cuéntanos tu idea en un par de frases.';
        if (v.length < 10) return 'Escribe un poco más (al menos 10 caracteres) para que podamos ayudarte.';
        return '';
      },
      privacidad: function (v, input) {
        return input.checked ? '' : 'Debes aceptar la política de privacidad para enviar la solicitud.';
      }
    };

    function checkField(name) {
      var input = form.elements[name];
      var msg = rules[name](input.value.trim(), input);
      var error = document.getElementById(name + '-error');
      if (msg) {
        input.setAttribute('aria-invalid', 'true');
        error.textContent = 'Error: ' + msg;
        error.hidden = false;
      } else {
        input.removeAttribute('aria-invalid');
        error.textContent = '';
        error.hidden = true;
      }
      return msg;
    }

    // Tras el primer intento, cada campo se revalida al salir de él
    Object.keys(rules).forEach(function (name) {
      form.elements[name].addEventListener('blur', function () { if (submitted) checkField(name); });
    });

    // Estado del envío a Formspree
    var sending = false;
    var button = form.querySelector('button[type="submit"]');
    var buttonText = button.textContent;
    // El mensaje de estado puede recibir el foco (sin entrar en el orden de tabulación)
    status.setAttribute('tabindex', '-1');

    form.addEventListener('submit', function (e) {
      // Mientras se envía, un segundo clic no hace nada (evita envíos dobles)
      if (sending) { e.preventDefault(); return; }
      submitted = true;
      status.textContent = '';
      status.classList.remove('is-success');

      var errors = [];
      Object.keys(rules).forEach(function (name) {
        var msg = checkField(name);
        if (msg) errors.push({ name: name, msg: msg });
      });

      if (errors.length) {
        e.preventDefault();
        // Resumen de errores con enlaces a cada campo; recibe el foco y se anuncia
        var ul = summary.querySelector('ul');
        ul.textContent = '';
        errors.forEach(function (err) {
          var li = el('li');
          var a = el('a', { href: '#' + err.name }, err.msg);
          a.addEventListener('click', function (ev) { ev.preventDefault(); form.elements[err.name].focus(); });
          li.appendChild(a);
          ul.appendChild(li);
        });
        summary.querySelector('h3').textContent = errors.length === 1
          ? 'Hay 1 campo por revisar'
          : 'Hay ' + errors.length + ' campos por revisar';
        summary.hidden = false;
        summary.focus();
        return;
      }

      summary.hidden = true;
      e.preventDefault();

      var data = getData();
      if (FORMSPREE_ID && window.fetch && window.FormData) {
        sendToFormspree(data);
      } else {
        openMailto(data);
      }
    });

    // Valores limpios de los cuatro campos
    function getData() {
      return {
        nombre: form.elements.nombre.value.trim(),
        local: form.elements.local.value.trim(),
        email: form.elements.email.value.trim(),
        mensaje: form.elements.mensaje.value.trim(),
        interes: form.elements.interes.value
      };
    }

    // Enlace mailto con el mensaje ya escrito (respaldo y alternativa si falla el envío)
    function mailtoHref(data) {
      var subject = data.interes + ' para ' + data.local;
      var bodyText = 'Me interesa: ' + data.interes + '\nNombre: ' + data.nombre + '\nLocal: ' + data.local + '\nEmail: ' + data.email + '\n\n' + data.mensaje;
      return 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
    }

    // Sin Formspree: abre el programa de correo del visitante
    function openMailto(data) {
      window.location.href = mailtoHref(data);
      status.textContent = '¡Gracias, ' + data.nombre + '! Se abrirá tu programa de correo con el mensaje preparado. Si no se abre, escríbenos a ' + CONTACT_EMAIL + '.';
      status.classList.add('is-success');
    }

    // Botón ocupado: aria-disabled en lugar de disabled para que el foco no se pierda
    function setSending(on) {
      if (on) buttonText = button.textContent;
      sending = on;
      button.textContent = on ? 'Enviando…' : buttonText;
      if (on) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }

    // Con Formspree: envío en segundo plano (fetch), sin salir de la página
    function sendToFormspree(data) {
      var body = new FormData();
      body.append('nombre', data.nombre);
      body.append('local', data.local);
      body.append('email', data.email); // Formspree lo usa como "Responder a"
      body.append('mensaje', data.mensaje);
      body.append('interes', data.interes);
      body.append('privacidad', 'Aceptada');
      body.append('subject', 'PulseAds · ' + data.interes + ': ' + data.local); // asunto del correo
      body.append('_gotcha', form.elements._gotcha ? form.elements._gotcha.value : ''); // trampa antispam

      setSending(true);
      status.textContent = 'Enviando tu mensaje…';

      // Si la conexión se queda colgada, se corta a los 20 segundos
      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

      fetch('https://formspree.io/f/' + encodeURIComponent(FORMSPREE_ID), {
        method: 'POST',
        body: body,
        headers: { 'Accept': 'application/json' },
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        if (response.ok) return null;
        // Formspree explica el fallo como { errors: [{ message: '…' }] }
        return response.json().then(function (json) {
          return (json && json.errors && json.errors.length)
            ? json.errors.map(function (er) { return er.message; }).join(' ')
            : 'Error ' + response.status;
        }, function () { return 'Error ' + response.status; });
      }).then(function (problem) {
        clearTimeout(timer);
        setSending(false);
        if (problem) {
          showFailure(data, problem);
        } else {
          showSuccess(data);
        }
      }, function (err) {
        clearTimeout(timer);
        setSending(false);
        showFailure(data, err && err.message ? err.message : 'Fallo de red');
      });
    }

    function showSuccess(data) {
      status.textContent = '¡Gracias, ' + data.nombre + '! Hemos recibido tu mensaje y te responderemos lo antes posible en ' + data.email + '.';
      status.classList.add('is-success');
      form.reset();
      elegirInteres('Demo gratis'); // el botón y el aviso vuelven a su estado inicial
      submitted = false; // el formulario vacío no debe marcar errores al salir de los campos
      status.focus(); // el foco va a la confirmación, justo debajo del botón
    }

    function showFailure(data, detail) {
      // El detalle técnico solo va a la consola (para quien mantiene la web)
      if (window.console) console.warn('Formspree:', detail);
      status.classList.remove('is-success');
      status.textContent = '';
      // Reutiliza el estilo de error de los campos (color + icono, no solo color)
      var box = el('span', { 'class': 'field-error' });
      var msg = el('span');
      msg.appendChild(document.createTextNode('No hemos podido enviar tu mensaje. Inténtalo de nuevo en unos minutos o escríbenos directamente a '));
      msg.appendChild(el('a', { href: mailtoHref(data) }, CONTACT_EMAIL));
      msg.appendChild(document.createTextNode(' (se abrirá tu correo con el mensaje ya escrito).'));
      box.appendChild(msg);
      status.appendChild(box);
      button.focus(); // el foco vuelve al botón para reintentar; el enlace es lo siguiente con Tab
    }
  }

})();
