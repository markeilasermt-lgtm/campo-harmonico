import { useState } from 'react';
import { Play, Repeat, Square, Volume2 } from 'lucide-react';
import { musicAudio } from '../audio/musicAudio';
import {
  BASS_STRING_LABELS,
  BassFretNote,
  BassOverlayMode,
  ChordComplexity,
  DegreeChord,
  HarmonicFunction,
  KeyDefinition,
  NotationMode,
  PROGRESSIONS,
  ProgressionPreset,
  getPitchClassName,
} from '../theory/musicTheory';
import { BassFretboard } from './BassFretboard';
import { PianoKeyboard } from './PianoKeyboard';

interface HarmonicFieldViewProps {
  keyDef: KeyDefinition;
  field: DegreeChord[];
  notation: NotationMode;
  complexity: ChordComplexity;
  onComplexityChange: (c: ChordComplexity) => void;
  selectedDegreeIndex: number;
  onSelectDegree: (index: number, playSound?: boolean) => void;
  instrument: 'bass' | 'piano';
  onInstrumentChange: (inst: 'bass' | 'piano') => void;
  activeProgressionId: string | null;
  playingStepDegree: number | null;
  activeBeat: number | null;
  activeBassMidis: number[];
  onPlayChord: (chord: DegreeChord, mode?: 'chord' | 'arpeggio' | 'root-fifth') => void;
  onToggleGroove: (preset: ProgressionPreset) => void;
  onStopAudio: () => void;
  onJumpToPentatonic: () => void;
  lastPlayedNote: BassFretNote | null;
  onBassNoteClick: (note: BassFretNote) => void;
}

function getFunctionAccent(fn: HarmonicFunction) {
  if (fn === 'Tônica') {
    return {
      text: 'text-blue-700',
      activeBg: 'bg-blue-50/75',
      activeBorder: 'border-blue-600',
      label: 'Tônica',
    };
  }
  if (fn === 'Subdominante') {
    return {
      text: 'text-emerald-700',
      activeBg: 'bg-emerald-50/75',
      activeBorder: 'border-emerald-600',
      label: 'Subdominante',
    };
  }
  return {
    text: 'text-amber-700',
    activeBg: 'bg-amber-50/75',
    activeBorder: 'border-amber-600',
    label: 'Dominante',
  };
}

