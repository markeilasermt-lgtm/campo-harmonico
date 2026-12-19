import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import { musicAudio } from './audio/musicAudio';
import {
  BassFretNote,
  ChordComplexity,
  DegreeChord,
  KEYS_CHROMATIC,
  NotationMode,
  ProgressionPreset,
  getHarmonicField,
  getKeyById,
  getPentatonicMidis,
} from './theory/musicTheory';
import { HarmonicFieldView } from './components/HarmonicFieldView';
import { PentatonicView } from './components/PentatonicView';
import { PracticeQuizView } from './components/PracticeQuizView';
import { TranspositorView } from './components/TranspositorView';

type StudyTab = 'harmonic' | 'pentatonic' | 'practice' | 'transposer';

const HASH_BY_TAB: Record<StudyTab, string> = {
  harmonic: '#campo',
  pentatonic: '#pentatonica',
  practice: '#pratica',
  transposer: '#mudar-tom',
};

function getInitialTabFromHash(): StudyTab {
  if (typeof window === 'undefined') return 'harmonic';
  const h = window.location.hash.toLowerCase();
  if (h === '#mudar-tom' || h === '#transpositor') return 'transposer';
  if (h === '#pentatonica') return 'pentatonic';
  if (h === '#pratica') return 'practice';
  return 'harmonic';
}

const STORAGE_KEY = 'acorde_escala_bass5_v1';

interface SavedPrefs {
  keyId: string;
  notation: NotationMode;
  instrument: 'bass' | 'piano';
  complexity: ChordComplexity;
  bpm: number;
}

function loadPrefs(): Partial<SavedPrefs> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedPrefs>;
  } catch {
    return {};
  }
}

