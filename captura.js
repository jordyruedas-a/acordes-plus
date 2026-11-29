/* Acordes+ · Guardar la canción como imagen JPG o PDF.
   No es una foto de la pantalla: se arma un documento limpio con el título, el artista, el tono y la cifra
   (con los acordes tal como se ven, incluidos los cambios hechos con Acordes+). Sin anuncios, menús ni URL. */
(function (root) {
  'use strict';

  /* ---------- Leer la canción de la página ---------- */

  const limpia = (t) => String(t || '').replace(/[​-‍﻿]/g, '').replace(/ /g, ' ');

  // Convierte la cifra (<pre>) en renglones; cada renglón es una lista de pedazos { t: texto, c: es acorde, tab: es tablatura }.
  function leerCifra(pre) {
    const renglones = [[]];
    const poner = (texto, tipo) => {
      const partes = limpia(texto).replace(/\r/g, '').split('\n');
      partes.forEach((p, i) => {
        if (i > 0) renglones.push([]);
        if (p) renglones[renglones.length - 1].push(Object.assign({ t: p }, tipo));
      });
    };
    const terminaEnSalto = () => renglones[renglones.length - 1].length > 0;
    (function recorrer(nodo, enTab) {
      for (const n of nodo.childNodes) {
        if (n.nodeType === 3) { poner(n.nodeValue, enTab ? { tab: true } : {}); continue; }
        if (n.nodeType !== 1) continue;
        const tag = n.tagName;
        if (tag === 'B' && n.hasAttribute('data-chord-name')) { poner(n.textContent, { c: true }); continue; }
        if (tag === 'BR') { renglones.push([]); continue; }
        const bloque = getComputedStyle(n).display === 'block' || tag === 'DIV';
        if (bloque && terminaEnSalto()) renglones.push([]);
        recorrer(n, enTab || n.classList.contains('tab') || n.classList.contains('tabs'));
        if (bloque && terminaEnSalto()) renglones.push([]);
      }
    })(pre, false);
    // quitar espacios al final, renglones vacíos repetidos y los del principio/final
    const out = [];
    for (const r of renglones) {
      while (r.length && !r[r.length - 1].c && !r[r.length - 1].t.trimEnd()) r.pop();
      if (r.length && !r[r.length - 1].c) r[r.length - 1].t = r[r.length - 1].t.replace(/\s+$/, '');
      const vacio = !r.length;
      if (vacio && (!out.length || !out[out.length - 1].length)) continue;
      out.push(r);
    }
    while (out.length && !out[out.length - 1].length) out.pop();
    return out;
  }

  function leerCancion(opciones) {
    const pre = document.querySelector('pre[data-chord-content], pre');
    if (!pre) return null;
    const h1 = document.querySelector('h1');
    const titulo = limpia(h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim();
    // El artista es el <h2> más cercano al título (hay otros <h2> en la página, como letreros del sitio).
    const visibles = [...document.querySelectorAll('h2')].filter((h) => !h.classList.contains('u-srOnly') && h.textContent.trim());
    let h2 = null;
    for (let a = h1 && h1.parentElement, n = 0; a && !h2 && n < 6; a = a.parentElement, n++) h2 = visibles.find((h) => a.contains(h)) || null;
    if (!h2) h2 = visibles[0];
    const artista = limpia(h2 ? h2.textContent : '').replace(/\s+/g, ' ').trim();
    return { titulo, artista, tono: (opciones && opciones.tono) || '', renglones: leerCifra(pre) };
  }

  const textoRenglon = (r) => r.map((p) => p.t).join('');
  const tieneAcordes = (r) => r.some((p) => p.c);

  // Un renglón más ancho que la hoja sigue en el renglón de abajo (los acordes no se cortan a la mitad).
  function partirRenglon(r, max) {
    if (textoRenglon(r).length <= max) return [r];
    const out = [[]]; let col = 0;
    for (const p of r) {
      let t = p.t;
      while (t.length) {
        const libre = max - col;
        if (t.length <= libre) { out[out.length - 1].push(Object.assign({}, p, { t })); col += t.length; t = ''; break; }
        if (p.c && col > 0) { out.push([]); col = 0; continue; }          // el acorde completo pasa abajo
        out[out.length - 1].push(Object.assign({}, p, { t: t.slice(0, libre) }));
        t = t.slice(libre); out.push([]); col = 0;
      }
    }
    return out.filter((x) => x.length);
  }
  // Parte un texto en líneas que quepan en "ancho" según la función "mide".
  function partirTexto(texto, ancho, mide, maxLineas) {
    const palabras = String(texto).split(/\s+/).filter(Boolean);
    const lineas = []; let actual = '';
    for (const w of palabras) {
      const prueba = actual ? actual + ' ' + w : w;
      if (mide(prueba) <= ancho || !actual) actual = prueba; else { lineas.push(actual); actual = w; }
    }
    if (actual) lineas.push(actual);
    if (lineas.length > maxLineas) { lineas.length = maxLineas; lineas[maxLineas - 1] = lineas[maxLineas - 1].replace(/.{0,2}$/, '…'); }
    // una palabra sola más ancha que la línea se corta en pedazos
    return lineas.flatMap((l) => { if (mide(l) <= ancho) return [l]; const p = []; let a = ''; for (const ch of l) { if (mide(a + ch) > ancho && a) { p.push(a); a = ''; } a += ch; } if (a) p.push(a); return p; });
  }

  function nombreArchivo(c, ext) {
    const base = [c.titulo, c.artista].filter(Boolean).join(' - ') || 'cancion';
    return base.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) + ' (acordes).' + ext;
  }

  /* ---------- Imagen JPG ---------- */

  const COLOR_ACORDE = '#e65c00', COLOR_TEXTO = '#1c1c1f', COLOR_SUAVE = '#6b6b73', COLOR_TAB = '#44444c';
  const MONO = '"Roboto Mono", "Cascadia Mono", Consolas, "Courier New", monospace';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  function dibujar(c0) {
    // renglones de más de 110 caracteres siguen abajo (si no, la imagen quedaría demasiado ancha)
    const c = Object.assign({}, c0, { renglones: c0.renglones.flatMap((r) => partirRenglon(r, 110)) });
    const fs = 15, lh = Math.round(fs * 1.55), pad = 56;
    const medir = document.createElement('canvas').getContext('2d');
    medir.font = `400 ${fs}px ${MONO}`;
    const anchoCar = medir.measureText('M'.repeat(50)).width / 50;
    const maxCar = Math.max(1, ...c.renglones.map((r) => textoRenglon(r).length));
    const ancho = Math.ceil(Math.max(560, maxCar * anchoCar + pad * 2));
    medir.font = `700 30px ${SANS}`;
    const lineasTitulo = partirTexto(c.titulo || ' ', ancho - pad * 2, (t) => medir.measureText(t).width, 4);
    medir.font = `600 18px ${SANS}`;
    const lineasArtista = c.artista ? partirTexto(c.artista, ancho - pad * 2, (t) => medir.measureText(t).width, 2) : [];
    const cab = lineasTitulo.length * 36 - 6 + 10 + lineasArtista.length * 24 + (c.tono ? 26 : 0) + 26;
    const alto = Math.ceil(pad + cab + c.renglones.length * lh + pad - lh * 0.3);
    // límite de tamaño de canvas en los navegadores (~32 000 px por lado)
    // Los navegadores no dibujan canvas de más de ~32 000 px por lado: en canciones larguísimas se reduce la escala.
    const escala = Math.min(2, 30000 / alto, 30000 / ancho);
    const cv = document.createElement('canvas');
    cv.width = Math.round(ancho * escala); cv.height = Math.round(alto * escala);
    const g = cv.getContext('2d');
    g.scale(escala, escala);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, ancho, alto);
    g.textBaseline = 'alphabetic';
    let y = pad + 30;
    g.fillStyle = COLOR_TEXTO; g.font = `700 30px ${SANS}`;
    lineasTitulo.forEach((l, i) => { if (i) y += 36; g.fillText(l, pad, y); });
    y += 10;
    g.fillStyle = COLOR_ACORDE; g.font = `600 18px ${SANS}`;
    lineasArtista.forEach((l) => { y += 22; g.fillText(l, pad, y); y += 2; });
    if (c.tono) { y += 24; g.fillStyle = COLOR_SUAVE; g.font = `400 15px ${SANS}`; g.fillText('Tono: ', pad, y);
      const w = g.measureText('Tono: ').width; g.fillStyle = COLOR_ACORDE; g.font = `700 15px ${SANS}`; g.fillText(c.tono, pad + w, y); }
    y += 26 + lh * 0.6;
    for (const r of c.renglones) {
      let col = 0;
      for (const p of r) {
        g.font = `${p.c ? 700 : 400} ${fs}px ${MONO}`;
        g.fillStyle = p.c ? COLOR_ACORDE : p.tab ? COLOR_TAB : COLOR_TEXTO;
        g.fillText(p.t, pad + col * anchoCar, y);
        col += p.t.length;
      }
      y += lh;
    }
    return cv;
  }

  function jpg(c) {
    const cv = dibujar(c);
    return new Promise((ok, mal) => cv.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo crear la imagen'))), 'image/jpeg', 0.93));
  }

  /* ---------- PDF (texto real, se puede seleccionar) ---------- */

  // Caracteres de Windows-1252 entre 0x80 y 0x9F; del 0xA0 al 0xFF coinciden con Unicode.
  const W1252 = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8A,
    '‹': 0x8B, 'Œ': 0x8C, 'Ž': 0x8E, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98,
    '™': 0x99, 'š': 0x9A, '›': 0x9B, 'œ': 0x9C, 'ž': 0x9E, 'Ÿ': 0x9F };
  const PARECIDOS = { '♯': '#', '♭': 'b', '♮': '', '→': '->', '←': '<-', '≈': '~', '−': '-', '‐': '-', '‑': '-', '\t': '    ' };
  function aWin(t) {
    let s = '';
    for (const ch of String(t)) {
      const cp = ch.codePointAt(0);
      if (PARECIDOS[ch] !== undefined) { s += aWin(PARECIDOS[ch]); continue; }
      let b = cp < 0x80 ? cp : (cp >= 0xA0 && cp <= 0xFF) ? cp : W1252[ch];
      if (b === undefined) { const sin = ch.normalize('NFD').replace(/[̀-ͯ]/g, ''); b = sin.length === 1 && sin.charCodeAt(0) < 0x80 ? sin.charCodeAt(0) : 0x3F; }
      if (b === 0x28 || b === 0x29 || b === 0x5C) s += '\\';
      s += String.fromCharCode(b);
    }
    return s;
  }
  const n2 = (x) => (Math.round(x * 100) / 100).toString();

  function pdf(c) {
    const W = 595.28, H = 841.89, M = 42, anchoUtil = W - 2 * M;
    const maxCar = Math.max(1, ...c.renglones.map((r) => textoRenglon(r).length));
    const fs = Math.max(7, Math.min(11, anchoUtil / (maxCar * 0.6)));
    const maxCols = Math.floor(anchoUtil / (fs * 0.6));
    const R = c.renglones.flatMap((r) => partirRenglon(r, maxCols));
    const lh = fs * 1.42;
    let tt = 22; while (tt > 16 && c.titulo.length * tt * 0.56 > anchoUtil) tt -= 1;   // Helvetica-Bold ≈ 0.56 em por letra
    // ancho aproximado en Helvetica-Bold: mayúsculas ~0.72 em, minúsculas ~0.58, espacios y signos ~0.33
    const medirPdf = (k) => (t) => [...t].reduce((a, ch) => a + k * (/[A-ZÁÉÍÓÚÑ0-9MW@]/.test(ch) ? 0.72 : /[a-záéíóúñü]/.test(ch) ? 0.58 : 0.33), 0);
    const lineasTitulo = partirTexto(c.titulo || ' ', anchoUtil, medirPdf(tt), 4);
    const lineasArtista = c.artista ? partirTexto(c.artista, anchoUtil, medirPdf(12.5), 2) : [];
    const paginas = [];
    let ops = [], y = 0;
    const nueva = (primera) => {
      ops = []; paginas.push(ops); y = H - M;
      if (primera) {
        lineasTitulo.forEach((l, i) => { y -= i ? tt * 1.15 : tt; ops.push(`BT /F1 ${n2(tt)} Tf 0.11 0.11 0.12 rg ${n2(M)} ${n2(y)} Td (${aWin(l)}) Tj ET`); });
        lineasArtista.forEach((l) => { y -= 17; ops.push(`BT /F1 12.5 Tf 0.9 0.36 0 rg ${n2(M)} ${n2(y)} Td (${aWin(l)}) Tj ET`); });
        if (c.tono) { y -= 18; ops.push(`BT /F2 10.5 Tf 0.42 0.42 0.45 rg ${n2(M)} ${n2(y)} Td (Tono: ) Tj /F1 10.5 Tf 0.9 0.36 0 rg (${aWin(c.tono)}) Tj ET`); }
        y -= 22;
      }
    };
    nueva(true);
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      // no dejar una línea de acordes sola al final de la página: se va con su letra a la siguiente
      const conLetra = tieneAcordes(r) && R[i + 1] && R[i + 1].length && !tieneAcordes(R[i + 1]);
      const necesita = conLetra ? 2 * lh : lh;
      if (y - necesita < M) { nueva(false); if (!r.length) continue; }   // sin renglón vacío arriba de la página
      y -= lh;
      if (!r.length) continue;
      let col = 0, partes = [];
      for (const p of r) {
        const f = p.c ? '/F4' : '/F3';
        const color = p.c ? '0.9 0.36 0' : p.tab ? '0.27 0.27 0.3' : '0.11 0.11 0.12';
        partes.push(`${f} ${n2(fs)} Tf ${color} rg 1 0 0 1 ${n2(M + col * fs * 0.6)} ${n2(y)} Tm (${aWin(p.t)}) Tj`);
        col += p.t.length;
      }
      ops.push('BT ' + partes.join(' ') + ' ET');
    }
    // Armar el archivo
    const objs = [];
    const fuentes = ['Helvetica-Bold', 'Helvetica', 'Courier', 'Courier-Bold'];
    const idFuente = (k) => 3 + k;                       // 3..6
    const primeraPag = 7;
    const kids = paginas.map((_, k) => `${primeraPag + k * 2} 0 R`).join(' ');
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = `<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`;
    fuentes.forEach((f, k) => { objs[idFuente(k)] = `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`; });
    const recursos = `<< /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >>`;
    paginas.forEach((p, k) => {
      const contenido = p.join('\n');
      objs[primeraPag + k * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(W)} ${n2(H)}] /Resources ${recursos} /Contents ${primeraPag + k * 2 + 1} 0 R >>`;
      objs[primeraPag + k * 2 + 1] = `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`;
    });
    const titulo = aWin([c.titulo, c.artista].filter(Boolean).join(' - '));
    const idInfo = objs.length;
    objs[idInfo] = `<< /Title (${titulo}) /Producer (Acordes+) >>`;
    let s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offs = [];
    for (let k = 1; k < objs.length; k++) { offs[k] = s.length; s += `${k} 0 obj\n${objs[k]}\nendobj\n`; }
    const xref = s.length;
    s += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
    for (let k = 1; k < objs.length; k++) s += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
    s += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info ${idInfo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = new Uint8Array(s.length);
    for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k) & 0xFF;
    return { blob: typeof Blob !== 'undefined' ? new Blob([bytes], { type: 'application/pdf' }) : null, bytes, paginas: paginas.length };
  }

  /* ---------- Descargar ---------- */

  function descargar(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nombre; a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function guardar(formato, opciones) {
    const c = leerCancion(opciones);
    if (!c || !c.renglones.length) throw new Error('No encontré la cifra en esta página');
    if (formato === 'pdf') {
      const r = pdf(c);
      descargar(r.blob, nombreArchivo(c, 'pdf'));
      return { archivo: nombreArchivo(c, 'pdf'), paginas: r.paginas };
    }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    descargar(await jpg(c), nombreArchivo(c, 'jpg'));
    return { archivo: nombreArchivo(c, 'jpg') };
  }

  const API = { leerCancion, leerCifra, pdf, jpg, dibujar, nombreArchivo, guardar, aWin };
  root.CCXCaptura = API;
  if (typeof window !== 'undefined') try { window.CCXCaptura = API; } catch (e) { /* sin window */ }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
