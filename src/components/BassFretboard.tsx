import { useMemo, useState } from 'react';
import { musicAudio } from '../audio/musicAudio';
import {
  BASS_PENTATONIC_SHAPES,
  BASS_STRING_LABELS,
  BassFretNote,
  BassOverlayMode,
  ChordComplexity,
  DegreeChord,
  KeyDefinition,
  NotationMode,
  buildBassFretboardNotes,
  getBassShapeCoordinates,
} from '../theory/musicTheory';

export type FretLabelMode = 'notes' | 'degrees' | 'both';

interface BassFretboardProps {
  keyDef: KeyDefinition;
  notation: NotationMode;
  overlayMode: BassOverlayMode;
  activeChord?: DegreeChord | null;
  complexity?: ChordComplexity;
  /** Shape filter for pentatonic / major modes: 'all' or 1..5 */
  selectedShape?: 'all' | number;
  /** Show the avoided 4th and 7th scale degrees faintly in pentatonic mode */
  showAvoidedDegrees?: boolean;
  /** MIDIs actively sounding from playback or groove */
  activeMidis?: number[];
  labelMode?: FretLabelMode;
  maxFret?: number;
  /** Live quiz mode where user clicks the neck to find a target pitch class */
  quizMode?: boolean;
  quizTargetPc?: number;
  quizAnswered?: boolean;
  quizClickedCoord?: string | null;
  onNoteClick?: (note: BassFretNote) => void;
}

const FRET_INLAYS = new Set([3, 5, 7, 9, 12, 15]);
// Display strings top-to-bottom from 1st (high G, index 4) to 5th (low B, index 0)
const DISPLAY_STRING_ORDER = [4, 3, 2, 1, 0];

