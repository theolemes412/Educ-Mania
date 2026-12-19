import React, { useState } from 'react';
import { AREA_LIST, AREAS, SPECIAL_MODE_LIST } from '../data/meta';
import { ALL_QUESTIONS, QUESTIONS_BY_AREA } from '../data/questions';
import { MascotAvatar } from '../components/MascotAvatar';
import { loginAsGuest, loginUser, registerUser, resetLocalPassword } from '../core/auth';
import { signInWithGoogleCloud } from '../core/cloudSync';
import { sound } from '../core/audio';
import { AreaId, UserProfile } from '../types/game';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Cpu,
  Crown,
  Eye,
  EyeOff,
  Gamepad2,
  Globe,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  User,
} from 'lucide-react';

const AREA_ICONS: Record<AreaId, React.ComponentType<{ className?: string }>> = {
  tecnologia: Cpu,
  'conhecimentos-gerais': Globe,
  matematica: Calculator,
  saude: HeartPulse,
};

const QUICK_AVATAR_COLORS = [
  { label: 'Cobalto', hex: '#1D6FE2' },
  { label: 'Esmeralda', hex: '#16A34A' },
  { label: 'Âmbar', hex: '#D97706' },
  { label: 'Coral', hex: '#E11D48' },
];

interface LandingProps {
  onGoAuth: (mode: 'login' | 'register') => void;
  onQuickGuest: () => Promise<void>;
  onAuthenticated?: (user: UserProfile) => void;
}

