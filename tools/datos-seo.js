// Datos estructurados (JSON-LD) de index.html: los saca de la propia página para que nunca se contradigan.
// Uso: npm run seo (los vuelve a escribir). «npm run verificar» avisa si se han quedado antiguos.
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), WEB = 'https://chrissportifi-boop.github.io/pulseads/';
const limpio = (h) => h.replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// Fecha en la que se publicó cada vídeo y su duración
const VIDEOS = {
  'hamburgueseria-brasa21': ['2026-11-21', 14],
  'barberia-reyes': ['2026-12-12', 13],
  'cafeteria-cafe-alba': ['2026-11-21', 13],
  'barberia-navaja': ['2026-11-21', 13],
  'gimnasio-hierro': ['2026-11-21', 14],
};

function construir(html) {
  const m = {}; html.match(/id="monta-tu-pack"([^>]*)>/)[1].replace(/data-(\w+)="(\d+)"/g, (_, k, v) => { m[k] = +v; });
  const oferta = (name, precio, description, mes) => ({ '@type': 'Offer', name, description, url: WEB + '#precios',
    priceSpecification: { '@type': mes ? 'UnitPriceSpecification' : 'PriceSpecification', minPrice: precio, priceCurrency: 'EUR', valueAddedTaxIncluded: false, ...(mes ? { unitCode: 'MON' } : {}) } });
  const madrid = { '@type': 'City', name: 'Madrid', containedInPlace: { '@type': 'Country', name: 'España' } };
  const preguntas = [...html.matchAll(/<summary><span class="faq-num"[^>]*>\d+<\/span>([\s\S]*?)<\/summary>\s*<div class="faq-body">([\s\S]*?)<\/div>/g)]
    .map(([, p, r]) => ({ '@type': 'Question', name: limpio(p), acceptedAnswer: { '@type': 'Answer', text: limpio(r) } }));
  const win = {}; new Function('window', fs.readFileSync(path.join(RAIZ, 'data/videos.js'), 'utf8'))(win);
  const videos = win.PULSEADS_VIDEOS.filter((v) => v.archivo).map((v) => {
    const [fecha, seg] = VIDEOS[path.basename(v.archivo, '.mp4')] || [];
    return { '@type': 'VideoObject', name: v.titulo + ' (anuncio de muestra)', description: v.descripcion, thumbnailUrl: WEB + v.poster, contentUrl: WEB + v.archivo, uploadDate: fecha, duration: 'PT' + seg + 'S', inLanguage: 'es' };
  });
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': WEB + '#organizacion', name: 'PulseAds', url: WEB, logo: WEB + 'img/icon-512.png', image: WEB + 'img/og-image.png',
      description: 'Estudio de Madrid que crea vídeos publicitarios con inteligencia artificial y webs para bares, tiendas, peluquerías, gimnasios y otros locales.',
      areaServed: madrid, email: 'ceigiggm@gmail.com', founder: [{ '@type': 'Person', name: 'Christian Gómez Moreno' }, { '@type': 'Person', name: 'César Iglesias' }] },
    { '@type': 'WebSite', '@id': WEB + '#web', url: WEB, name: 'PulseAds', inLanguage: 'es', publisher: { '@id': WEB + '#organizacion' } },
    { '@type': 'Service', name: 'Vídeos publicitarios con IA para locales', serviceType: 'Producción de vídeos publicitarios', provider: { '@id': WEB + '#organizacion' }, areaServed: madrid,
      offers: [oferta('Pack Básico', m.basico, '1 vídeo de hasta 30 segundos'), oferta('Pack Redes', m.redes, '4 vídeos de hasta 30 segundos'), oferta('Pack Mensual', m.mensual, '8 vídeos al mes de hasta 30 segundos', true)] },
    { '@type': 'Service', name: 'Webs para locales', serviceType: 'Diseño web', provider: { '@id': WEB + '#organizacion' }, areaServed: madrid,
      offers: [oferta('Pack Web', m.web, 'Una página, con dominio y alojamiento del primer año'), oferta('Local completo', m.completo, 'Pack Web y pack Redes juntos')] },
    { '@type': 'FAQPage', '@id': WEB + '#faq', inLanguage: 'es', mainEntity: preguntas },
    ...videos,
  ] };
}
const BLOQUE = /(<script type="application\/ld\+json">\r?\n)([\s\S]*?)(\r?\n  <\/script>)/;
const alDia = (html) => { const b = html.match(BLOQUE); return !!b && JSON.stringify(JSON.parse(b[2])) === JSON.stringify(construir(html)); };
module.exports = { alDia };

if (require.main === module) {
  const f = path.join(RAIZ, 'index.html'), html = fs.readFileSync(f, 'utf8');
  const g = construir(html), cuerpo = '  {"@context": "https://schema.org", "@graph": [\n' + g['@graph'].map((n) => '    ' + JSON.stringify(n).replace(/</g, '\\u003c')).join(',\n') + '\n  ]}';
  fs.writeFileSync(f, html.replace(BLOQUE, (_, a, b, c) => a + (html.includes('\r\n') ? cuerpo.replace(/\n/g, '\r\n') : cuerpo) + c));
  console.log('Datos estructurados al día:', g['@graph'].length, 'bloques');
}