export default function App() {
  const initial = useMemo(() => loadPrefs(), []);

  const [tab, setTab] = useState<StudyTab>(() => getInitialTabFromHash());
  const [keyId, setKeyId] = useState<string>(initial.keyId ?? 'C');
  const [notation, setNotation] = useState<NotationMode>(initial.notation ?? 'cifra');
  const [instrument, setInstrument] = useState<'bass' | 'piano'>(initial.instrument ?? 'bass');
  const [complexity, setComplexity] = useState<ChordComplexity>(initial.complexity ?? 'triad');
  const [bpm, setBpm] = useState<number>(initial.bpm ?? 90);
  const [selectedDegreeIndex, setSelectedDegreeIndex] = useState<number>(0);

  // Live interactive state
  const [activeProgressionId, setActiveProgressionId] = useState<string | null>(null);
  const [playingStepDegree, setPlayingStepDegree] = useState<number | null>(null);
  const [activeBackingDegree, setActiveBackingDegree] = useState<number | null>(null);
  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [isPlayingScale, setIsPlayingScale] = useState<boolean>(false);
  const [activeBassMidis, setActiveBassMidis] = useState<number[]>([]);
  const [lastPlayedNote, setLastPlayedNote] = useState<BassFretNote | null>(null);

  const keyDef = useMemo(() => getKeyById(keyId), [keyId]);
  const field = useMemo(() => getHarmonicField(keyDef), [keyDef]);

  useEffect(() => {
    try {
      const payload: SavedPrefs = { keyId, notation, instrument, complexity, bpm };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [keyId, notation, instrument, complexity, bpm]);

  useEffect(() => {
    const onHashChange = () => {
      musicAudio.stopScheduled();
      setActiveProgressionId(null);
      setPlayingStepDegree(null);
      setActiveBackingDegree(null);
      setActiveBeat(null);
      setIsPlayingScale(false);
      setActiveBassMidis([]);
      setTab(getInitialTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      musicAudio.stopScheduled();
    };
  }, []);

  const stopAllAudio = () => {
    musicAudio.stopScheduled();
    setActiveProgressionId(null);
    setPlayingStepDegree(null);
    setActiveBackingDegree(null);
    setActiveBeat(null);
    setIsPlayingScale(false);
    setActiveBassMidis([]);
  };

  const handleTabChange = (next: StudyTab) => {
    stopAllAudio();
    setTab(next);
    const nextHash = HASH_BY_TAB[next];
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  };

  const handleStudyKeyFromTransposer = (targetKeyId: string) => {
    stopAllAudio();
    setKeyId(targetKeyId);
    setSelectedDegreeIndex(0);
    setLastPlayedNote(null);
    handleTabChange('harmonic');
  };

  const handleKeyChange = (nextKeyId: string) => {
    stopAllAudio();
    setKeyId(nextKeyId);
    setSelectedDegreeIndex(0);
    setLastPlayedNote(null);
  };

  const handlePlayChord = (chord: DegreeChord, mode: 'chord' | 'arpeggio' | 'root-fifth' = 'chord') => {
    stopAllAudio();
    const chordMidis = complexity === 'tetrad' ? chord.tetradMidis : chord.triadMidis;
    if (mode === 'chord') {
      musicAudio.playChord(chordMidis, 1.5, {
        timbre: 'piano',
        bassRootMidi: chord.bassRootMidi,
        volume: 0.42,
      });
      setActiveBassMidis([chord.bassRootMidi]);
      window.setTimeout(() => setActiveBassMidis([]), 900);
      return;
    }

    const seqMidis =
      mode === 'arpeggio'
        ? complexity === 'tetrad'
          ? chord.bassTetradArpeggioMidis
          : chord.bassTriadArpeggioMidis
        : chord.bassRootFifthMidis;

    const stepMs = Math.round((60 / bpm) * 1000 * 0.55);
    musicAudio.playSequence(
      seqMidis.map((m) => ({
        midis: [m],
        duration: Math.max(0.45, (stepMs / 1000) * 1.25),
        timbre: 'bass' as const,
      })),
      stepMs,
      (idx) => setActiveBassMidis([seqMidis[idx]]),
      () => setActiveBassMidis([]),
    );
  };

  const handleSelectDegree = (index: number, playSound = false) => {
    setSelectedDegreeIndex(index);
    if (playSound && field[index] && !activeProgressionId) {
      handlePlayChord(field[index], 'chord');
    }
  };

  const handleToggleGroove = (preset: ProgressionPreset) => {
    if (activeProgressionId === preset.id) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    setActiveProgressionId(preset.id);

    const bars = preset.degrees.map((degIdx) => {
      const chord = field[degIdx];
      return {
        chordMidis: complexity === 'tetrad' ? chord.tetradMidis : chord.triadMidis,
        bassRootMidi: chord.bassRootMidi,
        degreeIndex: degIdx,
      };
    });

    musicAudio.startGrooveLoop(bars, bpm, (_barIdx, beatInBar, degreeIndex, bassMidi) => {
      setActiveBeat(beatInBar);
      setPlayingStepDegree(degreeIndex);
      setSelectedDegreeIndex(degreeIndex);
      setActiveBassMidis(bassMidi !== null ? [bassMidi] : []);
    });
  };

  const handleToggleBackingChord = (degIdx: number) => {
    if (activeBackingDegree === degIdx) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    setActiveBackingDegree(degIdx);
    const chord = field[degIdx];
    const bars = [
      {
        chordMidis: chord.triadMidis,
        bassRootMidi: chord.bassRootMidi,
        degreeIndex: degIdx,
      },
    ];
    musicAudio.startGrooveLoop(bars, bpm, (_barIdx, beatInBar, _d, bassMidi) => {
      setActiveBeat(beatInBar);
      setActiveBassMidis(bassMidi !== null ? [bassMidi] : []);
    });
  };

  const handlePlayScale = () => {
    stopAllAudio();
    setIsPlayingScale(true);
    const ascending = getPentatonicMidis(keyDef, true);
    const full = [...ascending, ...ascending.slice(0, -1).reverse()];
    const stepMs = Math.round((60 / bpm) * 1000 * 0.6);

    musicAudio.playSequence(
      full.map((m) => ({
        midis: [m],
        duration: Math.max(0.45, (stepMs / 1000) * 1.25),
        timbre: 'bass' as const,
      })),
      stepMs,
      (idx) => setActiveBassMidis([full[idx]]),
      () => {
        setIsPlayingScale(false);
        setActiveBassMidis([]);
      },
    );
  };

  const handleHeaderAction = () => {
    if (tab === 'transposer') {
      handleTabChange('harmonic');
      return;
    }
    handleTabChange('transposer');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Top Bar — 3 clean zones */}
      <header className="sticky top-0 z-30 bg-[#F7F8FA]/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('harmonic')}
            className="text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Acorde &amp; Escala
          </button>

          {/* Zone 2: Primary navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Seções de estudo">
            {(
              [
                { id: 'harmonic', label: 'Campo Harmônico' },
                { id: 'pentatonic', label: 'Pentatônica Maior' },
                { id: 'practice', label: 'Prática' },
                { id: 'transposer', label: 'Mudar Tom' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-blue-700 border-blue-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action button to open/close the key transposer page */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleHeaderAction}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'transposer'
                  ? 'bg-white text-slate-900 border border-slate-300 hover:bg-slate-50'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {tab === 'transposer' ? (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar ao estudo
                </>
              ) : (
                <>
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Mudar tom
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="md:hidden flex items-center gap-5 px-4 pb-2.5 border-t border-slate-100 pt-2 overflow-x-auto text-sm font-medium"
          aria-label="Seções de estudo"
        >
          {(
            [
              { id: 'harmonic', label: 'Campo Harmônico' },
              { id: 'pentatonic', label: 'Pentatônica' },
              { id: 'practice', label: 'Prática' },
              { id: 'transposer', label: 'Mudar Tom' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`pb-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-blue-700 border-blue-700' : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8">
        {/* Global Key, Notation & Tempo Toolbar (hidden on transposer page since it has its own key controls) */}
        {tab !== 'transposer' ? (
          <section
            className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200"
            aria-label="Configuração do tom, afinação e notação"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="font-medium text-slate-800">Contrabaixo 5 cordas (B–E–A–D–G)</span>
                <span aria-hidden="true">·</span>
                <span>{keyDef.accidentalsText}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Relativa menor:{' '}
                  <strong className="font-medium text-slate-700">
                    {notation === 'solfejo' ? `${field[5].rootSolfejo}m` : `${field[5].rootName}m`}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {KEYS_CHROMATIC.map((k) => {
                  const isActive = k.id === keyDef.id;
                  const displayLabel = notation === 'solfejo' ? k.solfejoLabel : k.label;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => handleKeyChange(k.id)}
                      className={`min-w-[44px] px-2.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        isActive
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:text-slate-900'
                      }`}
                      aria-pressed={isActive}
                    >
                      {displayLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center lg:flex-col lg:items-end gap-3 shrink-0">
              <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setNotation('cifra')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    notation === 'cifra' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cifras (C, D, E)
                </button>
                <button
                  type="button"
                  onClick={() => setNotation('solfejo')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    notation === 'solfejo' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Notas (Dó, Ré, Mi)
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
                <span>Groove:</span>
                <input
                  type="range"
                  min={60}
                  max={160}
                  step={5}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="tempo-slider w-24"
                  aria-label="Andamento em batidas por minuto"
                />
                <span className="font-mono font-semibold text-slate-900 tabular-nums w-14 text-right">
                  {bpm} BPM
                </span>
              </label>
            </div>
          </section>
        ) : null}

        {/* Active Study Module */}
        {tab === 'harmonic' ? (
          <HarmonicFieldView
            keyDef={keyDef}
            field={field}
            notation={notation}
            complexity={complexity}
            onComplexityChange={setComplexity}
            selectedDegreeIndex={selectedDegreeIndex}
            onSelectDegree={handleSelectDegree}
            instrument={instrument}
            onInstrumentChange={setInstrument}
            activeProgressionId={activeProgressionId}
            playingStepDegree={playingStepDegree}
            activeBeat={activeBeat}
            activeBassMidis={activeBassMidis}
            onPlayChord={handlePlayChord}
            onToggleGroove={handleToggleGroove}
            onStopAudio={stopAllAudio}
            onJumpToPentatonic={() => handleTabChange('pentatonic')}
            lastPlayedNote={lastPlayedNote}
            onBassNoteClick={setLastPlayedNote}
          />
        ) : tab === 'pentatonic' ? (
          <PentatonicView
            keyDef={keyDef}
            field={field}
            notation={notation}
            instrument={instrument}
            onInstrumentChange={setInstrument}
            bpm={bpm}
            onBpmChange={setBpm}
            isPlayingScale={isPlayingScale}
            activeBassMidis={activeBassMidis}
            activeBackingDegree={activeBackingDegree}
            activeBeat={activeBeat}
            onPlayScale={handlePlayScale}
            onToggleBackingChord={handleToggleBackingChord}
            onStopAudio={stopAllAudio}
            lastPlayedNote={lastPlayedNote}
            onBassNoteClick={setLastPlayedNote}
          />
        ) : tab === 'transposer' ? (
          <TranspositorView onStudyKey={handleStudyKeyFromTransposer} />
        ) : (
          <PracticeQuizView keyDef={keyDef} notation={notation} />
        )}
      </main>

      <footer className="border-t border-slate-200/80 py-6 mt-8">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Acorde &amp; Escala · Estudo prático para contrabaixo de 5 cordas (B–E–A–D–G)</span>
          <span>Clique em qualquer casa ou grau para ouvir o som</span>
        </div>
      </footer>
    </div>
  );
}
