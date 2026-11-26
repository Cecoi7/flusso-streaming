// Flusso — copertine generate (SVG) per ogni contenuto.
// I titoli sono inventati, quindi non esistono poster reali (es. su TMDB): ogni copertina viene
// disegnata qui, con colori e motivo grafico scelti in base al genere. Non c'è mai un riquadro vuoto.

const ARTE = (() => {
  const cache = new Map();
  const PALETTE = { // [sfondo scuro, colore principale, accento] per genere
    1: ['#1a1024', '#b4475e', '#f2c7a5'], 2: ['#2a1a05', '#f2a541', '#fff1c1'], 3: ['#050b24', '#3a6df0', '#9ff0ff'],
    4: ['#0b0f12', '#4a6670', '#e6f1f2'], 5: ['#12283a', '#ff8a5c', '#ffe08a'], 6: ['#04222a', '#1fa3a8', '#c9fbf2'],
    7: ['#160a2a', '#8a5cf6', '#ffd6a5'], 8: ['#2b0420', '#ff4fa3', '#ffd1ec'], 9: ['#120404', '#e5322d', '#ffcf6b'],
    10: ['#0e0e0e', '#f5c518', '#ffffff'], 11: ['#0a1320', '#c98a2b', '#f6e7c8'], 12: ['#0b0420', '#c24bff', '#5ff7ff'],
  };
  const rnd = seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const escXml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

  function righe(titolo, max) {
    const out = []; let r = '';
    for (const p of titolo.toUpperCase().split(' ')) {
      if ((r + ' ' + p).trim().length > max && r) { out.push(r); r = p; } else r = (r + ' ' + p).trim();
    }
    if (r) out.push(r);
    return out;
  }

  // motivo grafico in base al genere (coordinate in un riquadro w×h)
  function motivo(g, w, h, [bg, c1, c2], R) {
    const m = [];
    const cx = w * (0.55 + R() * 0.25), cy = h * (0.28 + R() * 0.12), s = Math.min(w, h);
    switch (g) {
      case 3: // fantascienza: stelle + pianeta con anello
        for (let i = 0; i < 70; i++) m.push(`<circle cx="${R() * w}" cy="${R() * h * 0.8}" r="${R() * 1.6 + .3}" fill="#fff" opacity="${R() * .8 + .2}"/>`);
        m.push(`<circle cx="${cx}" cy="${cy}" r="${s * .2}" fill="url(#gl)"/>`);
        m.push(`<ellipse cx="${cx}" cy="${cy}" rx="${s * .33}" ry="${s * .07}" fill="none" stroke="${c2}" stroke-width="${s * .015}" opacity=".8" transform="rotate(-18 ${cx} ${cy})"/>`);
        break;
      case 4: // thriller: nebbia, luna, strisce
        m.push(`<circle cx="${cx}" cy="${cy}" r="${s * .12}" fill="${c2}" opacity=".45"/>`);
        for (let i = 0; i < 7; i++) m.push(`<rect x="-20" y="${h * (.35 + i * .07)}" width="${w + 40}" height="${h * .03}" fill="${c2}" opacity="${.05 + R() * .08}" transform="rotate(${-4 + R() * 8} ${w / 2} ${h / 2})"/>`);
        m.push(`<path d="M0 ${h * .62} L${w * .2} ${h * .5} L${w * .35} ${h * .58} L${w * .55} ${h * .44} L${w * .75} ${h * .56} L${w} ${h * .48} L${w} ${h} L0 ${h}Z" fill="${bg}" opacity=".9"/>`);
        break;
      case 5: case 7: // animazione / fantasy: colline e sole
        m.push(`<circle cx="${cx}" cy="${cy}" r="${s * .16}" fill="${c2}"/>`);
        for (let i = 0; i < 3; i++) {
          const y = h * (.5 + i * .1);
          m.push(`<path d="M0 ${y} Q${w * .3} ${y - h * .12} ${w * .6} ${y} T${w * 1.2} ${y} L${w} ${h} L0 ${h}Z" fill="${c1}" opacity="${.35 + i * .2}"/>`);
        }
        break;
      case 6: // documentario: onde
        for (let i = 0; i < 6; i++) {
          const y = h * (.42 + i * .07);
          m.push(`<path d="M0 ${y} C${w * .25} ${y - 18} ${w * .5} ${y + 18} ${w} ${y - 6}" stroke="${i % 2 ? c2 : c1}" stroke-width="${s * .012}" fill="none" opacity="${.4 + i * .1}"/>`);
        }
        m.push(`<circle cx="${cx}" cy="${cy}" r="${s * .1}" fill="${c2}" opacity=".7"/>`);
        break;
      case 8: case 11: // pop / jazz: vinile
        m.push(`<circle cx="${cx}" cy="${cy + h * .05}" r="${s * .3}" fill="#050505"/>`);
        for (let i = 1; i < 7; i++) m.push(`<circle cx="${cx}" cy="${cy + h * .05}" r="${s * .3 - i * s * .035}" fill="none" stroke="#222" stroke-width="1.5"/>`);
        m.push(`<circle cx="${cx}" cy="${cy + h * .05}" r="${s * .08}" fill="${c1}"/><circle cx="${cx}" cy="${cy + h * .05}" r="${s * .012}" fill="${bg}"/>`);
        break;
      case 9: // rock: fulmine
        m.push(`<path d="M${w * .55} ${h * .05} L${w * .35} ${h * .45} L${w * .5} ${h * .45} L${w * .38} ${h * .8} L${w * .72} ${h * .32} L${w * .56} ${h * .32} L${w * .68} ${h * .05}Z" fill="${c1}" opacity=".9"/>`);
        break;
      case 10: // hip-hop: blocchi
        for (let i = 0; i < 9; i++) m.push(`<rect x="${R() * w * .9}" y="${R() * h * .55}" width="${s * (.1 + R() * .25)}" height="${s * (.05 + R() * .12)}" fill="${i % 3 ? c1 : c2}" opacity="${.5 + R() * .5}"/>`);
        break;
      case 12: // elettronica: sole synth e griglia
        m.push(`<circle cx="${w / 2}" cy="${h * .42}" r="${s * .24}" fill="url(#gl)"/>`);
        for (let i = 0; i < 5; i++) m.push(`<rect x="0" y="${h * .36 + i * s * .035}" width="${w}" height="${s * .012 + i * 1.2}" fill="${bg}"/>`);
        for (let i = 0; i < 9; i++) m.push(`<line x1="${w / 2}" y1="${h * .55}" x2="${(i - 4) * w * .35 + w / 2}" y2="${h}" stroke="${c2}" stroke-width="1.2" opacity=".5"/>`);
        for (let i = 0; i < 6; i++) m.push(`<line x1="0" y1="${h * .55 + i * i * h * .012}" x2="${w}" y2="${h * .55 + i * i * h * .012}" stroke="${c2}" stroke-width="1.2" opacity=".5"/>`);
        break;
      case 2: // commedia: coriandoli
        for (let i = 0; i < 40; i++) m.push(`<circle cx="${R() * w}" cy="${R() * h * .75}" r="${R() * s * .03 + 2}" fill="${[c1, c2, '#ff6b6b', '#4ecdc4'][i % 4]}" opacity=".9"/>`);
        break;
      default: // drammatico: fascio di luce
        m.push(`<path d="M${w * .5} -10 L${w * .15} ${h} L${w * .85} ${h}Z" fill="${c2}" opacity=".12"/>`);
        m.push(`<circle cx="${w * .5}" cy="${h * .45}" r="${s * .17}" fill="${c1}" opacity=".55"/>`);
        m.push(`<rect x="${w * .44}" y="${h * .55}" width="${w * .12}" height="${h * .3}" rx="${w * .05}" fill="${bg}" opacity=".9"/>`);
    }
    return m.join('');
  }

  // forma: 'poster' (2:3), 'larga' (16:9), 'quadrata' (1:1), 'sfondo' (16:9 senza titolo, per banner e miniature)
  function svg(c, forma = 'larga', extra = '') {
    const key = c.id_contenuto + forma + extra;
    if (cache.has(key)) return cache.get(key);
    const senzaTesto = forma === 'sfondo';
    if (senzaTesto) forma = 'larga';
    const [w, h] = forma === 'poster' ? [400, 600] : forma === 'quadrata' ? [400, 400] : [640, 360];
    const g = (DB.classificato.find(r => r.id_contenuto === c.id_contenuto) || {}).id_genere || 1;
    const pal = PALETTE[g] || PALETTE[1];
    const R = rnd(c.id_contenuto * 97 + (extra ? extra.length * 13 : 0) + (forma === 'poster' ? 7 : 0));
    const max = forma === 'poster' ? 11 : forma === 'quadrata' ? 12 : 16;
    const linee = righe(c.titolo, max);
    const fs = forma === 'poster' ? (linee.length > 2 ? 46 : 58) : forma === 'quadrata' ? 44 : (linee.length > 1 ? 46 : 54);
    const tx = forma === 'larga' ? 32 : w / 2, anchor = forma === 'larga' ? 'start' : 'middle';
    const y0 = h - 40 - (linee.length - 1) * fs * 1.02;
    const tipo = { film: 'FILM', serie: 'SERIE', brano: 'MUSICA' }[c.tipo];
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal[1]}" stop-opacity=".55"/><stop offset=".55" stop-color="${pal[0]}"/><stop offset="1" stop-color="#000"/></linearGradient>
<radialGradient id="gl" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="${pal[2]}"/><stop offset="1" stop-color="${pal[1]}"/></radialGradient>
<linearGradient id="vel" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="${pal[0]}"/><rect width="${w}" height="${h}" fill="url(#bg)"/>
${motivo(g, w, h, pal, R)}
<rect width="${w}" height="${h}" fill="url(#vel)" opacity="${senzaTesto ? .55 : 1}"/>
${senzaTesto ? '' : `<rect x="${forma === 'larga' ? 32 : 22}" y="22" width="28" height="40" rx="3" fill="#e50914"/><text x="${forma === 'larga' ? 46 : 36}" y="53" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="#fff" text-anchor="middle">F</text>
<text x="${forma === 'larga' ? 70 : 60}" y="48" font-family="Arial" font-weight="700" font-size="15" letter-spacing="4" fill="#fff" opacity=".85">${tipo}</text>
${linee.map((l, i) => `<text x="${tx}" y="${y0 + i * fs * 1.02}" font-family="Arial Black,Impact,Arial" font-weight="900" font-size="${fs}" fill="#fff" text-anchor="${anchor}" letter-spacing="1">${escXml(l)}</text>`).join('')}`}
</svg>`;
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    cache.set(key, url);
    return url;
  }
  return { svg };
})();
