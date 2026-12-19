import { useState } from 'react';
import { Play, Repeat, Square, Volume2 } from 'lucide-react';
import { musicAudio } from '../audio/musicAudio';
import {
  BASS_PENTATONIC_SHAPES,
  BASS_STRING_LABELS,
  BassFretNote,
  BassOverlayMode,
  DegreeChord,
  KeyDefinition,
  NotationMode,
  getPentatonicPitchClasses,
  getScaleBreakdownForPentatonic,
} from '../theory/musicTheory';
import { BassFretboard } from './BassFretboard';
import { PianoKeyboard } from './PianoKeyboard';

interface PentatonicViewProps {
  keyDef: KeyDefinition;
  field: DegreeChord[];
  notation: NotationMode;
  instrument: 'bass' | 'piano';
  onInstrumentChange: (inst: 'bass' | 'piano') => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  isPlayingScale: boolean;
  activeBassMidis: number[];
  activeBackingDegree: number | null;
  activeBeat: number | null;
  onPlayScale: () => void;
  onToggleBackingChord: (degreeIndex: number) => void;
  onStopAudio: () => void;
  lastPlayedNote: BassFretNote | null;
  onBassNoteClick: (note: BassFretNote) => void;
}

export function PentatonicView({
  keyDef,
  field,
  notation,
  instrument,
  onInstrumentChange,
  bpm,
  onBpmChange,
  isPlayingScale,
  activeBassMidis,
  activeBackingDegree,
  activeBeat,
  onPlayScale,
  onToggleBackingChord,
  onStopAudio,
  lastPlayedNote,
  onBassNoteClick,
}: PentatonicViewProps) {
  const [selectedShape, setSelectedShape] = useState<'all' | number>(1);
  const [overlayMode, setOverlayMode] = useState<BassOverlayMode>('pentatonic');
  const [showAvoidedDegrees, setShowAvoidedDegrees] = useState(true);
  const [labelMode, setLabelMode] = useState<'notes' | 'degrees' | 'both'>('both');

  const breakdown = getScaleBreakdownForPentatonic(keyDef);
  const pentatonicPcs = getPentatonicPitchClasses(keyDef);
  const relMinor = field[5];
  const relMinorName = notation === 'solfejo' ? `${relMinor.rootSolfejo}m` : `${relMinor.rootName}m`;
  const keyLabel = notation === 'solfejo' ? keyDef.solfejoLabel : keyDef.label;

  const activeShapeDef =
    selectedShape === 'all' ? null : BASS_PENTATONIC_SHAPES.find((s) => s.id === selectedShape) ?? null;

  const baseBassRoot = keyDef.rootPc === 11 ? 23 : 24 + keyDef.rootPc;

  return (
    <div className="space-y-9">
      {/* Header + 7 -> 5 Formula */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Pentatônica de {keyLabel} maior no baixo 5 cordas
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
              Retire o <strong>4º</strong> e o <strong>7º graus</strong> da escala maior e sobram 5 notas simétricas (<strong>1 – 2 – 3 – 5 – 6</strong>) que correm iguais por todas as 5 cordas (afinação em quartas: B–E–A–D–G).
            </p>
          </div>

          <button
            type="button"
            onClick={isPlayingScale ? onStopAudio : onPlayScale}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto ${
              isPlayingScale
                ? 'bg-amber-700 text-white hover:bg-amber-800'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {isPlayingScale ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Parar escala
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Tocar no baixo
              </>
            )}
          </button>
        </div>

        {/* Visual 7-degree formula strip */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {breakdown.map((deg) => {
              const midi = baseBassRoot + deg.semitoneOffset;
              const isPlaying = activeBassMidis.some((m) => m % 12 === deg.pc);
              const noteText = notation === 'solfejo' ? deg.solfejo : deg.cifra;
              const isRoot = deg.scaleDegree === 1;

              return (
                <button
                  key={deg.scaleDegree}
                  type="button"
                  onClick={() => musicAudio.playNote(midi, 0.95, 'bass', 0.85)}
                  className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer flex flex-col justify-between min-h-[100px] active:scale-[0.98] ${
                    isPlaying
                      ? 'bg-amber-50 border-amber-600 ring-1 ring-amber-500 -translate-y-0.5'
                      : isRoot
                        ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                        : deg.inPentatonic
                          ? 'bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-900'
                          : 'bg-white border-dashed border-slate-300 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={isRoot ? 'text-blue-100' : deg.inPentatonic ? 'text-slate-600' : 'text-slate-400'}>
                      {deg.scaleDegree}º grau
                    </span>
                    {!deg.inPentatonic ? (
                      <span className="text-[10px] font-sans font-medium text-slate-500">
                        fora
                      </span>
                    ) : null}
                  </div>

                  <span
                    className={`text-2xl font-semibold tracking-tight block my-1 ${
                      !deg.inPentatonic ? 'line-through decoration-slate-400' : ''
                    }`}
                  >
                    {noteText}
                  </span>

                  <span
                    className={`text-[11px] leading-snug ${
                      isRoot ? 'text-blue-100' : deg.inPentatonic ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  >
                    {deg.inPentatonic ? deg.intervalLabel : 'Eliminada'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-sm text-slate-600">
            <p>
              <strong className="text-slate-900">Vantagem das 5 cordas:</strong> sem o salto de terça maior da guitarra, os 5 shapes da pentatônica de <strong>{keyLabel} maior</strong> (= <strong>{relMinorName} menor</strong>) mantêm a mesma lógica geométrica até a corda B grave!
            </p>
            <button
              type="button"
              onClick={() => onToggleBackingChord(5)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Groove em {relMinorName}
            </button>
          </div>
        </div>
      </section>

      {/* Main Interactive 5-String Bass Stage */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Overlay mode & instrument switch */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setOverlayMode('pentatonic');
                onInstrumentChange('bass');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                instrument === 'bass' && overlayMode === 'pentatonic'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pentatônica
            </button>
            <button
              type="button"
              onClick={() => {
                setOverlayMode('major-scale');
                onInstrumentChange('bass');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                instrument === 'bass' && overlayMode === 'major-scale'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Escala Maior (7 notas)
            </button>
            <button
              type="button"
              onClick={() => {
                setOverlayMode('root-fifth');
                onInstrumentChange('bass');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                instrument === 'bass' && overlayMode === 'root-fifth'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tônica + 5ª + 8ª
            </button>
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

          <div className="flex flex-wrap items-center gap-4">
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

            <label className="flex items-center gap-2.5 text-xs text-slate-600 whitespace-nowrap">
              <span>Tempo:</span>
              <input
                type="range"
                min={60}
                max={160}
                step={5}
                value={bpm}
                onChange={(e) => onBpmChange(Number(e.target.value))}
                className="tempo-slider w-24"
                aria-label="Andamento em batidas por minuto"
              />
              <span className="font-mono font-semibold text-slate-900 tabular-nums w-14">
                {bpm} BPM
              </span>
            </label>
          </div>
        </div>

        {/* Shape selector for 5-string Bass Pentatonic */}
        {instrument === 'bass' && overlayMode === 'pentatonic' ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedShape('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedShape === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                Braço inteiro
              </button>
              {BASS_PENTATONIC_SHAPES.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => setSelectedShape(shape.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedShape === shape.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {shape.shortName}
                </button>
              ))}

              <label className="ml-auto inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none py-1">
                <input
                  type="checkbox"
                  checked={showAvoidedDegrees}
                  onChange={(e) => setShowAvoidedDegrees(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                Mostrar 4º e 7º graus (tracejados)
              </label>
            </div>

            {activeShapeDef ? (
              <p className="text-sm text-slate-600">
                <strong className="text-slate-900">{activeShapeDef.name}:</strong>{' '}
                {activeShapeDef.description}
              </p>
            ) : (
              <p className="text-sm text-slate-600">
                Mapa completo da pentatônica de {keyLabel} maior até a 15ª casa nas 5 cordas. Clique em qualquer casa para ouvir o som do baixo.
              </p>
            )}
          </div>
        ) : null}

        {/* Interactive Diagram */}
        {instrument === 'bass' ? (
          <BassFretboard
            keyDef={keyDef}
            notation={notation}
            overlayMode={overlayMode}
            activeChord={activeBackingDegree !== null ? field[activeBackingDegree] : field[0]}
            selectedShape={selectedShape}
            showAvoidedDegrees={showAvoidedDegrees}
            activeMidis={activeBassMidis}
            labelMode={labelMode}
            maxFret={15}
            onNoteClick={onBassNoteClick}
          />
        ) : (
          <PianoKeyboard
            keyDef={keyDef}
            notation={notation}
            mode="pentatonic"
            highlightedPcs={pentatonicPcs}
            rootPc={keyDef.rootPc}
            showAvoidedDegrees={showAvoidedDegrees}
            activeMidis={activeBassMidis}
            labelMode={labelMode}
            startMidi={48}
            octaveCount={2}
          />
        )}

        {/* Legend & Live Readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-700" aria-hidden="true" />
              Tônica ({keyLabel})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900" aria-hidden="true" />
              Pentatônica (2, 3, 5, 6)
            </span>
            {overlayMode === 'major-scale' ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-700" aria-hidden="true" />
                4º e 7º graus (sensíveis)
              </span>
            ) : showAvoidedDegrees && overlayMode === 'pentatonic' ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full border border-dashed border-slate-500 bg-white" aria-hidden="true" />
                4º e 7º graus (fora)
              </span>
            ) : null}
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
          ) : (
            <span className="text-slate-400">
              Clique em qualquer casa para ouvir o som do baixo
            </span>
          )}
        </div>
      </section>

      {/* Interactive Groove Jam Strip */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3
              className="text-xl sm:text-2xl font-semibold text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Base em loop para solar por cima
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Ligue o acompanhamento de um acorde do campo harmônico e clique nas notas da pentatônica acima para criar suas próprias frases.
            </p>
          </div>

          {activeBackingDegree !== null && activeBeat !== null ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1" aria-label={`Tempo ${activeBeat + 1} de 4`}>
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
              <button
                type="button"
                onClick={onStopAudio}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                Parar
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {field.slice(0, 6).map((chord) => {
            const label = notation === 'solfejo' ? chord.solfejoTriad : chord.symbolTriad;
            const isPlayingThis = activeBackingDegree === chord.degreeIndex;
            return (
              <button
                key={chord.degreeIndex}
                type="button"
                onClick={() => onToggleBackingChord(chord.degreeIndex)}
                className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer ${
                  isPlayingThis
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                }`}
              >
                {isPlayingThis ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Repeat className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span className="font-mono text-xs opacity-80">{chord.romanTriad}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
