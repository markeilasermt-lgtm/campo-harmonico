export type NotationMode = 'cifra' | 'solfejo';
export type ChordComplexity = 'triad' | 'tetrad';
export type HarmonicFunction = 'Tônica' | 'Subdominante' | 'Dominante';
export type ChordQuality = 'major' | 'minor' | 'diminished';
export type BassOverlayMode = 'pentatonic' | 'arpeggio' | 'root-fifth' | 'major-scale';

export interface KeyDefinition {
  id: string;
  rootPc: number;
  label: string;
  solfejoLabel: string;
  scaleNotes: string[];
  scaleSolfejo: string[];
  preferFlats: boolean;
  accidentalsText: string;
}

export interface DegreeChord {
  degreeIndex: number; // 0..6
  romanTriad: string;
  romanTetrad: string;
  quality: ChordQuality;
  qualityLabel: string;
  harmonicFunction: HarmonicFunction;
  functionDescription: string;
  tip: string;
  bassTip: string;
  symbolTriad: string;
  symbolTetrad: string;
  solfejoTriad: string;
  solfejoTetrad: string;
  rootName: string;
  rootSolfejo: string;
  rootPc: number;
  triadNotes: string[];
  triadSolfejo: string[];
  triadPcs: number[];
  triadIntervals: string[];
  tetradNotes: string[];
  tetradSolfejo: string[];
  tetradPcs: number[];
  tetradIntervals: string[];
  /** MIDI pitches voiced comfortably around middle register for harmonic accompaniment */
  triadMidis: number[];
  tetradMidis: number[];
  /** Bass root MIDI inside the 5-string bass playable range (B0=23..G2=43+) */
  bassRootMidi: number;
  /** Bass arpeggio MIDIs starting on bassRootMidi */
  bassTriadArpeggioMidis: number[];
  bassTetradArpeggioMidis: number[];
  /** Root + 5th + Octave groove pattern MIDIs */
  bassRootFifthMidis: number[];
  /** Which scale degrees (1-indexed) in this chord are avoided in the Major Pentatonic (4 and 7) */
  avoidedDegreesInChord: number[];
  /** Notes of the chord that belong to the Major Pentatonic */
  pentatonicSharedPcs: number[];
}

export interface PentatonicDegreeInfo {
  scaleDegree: number; // 1..7
  semitoneOffset: number;
  cifra: string;
  solfejo: string;
  pc: number;
  inPentatonic: boolean;
  intervalLabel: string;
  roleLabel: string;
}

export interface ProgressionPreset {
  id: string;
  name: string;
  style: string;
  degrees: number[]; // 0-indexed into harmonic field
  description: string;
}

export interface BassShapeDef {
  id: number;
  name: string;
  shortName: string;
  description: string;
  /** Offset from the major key root pitch class for the anchor note on the 4th string (E) */
  eStringStartOffset: number;
  /** For each string from 5th (low B, idx 0) to 1st (high G, idx 4), the two fret offsets relative to the anchor */
  stringOffsets: [number, number][];
}

export interface BassFretNote {
  stringIndex: number; // 0 = B (5ª grave), 1 = E (4ª), 2 = A (3ª), 3 = D (2ª), 4 = G (1ª aguda)
  fret: number;
  midi: number;
  freqHz: number;
  pc: number;
  cifra: string;
  solfejo: string;
  scaleDegree: number; // 1..7 (0 if chromatic outside key)
  chordIntervalLabel: string | null; // 'T', '3', 'b3', '5', 'b5', '7M', 'b7'
  isKeyRoot: boolean;
  isChordRoot: boolean;
  inMajorScale: boolean;
  inPentatonic: boolean;
  inActiveChord: boolean;
  inRootFifthOctave: boolean;
}

export const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11] as const;
export const PENTATONIC_SCALE_DEGREES = new Set([1, 2, 3, 5, 6]);

/**
 * 5-String Electric Bass standard tuning (low B to high G):
 * 5ª = B0 (23), 4ª = E1 (28), 3ª = A1 (33), 2ª = D2 (38), 1ª = G2 (43)
 */
export const BASS_TUNING_MIDI = [23, 28, 33, 38, 43] as const;
export const BASS_STRING_LABELS = ['B (5ª)', 'E (4ª)', 'A (3ª)', 'D (2ª)', 'G (1ª)'] as const;
export const BASS_STRING_SHORT = ['B', 'E', 'A', 'D', 'G'] as const;

