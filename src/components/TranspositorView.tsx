import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { musicAudio } from '../audio/musicAudio';
import {
  AccidentalPreference,
  DisplayMode,
  SONG_EXAMPLES,
  buildTransposedChordAudio,
  detectFirstKeyPc,
  transposeSongText,
} from '../theory/chordTransposer';
import { KEYS_CHROMATIC, toSolfejo } from '../theory/musicTheory';

const STORAGE_KEY = 'acorde_escala_transposer_v1';

interface SavedTransposerState {
  songText: string;
  originalKeyId: string;
  semitones: number;
  accPref: AccidentalPreference;
  displayMode: DisplayMode;
}

function loadState(): Partial<SavedTransposerState> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedTransposerState>;
  } catch {
    return {};
  }
}

interface TranspositorViewProps {
  onStudyKey: (keyId: string) => void;
}

export function TranspositorView({ onStudyKey }: TranspositorViewProps) {
  const initial = useMemo(() => loadState(), []);

  const [songText, setSongText] = useState<string>(initial.songText ?? SONG_EXAMPLES[0].content);
  const [originalKeyId, setOriginalKeyId] = useState<string>(initial.originalKeyId ?? 'G');
  const [semitones, setSemitones] = useState<number>(initial.semitones ?? 0);
  const [accPref, setAccPref] = useState<AccidentalPreference>(initial.accPref ?? 'auto');
  const [displayMode, setDisplayMode] = useState<DisplayMode>(initial.displayMode ?? 'cifra');
  const [copied, setCopied] = useState(false);
  const [playingChordIndex, setPlayingChordIndex] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);

  useEffect(() => {
    try {
      const payload: SavedTransposerState = {
        songText,
        originalKeyId,
        semitones,
        accPref,
        displayMode,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [songText, originalKeyId, semitones, accPref, displayMode]);

  useEffect(() => {
    return () => {
      musicAudio.stopScheduled();
    };
  }, []);

  const originalKeyDef =
    KEYS_CHROMATIC.find((k) => k.id === originalKeyId) ?? KEYS_CHROMATIC[0];
  const targetKeyPc = ((originalKeyDef.rootPc + semitones) % 12 + 12) % 12;
  const targetKeyDef =
    KEYS_CHROMATIC.find((k) => k.rootPc === targetKeyPc) ?? KEYS_CHROMATIC[0];

  const transposed = useMemo(
    () => transposeSongText(songText, semitones, targetKeyPc, accPref, displayMode),
    [songText, semitones, targetKeyPc, accPref, displayMode],
  );

  const handleShiftSemitones = (delta: number) => {
    setSemitones((prev) => {
      const next = prev + delta;
      if (next > 11) return next - 12;
      if (next < -11) return next + 12;
      return next;
    });
  };

  const handleSelectTargetKey = (targetId: string) => {
    const picked = KEYS_CHROMATIC.find((k) => k.id === targetId);
    if (!picked) return;
    // Shortest interval between original key and target key (-5..+6)
    let diff = (picked.rootPc - originalKeyDef.rootPc + 12) % 12;
    if (diff > 6) diff -= 12;
    setSemitones(diff);
  };

  const handleLoadExample = (exampleId: string) => {
    const ex = SONG_EXAMPLES.find((e) => e.id === exampleId);
    if (!ex) return;
    musicAudio.stopScheduled();
    setIsPlayingAll(false);
    setPlayingChordIndex(null);
    setSongText(ex.content);
    setOriginalKeyId(ex.keyLabel);
    setSemitones(0);
  };

  const handleDetectKey = () => {
    const detectedPc = detectFirstKeyPc(songText);
    const match = KEYS_CHROMATIC.find((k) => k.rootPc === detectedPc);
    if (match) {
      setOriginalKeyId(match.id);
      setSemitones(0);
    }
  };

  const handlePlaySingleChord = (mappingIndex: number) => {
    const mapping = transposed.chordMappings[mappingIndex];
    if (!mapping) return;
    musicAudio.stopScheduled();
    setIsPlayingAll(false);
    const audio = buildTransposedChordAudio(mapping.parsed, semitones);
    setPlayingChordIndex(mappingIndex);
    musicAudio.playChord(audio.chordMidis, 1.35, {
      timbre: 'piano',
      bassRootMidi: audio.bassRootMidi,
      volume: 0.4,
    });
    window.setTimeout(() => {
      setPlayingChordIndex((prev) => (prev === mappingIndex ? null : prev));
    }, 900);
  };

  const handlePlayChordSequence = () => {
    if (isPlayingAll) {
      musicAudio.stopScheduled();
      setIsPlayingAll(false);
      setPlayingChordIndex(null);
      return;
    }
    if (transposed.chordMappings.length === 0) return;
    setIsPlayingAll(true);
    const steps = transposed.chordMappings.map((m) => {
      const audio = buildTransposedChordAudio(m.parsed, semitones);
      return {
        midis: audio.chordMidis,
        duration: 1.1,
        timbre: 'piano' as const,
        bassRootMidi: audio.bassRootMidi,
        click: 'accent' as const,
      };
    });
    musicAudio.playSequence(
      steps,
      1150,
      (idx) => setPlayingChordIndex(idx),
      () => {
        setIsPlayingAll(false);
        setPlayingChordIndex(null);
      },
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transposed.plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    const blob = new Blob([transposed.plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cifra-${targetKeyDef.id.replace('#', 's')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const semiText =
    semitones === 0
      ? 'Tom original (0)'
      : `${semitones > 0 ? `+${semitones}` : semitones} ${Math.abs(semitones) === 1 ? 'semitom' : 'semitons'} (${Math.abs(semitones) / 2 === Math.floor(Math.abs(semitones) / 2) ? `${Math.abs(semitones) / 2} ${Math.abs(semitones) / 2 === 1 ? 'tom' : 'tons'}` : `${(Math.abs(semitones) / 2).toFixed(1).replace('.', ',')} tom`})`;

  const lowStringTip =
    targetKeyDef.rootPc === 11 || targetKeyDef.rootPc === 0 || targetKeyDef.rootPc === 1 || targetKeyDef.rootPc === 2
      ? `No baixo 5 cordas, a fundamental ${targetKeyDef.label} fica excelente na corda B grave (casas 0 a 3)!`
      : `A fundamental ${targetKeyDef.label} está super confortável na corda E ou na corda B grave.`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Mudar o tom da música
          </h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
            Cole uma cifra com letra ou use um exemplo abaixo. Altere o tom por semitons ou escolha o tom desejado — a letra fica intacta e você pode ouvir cada acorde no baixo de 5 cordas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStudyKey(targetKeyDef.id)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          Estudar {targetKeyDef.label} maior no baixo
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Main Transposition Control Deck */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Semitone stepper */}
          <div className="lg:col-span-4 space-y-2.5">
            <span className="text-xs font-medium text-slate-500 block">
              Ajuste rápido por semitons
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleShiftSemitones(-1)}
                className="w-11 h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Descer meio tom"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="flex-1 text-center py-2 px-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-center gap-2.5 text-lg font-semibold tabular-nums">
                  <span className="text-slate-500">{originalKeyDef.label}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className="text-blue-700 text-2xl">{targetKeyDef.label}</span>
                </div>
                <p className="text-[11.5px] font-mono text-slate-500 mt-0.5 tabular-nums">
                  {semiText}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleShiftSemitones(1)}
                className="w-11 h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Subir meio tom"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {semitones !== 0 ? (
              <button
                type="button"
                onClick={() => setSemitones(0)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Voltar ao tom original ({originalKeyDef.label})
              </button>
            ) : null}
          </div>

          {/* 12-key target selector */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-500">Escolher novo tom direto</span>
              <label className="flex items-center gap-1.5 text-slate-500">
                <span>Original:</span>
                <select
                  value={originalKeyId}
                  onChange={(e) => {
                    setOriginalKeyId(e.target.value);
                    setSemitones(0);
                  }}
                  className="bg-slate-50 border border-slate-300 rounded px-2 py-0.5 text-xs font-semibold text-slate-900 cursor-pointer"
                >
                  {KEYS_CHROMATIC.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {KEYS_CHROMATIC.map((k) => {
                const isTarget = k.rootPc === targetKeyPc;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => handleSelectTargetKey(k.id)}
                    className={`py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer tabular-nums ${
                      isTarget
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {displayMode === 'solfejo' ? toSolfejo(k.label) : k.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display mode & accidentals */}
          <div className="lg:col-span-3 space-y-3">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500 block">Exibir acordes como</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'cifra', label: 'Cifras' },
                    { id: 'solfejo', label: 'Notas' },
                    { id: 'degrees', label: 'Graus' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDisplayMode(item.id)}
                    className={`flex-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      displayMode === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500 block">Acidentes</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'sharp', label: '# Sust.' },
                    { id: 'flat', label: 'b Bemol' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAccPref(item.id)}
                    className={`flex-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      accPref === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 border-t border-slate-100 pt-3">
          <strong className="text-slate-900">Dica no baixo 5 cordas:</strong> {lowStringTip}
        </p>
      </section>

      {/* Mapped chords strip (De -> Para) with click to hear */}
      {transposed.chordMappings.length > 0 ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Acordes da música (clique para ouvir no novo tom)
            </h3>
            <button
              type="button"
              onClick={handlePlayChordSequence}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                isPlayingAll
                  ? 'bg-amber-700 text-white hover:bg-amber-800'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isPlayingAll ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  Parar sequência
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  Ouvir acordes
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {transposed.chordMappings.map((m, idx) => {
              const isPlaying = playingChordIndex === idx;
              return (
                <button
                  key={`${m.original}-${idx}`}
                  type="button"
                  onClick={() => handlePlaySingleChord(idx)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all cursor-pointer tabular-nums ${
                    isPlaying
                      ? 'bg-amber-50 border-amber-600 text-amber-900 ring-1 ring-amber-500'
                      : 'bg-white border-slate-200 hover:border-slate-400 text-slate-900'
                  }`}
                >
                  {semitones !== 0 && displayMode !== 'degrees' ? (
                    <>
                      <span className="text-xs text-slate-400 font-mono">{m.original}</span>
                      <ArrowRight className="w-3 h-3 text-slate-300" />
                    </>
                  ) : null}
                  <span className="font-semibold font-mono text-blue-700">{m.transposed}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Side-by-side Editor & Live Transposed Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Original chord sheet input */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Cifra original</h3>
              <p className="text-xs text-slate-500">Cole sua música ou edite o texto livremente</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDetectKey}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Detectar tom
              </button>
              <button
                type="button"
                onClick={() => setSongText('')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                title="Limpar cifra"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            </div>
          </div>

          <textarea
            value={songText}
            onChange={(e) => setSongText(e.target.value)}
            placeholder="Cole aqui a cifra com letra (ex: G   D/F#   Em7   C9) ou use colchetes [G]Letra..."
            spellCheck={false}
            className="flex-1 min-h-[300px] w-full rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-[13.5px] leading-relaxed text-slate-900 font-mono focus:bg-white focus:border-blue-600 focus:outline-none resize-y"
          />

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-slate-500 mr-1">Exemplos:</span>
            {SONG_EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleLoadExample(ex.id)}
                className="px-2.5 py-1 text-[11.5px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {ex.title}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Transposed interactive sheet */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Cifra no novo tom ({targetKeyDef.label})
              </h3>
              <p className="text-xs text-slate-500">
                Clique em qualquer acorde azul para ouvir o som
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar .txt
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[300px] w-full rounded-lg border border-slate-200 bg-[#FAFBFD] p-4 overflow-x-auto font-mono text-[13.5px] leading-relaxed whitespace-pre text-slate-800">
            {songText.trim().length === 0 ? (
              <p className="text-slate-400 font-sans text-sm whitespace-normal">
                Cole uma cifra ao lado ou escolha um dos exemplos abaixo para ver o resultado transposto aqui.
              </p>
            ) : (
              transposed.lines.map((line, lineIdx) => (
                <div key={lineIdx} className="min-h-[1.5em]">
                  {line.segments.map((seg, segIdx) => {
                    if (seg.type === 'text') {
                      return <span key={segIdx}>{seg.value}</span>;
                    }
                    return (
                      <button
                        key={segIdx}
                        type="button"
                        onClick={() => {
                          const audio = buildTransposedChordAudio(seg.parsed, semitones);
                          musicAudio.playChord(audio.chordMidis, 1.35, {
                            timbre: 'piano',
                            bassRootMidi: audio.bassRootMidi,
                            volume: 0.4,
                          });
                        }}
                        title={`Original: ${seg.original} — clique para ouvir`}
                        className="font-bold text-blue-700 hover:bg-blue-100 hover:text-blue-900 rounded px-0.5 transition-colors cursor-pointer"
                      >
                        {seg.value}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
