import React, { useEffect, useState } from 'react';
import { AnsweredRecord, Difficulty, Question } from '../../types/game';
import { DIFFICULTY_CONFIG } from '../../core/utils';
import { sound } from '../../core/audio';
import { CheckCircle2, Clock, Lightbulb, XCircle } from 'lucide-react';

interface Props {
  question: Question;
  difficulty: Difficulty;
  title?: string;
  subtitle?: string;
  accentColor?: string;
  onResolve: (correct: boolean, record: AnsweredRecord) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionModalOverlay: React.FC<Props> = ({
  question,
  difficulty,
  title = 'Desafio de Conhecimento',
  subtitle,
  accentColor = '#00E5FF',
  onResolve,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const [timeLeft, setTimeLeft] = useState(cfg.timeSec);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setTimeLeft(cfg.timeSec);
    setSelected(null);
    setShowHint(false);
  }, [question.id, cfg.timeSec]);

  useEffect(() => {
    if (selected !== null) return;
    if (timeLeft <= 0) {
      sound.playWrong();
      setSelected(-1);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [timeLeft, selected]);

  const handleChoose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === question.correta) sound.playCorrect();
    else sound.playWrong();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selected === null && ['1', '2', '3', '4'].includes(e.key)) {
        handleChoose(Number(e.key) - 1);
      } else if (selected !== null && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const isCorrect = selected === question.correta;
        onResolve(isCorrect, {
          questionId: question.id,
          enunciado: question.enunciado,
          selectedLabel: selected === -1 ? 'Tempo esgotado' : question.alternativas[selected],
          correctLabel: question.alternativas[question.correta],
          correct: isCorrect,
          explicacao: question.explicacao,
          subtopico: question.subtopico,
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const confirmNext = () => {
    if (selected === null) return;
    const isCorrect = selected === question.correta;
    sound.playClick();
    onResolve(isCorrect, {
      questionId: question.id,
      enunciado: question.enunciado,
      selectedLabel: selected === -1 ? 'Tempo esgotado' : question.alternativas[selected],
      correctLabel: question.alternativas[question.correta],
      correct: isCorrect,
      explicacao: question.explicacao,
      subtopico: question.subtopico,
    });
  };

  const isCorrect = selected === question.correta;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
      <div
        style={{ borderColor: accentColor }}
        className="w-full max-w-xl rounded-2xl bg-[#0B0A1F] text-[#F4E9D0] border-2 shadow-[0_0_50px_rgba(0,0,0,0.85)] p-4 sm:p-6 animate-pop-in max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p
              style={{ color: accentColor }}
              className="font-mono text-[11px] font-bold uppercase tracking-wider"
            >
              {title}
            </p>
            {subtitle && <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>}
          </div>
          <div
            className={`inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold px-2.5 py-1 rounded-lg border shrink-0 tabular-nums ${
              timeLeft <= 6
                ? 'border-rose-500 text-rose-300 bg-rose-950/60'
                : 'border-cyan-500/40 text-cyan-300 bg-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {timeLeft}s
          </div>
        </div>

        <h3 className="font-display font-bold text-base sm:text-lg text-white leading-snug mb-4">
          {question.enunciado}
        </h3>

        <div className="grid grid-cols-1 gap-2">
          {question.alternativas.map((alt, i) => {
            let stateClasses =
              'border-slate-700 bg-slate-900/80 hover:border-cyan-400 hover:bg-slate-800/90 text-slate-100';
            if (selected !== null) {
              if (i === question.correta) {
                stateClasses = 'border-emerald-400 bg-emerald-950/80 text-emerald-100';
              } else if (i === selected) {
                stateClasses = 'border-rose-400 bg-rose-950/80 text-rose-100';
              } else {
                stateClasses = 'border-slate-800 bg-slate-950/50 text-slate-500 opacity-60';
              }
            }
            return (
              <button
                key={i}
                type="button"
                disabled={selected !== null}
                onClick={() => handleChoose(i)}
                className={`text-left w-full px-3.5 py-2.5 rounded-xl border-2 transition-all flex items-center gap-3 cursor-pointer disabled:cursor-default ${stateClasses}`}
              >
                <span className="w-7 h-7 rounded-lg bg-black/40 border border-white/15 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {LETTERS[i]}
                </span>
                <span className="text-sm font-medium leading-snug">{alt}</span>
              </button>
            );
          })}
        </div>

        {cfg.hintsAllowed > 0 && selected === null && (
          <div className="mt-3 flex items-center gap-2">
            {!showHint ? (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" /> Mostrar dica
              </button>
            ) : (
              <p className="text-xs text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded-lg px-3 py-1.5">
                Dica: {question.dica}
              </p>
            )}
          </div>
        )}

        {selected !== null && (
          <div className="mt-4 pt-3.5 border-t border-slate-700/80">
            <div className="flex items-start gap-2 mb-3">
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p
                  className={`font-display font-bold text-sm ${
                    isCorrect ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {isCorrect
                    ? 'Resposta correta!'
                    : selected === -1
                      ? 'Tempo esgotado!'
                      : 'Resposta incorreta'}
                </p>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                  {question.explicacao}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={confirmNext}
              style={{ backgroundColor: accentColor }}
              className="btn-tactile w-full py-2.5 rounded-xl text-slate-950 font-display font-extrabold text-sm border-b-4 border-black/30 cursor-pointer"
            >
              Continuar no jogo
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