const SOLFEJO_MAP: Record<string, string> = {
  C: 'Dó',
  'C#': 'Dó#',
  Db: 'Réb',
  D: 'Ré',
  'D#': 'Ré#',
  Eb: 'Mib',
  E: 'Mi',
  'E#': 'Mi#',
  F: 'Fá',
  'F#': 'Fá#',
  Gb: 'Solb',
  G: 'Sol',
  'G#': 'Sol#',
  Ab: 'Láb',
  A: 'Lá',
  'A#': 'Lá#',
  Bb: 'Sib',
  B: 'Si',
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const RAW_KEYS: Array<{
  id: string;
  rootPc: number;
  scaleNotes: string[];
  preferFlats: boolean;
  accidentalsText: string;
}> = [
  { id: 'C', rootPc: 0, scaleNotes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], preferFlats: false, accidentalsText: 'Nenhum acidente' },
  { id: 'G', rootPc: 7, scaleNotes: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'], preferFlats: false, accidentalsText: '1 sustenido (F#)' },
  { id: 'D', rootPc: 2, scaleNotes: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'], preferFlats: false, accidentalsText: '2 sustenidos (F#, C#)' },
  { id: 'A', rootPc: 9, scaleNotes: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'], preferFlats: false, accidentalsText: '3 sustenidos (F#, C#, G#)' },
  { id: 'E', rootPc: 4, scaleNotes: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'], preferFlats: false, accidentalsText: '4 sustenidos' },
  { id: 'B', rootPc: 11, scaleNotes: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'], preferFlats: false, accidentalsText: '5 sustenidos' },
  { id: 'F#', rootPc: 6, scaleNotes: ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'], preferFlats: false, accidentalsText: '6 sustenidos (E# = F)' },
  { id: 'Db', rootPc: 1, scaleNotes: ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'], preferFlats: true, accidentalsText: '5 bemóis' },
  { id: 'Ab', rootPc: 8, scaleNotes: ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'], preferFlats: true, accidentalsText: '4 bemóis' },
  { id: 'Eb', rootPc: 3, scaleNotes: ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'], preferFlats: true, accidentalsText: '3 bemóis (Bb, Eb, Ab)' },
  { id: 'Bb', rootPc: 10, scaleNotes: ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'], preferFlats: true, accidentalsText: '2 bemóis (Bb, Eb)' },
  { id: 'F', rootPc: 5, scaleNotes: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'], preferFlats: true, accidentalsText: '1 bemol (Bb)' },
];

export const KEYS: KeyDefinition[] = RAW_KEYS.map((k) => ({
  ...k,
  label: k.scaleNotes[0],
  solfejoLabel: toSolfejo(k.scaleNotes[0]),
  scaleSolfejo: k.scaleNotes.map(toSolfejo),
}));

/** Chromatic order starting on B (low B string of a 5-string bass!) */
export const KEYS_CHROMATIC: KeyDefinition[] = [
  'B', 'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb',
].map((id) => KEYS.find((k) => k.id === id)!);

export function toSolfejo(note: string): string {
  return SOLFEJO_MAP[note] ?? note;
}

export function getKeyById(id: string): KeyDefinition {
  return KEYS.find((k) => k.id === id) ?? KEYS[0];
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getPitchClassName(pc: number, key: KeyDefinition): { cifra: string; solfejo: string } {
  const normalized = ((pc % 12) + 12) % 12;
  const idx = key.scaleNotes.findIndex((_, i) => ((key.rootPc + MAJOR_INTERVALS[i]) % 12) === normalized);
  if (idx !== -1) {
    return {
      cifra: key.scaleNotes[idx],
      solfejo: key.scaleSolfejo[idx],
    };
  }
  const fallback = key.preferFlats ? FLAT_NAMES[normalized] : SHARP_NAMES[normalized];
  return {
    cifra: fallback,
    solfejo: toSolfejo(fallback),
  };
}

export function formatNote(cifra: string, mode: NotationMode): string {
  return mode === 'solfejo' ? toSolfejo(cifra) : cifra;
}

const DEGREE_META: Array<{
  romanTriad: string;
  romanTetrad: string;
  quality: ChordQuality;
  qualityLabel: string;
  triadSuffix: string;
  tetradSuffix: string;
  harmonicFunction: HarmonicFunction;
  functionDescription: string;
  tip: string;
  bassTip: string;
  triadIntervals: string[];
  tetradIntervals: string[];
}> = [
  {
    romanTriad: 'I',
    romanTetrad: 'I7M',
    quality: 'major',
    qualityLabel: 'Maior',
    triadSuffix: '',
    tetradSuffix: '7M',
    harmonicFunction: 'Tônica',
    functionDescription: 'Casa / repouso absoluto',
    tip: 'É o centro do tom. A maioria das músicas começa ou resolve neste acorde para dar sensação de conclusão.',
    bassTip: 'No baixo, segure a fundamental com peso no tempo 1 e alterne com a 5ª justa (2 casas à frente na corda mais aguda acima, ou mesma casa na corda mais grave abaixo) ou a oitava.',
    triadIntervals: ['T', '3', '5'],
    tetradIntervals: ['T', '3', '5', '7M'],
  },
  {
    romanTriad: 'ii',
    romanTetrad: 'ii7',
    quality: 'minor',
    qualityLabel: 'menor',
    triadSuffix: 'm',
    tetradSuffix: 'm7',
    harmonicFunction: 'Subdominante',
    functionDescription: 'Movimento suave para o V',
    tip: 'Prepara a chegada do V grau com elegância. É a base do famoso encadeamento ii – V – I do jazz, gospel e MPB.',
    bassTip: 'No ii7, experimente usar a terça menor (b3) e a quinta justa como ponte para cair na fundamental do V grau.',
    triadIntervals: ['T', 'b3', '5'],
    tetradIntervals: ['T', 'b3', '5', 'b7'],
  },
  {
    romanTriad: 'iii',
    romanTetrad: 'iii7',
    quality: 'minor',
    qualityLabel: 'menor',
    triadSuffix: 'm',
    tetradSuffix: 'm7',
    harmonicFunction: 'Tônica',
    functionDescription: 'Repouso mais melancólico',
    tip: 'Compartilha duas notas com o I grau (3ª e 5ª). Funciona como uma variação suave e introspectiva do acorde tônica.',
    bassTip: 'Ótimo para criar linhas descendentes de baixo: I → vii/III → vi ou conduzir até o IV grau por meio-tom.',
    triadIntervals: ['T', 'b3', '5'],
    tetradIntervals: ['T', 'b3', '5', 'b7'],
  },
  {
    romanTriad: 'IV',
    romanTetrad: 'IV7M',
    quality: 'major',
    qualityLabel: 'Maior',
    triadSuffix: '',
    tetradSuffix: '7M',
    harmonicFunction: 'Subdominante',
    functionDescription: 'Abertura e afastamento',
    tip: 'Traz sensação de expansão — parece que a música saiu de casa. Muito comum em refrões, pop e groove.',
    bassTip: 'No baixo de 5 cordas, a fundamental do IV está sempre na mesma casa da corda mais aguda acima do I (quando o I está na B, E, A ou D).',
    triadIntervals: ['T', '3', '5'],
    tetradIntervals: ['T', '3', '5', '7M'],
  },
  {
    romanTriad: 'V',
    romanTetrad: 'V7',
    quality: 'major',
    qualityLabel: 'Maior',
    triadSuffix: '',
    tetradSuffix: '7',
    harmonicFunction: 'Dominante',
    functionDescription: 'Tensão que pede resolução',
    tip: 'Contém a sensível (7º grau da escala) e cria vontade forte de voltar para o I grau. Em tétrade ganha a 7ª menor.',
    bassTip: 'A 5ª justa abaixo (corda B ou E grave) dá peso imenso para preparar a volta para o I. Use notas da pentatônica para criar viradas.',
    triadIntervals: ['T', '3', '5'],
    tetradIntervals: ['T', '3', '5', 'b7'],
  },
  {
    romanTriad: 'vi',
    romanTetrad: 'vi7',
    quality: 'minor',
    qualityLabel: 'menor',
    triadSuffix: 'm',
    tetradSuffix: 'm7',
    harmonicFunction: 'Tônica',
    functionDescription: 'Relativa menor do tom',
    tip: 'Tem as mesmas notas da escala maior e a mesma pentatônica! Empresta emoção mais emotiva sem sair do tom.',
    bassTip: 'Sinta como a tônica do vi está a apenas 3 casas atrás (uma terça menor abaixo) da tônica maior na mesma corda.',
    triadIntervals: ['T', 'b3', '5'],
    tetradIntervals: ['T', 'b3', '5', 'b7'],
  },
  {
    romanTriad: 'vii°',
    romanTetrad: 'viiø',
    quality: 'diminished',
    qualityLabel: 'diminuto',
    triadSuffix: '°',
    tetradSuffix: 'm7(b5)',
    harmonicFunction: 'Dominante',
    functionDescription: 'Tensão máxima e passagem',
    tip: 'Formado por duas terças menores, soa instável e puxa fortemente para o I grau. Muito usado como acorde de passagem.',
    bassTip: 'Destaque a quinta diminuta (b5) com cautela — meio-tom acima da fundamental do I, a nota cria grande impulso de resolução.',
    triadIntervals: ['T', 'b3', 'b5'],
    tetradIntervals: ['T', 'b3', 'b5', 'b7'],
  },
];

export function getHarmonicField(key: KeyDefinition): DegreeChord[] {
  const pentatonicPcs = new Set(getPentatonicPitchClasses(key));

  return DEGREE_META.map((meta, idx) => {
    const degreeIndices = [idx, (idx + 2) % 7, (idx + 4) % 7];
    const tetradIndices = [...degreeIndices, (idx + 6) % 7];

    const rootPc = (key.rootPc + MAJOR_INTERVALS[idx]) % 12;
    const triadNotes = degreeIndices.map((i) => key.scaleNotes[i]);
    const triadSolfejo = degreeIndices.map((i) => key.scaleSolfejo[i]);
    const triadPcs = degreeIndices.map((i) => (key.rootPc + MAJOR_INTERVALS[i]) % 12);

    const tetradNotes = tetradIndices.map((i) => key.scaleNotes[i]);
    const tetradSolfejo = tetradIndices.map((i) => key.scaleSolfejo[i]);
    const tetradPcs = tetradIndices.map((i) => (key.rootPc + MAJOR_INTERVALS[i]) % 12);

    // Accompaniment chord midis (C3..B3 + voicing)
    const chordBaseMidi = 48 + rootPc;
    const buildMidis = (base: number, pcs: number[]) => {
      const midis: number[] = [base];
      for (let i = 1; i < pcs.length; i++) {
        let next = midis[i - 1] + ((pcs[i] - (midis[i - 1] % 12) + 12) % 12);
        if (next <= midis[i - 1]) next += 12;
        midis.push(next);
      }
      return midis;
    };

    // Bass root placed cleanly inside the 5-string bass sweet spot (E1=28 .. Eb2=39, or B0..Eb2 if low B/C/C#/D)
    let bassRootMidi = 24 + rootPc; // C1=24 .. B1=35
    if (rootPc === 11) {
      bassRootMidi = 23; // Use the mighty open low B0 on a 5-string bass!
    } else if (bassRootMidi < 28) {
      // Allow C1(24), Db1(25), D1(26), Eb1(27) on the low B string — classic 5-string range!
      bassRootMidi = 24 + rootPc;
    }

    const bassTriadArpeggioMidis = buildMidis(bassRootMidi, triadPcs);
    const bassTetradArpeggioMidis = buildMidis(bassRootMidi, tetradPcs);
    const fifthPc = triadPcs[2];
    const fifthInterval = (fifthPc - rootPc + 12) % 12;
    const bassRootFifthMidis = [bassRootMidi, bassRootMidi + fifthInterval, bassRootMidi + 12];

    const avoidedDegreesInChord = degreeIndices
      .map((scaleIdx) => scaleIdx + 1)
      .filter((deg) => deg === 4 || deg === 7);

    const pentatonicSharedPcs = triadPcs.filter((pc) => pentatonicPcs.has(pc));

    return {
      degreeIndex: idx,
      romanTriad: meta.romanTriad,
      romanTetrad: meta.romanTetrad,
      quality: meta.quality,
      qualityLabel: meta.qualityLabel,
      harmonicFunction: meta.harmonicFunction,
      functionDescription: meta.functionDescription,
      tip: meta.tip,
      bassTip: meta.bassTip,
      symbolTriad: `${key.scaleNotes[idx]}${meta.triadSuffix}`,
      symbolTetrad: `${key.scaleNotes[idx]}${meta.tetradSuffix}`,
      solfejoTriad: `${key.scaleSolfejo[idx]}${meta.triadSuffix === '°' ? '°' : meta.triadSuffix === 'm' ? 'm' : ''}`,
      solfejoTetrad: `${key.scaleSolfejo[idx]}${meta.tetradSuffix}`,
      rootName: key.scaleNotes[idx],
      rootSolfejo: key.scaleSolfejo[idx],
      rootPc,
      triadNotes,
      triadSolfejo,
      triadPcs,
      triadIntervals: meta.triadIntervals,
      tetradNotes,
      tetradSolfejo,
      tetradPcs,
      tetradIntervals: meta.tetradIntervals,
      triadMidis: buildMidis(chordBaseMidi, triadPcs),
      tetradMidis: buildMidis(chordBaseMidi, tetradPcs),
      bassRootMidi,
      bassTriadArpeggioMidis,
      bassTetradArpeggioMidis,
      bassRootFifthMidis,
      avoidedDegreesInChord,
      pentatonicSharedPcs,
    };
  });
}

export function getScaleBreakdownForPentatonic(key: KeyDefinition): PentatonicDegreeInfo[] {
  const roles: Record<number, { interval: string; role: string }> = {
    1: { interval: '1 (T)', role: 'Tônica · base do groove' },
    2: { interval: '2M', role: 'Segunda maior · passagem suave' },
    3: { interval: '3M', role: 'Terça maior · define o tom maior' },
    4: { interval: '4J', role: 'Removida · atrito sobre o I' },
    5: { interval: '5J', role: 'Quinta justa · apoio clássico do baixo' },
    6: { interval: '6M', role: 'Sexta maior · groove & relativa' },
    7: { interval: '7M', role: 'Removida · tensão forte (sensível)' },
  };

  return MAJOR_INTERVALS.map((offset, idx) => {
    const scaleDegree = idx + 1;
    return {
      scaleDegree,
      semitoneOffset: offset,
      cifra: key.scaleNotes[idx],
      solfejo: key.scaleSolfejo[idx],
      pc: (key.rootPc + offset) % 12,
      inPentatonic: PENTATONIC_SCALE_DEGREES.has(scaleDegree),
      intervalLabel: roles[scaleDegree].interval,
      roleLabel: roles[scaleDegree].role,
    };
  });
}

export function getPentatonicPitchClasses(key: KeyDefinition): number[] {
  return [0, 2, 4, 7, 9].map((offset) => (key.rootPc + offset) % 12);
}

/**
 * Returns bass-register pentatonic MIDIs (starting in the low B0..A1 sweet spot).
 */
export function getPentatonicMidis(key: KeyDefinition, lowRegister = true): number[] {
  const base = lowRegister
    ? key.rootPc === 11
      ? 23 // low B0!
      : 24 + key.rootPc // C1..Bb1
    : 48 + key.rootPc;
  return [0, 2, 4, 7, 9, 12].map((o) => base + o);
}

export const PROGRESSIONS: ProgressionPreset[] = [
  {
    id: 'pop',
    name: 'I – V – vi – IV',
    style: 'Pop & Rock',
    degrees: [0, 4, 5, 3],
    description: 'A progressão mais popular da música: ótimo treino para alternar fundamental, quinta e oitava.',
  },
  {
    id: 'mpb',
    name: 'ii – V – I',
    style: 'Jazz & MPB',
    degrees: [1, 4, 0],
    description: 'Cadência clássica para criar linhas de condução (walking bass) ligando os graus com a pentatônica.',
  },
  {
    id: 'classic',
    name: 'I – IV – V – I',
    style: 'Blues, Funk & Rock',
    degrees: [0, 3, 4, 0],
    description: 'Os três acordes maiores do campo. Perfeito para explorar a corda B grave nas subidas e quedas.',
  },
  {
    id: 'doo-wop',
    name: 'I – vi – IV – V',
    style: 'Soul & Balada',
    degrees: [0, 5, 3, 4],
    description: 'Destaca a proximidade imediata entre a tônica maior (I) e sua relativa menor (vi) no braço.',
  },
];

/**
 * The 5 classic symmetrical 2-notes-per-string Major Pentatonic shapes for 5-string bass (B-E-A-D-G).
 * Because every adjacent string pair is tuned in perfect fourths (+5 semitones), every box shape
 * flows smoothly across all 5 strings with NO tuning kink!
 */
export const BASS_PENTATONIC_SHAPES: BassShapeDef[] = [
  {
    id: 1,
    name: 'Shape 1 — Tônica na corda E',
    shortName: 'Shape 1',
    description: 'O desenho mais usado no contrabaixo: a tônica maior fica firme sob o dedo médio ou indicador na 4ª corda (E), com a 5ª logo abaixo na corda B.',
    eStringStartOffset: 0, // major root on E string (fret 8 in C)
    stringOffsets: [
      [0, 2],  // B: 5, 6
      [0, 2],  // E: 1, 2
      [-1, 2], // A: 3, 5
      [-1, 2], // D: 6, 1
      [-1, 1], // G: 2, 3
    ],
  },
  {
    id: 2,
    name: 'Shape 2 — Caixa da Relativa menor',
    shortName: 'Shape 2',
    description: 'Espelha a pentatônica menor do 6º grau. A corda B grave oferece a 3ª e a 5ª logo na base para grooves profundos.',
    eStringStartOffset: 9, // relative minor on E string (fret 5 in C)
    stringOffsets: [
      [0, 3], // B: 3, 5
      [0, 3], // E: 6, 1
      [0, 2], // A: 2, 3
      [0, 2], // D: 5, 6
      [0, 2], // G: 1, 2
    ],
  },
  {
    id: 3,
    name: 'Shape 3 — Posição da 2ª',
    shortName: 'Shape 3',
    description: 'Posição central com a tônica maior na corda B (grave) e na corda D — ótima para saltos de oitava.',
    eStringStartOffset: 2, // 2nd degree on E string (fret 10 in C)
    stringOffsets: [
      [0, 3],  // B: 6, 1
      [0, 2],  // E: 2, 3
      [0, 2],  // A: 5, 6
      [0, 2],  // D: 1, 2
      [-1, 2], // G: 3, 5
    ],
  },
  {
    id: 4,
    name: 'Shape 4 — Posição da 3ª',
    shortName: 'Shape 4',
    description: 'Abre diretamente na tônica na corda B grave (1 casa à frente) e traz ótimo desenho para frases melódicas no agudo.',
    eStringStartOffset: 4, // 3rd degree on E string (fret 12 in C)
    stringOffsets: [
      [1, 3], // B: 1, 2
      [0, 3], // E: 3, 5
      [0, 3], // A: 6, 1
      [0, 2], // D: 2, 3
      [0, 2], // G: 5, 6
    ],
  },
  {
    id: 5,
    name: 'Shape 5 — Posição da 5ª',
    shortName: 'Shape 5',
    description: 'Posição grave excelente para condução na região do braço perto da pestana, com a tônica na corda A.',
    eStringStartOffset: 7, // 5th degree on E string (fret 3 in C)
    stringOffsets: [
      [0, 2],  // B: 2, 3
      [0, 2],  // E: 5, 6
      [0, 2],  // A: 1, 2
      [-1, 2], // D: 3, 5
      [-1, 2], // G: 6, 1
    ],
  },
];

export function getBassShapeAnchorFret(key: KeyDefinition, shape: BassShapeDef): number {
  const targetPc = (key.rootPc + shape.eStringStartOffset) % 12;
  const openEPc = BASS_TUNING_MIDI[1] % 12; // 4 (E)
  let fret = (targetPc - openEPc + 12) % 12;
  const hasNegative = shape.stringOffsets.some(([a, b]) => a < 0 || b < 0);
  if (hasNegative && fret === 0) {
    fret = 12;
  }
  return fret;
}

export function getBassShapeCoordinates(
  key: KeyDefinition,
  shape: BassShapeDef,
  maxFret = 15,
): Set<string> {
  const coords = new Set<string>();
  let anchor = getBassShapeAnchorFret(key, shape);

  const minOffset = Math.min(...shape.stringOffsets.flat());
  const maxOffset = Math.max(...shape.stringOffsets.flat());
  if (anchor + minOffset < 0) anchor += 12;
  if (anchor + maxOffset > maxFret && anchor - 12 + minOffset >= 0) anchor -= 12;

  shape.stringOffsets.forEach(([offA, offB], sIdx) => {
    const f1 = anchor + offA;
    const f2 = anchor + offB;
    if (f1 >= 0 && f1 <= maxFret) coords.add(`${sIdx}:${f1}`);
    if (f2 >= 0 && f2 <= maxFret) coords.add(`${sIdx}:${f2}`);
  });

  return coords;
}

export function buildBassFretboardNotes(
  key: KeyDefinition,
  activeChord?: DegreeChord | null,
  complexity: ChordComplexity = 'triad',
  maxFret = 15,
): BassFretNote[] {
  const pentatonicPcs = new Set(getPentatonicPitchClasses(key));
  const scalePcToDegree = new Map<number, number>();
  MAJOR_INTERVALS.forEach((offset, idx) => {
    scalePcToDegree.set((key.rootPc + offset) % 12, idx + 1);
  });

  const chordPcs = activeChord
    ? complexity === 'tetrad'
      ? activeChord.tetradPcs
      : activeChord.triadPcs
    : [];
  const chordIntervals = activeChord
    ? complexity === 'tetrad'
      ? activeChord.tetradIntervals
      : activeChord.triadIntervals
    : [];
  const chordIntervalByPc = new Map<number, string>();
  chordPcs.forEach((pc, idx) => {
    chordIntervalByPc.set(pc, chordIntervals[idx]);
  });

  const fifthPc = activeChord ? activeChord.triadPcs[2] : (key.rootPc + 7) % 12;
  const rootPcRef = activeChord ? activeChord.rootPc : key.rootPc;

  const notes: BassFretNote[] = [];
  for (let s = 0; s < BASS_TUNING_MIDI.length; s++) {
    const openMidi = BASS_TUNING_MIDI[s];
    for (let f = 0; f <= maxFret; f++) {
      const midi = openMidi + f;
      const pc = midi % 12;
      const scaleDegree = scalePcToDegree.get(pc) ?? 0;
      const name = getPitchClassName(pc, key);
      const chordIntervalLabel = chordIntervalByPc.get(pc) ?? null;

      notes.push({
        stringIndex: s,
        fret: f,
        midi,
        freqHz: midiToFreq(midi),
        pc,
        cifra: name.cifra,
        solfejo: name.solfejo,
        scaleDegree,
        chordIntervalLabel,
        isKeyRoot: pc === key.rootPc,
        isChordRoot: activeChord ? pc === activeChord.rootPc : pc === key.rootPc,
        inMajorScale: scaleDegree > 0,
        inPentatonic: pentatonicPcs.has(pc),
        inActiveChord: chordIntervalLabel !== null,
        inRootFifthOctave: pc === rootPcRef || pc === fifthPc,
      });
    }
  }
  return notes;
}

export interface QuizQuestion {
  id: string;
  category: 'harmonic-field' | 'pentatonic' | 'ear' | 'fretboard';
  categoryLabel: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  /** For 'fretboard' interactive quiz: the target pitch class the user must click on the 5-string bass */
  targetPc?: number;
  targetDegree?: number;
  explanation: string;
  audioCue?:
    | { type: 'chord'; midis: number[]; arpeggiated?: boolean }
    | { type: 'notes'; midis: number[] }
    | { type: 'bass-note'; midi: number };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateQuizQuestion(
  key: KeyDefinition,
  notation: NotationMode,
  mode: 'all' | 'harmonic-field' | 'pentatonic' | 'ear' | 'fretboard',
): QuizQuestion {
  const field = getHarmonicField(key);
  const keyLabel = notation === 'solfejo' ? key.solfejoLabel : key.label;
  const pickCategories: Array<'harmonic-field' | 'pentatonic' | 'ear' | 'fretboard'> =
    mode === 'all' ? ['fretboard', 'harmonic-field', 'pentatonic', 'ear'] : [mode];
  const category = pickCategories[Math.floor(Math.random() * pickCategories.length)];
  const uid = `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (category === 'fretboard') {
    const candidates = [
      { degreeIdx: 0, label: 'a tônica (1º grau)' },
      { degreeIdx: 2, label: 'a terça maior (3º grau)' },
      { degreeIdx: 4, label: 'a quinta justa (5º grau)' },
      { degreeIdx: 5, label: 'a sexta maior / relativa menor (6º grau)' },
      { degreeIdx: 3, label: 'a quarta justa / fundamental do IV grau' },
      { degreeIdx: 1, label: 'a segunda maior (2º grau)' },
    ];
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    const targetPc = (key.rootPc + MAJOR_INTERVALS[picked.degreeIdx]) % 12;
    const noteName = notation === 'solfejo' ? key.scaleSolfejo[picked.degreeIdx] : key.scaleNotes[picked.degreeIdx];
    const targetMidi = (targetPc === 11 ? 23 : 24 + targetPc) + 12;

    return {
      id: uid,
      category: 'fretboard',
      categoryLabel: 'Encontre no Braço (5 Cordas)',
      prompt: `No tom de ${keyLabel} maior, clique em qualquer casa do contrabaixo que corresponda ${picked.label}.`,
      options: [],
      correctId: String(targetPc),
      targetPc,
      targetDegree: picked.degreeIdx + 1,
      explanation: `No tom de ${keyLabel} maior, ${picked.label} é a nota ${noteName}. Ela aparece em todas as oitavas destacadas no braço.`,
      audioCue: { type: 'bass-note', midi: targetMidi },
    };
  }

  if (category === 'harmonic-field') {
    const subType = Math.random();
    if (subType < 0.55) {
      const target = field[Math.floor(Math.random() * field.length)];
      const distractors = shuffle(field.filter((c) => c.degreeIndex !== target.degreeIndex)).slice(0, 3);
      const options = shuffle([target, ...distractors]).map((c) => ({
        id: String(c.degreeIndex),
        label: notation === 'solfejo' ? c.solfejoTriad : c.symbolTriad,
      }));
      const answerLabel = notation === 'solfejo' ? target.solfejoTriad : target.symbolTriad;
      return {
        id: uid,
        category: 'harmonic-field',
        categoryLabel: 'Campo Harmônico',
        prompt: `No tom de ${keyLabel} maior, qual é o acorde do grau ${target.romanTriad}?`,
        options,
        correctId: String(target.degreeIndex),
        explanation: `No campo harmônico de ${keyLabel} maior, o grau ${target.romanTriad} é ${answerLabel} (${target.qualityLabel}), com função ${target.harmonicFunction}.`,
        audioCue: { type: 'chord', midis: target.triadMidis, arpeggiated: true },
      };
    }
    const target = field[Math.floor(Math.random() * field.length)];
    const chordName = notation === 'solfejo' ? target.solfejoTriad : target.symbolTriad;
    return {
      id: uid,
      category: 'harmonic-field',
      categoryLabel: 'Função Harmônica',
      prompt: `Em ${keyLabel} maior, qual é a função harmônica do acorde ${chordName} (${target.romanTriad})?`,
      options: [
        { id: 'Tônica', label: 'Tônica (repouso)' },
        { id: 'Subdominante', label: 'Subdominante (movimento)' },
        { id: 'Dominante', label: 'Dominante (tensão)' },
      ],
      correctId: target.harmonicFunction,
      explanation: `${chordName} cumpre função de ${target.harmonicFunction}: ${target.functionDescription.toLowerCase()}.`,
      audioCue: { type: 'chord', midis: target.triadMidis, arpeggiated: false },
    };
  }

  if (category === 'pentatonic') {
    const breakdown = getScaleBreakdownForPentatonic(key);
    const subType = Math.random();
    if (subType < 0.45) {
      const avoided = breakdown.filter((d) => !d.inPentatonic);
      const target = avoided[Math.floor(Math.random() * avoided.length)];
      const included = shuffle(breakdown.filter((d) => d.inPentatonic)).slice(0, 3);
      const options = shuffle([target, ...included]).map((d) => ({
        id: String(d.scaleDegree),
        label: notation === 'solfejo' ? d.solfejo : d.cifra,
      }));
      const targetNote = notation === 'solfejo' ? target.solfejo : target.cifra;
      return {
        id: uid,
        category: 'pentatonic',
        categoryLabel: 'Pentatônica Maior',
        prompt: `Qual destas notas NÃO faz parte da escala pentatônica de ${keyLabel} maior?`,
        options,
        correctId: String(target.scaleDegree),
        explanation: `A nota ${targetNote} é o ${target.scaleDegree}º grau da escala maior. A pentatônica remove sempre o 4º e o 7º graus, mantendo 1 – 2 – 3 – 5 – 6.`,
        audioCue: { type: 'notes', midis: getPentatonicMidis(key, true) },
      };
    }
    const relMinor = field[5];
    const otherMinors = shuffle(field.filter((c) => c.degreeIndex !== 5 && c.degreeIndex !== 0)).slice(0, 3);
    const options = shuffle([relMinor, ...otherMinors]).map((c) => ({
      id: String(c.degreeIndex),
      label: `${notation === 'solfejo' ? c.rootSolfejo : c.rootName}m`,
    }));
    const relLabel = `${notation === 'solfejo' ? relMinor.rootSolfejo : relMinor.rootName}m`;
    return {
      id: uid,
      category: 'pentatonic',
      categoryLabel: 'Relativa Menor',
      prompt: `A pentatônica maior de ${keyLabel} tem exatamente as mesmas notas de qual pentatônica menor?`,
      options,
      correctId: String(relMinor.degreeIndex),
      explanation: `O 6º grau de ${keyLabel} maior é ${relLabel}. Por isso a pentatônica maior de ${keyLabel} e a menor de ${relLabel} usam os mesmos shapes simétricos no contrabaixo de 5 cordas.`,
      audioCue: { type: 'notes', midis: getPentatonicMidis(key, true) },
    };
  }

  // Ear training: identify chord quality
  const samplePool = [field[0], field[1], field[3], field[4], field[5], field[6]];
  const chosen = samplePool[Math.floor(Math.random() * samplePool.length)];
  const answerLabel =
    chosen.quality === 'major' ? 'Maior' : chosen.quality === 'minor' ? 'menor' : 'diminuto';
  const chordName = notation === 'solfejo' ? chosen.solfejoTriad : chosen.symbolTriad;
  return {
    id: uid,
    category: 'ear',
    categoryLabel: 'Treino de Ouvido',
    prompt: 'Ouça o acorde (com o baixo na fundamental) e identifique sua qualidade sonora:',
    options: [
      { id: 'major', label: 'Maior (brilhante / aberto)' },
      { id: 'minor', label: 'Menor (introspectivo / triste)' },
      { id: 'diminished', label: 'Diminuto (tenso / instável)' },
    ],
    correctId: chosen.quality,
    explanation: `O acorde tocado foi ${chordName} (${chosen.romanTriad} de ${keyLabel} maior), um acorde ${answerLabel.toLowerCase()}.`,
    audioCue: { type: 'chord', midis: chosen.triadMidis, arpeggiated: false },
  };
}
