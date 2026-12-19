import { toSolfejo } from './musicTheory';

export type AccidentalPreference = 'auto' | 'sharp' | 'flat';
export type DisplayMode = 'cifra' | 'solfejo' | 'degrees';

const NOTE_TO_PC: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Keys that conventionally prefer flats
const FLAT_KEY_PCS = new Set([1, 3, 5, 8, 10]); // Db, Eb, F, Ab, Bb

/**
 * Matches a valid musical chord token (e.g. C, Am, G7M, Bm7(b5), D/F#, Ebadd9, F#m7/C#, C°).
 */
const CHORD_REGEX =
  /^([A-G])([#b]?)(m|min|maj|M|dim|aug|sus|add|º|°|ø|\+|-)?([0-9#bMmajminaddsusdimaugø°º+\-()]*)(?:\/([A-G][#b]?))?$/;

// Common Portuguese words that look superficially like chords when uppercase/mixed
const PORTUGUESE_STOPWORDS = new Set([
  'DE', 'DO', 'DA', 'DOS', 'DAS', 'NO', 'NA', 'NOS', 'NAS', 'EM', 'UM', 'UMA', 'OS', 'AS', 'EU', 'SE', 'ME', 'TE', 'SO', 'JA', 'OU', 'AO', 'AOS', 'POR', 'COM', 'SEM', 'QUE', 'MAS', 'FOI', 'SER', 'TEM', 'VAI', 'VER', 'BEM', 'MAL', 'FIM', 'BIS', 'REF', 'SOLO', 'INTRO', 'OUTRO', 'VERSO', 'REFRÃO', 'REFRAO', 'PONTE', 'FINAL',
]);

export interface ParsedChord {
  raw: string;
  rootPc: number;
  rootText: string;
  qualityRaw: string;
  extensionsRaw: string;
  bassPc: number | null;
  bassText: string | null;
  isMinor: boolean;
  isDiminished: boolean;
  isDominant7: boolean;
  isMajor7: boolean;
}

export function parseChordToken(token: string): ParsedChord | null {
  const cleaned = token.trim().replace(/^[[(]+|[\]),.:;!?]+$/g, '');
  if (!cleaned) return null;

  // Reject Portuguese words like "EM", "FIM", "AM" only if clearly all-caps stopword
  if (PORTUGUESE_STOPWORDS.has(cleaned.toUpperCase()) && cleaned !== 'Em' && cleaned !== 'Am') {
    return null;
  }
  // Reject lowercase single 'a' or 'e' (Portuguese articles/conjunctions)
  if (cleaned === 'a' || cleaned === 'e' || cleaned === 'em') {
    return null;
  }

  const match = cleaned.match(CHORD_REGEX);
  if (!match) return null;

  const [, letter, accidental = '', quality = '', extensions = '', bass] = match;

  // Validate that extensions contain only valid chord suffix characters (no stray letters like "Casa")
  if (extensions) {
    const validExt = /^(?:[0-9]|7M|M7|maj7|maj9|maj|min|dim|aug|sus[24]?|add[0-9]+|b5|#5|b9|#9|#11|b13|\(|\)|\/|\+|-|°|º|ø|M|m)*$/i;
    if (!validExt.test(extensions)) return null;
  }

  const rootText = `${letter}${accidental}`;
  const rootPc = NOTE_TO_PC[rootText];
  if (rootPc === undefined) return null;

  let bassPc: number | null = null;
  let bassText: string | null = null;
  if (bass) {
    const bp = NOTE_TO_PC[bass];
    if (bp === undefined) return null;
    bassPc = bp;
    bassText = bass;
  }

  const qLower = quality.toLowerCase();
  const isDiminished =
    quality === '°' ||
    quality === 'º' ||
    quality === 'ø' ||
    qLower === 'dim' ||
    extensions.includes('b5');
  const isMinor =
    (quality === 'm' || quality === '-' || qLower === 'min') &&
    !extensions.startsWith('aj');
  const isMajor7 =
    extensions.includes('7M') ||
    extensions.includes('M7') ||
    extensions.toLowerCase().includes('maj7') ||
    quality === 'M';
  const isDominant7 =
    !isMinor && !isDiminished && !isMajor7 && extensions.includes('7');

  return {
    raw: cleaned,
    rootPc,
    rootText,
    qualityRaw: quality,
    extensionsRaw: extensions,
    bassPc,
    bassText,
    isMinor,
    isDiminished,
    isDominant7,
    isMajor7,
  };
}

export function shouldUseFlats(targetKeyPc: number, pref: AccidentalPreference): boolean {
  if (pref === 'flat') return true;
  if (pref === 'sharp') return false;
  return FLAT_KEY_PCS.has(((targetKeyPc % 12) + 12) % 12);
}

export function pcToNoteName(pc: number, useFlats: boolean): string {
  const norm = ((pc % 12) + 12) % 12;
  return useFlats ? FLAT_NOTES[norm] : SHARP_NOTES[norm];
}

export function getDegreeLabel(
  chordPc: number,
  targetKeyPc: number,
  isMinor: boolean,
  isDiminished: boolean,
): string {
  const interval = ((chordPc - targetKeyPc) % 12 + 12) % 12;
  const romanBySemitone: Record<number, { maj: string; min: string }> = {
    0: { maj: 'I', min: 'i' },
    1: { maj: 'bII', min: 'bii' },
    2: { maj: 'II', min: 'ii' },
    3: { maj: 'bIII', min: 'biii' },
    4: { maj: 'III', min: 'iii' },
    5: { maj: 'IV', min: 'iv' },
    6: { maj: '#IV', min: '#iv' },
    7: { maj: 'V', min: 'v' },
    8: { maj: 'bVI', min: 'bvi' },
    9: { maj: 'VI', min: 'vi' },
    10: { maj: 'bVII', min: 'bvii' },
    11: { maj: 'VII', min: 'vii' },
  };
  const entry = romanBySemitone[interval];
  if (isDiminished) return `${entry.min}°`;
  return isMinor ? entry.min : entry.maj;
}

export function formatTransposedChord(
  parsed: ParsedChord,
  semitones: number,
  targetKeyPc: number,
  useFlats: boolean,
  displayMode: DisplayMode,
): string {
  const newRootPc = ((parsed.rootPc + semitones) % 12 + 12) % 12;
  const newBassPc =
    parsed.bassPc !== null ? ((parsed.bassPc + semitones) % 12 + 12) % 12 : null;

  if (displayMode === 'degrees') {
    const roman = getDegreeLabel(newRootPc, targetKeyPc, parsed.isMinor, parsed.isDiminished);
    const cleanExt = parsed.extensionsRaw.replace(/^\(b5\)/, '');
    const bassSuffix =
      newBassPc !== null ? `/${getDegreeLabel(newBassPc, targetKeyPc, false, false)}` : '';
    return `${roman}${parsed.isDiminished ? '' : cleanExt}${bassSuffix}`;
  }

  const rootNote = pcToNoteName(newRootPc, useFlats);
  const displayRoot = displayMode === 'solfejo' ? toSolfejo(rootNote) : rootNote;
  const bassNote = newBassPc !== null ? pcToNoteName(newBassPc, useFlats) : null;
  const displayBass = bassNote
    ? displayMode === 'solfejo'
      ? `/${toSolfejo(bassNote)}`
      : `/${bassNote}`
    : '';

  return `${displayRoot}${parsed.qualityRaw}${parsed.extensionsRaw}${displayBass}`;
}

/**
 * Determines whether a line is primarily a chord line (vs a lyrics line).
 */
export function isChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;

  // Strip common section labels like [Refrão] or "Intro:" at the start
  const cleaned = trimmed
    .replace(/^(intro|verso|refrão|refrao|ponte|solo|final|outro|pré-refrão|pre-refrao|parte\s*[a-z0-9]*)\s*[:\-–]?\s*/i, '')
    .replace(/[|\-–—]+/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;

  let chordCount = 0;
  for (const t of tokens) {
    if (parseChordToken(t)) chordCount++;
  }
  return chordCount > 0 && chordCount / tokens.length >= 0.55;
}

export interface TransposedLine {
  isChords: boolean;
  hasBracketChords: boolean;
  segments: Array<
    | { type: 'text'; value: string }
    | { type: 'chord'; value: string; original: string; parsed: ParsedChord; transposedRootPc: number; bassRootPc: number }
  >;
}

export function transposeSongText(
  text: string,
  semitones: number,
  targetKeyPc: number,
  accPref: AccidentalPreference,
  displayMode: DisplayMode,
): { lines: TransposedLine[]; plainText: string; chordMappings: Array<{ original: string; transposed: string; parsed: ParsedChord; transposedRootPc: number; bassRootPc: number }> } {
  const useFlats = shouldUseFlats(targetKeyPc, accPref);
  const rawLines = text.split('\n');
  const seen = new Set<string>();
  const chordMappings: Array<{
    original: string;
    transposed: string;
    parsed: ParsedChord;
    transposedRootPc: number;
    bassRootPc: number;
  }> = [];

  const transposeSingleToken = (token: string) => {
    const parsed = parseChordToken(token);
    if (!parsed) return null;
    const prefix = token.match(/^[[(]+/)?.[0] ?? '';
    const suffix = token.match(/[\]),.:;!?]+$/)?.[0] ?? '';
    const value = formatTransposedChord(parsed, semitones, targetKeyPc, useFlats, displayMode);
    const transposedRootPc = ((parsed.rootPc + semitones) % 12 + 12) % 12;
    const bassRootPc =
      parsed.bassPc !== null ? ((parsed.bassPc + semitones) % 12 + 12) % 12 : transposedRootPc;

    if (!seen.has(parsed.raw)) {
      seen.add(parsed.raw);
      chordMappings.push({
        original: parsed.raw,
        transposed: value,
        parsed,
        transposedRootPc,
        bassRootPc,
      });
    }

    return { prefix, suffix, value, parsed, transposedRootPc, bassRootPc };
  };

  const lines: TransposedLine[] = rawLines.map((rawLine) => {
    const hasBracketChords = /\[[A-G][#b]?[^\]]*\]/.test(rawLine);

    if (hasBracketChords) {
      const segments: TransposedLine['segments'] = [];
      const parts = rawLine.split(/(\[[^\]]+\])/g);
      for (const part of parts) {
        if (!part) continue;
        if (part.startsWith('[') && part.endsWith(']')) {
          const inner = part.slice(1, -1);
          const result = transposeSingleToken(inner);
          if (result) {
            segments.push({ type: 'text', value: '[' });
            segments.push({
              type: 'chord',
              value: result.value,
              original: result.parsed.raw,
              parsed: result.parsed,
              transposedRootPc: result.transposedRootPc,
              bassRootPc: result.bassRootPc,
            });
            segments.push({ type: 'text', value: ']' });
            continue;
          }
        }
        segments.push({ type: 'text', value: part });
      }
      return { isChords: false, hasBracketChords: true, segments };
    }

    const chordLine = isChordLine(rawLine);
    if (!chordLine) {
      return {
        isChords: false,
        hasBracketChords: false,
        segments: [{ type: 'text', value: rawLine }],
      };
    }

    // Preserve exact column spacing so transposed chords stay aligned over lyrics!
    const segments: TransposedLine['segments'] = [];
    const tokens = rawLine.split(/(\s+)/);
    for (const part of tokens) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        segments.push({ type: 'text', value: part });
        continue;
      }
      const res = transposeSingleToken(part);
      if (res) {
        if (res.prefix) segments.push({ type: 'text', value: res.prefix });
        segments.push({
          type: 'chord',
          value: res.value,
          original: res.parsed.raw,
          parsed: res.parsed,
          transposedRootPc: res.transposedRootPc,
          bassRootPc: res.bassRootPc,
        });
        if (res.suffix) segments.push({ type: 'text', value: res.suffix });
      } else {
        segments.push({ type: 'text', value: part });
      }
    }

    return { isChords: true, hasBracketChords: false, segments };
  });

  const plainText = lines
    .map((line) => line.segments.map((seg) => seg.value).join(''))
    .join('\n');

  return { lines, plainText, chordMappings };
}

/**
 * Generates playable MIDI notes for a transposed chord (piano voicing + low 5-string bass root).
 */
export function buildTransposedChordAudio(parsed: ParsedChord, semitones: number): {
  chordMidis: number[];
  bassRootMidi: number;
} {
  const newRootPc = ((parsed.rootPc + semitones) % 12 + 12) % 12;
  const newBassPc =
    parsed.bassPc !== null ? ((parsed.bassPc + semitones) % 12 + 12) % 12 : newRootPc;

  const third = parsed.isMinor || parsed.isDiminished ? 3 : 4;
  const fifth = parsed.isDiminished ? 6 : 7;
  const baseChord = 48 + newRootPc;
  const chordMidis = [baseChord, baseChord + third, baseChord + fifth];
  if (parsed.isMajor7) chordMidis.push(baseChord + 11);
  else if (parsed.isDominant7 || parsed.extensionsRaw.includes('7')) chordMidis.push(baseChord + 10);

  // Place bass root cleanly in the 5-string bass range (B0=23..Bb1=34)
  const bassRootMidi = newBassPc === 11 ? 23 : 24 + newBassPc;

  return { chordMidis, bassRootMidi };
}

export function detectFirstKeyPc(text: string): number {
  const lines = text.split('\n');
  for (const line of lines) {
    if (isChordLine(line)) {
      const words = line
        .replace(/^(intro|verso|refrão|refrao|ponte|solo|final|outro|parte\s*[a-z0-9]*)\s*[:\-–]?\s*/i, '')
        .split(/\s+/);
      for (const w of words) {
        const parsed = parseChordToken(w);
        if (parsed) return parsed.rootPc;
      }
    }
    const bracketMatch = line.match(/\[([^\]]+)\]/);
    if (bracketMatch) {
      const parsed = parseChordToken(bracketMatch[1]);
      if (parsed) return parsed.rootPc;
    }
  }
  return 0; // default C
}

export interface SongExample {
  id: string;
  title: string;
  keyLabel: string;
  content: string;
}

export const SONG_EXAMPLES: SongExample[] = [
  {
    id: 'pop-br',
    title: 'Balada Pop (I–V–vi–IV)',
    keyLabel: 'G',
    content: `Intro:  G   D/F#   Em7   C9

Verso:
G                D/F#
Hoje o dia começou bem devagar
Em7                C9
Com o grave firme marcando o compasso
G                D/F#
Cada nota simples encontra o seu lugar
Em7                C9
E o groove segue solto no abraço

Refrão:
C9        D        G    D/F#   Em7
Sobe um tom e sente o som mudar
C9        D        G
No cinco cordas tudo vai encaixar`,
  },
  {
    id: 'mpb',
    title: 'MPB / Bossa (ii–V–I)',
    keyLabel: 'C',
    content: `Intro:  C7M   A7   Dm7   G7

Verso:
C7M            A7
Tarde calma perto do mar
Dm7            G7
O contrabaixo pede pra caminhar
Em7            A7
Da terça até a quinta sem pressa
Dm7            G7        C7M
E a sétima prepara o voltar`,
  },
  {
    id: 'rock-slash',
    title: 'Rock / Blues (I–IV–V)',
    keyLabel: 'A',
    content: `Intro:  A7   D7   E7   A7

Base:
A7                  A7
Marca a tônica firme na corda Lá
D7                  A7
Desce pro Ré e volta a respirar
E7         D7       A7       E7
Sobe na quinta e vira pra começar`,
  },
  {
    id: 'worship-brackets',
    title: 'Formato com colchetes [C]',
    keyLabel: 'C',
    content: `[C]Quando a luz do [G/B]dia nasce [Am7]aqui
E o [F]grave preenche o [C]ar
Com [Dm7]cinco cordas pra [G7]conduzir
É [F]fácil de [G]acompa[C]nhar`,
  },
];
