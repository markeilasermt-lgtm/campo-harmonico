import { useState } from 'react';
import { musicAudio } from '../audio/musicAudio';
import {
  KeyDefinition,
  MAJOR_INTERVALS,
  NotationMode,
  getPitchClassName,
} from '../theory/musicTheory';

export type PianoLabelMode = 'notes' | 'degrees' | 'both';

interface PianoKeyboardProps {
  keyDef: KeyDefinition;
  notation: NotationMode;
  mode: 'chord' | 'pentatonic';
  /** Pitch classes to highlight as primary notes (e.g. chord tones or pentatonic notes) */
  highlightedPcs: number[];
  /** Root pitch class (defaults to keyDef.rootPc for pentatonic, or chord root for chord mode) */
  rootPc: number;
  /** Optional MIDI notes currently being played back sequentially */
  activeMidis?: number[];
  /** Show the avoided 4th and 7th degrees faintly in pentatonic mode */
  showAvoidedDegrees?: boolean;
  labelMode?: PianoLabelMode;
  startMidi?: number; // Default 48 (C3)
  octaveCount?: number; // Default 2 (24 keys)
  onNoteClick?: (midi: number, pc: number) => void;
}

const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const DEGREE_LABELS = ['1', '2', '3', '4', '5', '6', '7'];

