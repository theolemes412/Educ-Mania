import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsweredRecord, GameEngineProps, Question } from '../../types/game';
import { INVESTIGATION_CASES } from '../../data/extraChallenges';
import { generateMathProblem, MathProblem } from '../../core/mathGen';
import { DIFFICULTY_CONFIG, computeStars, normalizeText } from '../../core/utils';
import { sound } from '../../core/audio';
import { FolderOpen, Terminal as TerminalIcon, X } from 'lucide-react';

interface LogLine {
  id: number;
  text: string;
  tone: 'sys' | 'ok' | 'warn' | 'cmd' | 'ask';
}

type PromptState =
  | { kind: 'menu' }
  | { kind: 'password-math'; fileIdx: number; problem: MathProblem }
  | { kind: 'password-quiz'; fileIdx: number; question: Question }
  | { kind: 'accuse' }
  | { kind: 'done' };

export const LaRataAladaGame: React.FC<GameEngineProps> = ({
  area,
  difficulty,
  questions,
  onFinish,
  endless = false,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const kase = INVESTIGATION_CASES[area.id];
  const pool = useMemo(() => questions.slice(0, 10), [questions]);
  const isMath = area.id === 'matematica';

  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const lineIdRef = useRef(1);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [lines, setLines] = useState<LogLine[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [prompt, setPrompt] = useState<PromptState>({ kind: 'menu' });
  const [unlockedFiles, setUnlockedFiles] = useState<number[]>([]);
  const [clues, setClues] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [qCursor, setQCursor] = useState(0);
  const [showDossier, setShowDossier] = useState(false);

  const pushLog = useCallback((text: string, tone: LogLine['tone'] = 'sys') => {
    lineIdRef.current += 1;
    setLines((prev) => [...prev, { id: lineIdRef.current, text, tone }]);
  }, []);

  const showMenu = useCallback(
    (unlocked: number[]) => {
      pushLog('────────────────────────────────────────', 'sys');
      pushLog('>> ABRIR ARQUIVOS — DIGITE O NÚMERO:', 'ask');
      kase.arquivos.forEach((f, idx) => {
        const isOpen = unlocked.includes(idx);
        const tag = !f.bloqueado || isOpen ? '[ABERTO]' : '[SENHA] ';
        pushLog(`   [${idx + 1}] ${tag} ${f.nome}`, isOpen || !f.bloqueado ? 'ok' : 'warn');
      });
      pushLog(`   [${kase.arquivos.length + 1}] ACUSAR RESPONSÁVEL`, 'warn');
    },
    [kase.arquivos, pushLog]
  );

  // Initial terminal boot sequence
  useEffect(() => {
    setLines([]);
    lineIdRef.current = 1;
    const init: LogLine[] = [
      { id: 1, text: `>> CONEXÃO ESTABELECIDA :: ${kase.codinome}`, tone: 'ok' },
      { id: 2, text: `>> CASO: ${kase.titulo.toUpperCase()}`, tone: 'sys' },
      { id: 3, text: `>> ${kase.briefing}`, tone: 'sys' },
      { id: 4, text: '>> RESPONDA APENAS DIGITANDO O NÚMERO OU A RESPOSTA E PRESSIONE ENTER.', tone: 'ok' },
    ];
    setLines(init);
    lineIdRef.current = 5;
    window.setTimeout(() => showMenu([]), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kase.codinome]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const finishCase = useCallback(
    (won: boolean, fScore: number, fCorrect: number, fWrong: number, fRecords: AnsweredRecord[]) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const total = Math.max(1, fCorrect + fWrong);
      const acc = fCorrect / total;
      onFinish({
        completed: won,
        score: Math.round(fScore * cfg.scoreMult),
        correctCount: fCorrect,
        wrongCount: fWrong,
        maxCombo: fCorrect,
        timeSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        stars: computeStars(acc, won),
        records: fRecords,
        bonusLabel: won ? `Caso solucionado: ${kase.codinome}` : 'Tentativas esgotadas',
      });
    },
    [cfg.scoreMult, kase.codinome, onFinish]
  );

  const unlockFileSuccess = useCallback(
    (fileIdx: number, rec?: AnsweredRecord) => {
      const file = kase.arquivos[fileIdx];
      const nextUnlocked = unlockedFiles.includes(fileIdx) ? unlockedFiles : [...unlockedFiles, fileIdx];
      setUnlockedFiles(nextUnlocked);
      if (rec) setRecords((prev) => [...prev, rec]);
      setCorrect((c) => c + 1);
      setScore((s) => s + 180);

      pushLog(`>> ARQUIVO DESBLOQUEADO: ${file.nome}`, 'ok');
      file.conteudo.split('\n').forEach((l) => pushLog(`   ${l}`, 'sys'));
      if (!clues.includes(file.pistaRevelada)) {
        setClues((prev) => [...prev, file.pistaRevelada]);
        pushLog(`>> PISTA REVELADA: ${file.pistaRevelada}`, 'ok');
      }
      sound.playCorrect();
      setPrompt({ kind: 'menu' });
      window.setTimeout(() => showMenu(nextUnlocked), 220);
    },
    [clues, kase.arquivos, pushLog, showMenu, unlockedFiles]
  );

  const handleWrongAttempt = useCallback(
    (msg: string, rec?: AnsweredRecord) => {
      const nw = wrong + 1;
      const nl = lives - 1;
      setWrong(nw);
      setLives(nl);
      if (rec) setRecords((prev) => [...prev, rec]);
      pushLog(`>> ${msg}`, 'warn');
      sound.playWrong();
      if (nl <= 0) {
        pushLog('>> ALERTA CRÍTICO: CONEXÃO BLOQUEADA POR TENTATIVAS EXCEDIDAS.', 'warn');
        setPrompt({ kind: 'done' });
        window.setTimeout(() => {
          finishCase(false, score, correct, nw, rec ? [...records, rec] : records);
        }, 900);
        return false;
      }
      pushLog(`>> TENTATIVAS RESTANTES: ${nl}`, 'warn');
      return true;
    },
    [correct, finishCase, lives, pushLog, records, score, wrong]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.kind === 'done' || finishedRef.current) return;
    const raw = inputVal.trim();
    if (!raw) return;
    setInputVal('');
    pushLog(`> ${raw}`, 'cmd');
    sound.playKeyTick();

    // 1. Guided Main Menu
    if (prompt.kind === 'menu') {
      const choice = Number(raw);
      if (Number.isInteger(choice) && choice >= 1 && choice <= kase.arquivos.length) {
        const idx = choice - 1;
        const file = kase.arquivos[idx];
        if (!file.bloqueado || unlockedFiles.includes(idx)) {
          pushLog(`>> ARQUIVO ABERTO: ${file.nome}`, 'ok');
          file.conteudo.split('\n').forEach((l) => pushLog(`   ${l}`, 'sys'));
          if (!clues.includes(file.pistaRevelada)) {
            setClues((prev) => [...prev, file.pistaRevelada]);
            pushLog(`>> PISTA REVELADA: ${file.pistaRevelada}`, 'ok');
            sound.playCoin();
          }
          if (!unlockedFiles.includes(idx)) {
            const nu = [...unlockedFiles, idx];
            setUnlockedFiles(nu);
            window.setTimeout(() => showMenu(nu), 180);
          } else {
            window.setTimeout(() => showMenu(unlockedFiles), 180);
          }
          return;
        }
        // File requires password!
        pushLog(`>> ARQUIVO "${file.nome}" PROTEGIDO POR SENHA.`, 'warn');
        if (isMath) {
          const problem = generateMathProblem(difficulty, 1 + unlockedFiles.length);
          pushLog(`>> SENHA (CALCULE E DIGITE O NÚMERO): ${problem.label}`, 'ask');
          setPrompt({ kind: 'password-math', fileIdx: idx, problem });
        } else {
          const question = pool[qCursor % pool.length];
          setQCursor((c) => c + 1);
          pushLog(`>> SENHA (PERGUNTA): ${question.enunciado}`, 'ask');
          question.alternativas.forEach((alt, i) => {
            pushLog(`   [${i + 1}] ${alt}`, 'sys');
          });
          pushLog('>> DIGITE 1, 2, 3 OU 4 (OU A PRÓPRIA RESPOSTA):', 'ask');
          setPrompt({ kind: 'password-quiz', fileIdx: idx, question });
        }
        return;
      }

      if (choice === kase.arquivos.length + 1) {
        pushLog('>> QUEM É O RESPONSÁVEL? DIGITE O NÚMERO:', 'ask');
        kase.suspeitos.forEach((s, i) => {
          pushLog(`   [${i + 1}] ${s.nome} — ${s.papel}`, 'sys');
        });
        pushLog('   [0] VOLTAR AOS ARQUIVOS', 'sys');
        setPrompt({ kind: 'accuse' });
        return;
      }

      pushLog(`>> OPÇÃO INVÁLIDA. DIGITE UM NÚMERO DE 1 A ${kase.arquivos.length + 1}.`, 'warn');
      return;
    }

    // 2. Dynamic Math Password (typed exact number!)
    if (prompt.kind === 'password-math') {
      const typedNum = Number(raw.replace(',', '.'));
      const ok = Number.isFinite(typedNum) && typedNum === prompt.problem.answer;
      const rec: AnsweredRecord = {
        questionId: `rata-mat-${Date.now()}`,
        enunciado: prompt.problem.label,
        selectedLabel: raw,
        correctLabel: prompt.problem.answerText,
        correct: ok,
        explicacao: prompt.problem.explanation,
        subtopico: 'Senha numérica',
      };
      if (ok) {
        unlockFileSuccess(prompt.fileIdx, rec);
      } else {
        const stillAlive = handleWrongAttempt(`SENHA INCORRETA! DICA: ${prompt.problem.hint}`, rec);
        if (stillAlive) {
          pushLog(`>> TENTE NOVAMENTE: ${prompt.problem.label}`, 'ask');
        }
      }
      return;
    }

    // 3. Quiz Password (type 1-4 OR answer text!)
    if (prompt.kind === 'password-quiz') {
      const q = prompt.question;
      const num = Number(raw);
      let chosenIdx = -1;
      if (Number.isInteger(num) && num >= 1 && num <= 4) {
        chosenIdx = num - 1;
      } else {
        const norm = normalizeText(raw);
        chosenIdx = q.alternativas.findIndex((a) => normalizeText(a) === norm);
      }
      if (chosenIdx === -1) {
        pushLog('>> DIGITE 1, 2, 3 OU 4 PARA RESPONDER.', 'warn');
        return;
      }
      const ok = chosenIdx === q.correta;
      const rec: AnsweredRecord = {
        questionId: q.id,
        enunciado: q.enunciado,
        selectedLabel: q.alternativas[chosenIdx],
        correctLabel: q.alternativas[q.correta],
        correct: ok,
        explicacao: q.explicacao,
        subtopico: q.subtopico,
      };
      if (ok) {
        unlockFileSuccess(prompt.fileIdx, rec);
      } else {
        const stillAlive = handleWrongAttempt(`SENHA INCORRETA! DICA: ${q.dica}`, rec);
        if (stillAlive) {
          pushLog(`>> RESPONDA NOVAMENTE (1-4): ${q.enunciado}`, 'ask');
        }
      }
      return;
    }

    // 4. Accuse Suspect (type 1-3, or 0 to go back)
    if (prompt.kind === 'accuse') {
      const n = Number(raw);
      if (n === 0) {
        setPrompt({ kind: 'menu' });
        showMenu(unlockedFiles);
        return;
      }
      if (![1, 2, 3].includes(n)) {
        pushLog('>> DIGITE 1, 2 OU 3 (OU 0 PARA VOLTAR).', 'warn');
        return;
      }
      const ok = n - 1 === kase.culpadoIndex;
      if (ok) {
        const nScore = score + 400;
        const nCorrect = correct + 1;
        setScore(nScore);
        setCorrect(nCorrect);
        pushLog(`>> CASO ENCERRADO! ${kase.conclusao}`, 'ok');
        sound.playVictory();
        if (endless) {
          pushLog('>> MODO ARCADE LIVRE: REINICIANDO TERMINAL PARA NOVO DESAFIO...', 'ok');
          setUnlockedFiles([]);
          setClues([]);
          setPrompt({ kind: 'menu' });
          window.setTimeout(() => showMenu([]), 1000);
        } else {
          setPrompt({ kind: 'done' });
          window.setTimeout(() => finishCase(true, nScore, nCorrect, wrong, records), 1100);
        }
      } else {
        const stillAlive = handleWrongAttempt('ACUSAÇÃO ERRADA! REVISE AS PISTAS DOS ARQUIVOS.');
        if (stillAlive) {
          setPrompt({ kind: 'menu' });
          window.setTimeout(() => showMenu(unlockedFiles), 300);
        }
      }
    }
  };

  return (
    <div className="w-full h-full flex bg-[#020804] text-[#22ff55] font-mono relative overflow-hidden">
      <div className="crt-arcade-overlay" />

      {/* Pure Full-Viewport Guided Terminal */}
      <div className="flex-1 min-w-0 flex flex-col h-full relative z-10">
        <div className="px-4 py-2.5 border-b border-[#22ff55]/30 bg-black/50 flex items-center justify-between gap-2 pr-36">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wider truncate">
            <TerminalIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">{kase.codinome}</span>
          </div>
          <div className="flex items-center gap-3 text-xs shrink-0">
            <span className="text-[#ffb000]">PTS {score}</span>
            <span className="text-[#ff2e97] tracking-widest">{'♥'.repeat(Math.max(0, lives))}</span>
            <button
              type="button"
              onClick={() => setShowDossier((v) => !v)}
              className="lg:hidden px-2.5 py-1 rounded border border-[#22ff55]/60 text-[11px] inline-flex items-center gap-1 hover:bg-[#22ff55]/15 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" /> ({clues.length})
            </button>
          </div>
        </div>

        {/* Scrollable Phosphor Terminal Output */}
        <div
          onClick={() => inputRef.current?.focus()}
          className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-1.5 text-xs sm:text-sm leading-relaxed"
        >
          {lines.map((l) => (
            <p
              key={l.id}
              className={
                l.tone === 'ok'
                  ? 'text-[#6dff8f] drop-shadow-[0_0_6px_rgba(34,255,85,0.45)]'
                  : l.tone === 'warn'
                    ? 'text-[#ffb000]'
                    : l.tone === 'ask'
                      ? 'text-[#00e5ff] font-bold'
                      : l.tone === 'cmd'
                        ? 'text-white'
                        : 'text-[#22ff55]'
              }
            >
              {l.text}
            </p>
          ))}
          <div ref={logEndRef} />
        </div>

        {/* Minimal Single-Line Answer Input */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-6 py-3.5 border-t border-[#22ff55]/40 bg-black flex items-center gap-2.5"
        >
          <span className="text-[#22ff55] font-bold text-sm">&gt;&gt;</span>
          <input
            ref={inputRef}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={
              prompt.kind === 'menu'
                ? 'Digite o número da opção...'
                : prompt.kind === 'password-math'
                  ? 'Digite o resultado da conta...'
                  : prompt.kind === 'password-quiz'
                    ? 'Digite 1, 2, 3 ou 4...'
                    : 'Digite 1, 2 ou 3...'
            }
            autoFocus
            inputMode={prompt.kind === 'password-math' || prompt.kind === 'menu' || prompt.kind === 'accuse' ? 'numeric' : 'text'}
            className="flex-1 bg-transparent text-[#6dff8f] placeholder-[#22ff55]/35 outline-none text-sm sm:text-base"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded border border-[#22ff55] text-[#22ff55] hover:bg-[#22ff55] hover:text-black text-xs font-bold cursor-pointer transition-colors"
          >
            ENTER
          </button>
        </form>
      </div>

      {/* Sleek CRT Side Dossier */}
      <aside
        className={`${
          showDossier ? 'fixed inset-y-0 right-0 z-40 flex' : 'hidden lg:flex'
        } w-72 sm:w-80 flex-col border-l border-[#22ff55]/35 bg-[#030d06]/95 p-4 gap-4 overflow-y-auto pt-14`}
      >
        <div className="flex items-center justify-between lg:hidden">
          <span className="text-xs font-bold text-[#ffb000]">PISTAS</span>
          <button type="button" onClick={() => setShowDossier(false)} className="text-[#22ff55]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#ffb000] mb-2">
            PISTAS ({clues.length}/{kase.arquivos.length})
          </p>
          {clues.length === 0 ? (
            <p className="text-xs text-[#22ff55]/60">Abra os arquivos digitando o número no terminal.</p>
          ) : (
            <ul className="space-y-2 text-xs text-[#a7ffbc]">
              {clues.map((c, i) => (
                <li key={i} className="p-2.5 rounded border border-[#22ff55]/25 bg-black/50">
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#00e5ff] mb-2">SUSPEITOS</p>
          <div className="space-y-2">
            {kase.suspeitos.map((s, i) => (
              <div key={i} className="p-2.5 rounded border border-[#22ff55]/25 bg-black/50 text-xs">
                <p className="font-bold text-white">
                  [{i + 1}] {s.nome}
                </p>
                <p className="text-[#22ff55]/80 text-[11px]">{s.papel}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
