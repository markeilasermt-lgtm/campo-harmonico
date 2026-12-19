import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { musicAudio } from '../audio/musicAudio';
import {
  BASS_STRING_LABELS,
  BassFretNote,
  KeyDefinition,
  NotationMode,
  QuizQuestion,
  generateQuizQuestion,
} from '../theory/musicTheory';
import { BassFretboard } from './BassFretboard';

type PracticeMode = 'all' | 'fretboard' | 'harmonic-field' | 'pentatonic' | 'ear';

interface PracticeQuizViewProps {
  keyDef: KeyDefinition;
  notation: NotationMode;
}

export function PracticeQuizView({ keyDef, notation }: PracticeQuizViewProps) {
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('all');
  const [question, setQuestion] = useState<QuizQuestion>(() =>
    generateQuizQuestion(keyDef, notation, 'fretboard'),
  );
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [clickedCoord, setClickedCoord] = useState<string | null>(null);
  const [lastClickedNote, setLastClickedNote] = useState<BassFretNote | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    setQuestion(generateQuizQuestion(keyDef, notation, practiceMode === 'all' ? 'fretboard' : practiceMode));
    setSelectedOptionId(null);
    setClickedCoord(null);
    setLastClickedNote(null);
  }, [keyDef, notation, practiceMode]);

  const playCue = (q: QuizQuestion) => {
    if (!q.audioCue) return;
    musicAudio.stopScheduled();
    if (q.audioCue.type === 'chord') {
      musicAudio.playChord(q.audioCue.midis, 1.4, {
        arpeggiated: q.audioCue.arpeggiated,
        timbre: 'piano',
        bassRootMidi: Math.max(23, q.audioCue.midis[0] - 24),
      });
    } else if (q.audioCue.type === 'bass-note') {
      musicAudio.playNote(q.audioCue.midi, 1.05, 'bass', 0.85);
    } else {
      musicAudio.playSequence(
        q.audioCue.midis.map((m) => ({ midis: [m], duration: 0.5, timbre: 'bass' as const })),
        320,
      );
    }
  };

  const handleAnswer = (optId: string) => {
    if (selectedOptionId !== null) return;
    setSelectedOptionId(optId);
    setAnsweredCount((c) => c + 1);
    if (optId === question.correctId) {
      setCorrectCount((c) => c + 1);
    }
    if (question.audioCue) {
      playCue(question);
    }
  };

  const handleFretClick = (note: BassFretNote) => {
    setLastClickedNote(note);
    if (selectedOptionId !== null) return;
    const coord = `${note.stringIndex}:${note.fret}`;
    setClickedCoord(coord);
    setSelectedOptionId(String(note.pc));
    setAnsweredCount((c) => c + 1);
    if (note.pc === question.targetPc) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    const next = generateQuizQuestion(keyDef, notation, practiceMode);
    setQuestion(next);
    setSelectedOptionId(null);
    setClickedCoord(null);
    setLastClickedNote(null);
    if (next.category === 'ear') {
      window.setTimeout(() => playCue(next), 120);
    }
  };

  const handleReset = () => {
    setAnsweredCount(0);
    setCorrectCount(0);
    setSelectedOptionId(null);
    setClickedCoord(null);
    setLastClickedNote(null);
    setQuestion(generateQuizQuestion(keyDef, notation, practiceMode));
  };

  const isAnswered = selectedOptionId !== null;
  const isCorrect = isAnswered && selectedOptionId === question.correctId;
  const keyLabel = notation === 'solfejo' ? keyDef.solfejoLabel : keyDef.label;

  return (
    <div className="space-y-7 max-w-5xl">
      <div className="space-y-2">
        <h2
          className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Prática interativa em {keyLabel} maior
        </h2>
        <p className="text-[15px] leading-relaxed text-slate-600">
          Encontre notas diretamente no braço do contrabaixo de 5 cordas ou teste seus conhecimentos de campo harmônico, pentatônica e ouvido.
        </p>
      </div>

      {/* Practice topic filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              { id: 'all', label: 'Misto' },
              { id: 'fretboard', label: 'Encontre no Braço' },
              { id: 'harmonic-field', label: 'Campo Harmônico' },
              { id: 'pentatonic', label: 'Pentatônica' },
              { id: 'ear', label: 'Treino de Ouvido' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPracticeMode(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                practiceMode === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          <span>
            Acertos: <strong className="text-slate-900">{correctCount}</strong> / {answeredCount}
          </span>
          {answeredCount > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Zerar
            </button>
          ) : null}
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-blue-700">
            {question.categoryLabel}
          </span>

          {question.audioCue ? (
            <button
              type="button"
              onClick={() => playCue(question)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                question.category === 'ear'
                  ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              {question.category === 'ear' ? 'Ouvir acorde' : 'Ouvir dica sonora'}
            </button>
          ) : null}
        </div>

        <h3 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
          {question.prompt}
        </h3>

        {question.category === 'fretboard' ? (
          <div className="space-y-3">
            <BassFretboard
              keyDef={keyDef}
              notation={notation}
              overlayMode="pentatonic"
              maxFret={12}
              quizMode
              quizTargetPc={question.targetPc}
              quizAnswered={isAnswered}
              quizClickedCoord={clickedCoord}
              onNoteClick={handleFretClick}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {isAnswered
                  ? 'Em verde: todas as casas corretas no braço (5 cordas).'
                  : 'Clique em qualquer casa (incluindo cordas soltas) para responder.'}
              </span>
              {lastClickedNote ? (
                <span className="font-mono text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md tabular-nums">
                  Você tocou: {notation === 'solfejo' ? lastClickedNote.solfejo : lastClickedNote.cifra} ({BASS_STRING_LABELS[lastClickedNote.stringIndex]}, {lastClickedNote.fret === 0 ? 'Solta' : `Casa ${lastClickedNote.fret}`})
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options.map((opt) => {
              const isPicked = selectedOptionId === opt.id;
              const isRightOption = opt.id === question.correctId;

              let cls =
                'bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-400 hover:bg-white';
              if (isAnswered) {
                if (isRightOption) {
                  cls = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                } else if (isPicked && !isRightOption) {
                  cls = 'bg-red-50 border-red-500 text-red-950';
                } else {
                  cls = 'bg-white border-slate-100 text-slate-400';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleAnswer(opt.id)}
                  className={`p-4 rounded-xl border text-left font-medium text-sm transition-all flex items-center justify-between gap-2 ${
                    isAnswered ? 'cursor-default' : 'cursor-pointer'
                  } ${cls}`}
                >
                  <span>{opt.label}</span>
                  {isAnswered && isRightOption ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : isAnswered && isPicked ? (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        {/* Immediate feedback & explanation */}
        {isAnswered ? (
          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <p
                className={`text-sm font-semibold ${
                  isCorrect ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {isCorrect ? 'Acertou!' : 'Quase lá — veja o porquê:'}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {question.explanation}
              </p>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              Próxima pergunta
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
