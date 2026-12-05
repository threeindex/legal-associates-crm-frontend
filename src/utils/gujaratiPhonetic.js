/**
 * Roman-to-Gujarati phonetic typing, longest match first.
 * A consonant keeps its inherent vowel until another vowel is typed.
 * A consonant typed straight after another inserts a halant.
 * Digits and unknown letters are left as typed.
 */

const HALANT = '\u0ACD';

const CONSONANTS = [
  ['ksh', '\u0A95\u0ACD\u0AB7'],
  ['chh', '\u0A9B'],
  ['kh', '\u0A96'],
  ['gh', '\u0A98'],
  ['ng', '\u0A99'],
  ['ny', '\u0A9E'],
  ['jh', '\u0A9D'],
  ['ph', '\u0AAB'],
  ['bh', '\u0AAD'],
  ['th', '\u0AA5'],
  ['dh', '\u0AA7'],
  ['sh', '\u0AB6'],
  ['gn', '\u0A9C\u0ACD\u0A9E'],
  ['Th', '\u0AA0'],
  ['Dh', '\u0AA2'],
  ['Sh', '\u0AB7'],
  ['ch', '\u0A9A'],
  ['k', '\u0A95'],
  ['g', '\u0A97'],
  ['j', '\u0A9C'],
  ['T', '\u0A9F'],
  ['D', '\u0AA1'],
  ['N', '\u0AA3'],
  ['t', '\u0AA4'],
  ['d', '\u0AA6'],
  ['n', '\u0AA8'],
  ['p', '\u0AAA'],
  ['f', '\u0AAB'],
  ['b', '\u0AAC'],
  ['m', '\u0AAE'],
  ['y', '\u0AAF'],
  ['r', '\u0AB0'],
  ['l', '\u0AB2'],
  ['v', '\u0AB5'],
  ['w', '\u0AB5'],
  ['s', '\u0AB8'],
  ['h', '\u0AB9'],
  ['L', '\u0AB3'],
];

const VOWELS = [
  ['aa', { independent: '\u0A86', matra: '\u0ABE' }],
  ['ai', { independent: '\u0A90', matra: '\u0AC8' }],
  ['au', { independent: '\u0A94', matra: '\u0ACC' }],
  ['ee', { independent: '\u0A88', matra: '\u0AC0' }],
  ['ii', { independent: '\u0A88', matra: '\u0AC0' }],
  ['oo', { independent: '\u0A8A', matra: '\u0AC2' }],
  ['uu', { independent: '\u0A8A', matra: '\u0AC2' }],
  ['A', { independent: '\u0A86', matra: '\u0ABE' }],
  ['I', { independent: '\u0A88', matra: '\u0AC0' }],
  ['U', { independent: '\u0A8A', matra: '\u0AC2' }],
  ['E', { independent: '\u0A8F', matra: '\u0AC7' }],
  ['O', { independent: '\u0A93', matra: '\u0ACB' }],
  ['a', { independent: '\u0A85', matra: '' }],
  ['i', { independent: '\u0A87', matra: '\u0ABF' }],
  ['u', { independent: '\u0A89', matra: '\u0AC1' }],
  ['e', { independent: '\u0A8F', matra: '\u0AC7' }],
  ['o', { independent: '\u0A93', matra: '\u0ACB' }],
];

const EXACT = [...CONSONANTS.map(([key, glyph]) => ({ key, kind: 'consonant', glyph })), ...VOWELS.map(([key, vowel]) => ({ key, kind: 'vowel', vowel }))].sort(
  (a, b) => b.key.length - a.key.length
);

const FOLDED = EXACT.filter((entry) => entry.key === entry.key.toLowerCase());

function matchAt(input, index) {
  for (const entry of EXACT) {
    if (input.startsWith(entry.key, index)) return entry;
  }
  const rest = input.slice(index);
  for (const entry of FOLDED) {
    if (rest.length < entry.key.length) continue;
    if (rest.slice(0, entry.key.length).toLowerCase() === entry.key) return entry;
  }
  return null;
}

export function transliterate(input) {
  if (!input) return '';
  let out = '';
  let pendingConsonant = false;
  let i = 0;
  while (i < input.length) {
    const entry = matchAt(input, i);
    if (!entry) {
      pendingConsonant = false;
      out += input[i];
      i += 1;
      continue;
    }
    if (entry.kind === 'consonant') {
      if (pendingConsonant) out += HALANT;
      out += entry.glyph;
      pendingConsonant = true;
    } else if (pendingConsonant) {
      out += entry.vowel.matra;
      pendingConsonant = false;
    } else {
      out += entry.vowel.independent;
    }
    i += entry.key.length;
  }
  return out;
}
