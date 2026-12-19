import { AvatarConfig, UserProfile } from '../types/game';
import {
  createEmptyUser,
  loadDatabase,
  saveDatabase,
  setActiveSessionUserId,
} from './storage';
import { uid } from './utils';

async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}:educ-mania-v1`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback below
    }
  }
  // Deterministic fallback hash when subtle crypto is unavailable in non-HTTPS contexts
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
  avatar?: Partial<AvatarConfig>
): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (cleanName.length < 2) return { ok: false, error: 'Informe um nome com pelo menos 2 caracteres.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Informe um endereço de e-mail válido.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
  }

  const db = loadDatabase();
  const exists = Object.values(db.users).some((u) => u.email === cleanEmail);
  if (exists) {
    return { ok: false, error: 'Já existe uma conta local cadastrada com este e-mail.' };
  }

  const salt = uid('salt');
  const passwordHash = await hashPassword(password, salt);
  const user = createEmptyUser({
    id: uid('usr'),
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    salt,
    isGuest: false,
    avatar,
  });

  db.users[user.id] = user;
  saveDatabase(db);
  setActiveSessionUserId(user.id);
  return { ok: true, user };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const db = loadDatabase();
  const user = Object.values(db.users).find((u) => u.email === cleanEmail);
  if (!user) {
    return { ok: false, error: 'Conta não encontrada neste navegador. Verifique o e-mail ou cadastre-se.' };
  }
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    return { ok: false, error: 'Senha incorreta. Tente novamente ou use a recuperação local.' };
  }
  setActiveSessionUserId(user.id);
  return { ok: true, user };
}

export async function resetLocalPassword(
  email: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (newPassword.length < 6) {
    return { ok: false, error: 'A nova senha precisa ter pelo menos 6 caracteres.' };
  }
  const db = loadDatabase();
  const user = Object.values(db.users).find((u) => u.email === cleanEmail && !u.isGuest);
  if (!user) {
    return { ok: false, error: 'Nenhuma conta local encontrada para este e-mail.' };
  }
  const salt = uid('salt');
  user.salt = salt;
  user.passwordHash = await hashPassword(newPassword, salt);
  db.users[user.id] = user;
  saveDatabase(db);
  return { ok: true };
}

export async function loginAsGuest(name = 'Jogador Local'): Promise<UserProfile> {
  const db = loadDatabase();
  const existingGuest = Object.values(db.users).find((u) => u.isGuest);
  if (existingGuest) {
    setActiveSessionUserId(existingGuest.id);
    return existingGuest;
  }
  const salt = uid('salt');
  const passwordHash = await hashPassword(uid('guest'), salt);
  const user = createEmptyUser({
    id: uid('guest'),
    name,
    email: `visitante-${Date.now()}@local.educmania`,
    passwordHash,
    salt,
    isGuest: true,
  });
  db.users[user.id] = user;
  saveDatabase(db);
  setActiveSessionUserId(user.id);
  return user;
}

export function logoutUser(): void {
  setActiveSessionUserId(null);
}
