import React, { useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  AREA_LIST,
  COSMETICS,
  NORMAL_MODE_LIST,
  SPECIAL_MODE_LIST,
} from '../data/meta';
import { computeAreaStats, computeTotalStats } from '../core/storage';
import { getAllStagesInArea } from '../data/trails';
import { formatDateBR } from '../core/utils';
import { sound } from '../core/audio';
import { MascotAvatar } from '../components/MascotAvatar';
import { AppRoute, AvatarConfig, CosmeticItem, UserProfile, UserSettings } from '../types/game';
import {
  Award,
  Check,
  Coins,
  Compass,
  Crown,
  Download,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  History,
  Lock,
  LogOut,
  Pencil,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';

const FREE_SLOTS: { slot: keyof AvatarConfig; label: string }[] = [
  { slot: 'skin', label: 'Pele' },
  { slot: 'hairStyle', label: 'Cabelo' },
  { slot: 'hairColor', label: 'Cor do Cabelo' },
  { slot: 'eyeStyle', label: 'Olhos' },
  { slot: 'eyeColor', label: 'Cor dos Olhos' },
  { slot: 'mouth', label: 'Expressão' },
  { slot: 'outfitColor', label: 'Cor da Roupa' },
];

const SHOP_SLOTS: { slot: keyof AvatarConfig; label: string }[] = [
  { slot: 'outfit', label: 'Roupas' },
  { slot: 'accessory', label: 'Acessórios' },
  { slot: 'hat', label: 'Chapéus' },
  { slot: 'eyes', label: 'Óculos / Visor' },
  { slot: 'bg', label: 'Fundo' },
  { slot: 'color', label: 'Detalhe' },
  { slot: 'frame', label: 'Moldura' },
];

interface ShopProps {
  user: UserProfile;
  onBuyOrEquip: (item: CosmeticItem) => void;
  onApplyFreePreset?: (patch: Partial<AvatarConfig>) => void;
}

export const ShopRewardsView: React.FC<ShopProps> = ({ user, onBuyOrEquip, onApplyFreePreset }) => {
  const [group, setGroup] = useState<'free' | 'shop'>('free');
  const [slot, setSlot] = useState<keyof AvatarConfig>('skin');

  const activeSlots = group === 'free' ? FREE_SLOTS : SHOP_SLOTS;
  const items = useMemo(() => COSMETICS.filter((c) => c.slot === slot), [slot]);
  const paidOwnedCount = useMemo(
    () => COSMETICS.filter((c) => c.price > 0 && user.unlockedCosmetics.includes(c.id)).length,
    [user.unlockedCosmetics]
  );
  const paidTotalCount = useMemo(() => COSMETICS.filter((c) => c.price > 0).length, []);

  const switchGroup = (next: 'free' | 'shop') => {
    sound.playClick();
    setGroup(next);
    setSlot(next === 'free' ? FREE_SLOTS[0].slot : SHOP_SLOTS[0].slot);
  };

  const randomizeFreeLook = () => {
    if (!onApplyFreePreset) return;
    sound.playClick();
    const pick = (s: keyof AvatarConfig) => {
      const list = COSMETICS.filter((c) => c.slot === s && c.price === 0);
      return list[Math.floor(Math.random() * list.length)]?.value;
    };
    onApplyFreePreset({
      skin: pick('skin') ?? user.avatar.skin,
      hairStyle: (pick('hairStyle') ?? user.avatar.hairStyle) as AvatarConfig['hairStyle'],
      hairColor: pick('hairColor') ?? user.avatar.hairColor,
      eyeStyle: (pick('eyeStyle') ?? user.avatar.eyeStyle) as AvatarConfig['eyeStyle'],
      eyeColor: pick('eyeColor') ?? user.avatar.eyeColor,
      mouth: (pick('mouth') ?? user.avatar.mouth) as AvatarConfig['mouth'],
      outfitColor: pick('outfitColor') ?? user.avatar.outfitColor,
    });
  };

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
            Avatar e Loja
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Pele, cabelo, olhos, expressão e cores básicas são grátis desde o início. Use moedas para roupas e acessórios especiais.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-200 dark:border-amber-800 font-mono font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-2 tabular-nums">
          <Coins className="w-5 h-5" /> {user.coins} moedas
        </div>
      </div>

      {/* Live character preview + Body / Gender selector */}
      <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <MascotAvatar size={132} config={user.avatar} mood="happy" />
          <div className="text-center sm:text-left">
            <p className="text-xs font-bold text-slate-500">Prévia do seu personagem</p>
            <h2 className="font-display font-extrabold text-2xl mt-0.5">{user.name}</h2>

            {onApplyFreePreset && (
              <div className="mt-3">
                <p className="text-[11px] font-bold text-slate-500 mb-1.5">Tipo do personagem (Grátis)</p>
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
                  {(
                    [
                      ['female', 'Feminino'],
                      ['male', 'Masculino'],
                      ['neutral', 'Neutro'],
                    ] as const
                  ).map(([val, label]) => {
                    const active = user.avatar.body === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onApplyFreePreset({ body: val });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5">
              {paidOwnedCount}/{paidTotalCount} itens especiais desbloqueados.
            </p>
          </div>
        </div>
        {onApplyFreePreset && (
          <button
            type="button"
            onClick={randomizeFreeLook}
            className="btn-tactile px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#1D6FE2]" /> Sortear aparência grátis
          </button>
        )}
      </div>

      {/* Equal 50/50 Pixel-art RPG style gallery */}
      <div className="mt-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4">
        <p className="text-xs font-bold text-slate-500 mb-3">
          Estilos RPG para montar com moedas (para todas e todos)
        </p>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 text-center">
          {(
            [
              {
                label: 'Princesa',
                cfg: { body: 'female', outfit: 'princess', outfitColor: '#E11D48', hat: 'tiara', hairStyle: 'long', hairColor: '#D4A15C', eyeStyle: 'lashes', accessory: 'magic_wand', bg: '#FFE4E6' },
              },
              {
                label: 'Cavaleiro',
                cfg: { body: 'male', outfit: 'armor', hat: 'knight_helm', accessory: 'sword', bg: '#EBF3FF' },
              },
              {
                label: 'Feiticeira',
                cfg: { body: 'female', outfit: 'sorceress', hat: 'witch_hat', hairStyle: 'wavy', hairColor: '#9333EA', eyeStyle: 'lashes', accessory: 'crystal_orb', bg: '#EDE9FE' },
              },
              {
                label: 'Mago',
                cfg: { body: 'male', outfit: 'mage', outfitColor: '#6D28D9', hat: 'wizard', accessory: 'staff', bg: '#EDE9FE' },
              },
              {
                label: 'Valquíria',
                cfg: { body: 'female', outfit: 'valkyrie', hat: 'crown', hairStyle: 'ponytail', hairColor: '#B93B2C', eyeStyle: 'lashes', accessory: 'shield', bg: '#FEF3C7' },
              },
              {
                label: 'Ninja',
                cfg: { body: 'male', outfit: 'ninja', hat: 'hood', accessory: 'dagger', bg: '#1E293B' },
              },
              {
                label: 'Anja',
                cfg: { body: 'female', outfit: 'cleric', hat: 'halo', hairStyle: 'wavy', hairColor: '#D4A15C', eyeStyle: 'lashes', accessory: 'wings', bg: '#FEF3C7' },
              },
              {
                label: 'Com Pet',
                cfg: { body: 'female', outfit: 'blouse_skirt', outfitColor: '#EC4899', hat: 'flower_crown', hairStyle: 'twintails', hairColor: '#6E472B', accessory: 'cat_pet', bg: '#DCFCE7' },
              },
            ] as { label: string; cfg: Partial<AvatarConfig> }[]
          ).map((preset) => (
            <div key={preset.label} className="flex flex-col items-center gap-1">
              <MascotAvatar size={56} config={{ ...user.avatar, ...preset.cfg }} />
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate w-full">
                {preset.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Two main groups */}
      <div className="grid grid-cols-2 gap-2.5 mt-6">
        <button
          type="button"
          onClick={() => switchGroup('free')}
          className={`btn-tactile py-3 px-4 rounded-xl font-display font-bold text-sm border-b-4 cursor-pointer transition-colors ${
            group === 'free'
              ? 'bg-[#16A34A] border-[#117536] text-white'
              : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Aparência (Grátis)
        </button>
        <button
          type="button"
          onClick={() => switchGroup('shop')}
          className={`btn-tactile py-3 px-4 rounded-xl font-display font-bold text-sm border-b-4 cursor-pointer transition-colors ${
            group === 'shop'
              ? 'bg-[#1D6FE2] border-[#134FA4] text-white'
              : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Roupas e Acessórios (Loja)
        </button>
      </div>

      {/* Slot tabs */}
      <div className="flex flex-wrap gap-2 mt-4">
        {activeSlots.map((s) => {
          const active = s.slot === slot;
          return (
            <button
              key={s.slot}
              type="button"
              onClick={() => {
                sound.playClick();
                setSlot(s.slot);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-display font-bold border-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-5">
        {items.map((item) => {
          const owned = user.unlockedCosmetics.includes(item.id) || item.price === 0;
          const equipped = user.avatar[item.slot] === item.value;
          const canAfford = user.coins >= item.price;
          const previewCfg: AvatarConfig = { ...user.avatar, [item.slot]: item.value };
          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-white dark:bg-slate-900 border-2 p-4 flex flex-col items-center justify-between gap-2.5 text-center ${
                equipped ? 'border-[#16A34A]' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="relative">
                <MascotAvatar size={74} config={previewCfg} />
                {item.previewColor && (
                  <span
                    style={{ backgroundColor: item.previewColor }}
                    className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-slate-900 shadow-xs"
                  />
                )}
              </div>
              <div>
                <p className="font-display font-bold text-sm leading-tight">{item.name}</p>
                {item.price === 0 && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    Grátis
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={!owned && !canAfford}
                onClick={() => onBuyOrEquip(item)}
                className={`btn-tactile w-full py-2 rounded-xl text-xs font-display font-bold border-b-4 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  equipped
                    ? 'bg-emerald-600 border-emerald-800 text-white'
                    : owned
                      ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
                      : 'bg-amber-500 border-amber-700 text-white'
                }`}
              >
                {equipped ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Equipado
                  </>
                ) : owned ? (
                  'Usar'
                ) : (
                  <>
                    <Coins className="w-3.5 h-3.5" /> {item.price}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ProfileProps {
  user: UserProfile;
  onRename: (newName: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ProfileView: React.FC<ProfileProps> = ({ user, onRename, onNavigate }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(user.name);
  const totals = useMemo(() => computeTotalStats(user), [user]);
  const totalModes = SPECIAL_MODE_LIST.length + NORMAL_MODE_LIST.length;

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (clean.length < 2) return;
    onRename(clean);
    setEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <MascotAvatar size={84} config={user.avatar} />
          <div>
            {editing ? (
              <form onSubmit={saveName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  minLength={2}
                  maxLength={32}
                  onChange={(e) => setDraft(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border-2 border-[#1D6FE2] bg-transparent font-display font-bold text-lg focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#1D6FE2] text-white text-xs font-bold cursor-pointer"
                >
                  Salvar
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="font-display font-extrabold text-2xl">{user.name}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(user.name);
                    setEditing(true);
                  }}
                  aria-label="Editar nome"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user.isGuest ? 'Conta de visitante local' : user.email} · Desde {formatDateBR(user.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('shop');
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> Personalizar
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('achievements');
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Award className="w-4 h-4" /> Conquistas
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('history');
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-4 h-4" /> Histórico
          </button>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 tabular-nums">
        {[
          { label: 'Pontuação válida', value: totals.totalScore.toLocaleString('pt-BR'), icon: Trophy },
          { label: 'Estrelas', value: String(totals.totalStars), icon: Star },
          { label: 'Fases concluídas', value: String(totals.totalCompleted), icon: Flag },
          { label: 'Sequência', value: `${user.streakDays} dias`, icon: Flame },
          { label: 'Precisão geral', value: `${Math.round(totals.accuracy * 100)}%`, icon: Check },
          { label: 'Chefes derrotados', value: String(user.bossesDefeated), icon: Crown },
          { label: 'Modalidades', value: `${user.playedModes.length}/${totalModes}`, icon: Gamepad2 },
          { label: 'Conquistas', value: `${user.achievements.length}/${ACHIEVEMENTS.length}`, icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4"
            >
              <Icon className="w-4 h-4 text-slate-400 mb-2" />
              <p className="font-display font-extrabold text-xl">{item.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            </div>
          );
        })}
      </div>

      {/* Per-area breakdown */}
      <div className="mt-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5">
        <h2 className="font-display font-bold text-lg mb-4">Desempenho por área</h2>
        <div className="space-y-4">
          {AREA_LIST.map((area) => {
            const s = computeAreaStats(user, area.id);
            const total = getAllStagesInArea(area.id).filter((st) => st.kind !== 'chest').length;
            const pct = total > 0 ? Math.round((s.completedStages / total) * 100) : 0;
            return (
              <div key={area.id}>
                <div className="flex items-center justify-between text-sm tabular-nums mb-1">
                  <span className="font-bold">{area.name}</span>
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                    {s.score.toLocaleString('pt-BR')} pts · {s.stars} ★ · {s.completedStages}/{total}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div style={{ width: `${pct}%`, backgroundColor: area.color }} className="h-full rounded-full" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const ACH_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  flag: Flag,
  star: Star,
  flame: Flame,
  shield: Shield,
  crown: Crown,
  gift: Gift,
  gamepad: Gamepad2,
  trophy: Trophy,
  compass: Compass,
  zap: Zap,
  award: Award,
  sparkles: Sparkles,
};

export const AchievementsView: React.FC<{ user: UserProfile }> = ({ user }) => {
  const unlockedSet = useMemo(() => new Set(user.achievements), [user.achievements]);
  return (
    <div className="max-w-4xl mx-auto pb-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
        Conquistas
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
        {user.achievements.length} de {ACHIEVEMENTS.length} desbloqueadas. Cada conquista concede moedas extras para a loja.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = unlockedSet.has(ach.id);
          const Icon = ACH_ICONS[ach.icon] ?? Award;
          return (
            <div
              key={ach.id}
              className={`rounded-2xl border-2 p-5 flex flex-col justify-between gap-3 ${
                unlocked
                  ? 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700'
                  : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      unlocked
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    {unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 tabular-nums">
                    <Coins className="w-3.5 h-3.5" /> +{ach.coinsReward}
                  </span>
                </div>
                <h2 className="font-display font-bold text-base">{ach.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {ach.description}
                </p>
              </div>
              <p className={`text-xs font-bold ${unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                {unlocked ? 'Desbloqueada' : 'Bloqueada'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SettingsProps {
  user: UserProfile;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onUpdateDailyGoal: (goal: number) => void;
  onResetProgress: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsProps> = ({
  user,
  onUpdateSettings,
  onUpdateDailyGoal,
  onResetProgress,
  onLogout,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const exportJson = () => {
    sound.playClick();
    const { passwordHash: _ph, salt: _s, ...safe } = user;
    void _ph;
    void _s;
    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `educ-mania-progresso-${user.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggles: { key: keyof UserSettings; label: string; desc: string }[] = [
    { key: 'sfx', label: 'Efeitos sonoros', desc: 'Sons retrô sintetizados ao acertar, errar, saltar e abrir baús.' },
    { key: 'music', label: 'Música de fundo', desc: 'Trilha pentatônica suave e opcional durante a navegação.' },
    { key: 'darkMode', label: 'Modo escuro', desc: 'Alterna a interface principal para tema escuro confortável.' },
    { key: 'reducedMotion', label: 'Reduzir animações', desc: 'Diminui transições e movimentos decorativos da interface.' },
    {
      key: 'unlockAllPractice',
      label: 'Modo explorador (trilha livre)',
      desc: 'Desbloqueia localmente todas as fases das 4 trilhas para explorar qualquer desafio ou chefe.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-white">
        Configurações
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
        Preferências de áudio, aparência, meta diária e gerenciamento dos dados locais.
      </p>

      <div className="mt-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
        {toggles.map((t) => {
          const checked = user.settings[t.key];
          return (
            <div key={t.key} className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-display font-bold text-sm sm:text-base">{t.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={t.label}
                onClick={() => {
                  onUpdateSettings({ [t.key]: !checked });
                  sound.playClick();
                }}
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                  checked ? 'bg-[#16A34A]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          );
        })}

        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-sm sm:text-base">Meta diária de XP</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Escolha o objetivo diário exibido no painel inicial.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {[300, 500, 800].map((goal) => {
              const active = user.dailyGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onUpdateDailyGoal(goal);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold border-2 cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#1D6FE2] border-[#1D6FE2] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {goal} XP
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Data & reset */}
      <div className="mt-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-display font-bold text-base">
          {user.isGuest ? 'Dados da conta (Visitante Local)' : 'Dados da conta (Nuvem + Local)'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {user.isGuest
            ? 'Você está jogando como visitante: seu progresso fica salvo apenas neste navegador. Entre com sua conta Google para salvar na nuvem e disputar o ranking global.'
            : 'Sua conta Google sincroniza avatar, moedas, conquistas, progresso das trilhas e pontuação do ranking automaticamente na nuvem.'}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportJson}
            className="px-4 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Exportar progresso (JSON)
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setConfirmReset(true);
              }}
              className="px-4 py-2.5 rounded-xl border-2 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Zerar progresso desta conta
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs">
              <span className="font-bold text-rose-800 dark:text-rose-200">
                Confirmar? Isso apaga fases, pontos e histórico.
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
              >
                Sim, zerar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-bold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sair da conta
          </button>
        </div>
      </div>
    </div>
  );
};