export function HarmonicFieldView({
  keyDef,
  field,
  notation,
  complexity,
  onComplexityChange,
  selectedDegreeIndex,
  onSelectDegree,
  instrument,
  onInstrumentChange,
  activeProgressionId,
  playingStepDegree,
  activeBeat,
  activeBassMidis,
  onPlayChord,
  onToggleGroove,
  onStopAudio,
  onJumpToPentatonic,
  lastPlayedNote,
  onBassNoteClick,
}: HarmonicFieldViewProps) {
  const [labelMode, setLabelMode] = useState<'notes' | 'degrees' | 'both'>('both');
  const [overlayMode, setOverlayMode] = useState<BassOverlayMode>('arpeggio');

  const selectedChord = field[selectedDegreeIndex] ?? field[0];
  const displayChordNotes =
    complexity === 'tetrad'
      ? notation === 'solfejo'
        ? selectedChord.tetradSolfejo
        : selectedChord.tetradNotes
      : notation === 'solfejo'
        ? selectedChord.triadSolfejo
        : selectedChord.triadNotes;
  const displayIntervals =
    complexity === 'tetrad' ? selectedChord.tetradIntervals : selectedChord.triadIntervals;
  const displayPcs =
    complexity === 'tetrad' ? selectedChord.tetradPcs : selectedChord.triadPcs;
  const displayBassMidis =
    complexity === 'tetrad'
      ? selectedChord.bassTetradArpeggioMidis
      : selectedChord.bassTriadArpeggioMidis;
  const chordName =
    complexity === 'tetrad'
      ? notation === 'solfejo'
        ? selectedChord.solfejoTetrad
        : selectedChord.symbolTetrad
      : notation === 'solfejo'
        ? selectedChord.solfejoTriad
        : selectedChord.symbolTriad;
  const roman =
    complexity === 'tetrad' ? selectedChord.romanTetrad : selectedChord.romanTriad;
  const fnAccent = getFunctionAccent(selectedChord.harmonicFunction);
  const keyLabel = notation === 'solfejo' ? keyDef.solfejoLabel : keyDef.label;

  return (
    <div className="space-y-9">
      {/* Intro row + triad/tetrad segmented control */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Campo harmônico de {keyLabel} maior no baixo
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
              Clique nos graus abaixo para ouvir a fundamental grave com o acorde, ver os arpejos no braço de 5 cordas e tocar junto com o groove.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0"
            role="group"
            aria-label="Tipo de acorde"
          >
            <button
              type="button"
              onClick={() => onComplexityChange('triad')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                complexity === 'triad'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tríades (3 notas)
            </button>
            <button
              type="button"
              onClick={() => onComplexityChange('tetrad')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                complexity === 'tetrad'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tétrades (com 7ª)
            </button>
          </div>
        </div>

        {/* 7 Diatonic Chord Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {field.map((chord) => {
            const isSelected = chord.degreeIndex === selectedDegreeIndex;
            const isSounding = playingStepDegree === chord.degreeIndex;
            const accent = getFunctionAccent(chord.harmonicFunction);
            const label =
              complexity === 'tetrad'
                ? notation === 'solfejo'
                  ? chord.solfejoTetrad
                  : chord.symbolTetrad
                : notation === 'solfejo'
                  ? chord.solfejoTriad
                  : chord.symbolTriad;
            const degRoman = complexity === 'tetrad' ? chord.romanTetrad : chord.romanTriad;

            return (
              <button
                key={chord.degreeIndex}
                type="button"
                onClick={() => onSelectDegree(chord.degreeIndex, true)}
                className={`group text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[126px] ${
                  isSounding
                    ? 'bg-amber-50 border-amber-600 ring-1 ring-amber-500 -translate-y-0.5'
                    : isSelected
                      ? `${accent.activeBg} ${accent.activeBorder} ring-1 ring-current/15`
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span
                    className={`text-xs font-semibold font-mono tabular-nums ${
                      isSounding ? 'text-amber-800' : accent.text
                    }`}
                  >
                    {degRoman}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {chord.qualityLabel}
                  </span>
                </div>

                <div className="my-2">
                  <span className="text-xl font-semibold tracking-tight text-slate-900 block truncate">
                    {label}
                  </span>
                </div>

                <div className="text-[11.5px] font-medium flex items-center justify-between gap-1">
                  <span className={isSounding ? 'text-amber-700' : accent.text}>
                    {chord.harmonicFunction}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {(notation === 'solfejo' ? chord.triadSolfejo : chord.triadNotes).join('·')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quiet color legend with text labels */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700 shrink-0" aria-hidden="true" />
            <span><strong className="font-semibold text-slate-800">Tônica</strong> (I, iii, vi) — repouso</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 shrink-0" aria-hidden="true" />
            <span><strong className="font-semibold text-slate-800">Subdominante</strong> (ii, IV) — movimento</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-700 shrink-0" aria-hidden="true" />
            <span><strong className="font-semibold text-slate-800">Dominante</strong> (V, vii°) — tensão</span>
          </div>
        </div>
      </section>

      {/* Interactive Bass Neck & Chord Inspector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 border-b border-slate-100 pb-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className={`font-semibold font-mono ${fnAccent.text}`}>Grau {roman}</span>
              <span aria-hidden="true">·</span>
              <span>Função {selectedChord.harmonicFunction}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedChord.functionDescription}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <h3
                className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {chordName}
              </h3>
              <span className="text-sm text-slate-500">
                {selectedChord.qualityLabel}
                {complexity === 'tetrad' ? ' com sétima' : ' (tríade)'}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">
              <strong className="text-slate-900">No contrabaixo:</strong> {selectedChord.bassTip}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPlayChord(selectedChord, 'chord')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Ouvir acorde
            </button>
            <button
              type="button"
              onClick={() => onPlayChord(selectedChord, 'arpeggio')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Arpejo no baixo
            </button>
            <button
              type="button"
              onClick={() => onPlayChord(selectedChord, 'root-fifth')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              T – 5 – 8ª
            </button>
          </div>
        </div>

        {/* Chord tones row + pentatonic link */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2.5">
              Notas de {chordName} no registro grave (clique para ouvir)
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {displayChordNotes.map((noteText, i) => (
                <button
                  key={`${noteText}-${i}`}
                  type="button"
                  onClick={() => musicAudio.playNote(displayBassMidis[i], 1.0, 'bass', 0.85)}
                  className={`flex flex-col items-center justify-center min-w-[62px] py-2.5 px-3 rounded-lg border transition-all cursor-pointer active:scale-95 ${
                    i === 0
                      ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span className="text-base font-semibold leading-tight">{noteText}</span>
                  <span
                    className={`text-[11px] font-mono mt-0.5 ${
                      i === 0 ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {displayIntervals[i]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 md:pl-6 md:border-l md:border-slate-100">
            <p className="text-xs font-medium text-slate-500">
              Dica para improvisar com a pentatônica de {keyLabel} maior
            </p>
            {selectedChord.avoidedDegreesInChord.length === 0 ? (
              <p className="text-sm leading-relaxed text-slate-700">
                Todas as notas da tríade de <strong>{chordName}</strong> fazem parte da pentatônica maior. Pode criar frases e viradas à vontade!
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-slate-700">
                Este acorde traz{' '}
                {selectedChord.avoidedDegreesInChord.map((deg, idx) => {
                  const n = getPitchClassName(
                    keyDef.rootPc + [0, 2, 4, 5, 7, 9, 11][deg - 1],
                    keyDef,
                  );
                  return (
                    <span key={deg}>
                      {idx > 0 ? ' e ' : ''}
                      <strong>
                        {notation === 'solfejo' ? n.solfejo : n.cifra} ({deg}º grau)
                      </strong>
                    </span>
                  );
                })}
                . Use a pentatônica como ponte e resolva na fundamental ({notation === 'solfejo' ? selectedChord.rootSolfejo : selectedChord.rootName}) no tempo 1!
              </p>
            )}
            <button
              type="button"
              onClick={onJumpToPentatonic}
              className="text-sm font-medium text-blue-700 hover:text-blue-900 underline underline-offset-4 cursor-pointer inline-block"
            >
              Estudar pentatônica de {keyLabel} nas 5 cordas
            </button>
          </div>
        </div>

        {/* Fretboard toolbar */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Overlay selector */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'arpeggio', label: 'Arpejo do acorde' },
                  { id: 'root-fifth', label: 'Tônica + 5ª + 8ª' },
                  { id: 'pentatonic', label: 'Pentatônica' },
                  { id: 'major-scale', label: 'Escala Maior' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOverlayMode(item.id);
                    onInstrumentChange('bass');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    instrument === 'bass' && overlayMode === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onInstrumentChange('piano')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  instrument === 'piano'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Teclado (ref.)
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'notes', label: 'Notas' },
                  { id: 'degrees', label: 'Graus' },
                  { id: 'both', label: 'Ambos' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLabelMode(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    labelMode === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {instrument === 'bass' ? (
            <BassFretboard
              keyDef={keyDef}
              notation={notation}
              overlayMode={overlayMode}
              activeChord={selectedChord}
              complexity={complexity}
              activeMidis={activeBassMidis}
              labelMode={labelMode}
              maxFret={15}
              onNoteClick={onBassNoteClick}
            />
          ) : (
            <PianoKeyboard
              keyDef={keyDef}
              notation={notation}
              mode="chord"
              highlightedPcs={displayPcs}
              rootPc={selectedChord.rootPc}
              activeMidis={activeBassMidis}
              labelMode={labelMode}
              startMidi={48}
              octaveCount={2}
            />
          )}

          {/* Live feedback bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-700" aria-hidden="true" />
                {overlayMode === 'pentatonic' || overlayMode === 'major-scale'
                  ? `Tônica (${keyLabel})`
                  : `Fundamental (${notation === 'solfejo' ? selectedChord.rootSolfejo : selectedChord.rootName})`}
              </span>
              {overlayMode === 'root-fifth' ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-700" aria-hidden="true" />
                  5ª justa
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900" aria-hidden="true" />
                  Notas em foco
                </span>
              )}
              <span className="text-slate-400">
                Passe o mouse para destacar todas as oitavas no braço
              </span>
            </div>

            {lastPlayedNote ? (
              <div className="font-mono text-xs text-slate-700 bg-slate-100 px-3 py-1 rounded-md tabular-nums">
                {notation === 'solfejo' ? lastPlayedNote.solfejo : lastPlayedNote.cifra}
                {' · '}
                {BASS_STRING_LABELS[lastPlayedNote.stringIndex]}
                {' · '}
                {lastPlayedNote.fret === 0 ? 'Solta' : `Casa ${lastPlayedNote.fret}`}
                {' · '}
                {Math.round(lastPlayedNote.freqHz)} Hz
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Looping Groove Progressions */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3
              className="text-xl sm:text-2xl font-semibold text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Groove em loop para praticar junto
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Inicie uma progressão com metrônomo e toque as notas acima acompanhando o compasso em {keyLabel} maior.
            </p>
          </div>
          {activeProgressionId ? (
            <button
              type="button"
              onClick={onStopAudio}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg self-start cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Parar groove
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PROGRESSIONS.map((preset) => {
            const isPlayingThis = activeProgressionId === preset.id;
            return (
              <div
                key={preset.id}
                className={`p-5 rounded-xl border transition-all flex flex-col justify-between gap-4 ${
                  isPlayingThis
                    ? 'bg-amber-50/60 border-amber-500'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">{preset.name}</span>
                    <span>{preset.style}</span>
                  </div>

                  {/* Interactive chord chips in the progression */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {preset.degrees.map((degIdx, pos) => {
                      const c = field[degIdx];
                      const cLabel =
                        complexity === 'tetrad'
                          ? notation === 'solfejo'
                            ? c.solfejoTetrad
                            : c.symbolTetrad
                          : notation === 'solfejo'
                            ? c.solfejoTriad
                            : c.symbolTriad;
                      const isCurrentBar = isPlayingThis && playingStepDegree === degIdx;
                      return (
                        <button
                          key={`${preset.id}-${pos}`}
                          type="button"
                          onClick={() => onSelectDegree(degIdx, true)}
                          className={`px-2.5 py-1 rounded-md border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                            isCurrentBar
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {cLabel}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleGroove(preset)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlayingThis
                        ? 'bg-amber-700 text-white hover:bg-amber-800'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        Parar loop
                      </>
                    ) : (
                      <>
                        <Repeat className="w-3.5 h-3.5" />
                        Tocar groove
                      </>
                    )}
                  </button>

                  {isPlayingThis && activeBeat !== null ? (
                    <div className="flex items-center gap-1.5" aria-label={`Tempo ${activeBeat + 1} de 4`}>
                      {[0, 1, 2, 3].map((b) => (
                        <span
                          key={b}
                          className={`w-6 h-6 rounded-md text-xs font-mono font-semibold flex items-center justify-center transition-all ${
                            activeBeat === b
                              ? 'bg-amber-600 text-white scale-110'
                              : 'bg-white text-slate-500 border border-slate-200'
                          }`}
                        >
                          {b + 1}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