export const LandingPage: React.FC<LandingProps> = ({ onGoAuth, onQuickGuest, onAuthenticated }) => {
  const [selectedArea, setSelectedArea] = useState<AreaId>('tecnologia');
  const [busyGuest, setBusyGuest] = useState(false);
  const [busyGoogle, setBusyGoogle] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const currentArea = AREAS[selectedArea];

  const handleHeroGoogle = async () => {
    setBusyGoogle(true);
    setGoogleError(null);
    sound.playClick();
    try {
      const res = await signInWithGoogleCloud();
      if (!res.ok) {
        setGoogleError(res.error);
        sound.playWrong();
      } else if (onAuthenticated) {
        sound.playVictory();
        onAuthenticated(res.user);
      } else {
        onGoAuth('login');
      }
    } finally {
      setBusyGoogle(false);
    }
  };

  const handleGuest = async () => {
    setBusyGuest(true);
    sound.playClick();
    try {
      await onQuickGuest();
    } finally {
      setBusyGuest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#topo" className="inline-flex items-center gap-2.5 shrink-0">
            <MascotAvatar size={36} config={{ color: '#1D6FE2', bg: '#EBF3FF' }} />
            <span className="font-display font-extrabold text-xl tracking-tight text-slate-900">
              Educ-Mania
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#areas" className="hover:text-slate-950 whitespace-nowrap transition-colors">
              Áreas
            </a>
            <a href="#especiais" className="hover:text-slate-950 whitespace-nowrap transition-colors">
              Fases Especiais
            </a>
            <a href="#como-funciona" className="hover:text-slate-950 whitespace-nowrap transition-colors">
              Como Funciona
            </a>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onGoAuth('login');
              }}
              className="hover:text-slate-950 whitespace-nowrap transition-colors cursor-pointer"
            >
              Entrar
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onGoAuth('login');
              }}
              className="md:hidden px-3 py-2 text-sm font-bold text-slate-700 hover:text-slate-950 whitespace-nowrap cursor-pointer"
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onGoAuth('register');
              }}
              className="btn-tactile px-4 sm:px-5 py-2.5 rounded-xl bg-[#1D6FE2] border-b-4 border-[#134FA4] text-white font-display font-bold text-sm whitespace-nowrap cursor-pointer"
            >
              Começar grátis
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="topo" className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col items-start">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D6FE2]">
              ENEM · Vestibulares · Concursos · 100% Solo
            </p>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.06] tracking-tight text-slate-950 mt-3 text-balance">
              Estude jogando em trilhas e fases arcade de verdade.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 mt-5 leading-relaxed max-w-xl">
              Avance por 4 trilhas independentes com 44 motores de jogo distintos: corrida, tower defense, batalha contra chefes, terminal hacker, plataforma 2D, RPG exploratório, clássicos retrô e dezenas de desafios educativos.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-7">
              <button
                type="button"
                disabled={busyGoogle || busyGuest}
                onClick={handleHeroGoogle}
                className="btn-tactile px-6 py-3.5 rounded-xl bg-white border-2 border-slate-300 border-b-4 hover:bg-slate-50 text-slate-900 font-display font-bold text-base inline-flex items-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                {busyGoogle ? 'Conectando...' : 'Entrar com Google'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGoAuth('register');
                }}
                className="btn-tactile px-5 py-3.5 rounded-xl bg-[#16A34A] border-b-4 border-[#117536] text-white font-display font-bold text-base inline-flex items-center gap-2 cursor-pointer"
              >
                Outras opções <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={busyGuest || busyGoogle}
                onClick={handleGuest}
                className="px-4 py-3.5 rounded-xl text-slate-700 hover:bg-slate-200/60 font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Gamepad2 className="w-4 h-4" />
                {busyGuest ? 'Abrindo...' : 'Visitante'}
              </button>
            </div>
            {googleError && (
              <p className="mt-3 text-xs sm:text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2 font-medium max-w-lg">
                {googleError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-8 pt-6 border-t border-slate-200 text-sm text-slate-600 tabular-nums">
              <span>
                <strong className="font-display text-slate-950 text-lg">44</strong> motores jogáveis
              </span>
              <span>
                <strong className="font-display text-slate-950 text-lg">12</strong> fases especiais 2D
              </span>
              <span>
                <strong className="font-display text-slate-950 text-lg">{ALL_QUESTIONS.length}</strong> questões verificadas
              </span>
              <span>
                <strong className="font-display text-slate-950 text-lg">192</strong> etapas nas trilhas
              </span>
            </div>
          </div>

          {/* Interactive campaign & arcade preview card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-white border-2 border-slate-200 shadow-sm p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs font-bold text-slate-500">Prévia interativa das trilhas</p>
                  <p className="font-display font-bold text-lg text-slate-950">{currentArea.name}</p>
                </div>
                <MascotAvatar
                  size={52}
                  mood="excited"
                  config={{ color: currentArea.color, bg: currentArea.softBg, hat: 'headphones' }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
                {AREA_LIST.map((a) => {
                  const Icon = AREA_ICONS[a.id];
                  const active = a.id === selectedArea;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSelectedArea(a.id);
                      }}
                      style={
                        active
                          ? { backgroundColor: a.color, borderBottomColor: a.lipColor, color: '#FFFFFF' }
                          : undefined
                      }
                      className={`btn-tactile px-2.5 py-2 rounded-xl text-xs font-display font-bold border-b-4 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? ''
                          : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{a.shortName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mini arcade snapshot collage echoing classic 2D games */}
              <div className="grid grid-cols-2 gap-3">
                {/* Mini Space Invaders */}
                <div className="rounded-2xl bg-[#070B14] border border-slate-800 p-3.5 font-mono text-white flex flex-col justify-between h-36 overflow-hidden">
                  <div className="flex items-center justify-between text-[10px] text-amber-300">
                    <span>SPACE EDU</span>
                    <span>x3</span>
                  </div>
                  <div className="flex items-center justify-around my-1">
                    <div className="flex flex-col items-center gap-1">
                      <svg width="26" height="18" viewBox="0 0 11 8" className="pixel-canvas">
                        <path
                          fill="#F43F8E"
                          d="M2 0h1v1H2zm6 0h1v1H8zM3 1h1v1H3zm4 0h1v1H7zM2 2h7v1H2zM1 3h2v1H1zm3 0h3v1H4zm4 0h2v1H8zM0 4h11v1H0zM0 5h1v2H0zm2 0h7v1H2zm8 0h1v2h-1zM2 6h1v1H2zm6 0h1v1H8zM3 7h2v1H3zm3 0h2v1H6z"
                        />
                      </svg>
                      <span className="px-1.5 py-0.5 text-[9px] border border-cyan-400 text-cyan-300">A) CPU</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <svg width="26" height="18" viewBox="0 0 11 8" className="pixel-canvas">
                        <path
                          fill="#F43F8E"
                          d="M2 0h1v1H2zm6 0h1v1H8zM3 1h1v1H3zm4 0h1v1H7zM2 2h7v1H2zM1 3h2v1H1zm3 0h3v1H4zm4 0h2v1H8zM0 4h11v1H0zM0 5h1v2H0zm2 0h7v1H2zm8 0h1v2h-1zM2 6h1v1H2zm6 0h1v1H8zM3 7h2v1H3zm3 0h2v1H6z"
                        />
                      </svg>
                      <span className="px-1.5 py-0.5 text-[9px] border border-cyan-400 text-cyan-300">B) RAM</span>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[11px] border-b-cyan-400" />
                  </div>
                </div>

                {/* Mini CRT Terminal */}
                <div className="crt-surface rounded-2xl border border-emerald-900 p-3.5 font-mono text-[#22FF55] flex flex-col justify-between h-36">
                  <div className="flex items-center justify-between text-[10px] text-emerald-400">
                    <span className="inline-flex items-center gap-1">
                      <Terminal className="w-3 h-3" /> TERMINAL
                    </span>
                    <span>CRT</span>
                  </div>
                  <div className="text-[10px] leading-snug space-y-1">
                    <p>&gt;&gt; LA RATA ALADA</p>
                    <p className="text-emerald-300/90">&gt; decode log_03.dat</p>
                    <p className="text-emerald-200">&gt; PISTA LIBERADA_</p>
                  </div>
                  <p className="text-[10px] text-emerald-500">
                    &gt; accuse <span className="inline-block w-1.5 h-2.5 bg-[#22FF55] animate-blink-cursor align-middle" />
                  </p>
                </div>

                {/* Mini Duolingo-style trail node preview */}
                <div
                  style={{ backgroundColor: currentArea.softBg }}
                  className="rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between h-36"
                >
                  <p className="text-[11px] font-bold" style={{ color: currentArea.textColor }}>
                    Trilha · 6 unidades
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <div
                      style={{ backgroundColor: currentArea.color, borderBottomColor: currentArea.lipColor }}
                      className="w-10 h-10 rounded-full border-b-4 text-white flex items-center justify-center"
                    >
                      <Check className="w-5 h-5 stroke-[3]" />
                    </div>
                    <div className="w-5 h-1 bg-slate-300 rounded-full" />
                    <div className="w-11 h-11 rounded-full bg-[#6D28D9] border-b-4 border-[#4C1D95] text-white flex items-center justify-center">
                      <Gamepad2 className="w-5 h-5" />
                    </div>
                    <div className="w-5 h-1 bg-slate-300 rounded-full" />
                    <div className="w-10 h-10 rounded-full bg-amber-500 border-b-4 border-amber-700 text-white flex items-center justify-center">
                      <Crown className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 truncate">
                    Chefe: {currentArea.bossName}
                  </p>
                </div>

                {/* Mini Pac-Mania + Tetris split */}
                <div className="rounded-2xl bg-[#040615] border-2 border-slate-600 p-3.5 flex flex-col justify-between h-36 font-mono">
                  <div className="flex items-center justify-between text-[10px] text-indigo-300">
                    <span>ARCADE 2D</span>
                    <span>RETRO</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 items-end">
                    <div className="h-4 bg-rose-500 border-t-2 border-l-2 border-rose-300 border-b-2 border-r-2 border-b-rose-800 border-r-rose-800" />
                    <div className="h-4 bg-cyan-400 border-t-2 border-l-2 border-cyan-200 border-b-2 border-r-2 border-b-cyan-700 border-r-cyan-700" />
                    <div className="h-8 bg-fuchsia-500 border-t-2 border-l-2 border-fuchsia-300 border-b-2 border-r-2 border-b-fuchsia-800 border-r-fuchsia-800" />
                    <div className="h-4 bg-amber-400 border-t-2 border-l-2 border-amber-200 border-b-2 border-r-2 border-b-amber-700 border-r-amber-700" />
                    <div className="h-10 bg-violet-500 border-t-2 border-l-2 border-violet-300 border-b-2 border-r-2 border-b-violet-800 border-r-violet-800" />
                  </div>
                  <p className="text-[10px] text-slate-300 truncate">
                    Corrida · Tetris · Pac-Mania · TD
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Knowledge Areas */}
      <section id="areas" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display font-extrabold text-3xl text-slate-950 text-balance">
              Quatro trilhas independentes de conhecimento
            </h2>
            <p className="text-slate-600 mt-2">
              Cada área tem sua própria pontuação, estrelas, unidades, chefe final e ranking Top 10 separado.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
            {AREA_LIST.map((area) => {
              const Icon = AREA_ICONS[area.id];
              return (
                <div
                  key={area.id}
                  className="rounded-2xl border-2 border-slate-200 p-5 flex flex-col justify-between bg-[#FAFCFF]"
                >
                  <div>
                    <div
                      style={{ backgroundColor: area.color, borderBottomColor: area.lipColor }}
                      className="w-11 h-11 rounded-xl border-b-4 text-white flex items-center justify-center mb-4"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-slate-950">{area.name}</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{area.description}</p>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 mt-4 pt-3 border-t border-slate-200 tabular-nums">
                    6 unidades · 42 fases · {QUESTIONS_BY_AREA[area.id].length} questões
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12 Special Modes */}
      <section id="especiais" className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display font-extrabold text-3xl text-slate-950 text-balance">
                12 fases especiais com jogabilidade 2D própria
              </h2>
              <p className="text-slate-600 mt-2">
                Intercaladas ao longo da campanha como eventos de destaque — você dirige, salta, constrói torres, atira, explora e decifra terminais enquanto aprende.
              </p>
            </div>
            <p className="text-sm font-semibold text-slate-500 whitespace-nowrap">
              + 32 minijogos educativos distintos
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {SPECIAL_MODE_LIST.map((mode) => (
              <div
                key={mode.id}
                className="rounded-2xl bg-white border-2 border-slate-200 p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-[#6D28D9]">{mode.category}</p>
                  <h3 className="font-display font-bold text-base text-slate-950 mt-1">{mode.name}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{mode.description}</p>
                </div>
                <p className="text-xs text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
                  {mode.controls}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="bg-white border-t border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-extrabold text-3xl text-slate-950 text-balance">
            Como funciona a campanha
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#EBF3FF] text-[#1D6FE2] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">Escolha dificuldade e jogue</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Fácil, Médio e Difícil mudam tempo, vidas, velocidade, dicas e multiplicador de pontos. Ao final, toda partida mostra explicações completas.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">Pontuação justa e anti-farm</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Repetir fases não infla seu placar: somente quando você supera o próprio recorde a diferença entra na pontuação válida da área.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">Revisão, baús e avatar</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Questões erradas vão automaticamente para a fila de revisão. Abra baús na trilha e use moedas para personalizar seu mascote sem afetar a competição.
              </p>
            </div>
          </div>

          <div className="mt-12 rounded-3xl bg-slate-950 text-white p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-balance">
                Pronto para começar sua primeira trilha?
              </h3>
              <p className="text-slate-300 text-sm sm:text-base mt-1.5">
                Funciona no teclado, mouse e tela sensível ao toque. Entre em segundos no modo local.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGoAuth('register');
                }}
                className="btn-tactile px-6 py-3.5 rounded-xl bg-[#16A34A] border-b-4 border-[#117536] text-white font-display font-bold text-sm cursor-pointer"
              >
                Começar agora
              </button>
              <button
                type="button"
                disabled={busyGuest}
                onClick={handleGuest}
                className="btn-tactile px-5 py-3.5 rounded-xl bg-slate-800 border-b-4 border-slate-900 text-white font-display font-bold text-sm cursor-pointer hover:bg-slate-700"
              >
                Entrar como visitante
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 text-xs text-slate-500 max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="font-semibold text-slate-700">Educ-Mania · Plataforma educativa gamificada</p>
        <p>
          Entre com Google para salvar seu avatar na nuvem e disputar o ranking global com outros jogadores.
        </p>
      </footer>
    </div>
  );
};

interface AuthProps {
  initialMode: 'login' | 'register';
  onBack: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export const AuthPage: React.FC<AuthProps> = ({ initialMode, onBack, onAuthenticated }) => {
  const [tab, setTab] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [avatarColor, setAvatarColor] = useState('#1D6FE2');
  const [avatarBody, setAvatarBody] = useState<'female' | 'male' | 'neutral'>('neutral');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchTab = (next: 'login' | 'register' | 'reset') => {
    sound.playClick();
    setTab(next);
    setError(null);
    setNotice(null);
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (tab === 'login') {
        const res = await loginUser(email, password);
        if (!res.ok) {
          setError(res.error);
          sound.playWrong();
        } else {
          sound.playCorrect();
          onAuthenticated(res.user);
        }
      } else if (tab === 'register') {
        const res = await registerUser(name, email, password, { color: avatarColor, body: avatarBody });
        if (!res.ok) {
          setError(res.error);
          sound.playWrong();
        } else {
          sound.playVictory();
          onAuthenticated(res.user);
        }
      } else {
        const res = await resetLocalPassword(email, password);
        if (!res.ok) {
          setError(res.error);
          sound.playWrong();
        } else {
          sound.playCorrect();
          setNotice('Senha local redefinida neste navegador. Agora você já pode entrar.');
          setTab('login');
          setPassword('');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    sound.playClick();
    try {
      const res = await signInWithGoogleCloud();
      if (!res.ok) {
        setError(res.error);
        sound.playWrong();
      } else {
        sound.playVictory();
        onAuthenticated(res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setLoading(true);
    sound.playClick();
    try {
      const guest = await loginAsGuest();
      onAuthenticated(guest);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para o início
        </button>

        <div className="rounded-3xl bg-white border-2 border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <MascotAvatar size={56} config={{ color: avatarColor, body: avatarBody, bg: '#EBF3FF' }} />
            <div>
              <h1 className="font-display font-extrabold text-2xl text-slate-950 leading-tight">
                Educ-Mania
              </h1>
              <p className="text-xs text-slate-500">Entre para salvar seu avatar e disputar o ranking global</p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="btn-tactile w-full py-3 px-4 mb-4 rounded-xl bg-white border-2 border-slate-300 border-b-4 hover:bg-slate-50 text-slate-900 font-display font-bold text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            {loading ? 'Conectando...' : 'Entrar com Google (Ranking Global)'}
          </button>

          <div className="flex items-center gap-3 mb-4">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">ou conta local</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 mb-5">
            {(
              [
                ['login', 'Entrar'],
                ['register', 'Criar conta'],
                ['reset', 'Recuperar'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`py-2 rounded-lg text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                  tab === id ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'reset' && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 mb-4 leading-relaxed">
              No modo local, nenhum e-mail é enviado. Informe o e-mail cadastrado neste dispositivo para definir uma nova senha imediatamente.
            </p>
          )}

          {error && (
            <p className="text-xs sm:text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 mb-4 font-medium">
              {error}
            </p>
          )}

          {notice && (
            <p className="text-xs sm:text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 mb-4 font-medium">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nome ou apelido
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Ana Paula"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-[#1D6FE2] focus:outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700 mb-1.5">Tipo do personagem</p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100">
                    {(
                      [
                        ['female', 'Feminino'],
                        ['male', 'Masculino'],
                        ['neutral', 'Neutro'],
                      ] as const
                    ).map(([val, label]) => {
                      const active = avatarBody === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setAvatarBody(val);
                          }}
                          className={`py-2 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer ${
                            active ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700 mb-1.5">Cor inicial do personagem</p>
                  <div className="flex items-center gap-2.5">
                    {QUICK_AVATAR_COLORS.map((c) => {
                      const active = avatarColor === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setAvatarColor(c.hex);
                          }}
                          aria-label={c.label}
                          style={{ backgroundColor: c.hex }}
                          className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                            active ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          {active && <Check className="w-4 h-4 text-white stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                E-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-[#1D6FE2] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                {tab === 'reset' ? 'Nova senha (mínimo 6 caracteres)' : 'Senha'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 border-slate-200 focus:border-[#1D6FE2] focus:outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-tactile w-full py-3 rounded-xl bg-[#1D6FE2] border-b-4 border-[#134FA4] text-white font-display font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Aguarde...'
                : tab === 'login'
                  ? 'Entrar na conta'
                  : tab === 'register'
                    ? 'Criar conta e jogar'
                    : 'Redefinir senha local'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-slate-200">
            <button
              type="button"
              disabled={loading}
              onClick={handleGuest}
              className="w-full py-2.5 rounded-xl border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#16A34A]" /> Entrar como Visitante (Local)
            </button>
            <p className="text-[11px] text-slate-500 text-center mt-3 leading-relaxed">
              Contas locais ficam apenas neste navegador. Para sincronizar progresso e aparecer no ranking global, use Entrar com Google.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