export function PianoKeyboard({
  keyDef,
  notation,
  mode,
  highlightedPcs,
  rootPc,
  activeMidis = [],
  showAvoidedDegrees = false,
  labelMode = 'notes',
  startMidi = 48,
  octaveCount = 2,
  onNoteClick,
}: PianoKeyboardProps) {
  const [pressedMidi, setPressedMidi] = useState<number | null>(null);

  const highlightSet = new Set(highlightedPcs.map((p) => ((p % 12) + 12) % 12));
  const activeMidiSet = new Set(activeMidis);
  const scaleDegreeByPc = new Map<number, number>();
  MAJOR_INTERVALS.forEach((offset, idx) => {
    scaleDegreeByPc.set((keyDef.rootPc + offset) % 12, idx + 1);
  });

  const endMidi = startMidi + octaveCount * 12;
  const allMidis: number[] = [];
  for (let m = startMidi; m < endMidi; m++) {
    allMidis.push(m);
  }
  const whiteMidis = allMidis.filter((m) => WHITE_PCS.has(m % 12));
  const whiteWidthPercent = 100 / whiteMidis.length;

  const getLabel = (pc: number, isChordRoot: boolean): { main: string; sub?: string } => {
    const names = getPitchClassName(pc, keyDef);
    const noteText = notation === 'solfejo' ? names.solfejo : names.cifra;
    const deg = scaleDegreeByPc.get(pc);
    const degText = mode === 'chord' && isChordRoot ? 'T' : deg ? DEGREE_LABELS[deg - 1] : '';

    if (labelMode === 'degrees') {
      return { main: degText || noteText };
    }
    if (labelMode === 'both') {
      return { main: noteText, sub: degText };
    }
    return { main: noteText };
  };

  const handlePress = (midi: number) => {
    setPressedMidi(midi);
    musicAudio.playNote(midi, 0.9, 'piano', 0.72);
    onNoteClick?.(midi, midi % 12);
    window.setTimeout(() => {
      setPressedMidi((prev) => (prev === midi ? null : prev));
    }, 180);
  };

  const getMarkerStyle = (pc: number, midi: number) => {
    const isPlaying = activeMidiSet.has(midi) || pressedMidi === midi;
    const isRoot = pc === rootPc;
    const isHighlighted = highlightSet.has(pc);
    const deg = scaleDegreeByPc.get(pc);
    const isAvoided = mode === 'pentatonic' && (deg === 4 || deg === 7);

    if (isPlaying) {
      return 'bg-amber-600 text-white ring-2 ring-amber-300 scale-105';
    }
    if (isRoot && isHighlighted) {
      return 'bg-blue-700 text-white';
    }
    if (isHighlighted) {
      return 'bg-slate-800 text-white';
    }
    if (isAvoided && showAvoidedDegrees) {
      return 'bg-white text-slate-500 border border-dashed border-slate-400';
    }
    return null;
  };

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div
        className="relative min-w-[540px] h-44 select-none rounded-lg border border-slate-300 bg-slate-200 p-1"
        role="group"
        aria-label="Teclado interativo de piano"
      >
        {/* White keys */}
        <div className="flex h-full w-full gap-[2px]">
          {whiteMidis.map((midi) => {
            const pc = midi % 12;
            const isHighlighted = highlightSet.has(pc);
            const isPlaying = activeMidiSet.has(midi) || pressedMidi === midi;
            const deg = scaleDegreeByPc.get(pc);
            const isAvoided = mode === 'pentatonic' && (deg === 4 || deg === 7);
            const showDot = isHighlighted || isPlaying || (isAvoided && showAvoidedDegrees);
            const label = getLabel(pc, pc === rootPc);
            const noteInfo = getPitchClassName(pc, keyDef);
            const markerCls = getMarkerStyle(pc, midi);

            return (
              <button
                key={midi}
                type="button"
                onClick={() => handlePress(midi)}
                title={`Ouvir ${notation === 'solfejo' ? noteInfo.solfejo : noteInfo.cifra}`}
                className={`relative flex-1 h-full rounded-b-[6px] rounded-t-[2px] border border-slate-300/80 transition-colors duration-100 flex flex-col items-center justify-end pb-2.5 cursor-pointer ${
                  isPlaying
                    ? 'bg-amber-50'
                    : isHighlighted && pc === rootPc
                      ? 'bg-blue-50/80 hover:bg-blue-50'
                      : isHighlighted
                        ? 'bg-slate-50 hover:bg-slate-100'
                        : 'bg-white hover:bg-slate-50'
                }`}
              >
                {showDot && markerCls ? (
                  <span
                    className={`flex flex-col items-center justify-center rounded-full transition-transform duration-150 ${
                      labelMode === 'both' ? 'w-8 h-9 rounded-lg' : 'w-7 h-7'
                    } ${markerCls}`}
                  >
                    <span className="text-[11px] font-semibold leading-none tabular-nums">
                      {label.main}
                    </span>
                    {label.sub ? (
                      <span className="text-[9px] leading-tight opacity-85 font-mono">
                        {label.sub}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium leading-none">
                    {notation === 'solfejo' ? noteInfo.solfejo : noteInfo.cifra}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Black keys positioned accurately between white keys */}
        {whiteMidis.slice(0, -1).map((whiteMidi, idx) => {
          const blackMidi = whiteMidi + 1;
          if (WHITE_PCS.has(blackMidi % 12)) return null;

          const pc = blackMidi % 12;
          const isHighlighted = highlightSet.has(pc);
          const isPlaying = activeMidiSet.has(blackMidi) || pressedMidi === blackMidi;
          const deg = scaleDegreeByPc.get(pc);
          const isAvoided = mode === 'pentatonic' && (deg === 4 || deg === 7);
          const showDot = isHighlighted || isPlaying || (isAvoided && showAvoidedDegrees);
          const label = getLabel(pc, pc === rootPc);
          const noteInfo = getPitchClassName(pc, keyDef);
          const markerCls = getMarkerStyle(pc, blackMidi);

          const leftPercent = (idx + 1) * whiteWidthPercent;

          return (
            <button
              key={blackMidi}
              type="button"
              onClick={() => handlePress(blackMidi)}
              title={`Ouvir ${notation === 'solfejo' ? noteInfo.solfejo : noteInfo.cifra}`}
              style={{
                left: `calc(${leftPercent}% - ${whiteWidthPercent * 0.34}%)`,
                width: `${whiteWidthPercent * 0.68}%`,
              }}
              className={`absolute top-1 h-[58%] z-10 rounded-b-[5px] rounded-t-[2px] border border-slate-900 shadow-sm transition-colors duration-100 flex flex-col items-center justify-end pb-2 cursor-pointer ${
                isPlaying
                  ? 'bg-amber-900'
                  : isHighlighted && pc === rootPc
                    ? 'bg-slate-800'
                    : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {showDot && markerCls ? (
                <span
                  className={`flex flex-col items-center justify-center rounded-full transition-transform duration-150 ${
                    labelMode === 'both' ? 'w-7 h-8 rounded-md' : 'w-6 h-6'
                  } ${
                    isPlaying
                      ? 'bg-amber-500 text-white'
                      : pc === rootPc && isHighlighted
                        ? 'bg-blue-500 text-white'
                        : isHighlighted
                          ? 'bg-white text-slate-900'
                          : 'bg-slate-800 text-slate-300 border border-dashed border-slate-400'
                  }`}
                >
                  <span className="text-[9.5px] font-semibold leading-none tabular-nums">
                    {label.main}
                  </span>
                  {label.sub ? (
                    <span className="text-[8px] leading-tight opacity-85 font-mono">
                      {label.sub}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
