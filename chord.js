/* Lógica pura de acordes (sin DOM). Se usa en la extensión y en las pruebas de Node. */
(function (root) {
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const ACC_VAL = { bb: -2, b: -1, '': 0, '#': 1, '##': 2 };
  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const RE = /^([A-G])(##|bb|#|b)?(.*?)(?:\/([A-G])(##|bb|#|b)?)?$/;

  function parse(str) {
    const m = RE.exec(String(str).trim());
    if (!m) return null;
    return {
      letter: m[1],
      acc: m[2] || '',
      suffix: m[3] || '',
      bass: m[4] ? { letter: m[4], acc: m[5] || '' } : null,
    };
  }

  function noteStr(n) { return n.letter + n.acc; }

  function format(ch) {
    return noteStr(ch) + ch.suffix + (ch.bass ? '/' + noteStr(ch.bass) : '');
  }

  function pc(n) { return (((LETTER_PC[n.letter] + ACC_VAL[n.acc]) % 12) + 12) % 12; }

  function spell(p, pref) {
    const s = (pref === 'flat' ? FLAT : SHARP)[((p % 12) + 12) % 12];
    return { letter: s[0], acc: s.slice(1) };
  }

  // pref: 'sharp' | 'flat' | 'auto' (auto conserva el tipo de alteración de la nota)
  function prefFor(n, semis, pref) {
    if (pref === 'sharp' || pref === 'flat') return pref;
    if (n.acc.includes('#')) return 'sharp';
    if (n.acc.includes('b')) return 'flat';
    return semis < 0 ? 'flat' : 'sharp';
  }

  function shiftNote(n, semis, pref) {
    return spell(pc(n) + semis, prefFor(n, semis, pref));
  }

  function transpose(str, semis, pref = 'auto') {
    const ch = parse(str);
    if (!ch) return str;
    const p = prefFor(ch, semis, pref);
    const out = { ...shiftNote(ch, semis, p), suffix: ch.suffix, bass: null };
    if (ch.bass) out.bass = shiftNote(ch.bass, semis, p);
    return format(out);
  }

  // Sube/baja la alteración sin cambiar la letra: C -> C# -> C##, C -> Cb -> Cbb
  function bumpAcc(n, dir) {
    const order = ['bb', 'b', '', '#', '##'];
    const i = Math.max(0, Math.min(order.length - 1, order.indexOf(n.acc) + dir));
    return { letter: n.letter, acc: order[i] };
  }

  // Enarmónico: C# <-> Db, Cb <-> B, E# <-> F, Fb <-> E
  function enharmonic(n) {
    const p = pc(n);
    const li = LETTERS.indexOf(n.letter);
    const cands = [];
    for (const d of [-1, 1]) {
      const L = LETTERS[(li + d + 7) % 7];
      for (const acc of ['', '#', 'b', '##', 'bb']) {
        const c = { letter: L, acc };
        if (pc(c) === p) cands.push(c);
      }
    }
    cands.sort((a, b) => a.acc.length - b.acc.length);
    return cands[0] || n;
  }

  // Interval en semitonos de a a b (-5..+6)
  function interval(a, b) {
    const pa = parse(a), pb = parse(b);
    if (!pa || !pb) return 0;
    let d = (pc(pb) - pc(pa) + 12) % 12;
    if (d > 6) d -= 12;
    return d;
  }

  function isMinor(suffix) { return /^m(?!aj)/.test(suffix); }

  function toggleMinor(suffix) {
    if (isMinor(suffix)) return suffix.slice(1);
    if (/^(dim|aug|°|º|\+)/.test(suffix)) return 'm' + suffix.replace(/^(dim|aug|°|º|\+)/, '');
    return 'm' + suffix;
  }

  const api = { parse, format, pc, spell, transpose, bumpAcc, enharmonic, interval, isMinor, toggleMinor, shiftNote, noteStr, SHARP, FLAT, LETTERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CCXChord = api;
})(typeof self !== 'undefined' ? self : this);
