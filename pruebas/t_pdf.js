const C = require('../captura.js'); const fs = require('fs');
const r = (...p) => p.map(x => typeof x === 'string' ? { t: x } : x);
const casos = {
  raros: { titulo: 'Canción (versión) \ ¿Dónde? ¡Sí! “comillas” — ñandú 🎸', artista: 'Artista ♯ & Cía', tono: 'F#',
    renglones: [r('Texto con (paréntesis) y \barra y emoji 😀 y ♭♯ y ° y tab\tfinal'), r({ t: 'C#m7(9)', c: true }, '  ', { t: 'Bb/D', c: true }), [], r('Última línea')] },
  larga: { titulo: 'X'.repeat(140), artista: '', tono: '', renglones: [r('-'.repeat(160)), r({ t: 'Am', c: true })] },
  enorme: { titulo: 'Enorme', artista: 'A', tono: 'C', renglones: Array.from({ length: 300 }, (_, i) => i % 2 ? r('letra línea ' + i) : r({ t: 'G', c: true })) },
  vacia: { titulo: '', artista: '', tono: '', renglones: [r('solo')] },
};
for (const [k, c] of Object.entries(casos)) {
  const p = C.pdf(c); fs.writeFileSync('salida/t_' + k + '.pdf', Buffer.from(p.bytes));
  console.log(k, 'páginas', p.paginas, 'nombre:', C.nombreArchivo(c, 'pdf'));
}
