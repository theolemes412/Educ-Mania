import { Difficulty } from '../types/game';

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s%,.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripAccentsUpper(input: string): string {
  return input
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatDateBR(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function yesterdayKey(): string {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeStars(accuracy: number, completed: boolean): 0 | 1 | 2 | 3 {
  if (!completed) return 0;
  if (accuracy >= 0.85) return 3;
  if (accuracy >= 0.6) return 2;
  return 1;
}

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    subtitle: string;
    scoreMult: number;
    timeSec: number;
    lives: number;
    hintsAllowed: number;
    speedMult: number;
    questionCount: number;
  }
> = {
  facil: {
    label: 'Fácil',
    subtitle: 'Modo aprendizado · mais tempo e dicas',
    scoreMult: 1,
    timeSec: 38,
    lives: 5,
    hintsAllowed: 3,
    speedMult: 0.78,
    questionCount: 8,
  },
  medio: {
    label: 'Médio',
    subtitle: 'Modo desafio · ritmo equilibrado e combos',
    scoreMult: 1.35,
    timeSec: 26,
    lives: 3,
    hintsAllowed: 1,
    speedMult: 1.0,
    questionCount: 10,
  },
  dificil: {
    label: 'Difícil',
    subtitle: 'Modo especialista · rápido, sem dicas, bônus alto',
    scoreMult: 1.8,
    timeSec: 18,
    lives: 2,
    hintsAllowed: 0,
    speedMult: 1.28,
    questionCount: 12,
  },
};

export function shortOptionLabel(text: string, max = 26): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + '…';
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function comboMultiplier(combo: number): number {
  if (combo >= 8) return 5;
  if (combo >= 6) return 4;
  if (combo >= 4) return 3;
  if (combo >= 2) return 2;
  return 1;
}