export function BassFretboard({
  keyDef,
  notation,
  overlayMode,
  activeChord = null,
  complexity = 'triad',
  selectedShape = 'all',
  showAvoidedDegrees = false,
  activeMidis = [],
  labelMode = 'notes',
  maxFret = 15,
  quizMode = false,
  quizTargetPc,
  quizAnswered = false,
  quizClickedCoord = null,
  onNoteClick,
}: BassFretboardProps) {
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [hoveredPc, setHoveredPc] = useState<number | null>(null);

  const activeMidiSet = useMemo(() => new Set(activeMidis), [activeMidis]);

  const notesByCoord = useMemo(() => {
    const all = buildBassFretboardNotes(keyDef, activeChord, complexity, maxFret);
    const map = new Map<string, BassFretNote>();
    all.forEach((n) => map.set(`${n.stringIndex}:${n.fret}`, n));
    return map;
  }, [keyDef, activeChord, complexity, maxFret]);

  const shapeCoords = useMemo(() => {
    if (quizMode || overlayMode !== 'pentatonic' || selectedShape === 'all') return null;
    const def = BASS_PENTATONIC_SHAPES.find((s) => s.id === selectedShape);
    if (!def) return null;
    return getBassShapeCoordinates(keyDef, def, maxFret);
  }, [keyDef, overlayMode, selectedShape, maxFret, quizMode]);

  const handlePress = (note: BassFretNote) => {
    const id = `${note.stringIndex}:${note.fret}`;
    setPressedKey(id);
    musicAudio.playNote(note.midi, 1.05, 'bass', 0.85);
    onNoteClick?.(note);
    window.setTimeout(() => {
      setPressedKey((prev) => (prev === id ? null : prev));
    }, 260);
  };

  // Layout geometry tailored cleanly for 5 thicker bass strings
  const frets = Array.from({ length: maxFret + 1 }, (_, i) => i);
  const leftPad = 60;
  const nutWidth = 44;
  const fretWidth = 58;
  const boardWidth = leftPad + nutWidth + maxFret * fretWidth + 20;
  const topPad = 34;
  const stringGap = 40;
  const boardHeight = topPad + 4 * stringGap + 44;

  const getFretX = (fret: number): number => {
    if (fret === 0) return leftPad + nutWidth / 2;
    return leftPad + nutWidth + (fret - 0.5) * fretWidth;
  };
  const getFretLineX = (fret: number): number => leftPad + nutWidth + fret * fretWidth;
  const getStringY = (displayRow: number): number => topPad + displayRow * stringGap;

  // Highlighted shape bounding box
  const shapeBox = useMemo(() => {
    if (!shapeCoords || shapeCoords.size === 0) return null;
    const shapeFrets = Array.from(shapeCoords).map((c) => Number(c.split(':')[1]));
    const minF = Math.min(...shapeFrets);
    const maxF = Math.max(...shapeFrets);
    return {
      x: minF === 0 ? leftPad + 4 : leftPad + nutWidth + (minF - 1) * fretWidth,
      width:
        (minF === 0
          ? leftPad + nutWidth + maxF * fretWidth - (leftPad + 4)
          : (maxF - minF + 1) * fretWidth),
    };
  }, [shapeCoords]);

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="min-w-[820px] rounded-xl border border-slate-200 bg-white p-2.5">
        <svg
          viewBox={`0 0 ${boardWidth} ${boardHeight}`}
          className="w-full h-auto block select-none"
          role="group"
          aria-label="Braço interativo de contrabaixo de 5 cordas (B-E-A-D-G)"
          onMouseLeave={() => setHoveredPc(null)}
        >
          {/* Warm satin maple neck surface */}
          <rect
            x={leftPad + nutWidth}
            y={topPad - 18}
            width={maxFret * fretWidth}
            height={4 * stringGap + 36}
            rx={6}
            fill="#F3EFE6"
            stroke="#D6CEBD"
            strokeWidth={1.2}
          />

          {/* Low-B visual undertone strip to emphasize the 5th string */}
          <rect
            x={leftPad + nutWidth}
            y={topPad + 3.5 * stringGap}
            width={maxFret * fretWidth}
            height={stringGap * 0.5 + 18}
            rx={0}
            fill="#E8E1D3"
            fillOpacity={0.55}
          />

          {/* Shape highlight region */}
          {shapeBox ? (
            <rect
              x={shapeBox.x}
              y={topPad - 21}
              width={shapeBox.width}
              height={4 * stringGap + 42}
              rx={8}
              fill="#1D4ED8"
              fillOpacity={0.07}
              stroke="#1D4ED8"
              strokeOpacity={0.32}
              strokeDasharray="5 4"
              strokeWidth={1.4}
            />
          ) : null}

          {/* Heavy bass nut */}
          <rect
            x={leftPad + nutWidth - 5}
            y={topPad - 18}
            width={6}
            height={4 * stringGap + 36}
            rx={1}
            fill="#1E293B"
          />

          {/* Fret wires & pearloid dots */}
          {frets.map((fret) => {
            const lineX = getFretLineX(fret);
            const labelX = getFretX(fret);
            return (
              <g key={`fret-${fret}`}>
                {fret > 0 ? (
                  <line
                    x1={lineX}
                    y1={topPad - 18}
                    x2={lineX}
                    y2={topPad + 4 * stringGap + 18}
                    stroke="#C5BBA5"
                    strokeWidth={1.8}
                  />
                ) : null}

                {FRET_INLAYS.has(fret) && fret !== 12 ? (
                  <circle
                    cx={labelX}
                    cy={topPad + 2 * stringGap}
                    r={6.5}
                    fill="#D5CCB8"
                    stroke="#C4B9A1"
                    strokeWidth={0.8}
                  />
                ) : null}

                {fret === 12 ? (
                  <>
                    <circle
                      cx={labelX}
                      cy={topPad + 1 * stringGap}
                      r={6.5}
                      fill="#D5CCB8"
                      stroke="#C4B9A1"
                      strokeWidth={0.8}
                    />
                    <circle
                      cx={labelX}
                      cy={topPad + 3 * stringGap}
                      r={6.5}
                      fill="#D5CCB8"
                      stroke="#C4B9A1"
                      strokeWidth={0.8}
                    />
                  </>
                ) : null}

                <text
                  x={labelX}
                  y={topPad + 4 * stringGap + 36}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight={FRET_INLAYS.has(fret) ? 700 : 400}
                  fill={FRET_INLAYS.has(fret) ? '#1E293B' : '#64748B'}
                  style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                >
                  {fret === 0 ? 'Solta' : fret}
                </text>
              </g>
            );
          })}

          {/* 5 Graduated wound bass strings (G lightest top -> B thickest bottom) */}
          {DISPLAY_STRING_ORDER.map((stringIdx, displayRow) => {
            const y = getStringY(displayRow);
            const strokeWidth = 1.6 + (4 - stringIdx) * 0.78; // Low B = 4.72px thick!
            const isLowB = stringIdx === 0;
            return (
              <g key={`string-${stringIdx}`}>
                <text
                  x={leftPad - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={11.5}
                  fontWeight={isLowB ? 700 : 600}
                  fill={isLowB ? '#1D4ED8' : '#334155'}
                  style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                >
                  {BASS_STRING_LABELS[stringIdx]}
                </text>
                <line
                  x1={leftPad + nutWidth - 2}
                  y1={y}
                  x2={leftPad + nutWidth + maxFret * fretWidth}
                  y2={y}
                  stroke={isLowB ? '#64748B' : '#8592A6'}
                  strokeWidth={strokeWidth}
                />
                {/* Subtle metallic string shine */}
                <line
                  x1={leftPad + nutWidth - 2}
                  y1={y - strokeWidth * 0.22}
                  x2={leftPad + nutWidth + maxFret * fretWidth}
                  y2={y - strokeWidth * 0.22}
                  stroke="#E2E8F0"
                  strokeOpacity={0.65}
                  strokeWidth={Math.max(0.6, strokeWidth * 0.2)}
                />
              </g>
            );
          })}

          {/* Interactive note markers */}
          {DISPLAY_STRING_ORDER.map((stringIdx, displayRow) => {
            const y = getStringY(displayRow);
            return frets.map((fret) => {
              const coord = `${stringIdx}:${fret}`;
              const note = notesByCoord.get(coord);
              if (!note) return null;

              const x = getFretX(fret);
              const isPlaying = pressedKey === coord || activeMidiSet.has(note.midi);
              const isHoveredOctave = hoveredPc !== null && note.pc === hoveredPc && !quizMode;

              // Determine visual state for standard modes vs quiz mode
              let shouldShowProminent = false;
              let shouldShowGhost = false;
              let isPrimaryRoot = false;
              let isFifthOrColor = false;
              let isAvoided = false;
              let quizState: 'none' | 'correct' | 'wrong' = 'none';

              if (quizMode) {
                const isClicked = quizClickedCoord === coord;
                const isTarget = quizTargetPc !== undefined && note.pc === quizTargetPc;
                if (quizAnswered && isTarget) {
                  shouldShowProminent = true;
                  quizState = 'correct';
                } else if (quizAnswered && isClicked && !isTarget) {
                  shouldShowProminent = true;
                  quizState = 'wrong';
                }
              } else {
                const isInShape = !shapeCoords || shapeCoords.has(coord);
                if (overlayMode === 'pentatonic') {
                  isPrimaryRoot = note.isKeyRoot;
                  shouldShowProminent = note.inPentatonic && isInShape;
                  shouldShowGhost =
                    (note.inPentatonic && !isInShape) ||
                    (showAvoidedDegrees && (note.scaleDegree === 4 || note.scaleDegree === 7));
                  isAvoided = showAvoidedDegrees && (note.scaleDegree === 4 || note.scaleDegree === 7);
                } else if (overlayMode === 'arpeggio') {
                  isPrimaryRoot = note.isChordRoot;
                  isFifthOrColor = note.chordIntervalLabel === '5' || note.chordIntervalLabel === 'b5';
                  shouldShowProminent = note.inActiveChord;
                } else if (overlayMode === 'root-fifth') {
                  isPrimaryRoot = note.isChordRoot;
                  isFifthOrColor = note.inRootFifthOctave && !note.isChordRoot;
                  shouldShowProminent = note.inRootFifthOctave;
                } else if (overlayMode === 'major-scale') {
                  isPrimaryRoot = note.isKeyRoot;
                  isAvoided = note.scaleDegree === 4 || note.scaleDegree === 7;
                  shouldShowProminent = note.inMajorScale;
                }
              }

              // Text inside marker
              const noteText = notation === 'solfejo' ? note.solfejo : note.cifra;
              let degText = '';
              if (overlayMode === 'arpeggio' || overlayMode === 'root-fifth') {
                degText = note.chordIntervalLabel ?? (note.isChordRoot ? 'T' : '');
              } else if (note.scaleDegree > 0) {
                degText = note.scaleDegree === 1 ? 'T' : String(note.scaleDegree);
              }

              let mainText = noteText;
              let subText = '';
              if (quizMode && quizState === 'none') {
                mainText = '';
              } else if (labelMode === 'degrees' && degText) {
                mainText = degText;
              } else if (labelMode === 'both' && degText) {
                mainText = noteText;
                subText = degText;
              }

              // Palette
              let fill = '#0F172A';
              let stroke = '#0F172A';
              let textColor = '#FFFFFF';
              let opacity = 1;
              let dash: string | undefined;

              if (quizState === 'correct') {
                fill = '#047857';
                stroke = '#065F46';
              } else if (quizState === 'wrong') {
                fill = '#DC2626';
                stroke = '#991B1B';
              } else if (isPlaying) {
                fill = '#D97706';
                stroke = '#92400E';
              } else if (shouldShowProminent && isPrimaryRoot) {
                fill = '#1D4ED8';
                stroke = '#1E3A8A';
              } else if (shouldShowProminent && overlayMode === 'root-fifth' && isFifthOrColor) {
                fill = '#047857';
                stroke = '#065F46';
              } else if (shouldShowProminent && overlayMode === 'major-scale' && isAvoided) {
                fill = '#B45309';
                stroke = '#92400E';
              } else if (shouldShowProminent) {
                fill = '#0F172A';
                stroke = '#0F172A';
              } else if (isAvoided) {
                fill = '#FFFFFF';
                stroke = '#64748B';
                textColor = '#475569';
                dash = '3 2';
              } else if (shouldShowGhost) {
                fill = '#FFFFFF';
                stroke = '#CBD5E1';
                textColor = '#94A3B8';
                opacity = 0.72;
              }

              const visible = shouldShowProminent || shouldShowGhost || isPlaying;
              const radius = shouldShowProminent || isPlaying ? 15 : 12;

              return (
                <g
                  key={coord}
                  onClick={() => handlePress(note)}
                  onMouseEnter={() => setHoveredPc(note.pc)}
                  className="cursor-pointer group"
                  role="button"
                  tabIndex={visible || quizMode ? 0 : -1}
                  aria-label={
                    quizMode && !quizAnswered
                      ? `Corda ${BASS_STRING_LABELS[stringIdx]}, casa ${fret}`
                      : `Corda ${BASS_STRING_LABELS[stringIdx]}, casa ${fret}, nota ${noteText}`
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePress(note);
                    }
                  }}
                >
                  {/* Generous click/touch target */}
                  <circle cx={x} cy={y} r={19} fill="transparent" />

                  {/* Pulse ring on active playback / octave hover */}
                  {(isPlaying || (isHoveredOctave && visible)) ? (
                    <circle
                      cx={x}
                      cy={y}
                      r={radius + 5}
                      fill="none"
                      stroke={isPlaying ? '#F59E0B' : '#2563EB'}
                      strokeWidth={2}
                      strokeOpacity={isPlaying ? 0.85 : 0.45}
                    />
                  ) : null}

                  {visible ? (
                    <g opacity={opacity}>
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isPlaying ? 2.2 : 1.4}
                        strokeDasharray={dash}
                        className="transition-transform duration-150 group-hover:scale-110"
                        style={{ transformOrigin: `${x}px ${y}px` }}
                      />
                      {subText && (shouldShowProminent || isPlaying) ? (
                        <>
                          <text
                            x={x}
                            y={y - 1.2}
                            textAnchor="middle"
                            fontSize={mainText.length > 2 ? 8 : 9.5}
                            fontWeight={600}
                            fill={textColor}
                          >
                            {mainText}
                          </text>
                          <text
                            x={x}
                            y={y + 9}
                            textAnchor="middle"
                            fontSize={7.8}
                            fill={textColor}
                            fillOpacity={0.88}
                            style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                          >
                            {subText}
                          </text>
                        </>
                      ) : (
                        <text
                          x={x}
                          y={y + 4}
                          textAnchor="middle"
                          fontSize={mainText.length > 2 ? 8.5 : 11}
                          fontWeight={shouldShowProminent || isPlaying ? 600 : 500}
                          fill={textColor}
                        >
                          {mainText}
                        </text>
                      )}
                    </g>
                  ) : (
                    /* Subtle interactive dot for non-highlighted frets / quiz mode */
                    <circle
                      cx={x}
                      cy={y}
                      r={quizMode ? 7.5 : 6}
                      fill={quizMode ? '#94A3B8' : '#64748B'}
                      opacity={quizMode ? 0.25 : 0}
                      className="transition-all duration-150 group-hover:opacity-65 group-hover:scale-125"
                      style={{ transformOrigin: `${x}px ${y}px` }}
                    />
                  )}
                </g>
              );
            });
          })}
        </svg>
      </div>
    </div>
  );
}
