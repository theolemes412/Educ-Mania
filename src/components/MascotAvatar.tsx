import React from 'react';
import { AvatarConfig } from '../types/game';
import { normalizeAvatar } from '../core/storage';

const FRAME_COLORS: Record<AvatarConfig['frame'], string> = {
  classic: '#CBD5E1',
  cobalt: '#1D6FE2',
  emerald: '#16A34A',
  rose: '#E11D48',
  violet: '#7C3AED',
  gold: '#EAB308',
};

const OUT = '#12131E';

function shadeHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return delta < 0 ? '#1E293B' : '#E2E8F0';
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + delta));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 120;
}

interface Props {
  config?: Partial<AvatarConfig>;
  size?: number;
  mood?: 'happy' | 'excited' | 'thinking';
  className?: string;
}

/**
 * Full-body 28×28 retro RPG pixel-art character sprite renderer.
 * Supports Feminino, Masculino, and Neutro silhouettes with equal variety
 * of hairstyles, outfits, dresses, armor, hats, held items, and pixel pets.
 */
export const MascotAvatar: React.FC<Props> = ({
  config,
  size = 64,
  mood = 'happy',
  className = '',
}) => {
  const c = normalizeAvatar(config);
  const frameColor = FRAME_COLORS[c.frame] ?? FRAME_COLORS.classic;
  const darkBg = isDarkHex(c.bg);
  const skinDark = shadeHex(c.skin, -26);
  const skinHi = shadeHex(c.skin, 16);
  const hairDark = shadeHex(c.hairColor, -28);
  const hairHi = shadeHex(c.hairColor, 26);
  const outfitDark = shadeHex(c.outfitColor, -34);
  const outfitHi = shadeHex(c.outfitColor, 28);
  const accentDark = shadeHex(c.color, -30);

  const isFemale = c.body === 'female';
  const isMale = c.body === 'male';
  const isKnightHelm = c.hat === 'knight_helm';
  const isCyberHelmet = c.hat === 'helmet';
  const isNinjaOutfit = c.outfit === 'ninja';
  const isHood = c.hat === 'hood';

  const isSkirtOutfit =
    c.outfit === 'casual_dress' ||
    c.outfit === 'blouse_skirt' ||
    c.outfit === 'princess' ||
    c.outfit === 'sorceress' ||
    c.outfit === 'cleric' ||
    c.outfit === 'magical' ||
    c.outfit === 'valkyrie' ||
    c.outfit === 'mage' ||
    c.outfit === 'nurse' ||
    c.outfit === 'royal';

  const pixels: React.ReactElement[] = [];
  let k = 0;
  const P = (x: number, y: number, w: number, h: number, fill: string) => {
    pixels.push(<rect key={`p${k++}`} x={x} y={y} width={w} height={h} fill={fill} />);
  };

  // --- GROUND SHADOW ---
  P(9, 25, 10, 1, darkBg ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.16)');

  // --- BACK LAYERS (wings, cape, backpack, hair back) ---
  if (c.accessory === 'wings') {
    P(2, 10, 5, 2, OUT);
    P(1, 12, 7, 4, OUT);
    P(2, 16, 6, 3, OUT);
    P(3, 19, 4, 1, OUT);
    P(3, 11, 4, 2, '#FFFFFF');
    P(2, 13, 5, 3, '#FFFFFF');
    P(3, 16, 4, 2, '#E2E8F0');
    P(3, 18, 2, 1, '#CBD5E1');
    P(21, 10, 5, 2, OUT);
    P(20, 12, 7, 4, OUT);
    P(20, 16, 6, 3, OUT);
    P(21, 19, 4, 1, OUT);
    P(21, 11, 4, 2, '#FFFFFF');
    P(21, 13, 5, 3, '#FFFFFF');
    P(21, 16, 4, 2, '#E2E8F0');
    P(23, 18, 2, 1, '#CBD5E1');
  }

  if (c.outfit === 'cape' || c.outfit === 'royal' || c.outfit === 'valkyrie') {
    const capeMain = c.outfit === 'royal' || c.outfit === 'valkyrie' ? '#DC2626' : '#B91C1C';
    const capeDark = c.outfit === 'royal' || c.outfit === 'valkyrie' ? '#991B1B' : '#7F1D1D';
    P(7, 15, 14, 9, OUT);
    P(6, 17, 16, 6, OUT);
    P(8, 16, 12, 7, capeMain);
    P(7, 18, 14, 4, capeMain);
    P(7, 21, 14, 1, capeDark);
    if (c.outfit === 'royal') P(8, 22, 12, 1, '#FACC15');
  }

  if (c.accessory === 'backpack' || c.outfit === 'explorer') {
    P(6, 14, 4, 7, OUT);
    P(7, 15, 2, 5, '#78350F');
    P(7, 15, 2, 2, '#92400E');
    P(7, 17, 1, 1, '#FACC15');
  }

  // Back hair layers
  if (!isKnightHelm && !isCyberHelmet && !isHood) {
    if (c.hairStyle === 'long') {
      P(8, 8, 12, 11, OUT);
      P(9, 9, 10, 9, hairDark);
      P(9, 12, 2, 6, c.hairColor);
      P(17, 12, 2, 6, c.hairColor);
    } else if (c.hairStyle === 'wavy') {
      P(7, 9, 14, 10, OUT);
      P(8, 9, 12, 8, hairDark);
      P(8, 12, 2, 5, c.hairColor);
      P(18, 12, 2, 5, c.hairColor);
      P(7, 15, 2, 3, c.hairColor);
      P(19, 15, 2, 3, c.hairColor);
    } else if (c.hairStyle === 'twintails') {
      P(5, 7, 4, 9, OUT);
      P(19, 7, 4, 9, OUT);
      P(6, 8, 2, 7, c.hairColor);
      P(20, 8, 2, 7, c.hairColor);
      P(6, 12, 2, 3, hairDark);
      P(20, 12, 2, 3, hairDark);
      P(7, 7, 2, 2, c.color);
      P(19, 7, 2, 2, c.color);
    } else if (c.hairStyle === 'braids') {
      P(7, 10, 3, 9, OUT);
      P(18, 10, 3, 9, OUT);
      P(8, 10, 1, 2, c.hairColor);
      P(8, 12, 1, 2, hairDark);
      P(8, 14, 1, 2, c.hairColor);
      P(8, 16, 1, 2, c.color);
      P(19, 10, 1, 2, c.hairColor);
      P(19, 12, 1, 2, hairDark);
      P(19, 14, 1, 2, c.hairColor);
      P(19, 16, 1, 2, c.color);
    } else if (c.hairStyle === 'sidebraid') {
      P(18, 10, 3, 9, OUT);
      P(19, 10, 1, 2, c.hairColor);
      P(19, 12, 1, 2, hairDark);
      P(19, 14, 1, 2, c.hairColor);
      P(19, 16, 1, 2, c.color);
    } else if (c.hairStyle === 'bob') {
      P(8, 8, 12, 7, OUT);
      P(9, 9, 10, 5, hairDark);
    } else if (c.hairStyle === 'ponytail') {
      P(18, 6, 4, 2, OUT);
      P(19, 8, 4, 6, OUT);
      P(19, 7, 2, 1, c.color);
      P(20, 8, 2, 5, c.hairColor);
      P(21, 10, 1, 3, hairDark);
    } else if (c.hairStyle === 'bun') {
      P(11, 1, 6, 4, OUT);
      P(12, 2, 4, 3, c.hairColor);
      P(12, 2, 2, 1, hairHi);
      P(12, 4, 4, 1, c.color);
    } else if (c.hairStyle === 'afro') {
      P(7, 3, 14, 10, OUT);
      P(6, 5, 16, 6, OUT);
      P(8, 4, 12, 8, c.hairColor);
      P(7, 6, 14, 4, c.hairColor);
      P(9, 5, 3, 2, hairHi);
    } else if (c.hairStyle === 'curly') {
      P(8, 5, 12, 8, OUT);
      P(9, 6, 10, 6, hairDark);
    }
  }

  // --- BODY OUTLINE (Distinct female / male / neutral silhouettes) ---
  if (isMale) {
    // Broader heroic RPG shoulders
    P(9, 14, 10, 7, OUT);
    P(7, 15, 2, 5, OUT);
    P(19, 15, 2, 5, OUT);
  } else {
    P(10, 14, 8, 7, OUT);
    P(8, 15, 2, 5, OUT);
    P(18, 15, 2, 5, OUT);
  }
  P(10, 20, 3, 5, OUT);
  P(15, 20, 3, 5, OUT);

  // Wider flared skirt / gown base for dresses & robes
  if (isSkirtOutfit || c.outfit === 'princess') {
    if (c.outfit === 'princess') {
      P(7, 18, 14, 6, OUT);
      P(8, 19, 12, 4, '#E11D48');
    } else {
      P(9, 19, 10, 5, OUT);
    }
  }

  // Arm helper matching shoulder width
  const leftArmX = isMale ? 8 : 9;
  const rightArmX = isMale ? 19 : 18;
  const drawArms = (sleeve: string, hand: string = c.skin) => {
    P(leftArmX, 16, 1, 2, sleeve);
    P(rightArmX, 16, 1, 2, sleeve);
    P(leftArmX, 18, 1, 1, hand);
    P(rightArmX, 18, 1, 1, hand);
  };

  // --- OUTFITS ---
  if (c.outfit === 'tshirt') {
    P(11, 15, 6, 4, c.outfitColor);
    if (isMale) {
      P(10, 15, 1, 3, c.outfitColor);
      P(17, 15, 1, 3, c.outfitColor);
    }
    P(11, 15, 2, 1, outfitHi);
    P(11, 18, 6, 1, outfitDark);
    drawArms(c.outfitColor);
    P(11, 19, 6, 1, '#334155');
    P(11, 20, 2, 2, '#334155');
    P(15, 20, 2, 2, '#334155');
    P(10, 22, 3, 2, '#1E293B');
    P(15, 22, 3, 2, '#1E293B');
  } else if (c.outfit === 'casual_dress') {
    P(11, 15, 6, 4, c.outfitColor);
    P(11, 15, 2, 1, outfitHi);
    P(11, 18, 6, 1, '#FFFFFF'); // waist ribbon
    P(10, 19, 8, 4, c.outfitColor);
    P(10, 22, 8, 1, outfitDark);
    drawArms(c.outfitColor);
    P(11, 23, 2, 1, '#1E293B');
    P(15, 23, 2, 1, '#1E293B');
  } else if (c.outfit === 'blouse_skirt') {
    P(11, 15, 6, 3, '#FFFFFF');
    P(12, 15, 4, 1, c.outfitColor);
    P(10, 18, 8, 4, c.outfitColor);
    P(10, 21, 8, 1, outfitDark);
    drawArms('#FFFFFF');
    P(11, 22, 2, 1, c.skin);
    P(15, 22, 2, 1, c.skin);
    P(11, 23, 2, 1, '#1E293B');
    P(15, 23, 2, 1, '#1E293B');
  } else if (c.outfit === 'sporty') {
    P(11, 15, 6, 4, c.outfitColor);
    P(11, 16, 6, 1, '#FFFFFF');
    P(11, 18, 6, 1, '#0F172A');
    drawArms(c.skin);
    P(11, 19, 6, 1, '#0F172A');
    P(11, 20, 2, 1, '#0F172A');
    P(15, 20, 2, 1, '#0F172A');
    P(11, 21, 2, 1, c.skin);
    P(15, 21, 2, 1, c.skin);
    P(10, 22, 3, 2, '#FFFFFF');
    P(15, 22, 3, 2, '#FFFFFF');
  } else if (c.outfit === 'princess') {
    // Pink/red royal flared gown inspired by reference sprite
    P(11, 15, 6, 4, c.outfitColor === '#1D6FE2' ? '#E11D48' : c.outfitColor);
    P(13, 16, 2, 1, '#FACC15'); // gem brooch
    P(10, 18, 8, 1, '#FFFFFF');
    P(8, 19, 12, 4, c.outfitColor === '#1D6FE2' ? '#E11D48' : c.outfitColor);
    P(9, 20, 10, 2, c.outfitColor === '#1D6FE2' ? '#FB7185' : outfitHi);
    P(8, 22, 12, 1, '#FFFFFF');
    P(10, 23, 8, 1, '#FACC15');
    drawArms(c.outfitColor === '#1D6FE2' ? '#FB7185' : outfitHi);
  } else if (c.outfit === 'sorceress') {
    P(11, 15, 6, 4, '#6D28D9');
    P(12, 16, 4, 2, '#7C3AED');
    P(11, 18, 6, 1, '#FACC15');
    P(10, 19, 8, 4, '#5B21B6');
    P(10, 22, 8, 1, '#FACC15');
    P(13, 20, 2, 1, '#38BDF8');
    drawArms('#6D28D9');
    P(11, 23, 2, 1, '#4C1D95');
    P(15, 23, 2, 1, '#4C1D95');
  } else if (c.outfit === 'cleric') {
    P(10, 15, 8, 8, '#FFFFFF');
    P(13, 15, 2, 8, '#FACC15');
    P(11, 18, 6, 1, '#EAB308');
    P(10, 22, 8, 1, '#0EA5E9');
    drawArms('#FFFFFF');
    P(11, 23, 2, 1, '#78350F');
    P(15, 23, 2, 1, '#78350F');
  } else if (c.outfit === 'magical') {
    P(11, 15, 6, 4, '#EC4899');
    P(13, 15, 2, 2, '#FACC15');
    P(11, 18, 6, 1, '#FFFFFF');
    P(10, 19, 8, 3, '#DB2777');
    P(10, 21, 8, 1, '#FDE047');
    drawArms('#FFFFFF');
    P(11, 22, 2, 1, c.skin);
    P(15, 22, 2, 1, c.skin);
    P(11, 23, 2, 1, '#EC4899');
    P(15, 23, 2, 1, '#EC4899');
  } else if (c.outfit === 'valkyrie') {
    P(8, 14, 3, 2, '#CBD5E1');
    P(17, 14, 3, 2, '#CBD5E1');
    P(11, 15, 6, 4, '#94A3B8');
    P(13, 16, 2, 2, '#FACC15');
    P(10, 18, 8, 1, '#FACC15');
    P(10, 19, 8, 3, '#DC2626');
    P(10, 21, 8, 1, '#FACC15');
    drawArms('#CBD5E1', '#CBD5E1');
    P(11, 22, 2, 2, '#64748B');
    P(15, 22, 2, 2, '#64748B');
  } else if (c.outfit === 'hoodie') {
    P(11, 15, 6, 4, c.outfitColor);
    P(12, 15, 1, 2, '#FFFFFF');
    P(15, 15, 1, 2, '#FFFFFF');
    P(11, 18, 6, 1, outfitDark);
    drawArms(c.outfitColor);
    P(11, 19, 6, 1, '#1E293B');
    P(11, 20, 2, 2, '#334155');
    P(15, 20, 2, 2, '#334155');
    P(11, 22, 2, 2, '#0F172A');
    P(15, 22, 2, 2, '#0F172A');
  } else if (c.outfit === 'jacket') {
    P(11, 15, 6, 4, '#F8FAFC');
    P(11, 15, 2, 4, c.outfitColor);
    P(15, 15, 2, 4, c.outfitColor);
    P(11, 17, 1, 1, '#38BDF8');
    drawArms(outfitDark);
    P(11, 19, 6, 1, '#1E293B');
    P(11, 20, 2, 2, '#1D4ED8');
    P(15, 20, 2, 2, '#1D4ED8');
    P(11, 22, 2, 2, '#3B281E');
    P(15, 22, 2, 2, '#3B281E');
  } else if (c.outfit === 'labcoat') {
    P(11, 15, 6, 5, '#F8FAFC');
    P(13, 15, 2, 3, c.outfitColor);
    P(11, 18, 1, 2, '#E2E8F0');
    P(16, 18, 1, 2, '#E2E8F0');
    drawArms('#F8FAFC');
    P(11, 20, 2, 2, '#334155');
    P(15, 20, 2, 2, '#334155');
    P(11, 22, 2, 2, '#1E293B');
    P(15, 22, 2, 2, '#1E293B');
  } else if (c.outfit === 'tunic') {
    P(11, 15, 6, 5, '#15803D');
    P(11, 15, 2, 2, '#22C55E');
    P(11, 18, 6, 1, '#78350F');
    P(13, 18, 2, 1, '#FACC15');
    drawArms('#166534');
    P(11, 20, 2, 2, '#166534');
    P(15, 20, 2, 2, '#166534');
    P(11, 22, 2, 2, '#78350F');
    P(15, 22, 2, 2, '#78350F');
  } else if (c.outfit === 'explorer') {
    P(11, 15, 6, 4, '#D6B88A');
    P(11, 17, 2, 1, '#B48A5A');
    P(15, 17, 2, 1, '#B48A5A');
    P(11, 18, 6, 1, '#78350F');
    P(13, 18, 2, 1, '#FACC15');
    drawArms('#C8A776');
    P(11, 19, 6, 1, '#5C3A21');
    P(11, 20, 2, 2, '#78350F');
    P(15, 20, 2, 2, '#78350F');
    P(11, 22, 2, 2, '#3B281E');
    P(15, 22, 2, 2, '#3B281E');
  } else if (c.outfit === 'karate') {
    P(11, 15, 6, 4, '#F8FAFC');
    P(13, 15, 2, 2, skinDark);
    P(11, 18, 6, 1, '#DC2626');
    drawArms('#F8FAFC');
    P(11, 19, 6, 1, '#E2E8F0');
    P(11, 20, 2, 2, '#DC2626');
    P(15, 20, 2, 2, '#DC2626');
    P(11, 22, 2, 2, c.skin);
    P(15, 22, 2, 2, c.skin);
  } else if (c.outfit === 'nurse') {
    P(10, 15, 8, 8, '#F8FAFC');
    P(13, 15, 2, 3, '#0284C7');
    P(10, 18, 8, 1, '#0284C7');
    P(10, 22, 8, 1, '#38BDF8');
    drawArms('#F8FAFC');
    P(11, 23, 2, 1, '#0284C7');
    P(15, 23, 2, 1, '#0284C7');
  } else if (c.outfit === 'ninja') {
    P(11, 15, 6, 4, '#1E293B');
    P(11, 18, 6, 1, '#DC2626');
    drawArms('#0F172A');
    P(11, 19, 6, 1, '#0F172A');
    P(11, 20, 2, 2, '#1E293B');
    P(15, 20, 2, 2, '#1E293B');
    P(11, 22, 2, 2, '#0F172A');
    P(15, 22, 2, 2, '#0F172A');
  } else if (c.outfit === 'pirate') {
    P(11, 15, 6, 4, '#F8FAFC');
    P(11, 15, 2, 4, '#7F1D1D');
    P(15, 15, 2, 4, '#7F1D1D');
    P(11, 18, 6, 1, '#451A03');
    P(13, 18, 2, 1, '#FACC15');
    drawArms('#991B1B');
    P(11, 19, 6, 1, '#1E293B');
    P(11, 20, 2, 2, '#334155');
    P(15, 20, 2, 2, '#334155');
    P(11, 22, 2, 2, '#451A03');
    P(15, 22, 2, 2, '#451A03');
  } else if (c.outfit === 'mage') {
    P(10, 15, 8, 8, c.outfitColor);
    P(13, 15, 2, 8, outfitDark);
    P(11, 18, 6, 1, '#FACC15');
    P(10, 22, 8, 1, '#FACC15');
    drawArms(c.outfitColor);
    P(11, 23, 2, 1, '#78350F');
    P(15, 23, 2, 1, '#78350F');
  } else if (c.outfit === 'suit') {
    P(11, 15, 6, 4, '#1E293B');
    P(13, 15, 2, 3, '#FFFFFF');
    P(13, 15, 1, 3, c.outfitColor);
    drawArms('#0F172A');
    P(11, 19, 6, 1, '#0F172A');
    P(11, 20, 2, 2, '#1E293B');
    P(15, 20, 2, 2, '#1E293B');
    P(11, 22, 2, 2, '#0F172A');
    P(15, 22, 2, 2, '#0F172A');
  } else if (c.outfit === 'armor') {
    P(8, 14, 3, 2, '#CBD5E1');
    P(17, 14, 3, 2, '#CBD5E1');
    P(11, 15, 6, 4, '#94A3B8');
    P(12, 15, 4, 2, '#CBD5E1');
    P(13, 16, 2, 2, '#FACC15');
    P(11, 18, 6, 1, '#475569');
    drawArms('#64748B', '#CBD5E1');
    P(11, 19, 6, 1, '#475569');
    P(11, 20, 2, 2, '#64748B');
    P(15, 20, 2, 2, '#64748B');
    P(11, 22, 2, 2, '#94A3B8');
    P(15, 22, 2, 2, '#94A3B8');
  } else if (c.outfit === 'royal') {
    P(10, 15, 8, 8, '#DC2626');
    P(13, 15, 2, 8, '#F8FAFC');
    P(13, 16, 2, 1, '#FACC15');
    P(10, 18, 8, 1, '#FACC15');
    P(10, 22, 8, 1, '#FACC15');
    drawArms('#B91C1C');
    P(11, 23, 2, 1, '#78350F');
    P(15, 23, 2, 1, '#78350F');
  } else if (c.outfit === 'cape') {
    P(11, 15, 6, 4, '#1E3A8A');
    P(13, 16, 2, 2, '#FACC15');
    P(11, 18, 6, 1, '#DC2626');
    drawArms('#1D4ED8');
    P(11, 19, 6, 1, '#1E3A8A');
    P(11, 20, 2, 2, '#1E3A8A');
    P(15, 20, 2, 2, '#1E3A8A');
    P(11, 22, 2, 2, '#DC2626');
    P(15, 22, 2, 2, '#DC2626');
  } else {
    P(11, 15, 6, 4, '#F1F5F9');
    P(12, 16, 4, 2, '#334155');
    P(12, 16, 1, 1, '#EF4444');
    P(14, 16, 1, 1, '#38BDF8');
    P(11, 18, 6, 1, '#94A3B8');
    drawArms('#E2E8F0', '#64748B');
    P(11, 19, 6, 1, '#CBD5E1');
    P(11, 20, 2, 2, '#F1F5F9');
    P(15, 20, 2, 2, '#F1F5F9');
    P(11, 22, 2, 2, '#475569');
    P(15, 22, 2, 2, '#475569');
  }

  // --- NECK ACCESSORIES ---
  if (c.accessory === 'scarf') {
    P(10, 14, 8, 2, '#DC2626');
    P(15, 16, 2, 3, '#EF4444');
    P(15, 18, 2, 1, '#FCA5A5');
  } else if (c.accessory === 'necklace') {
    P(11, 15, 6, 1, '#FACC15');
    P(13, 16, 2, 1, '#FDE047');
  } else if (c.accessory === 'tie') {
    P(13, 15, 2, 4, '#E11D48');
    P(13, 18, 2, 1, '#9F1239');
  } else if (c.accessory === 'bowtie') {
    P(11, 15, 2, 2, '#E11D48');
    P(15, 15, 2, 2, '#E11D48');
    P(13, 15, 2, 2, '#9F1239');
  } else if (c.accessory === 'pin') {
    P(15, 16, 2, 2, '#FACC15');
  }

  // --- HEAD OUTLINE & FACE ---
  P(9, 5, 10, 10, OUT);
  P(8, 7, 12, 7, OUT);
  P(10, 6, 8, 8, c.skin);
  P(9, 8, 10, 5, c.skin);
  P(10, 6, 3, 1, skinHi);
  P(10, 13, 8, 1, skinDark);

  // Blush cheeks (extra cute on female & neutral)
  if (!isMale) {
    P(9, 11, 2, 1, '#FB7185');
    P(17, 11, 2, 1, '#FB7185');
  } else {
    P(9, 11, 1, 1, '#F43F5E');
    P(18, 11, 1, 1, '#F43F5E');
  }

  // Golden earrings accessory
  if (c.accessory === 'earrings') {
    P(8, 12, 1, 2, '#FACC15');
    P(19, 12, 1, 2, '#FACC15');
  }

  // Ninja face mask
  if (isNinjaOutfit) {
    P(9, 11, 10, 3, '#0F172A');
    P(10, 11, 8, 2, '#1E293B');
  }

  // --- EYES ---
  if (c.eyes === 'visor') {
    P(9, 9, 10, 3, '#0F172A');
    P(10, 10, 8, 1, '#38BDF8');
    P(10, 10, 2, 1, '#E0F2FE');
  } else if (c.eyes === 'sunglasses') {
    P(9, 9, 4, 2, '#0F172A');
    P(15, 9, 4, 2, '#0F172A');
    P(13, 9, 2, 1, '#0F172A');
    P(10, 9, 1, 1, '#94A3B8');
    P(16, 9, 1, 1, '#94A3B8');
  } else if (c.eyes === 'star') {
    P(10, 9, 2, 2, '#F59E0B');
    P(16, 9, 2, 2, '#F59E0B');
    P(11, 9, 1, 1, '#FEF08A');
    P(17, 9, 1, 1, '#FEF08A');
  } else if (c.eyeStyle === 'lashes' || (isFemale && c.eyeStyle === 'round')) {
    // Expressive RPG eyes with delicate eyelashes
    const eyeShift = mood === 'thinking' ? 1 : 0;
    P(9 + eyeShift, 8, 1, 1, OUT);
    P(18 + eyeShift, 8, 1, 1, OUT);
    P(10 + eyeShift, 9, 2, 2, c.eyeColor);
    P(16 + eyeShift, 9, 2, 2, c.eyeColor);
    P(10 + eyeShift, 9, 1, 1, '#FFFFFF');
    P(16 + eyeShift, 9, 1, 1, '#FFFFFF');
  } else if (c.eyeStyle === 'happy') {
    P(10, 9, 2, 1, c.eyeColor);
    P(16, 9, 2, 1, c.eyeColor);
  } else if (c.eyeStyle === 'wink') {
    P(11, 9, 1, 2, c.eyeColor);
    P(11, 9, 1, 1, OUT);
    P(16, 10, 2, 1, c.eyeColor);
  } else if (c.eyeStyle === 'focused') {
    P(10, 9, 2, 1, OUT);
    P(11, 10, 1, 1, c.eyeColor);
    P(16, 9, 2, 1, OUT);
    P(16, 10, 1, 1, c.eyeColor);
  } else if (c.eyeStyle === 'almond') {
    const eyeShift = mood === 'thinking' ? 1 : 0;
    P(10 + eyeShift, 9, 2, 2, c.eyeColor);
    P(16 + eyeShift, 9, 2, 2, c.eyeColor);
    P(10 + eyeShift, 9, 1, 1, '#FFFFFF');
    P(16 + eyeShift, 9, 1, 1, '#FFFFFF');
  } else {
    const eyeShift = mood === 'thinking' ? 1 : 0;
    P(11 + eyeShift, 9, 1, 2, c.eyeColor);
    P(16 + eyeShift, 9, 1, 2, c.eyeColor);
    P(11 + eyeShift, 9, 1, 1, OUT);
    P(16 + eyeShift, 9, 1, 1, OUT);
  }

  // Glasses frames
  if (c.eyes === 'glasses' || c.eyes === 'roundglasses') {
    const gc = c.eyes === 'roundglasses' ? '#92400E' : '#1E293B';
    P(9, 9, 1, 2, gc);
    P(12, 9, 1, 2, gc);
    P(10, 8, 2, 1, gc);
    P(10, 11, 2, 1, gc);
    P(15, 9, 1, 2, gc);
    P(18, 9, 1, 2, gc);
    P(16, 8, 2, 1, gc);
    P(16, 11, 2, 1, gc);
    P(13, 9, 2, 1, gc);
  }

  // --- MOUTH ---
  if (!isNinjaOutfit && !isKnightHelm) {
    if (c.mouth === 'lips') {
      P(13, 12, 2, 1, '#E11D48');
    } else if (mood === 'excited' || c.mouth === 'grin') {
      P(13, 12, 2, 1, '#FFFFFF');
      P(12, 12, 1, 1, '#7F1D1D');
      P(15, 12, 1, 1, '#7F1D1D');
    } else if (c.mouth === 'surprised') {
      P(13, 12, 2, 1, '#7F1D1D');
    } else if (c.mouth === 'cat') {
      P(12, 12, 1, 1, '#7F1D1D');
      P(13, 12, 2, 1, skinDark);
      P(15, 12, 1, 1, '#7F1D1D');
    } else if (c.mouth === 'calm') {
      P(13, 12, 2, 1, skinDark);
    } else {
      P(13, 12, 2, 1, '#9A3412');
    }
  }

  // --- HAIR FRONT LAYERS ---
  if (!isKnightHelm && !isCyberHelmet && !isHood) {
    if (c.hairStyle === 'buzz') {
      P(10, 6, 8, 2, c.hairColor);
    } else if (c.hairStyle === 'mohawk') {
      P(12, 2, 4, 4, OUT);
      P(13, 3, 2, 3, c.hairColor);
      P(13, 3, 1, 2, hairHi);
      P(10, 6, 8, 1, hairDark);
    } else if (c.hairStyle === 'pixie') {
      P(9, 5, 10, 3, c.hairColor);
      P(8, 6, 3, 4, c.hairColor);
      P(17, 6, 2, 2, c.hairColor);
      P(10, 6, 2, 1, hairHi);
      P(12, 7, 3, 1, c.hairColor);
    } else if (c.hairStyle === 'spiky') {
      P(9, 4, 3, 2, OUT);
      P(12, 2, 4, 3, OUT);
      P(16, 3, 3, 2, OUT);
      P(9, 5, 10, 3, c.hairColor);
      P(10, 4, 2, 1, c.hairColor);
      P(13, 3, 2, 2, c.hairColor);
      P(16, 4, 2, 1, c.hairColor);
      P(12, 4, 2, 1, hairHi);
    } else if (c.hairStyle === 'curly') {
      P(9, 4, 10, 4, OUT);
      P(9, 5, 10, 3, c.hairColor);
      P(10, 5, 2, 1, hairHi);
      P(14, 5, 2, 1, hairHi);
      P(8, 7, 2, 2, c.hairColor);
      P(18, 7, 2, 2, c.hairColor);
    } else {
      P(9, 5, 10, 3, c.hairColor);
      P(9, 7, 2, 2, c.hairColor);
      P(17, 7, 2, 2, c.hairColor);
      P(10, 6, 2, 1, hairHi);
      P(13, 8, 2, 1, c.hairColor);
    }
  }

  // --- HATS, TIARAS & HAIR ACCESSORIES ---
  if (c.hat === 'bow_hair') {
    P(16, 3, 5, 3, OUT);
    P(17, 4, 1, 1, '#EC4899');
    P(19, 4, 1, 1, '#EC4899');
    P(18, 4, 1, 1, '#F9A8D4');
  } else if (c.hat === 'flower_crown') {
    P(9, 4, 10, 2, '#16A34A');
    P(9, 4, 2, 2, '#F472B6');
    P(13, 3, 2, 2, '#FACC15');
    P(17, 4, 2, 2, '#FFFFFF');
  } else if (c.hat === 'headband') {
    P(8, 5, 12, 2, '#EC4899');
    P(10, 5, 3, 1, '#FBCFE8');
  } else if (c.hat === 'beret') {
    P(7, 3, 13, 4, OUT);
    P(8, 4, 11, 2, '#E11D48');
    P(13, 2, 2, 2, '#9F1239');
  } else if (c.hat === 'cat_ears') {
    P(8, 2, 3, 4, OUT);
    P(17, 2, 3, 4, OUT);
    P(9, 3, 1, 2, '#F9A8D4');
    P(18, 3, 1, 2, '#F9A8D4');
  } else if (c.hat === 'tiara') {
    P(10, 3, 8, 2, '#FACC15');
    P(13, 2, 2, 2, '#FDE047');
    P(13, 3, 2, 1, '#38BDF8');
  } else if (c.hat === 'bandana') {
    P(8, 6, 12, 2, '#DC2626');
    P(19, 7, 3, 1, '#DC2626');
    P(20, 8, 2, 2, '#B91C1C');
  } else if (c.hat === 'beanie') {
    P(8, 4, 12, 4, OUT);
    P(12, 2, 4, 2, OUT);
    P(9, 4, 10, 3, c.color);
    P(13, 3, 2, 1, accentDark);
    P(8, 6, 12, 2, accentDark);
  } else if (c.hat === 'cap') {
    P(8, 4, 12, 4, OUT);
    P(9, 5, 10, 2, '#EF4444');
    P(14, 6, 7, 2, '#B91C1C');
    P(12, 5, 2, 1, '#FFFFFF');
  } else if (c.hat === 'nurse_cap') {
    P(9, 3, 10, 4, OUT);
    P(10, 4, 8, 3, '#FFFFFF');
    P(13, 4, 2, 3, '#0284C7');
    P(12, 5, 4, 1, '#0284C7');
  } else if (c.hat === 'explorer_hat') {
    P(6, 5, 16, 2, OUT);
    P(9, 2, 10, 4, OUT);
    P(7, 5, 14, 1, '#92400E');
    P(10, 3, 8, 2, '#B45309');
    P(10, 4, 8, 1, '#78350F');
  } else if (c.hat === 'headphones') {
    P(8, 4, 12, 1, OUT);
    P(7, 5, 1, 6, OUT);
    P(20, 5, 1, 6, OUT);
    P(6, 8, 3, 4, '#38BDF8');
    P(19, 8, 3, 4, '#38BDF8');
    P(7, 9, 1, 2, '#E0F2FE');
    P(20, 9, 1, 2, '#E0F2FE');
  } else if (c.hat === 'hood') {
    P(8, 4, 12, 5, OUT);
    P(7, 6, 2, 8, OUT);
    P(19, 6, 2, 8, OUT);
    P(9, 5, 10, 3, '#334155');
    P(8, 7, 2, 6, '#1E293B');
    P(18, 7, 2, 6, '#1E293B');
  } else if (c.hat === 'pirate_hat') {
    P(5, 4, 18, 4, OUT);
    P(8, 2, 12, 3, OUT);
    P(6, 5, 16, 2, '#1E293B');
    P(9, 3, 10, 2, '#334155');
    P(13, 3, 2, 2, '#F8FAFC');
    P(12, 5, 4, 1, '#FACC15');
  } else if (c.hat === 'witch_hat') {
    P(5, 6, 18, 2, OUT);
    P(8, 3, 12, 4, OUT);
    P(10, 1, 6, 3, OUT);
    P(13, 0, 3, 2, OUT);
    P(6, 6, 16, 1, '#1E1B4B');
    P(9, 4, 10, 2, '#312E81');
    P(11, 2, 4, 2, '#4338CA');
    P(9, 5, 10, 1, '#EC4899');
  } else if (c.hat === 'wizard') {
    P(5, 6, 18, 2, OUT);
    P(8, 3, 12, 4, OUT);
    P(11, 1, 6, 3, OUT);
    P(14, 0, 3, 2, OUT);
    P(6, 6, 16, 1, '#4C1D95');
    P(9, 4, 10, 2, '#6D28D9');
    P(12, 2, 4, 2, '#6D28D9');
    P(14, 1, 2, 1, '#7C3AED');
    P(9, 5, 10, 1, '#FACC15');
  } else if (c.hat === 'knight_helm') {
    P(6, 2, 3, 5, OUT);
    P(7, 3, 2, 4, '#DC2626');
    P(6, 6, 2, 3, '#B91C1C');
    P(8, 4, 12, 10, OUT);
    P(9, 5, 10, 8, '#94A3B8');
    P(10, 5, 4, 2, '#E2E8F0');
    P(9, 9, 10, 2, '#1E293B');
    P(11, 9, 1, 1, '#FFFFFF');
    P(16, 9, 1, 1, '#FFFFFF');
  } else if (c.hat === 'viking_helm') {
    P(5, 3, 3, 4, OUT);
    P(6, 4, 2, 2, '#FEF08A');
    P(20, 3, 3, 4, OUT);
    P(20, 4, 2, 2, '#FEF08A');
    P(8, 4, 12, 4, OUT);
    P(9, 5, 10, 2, '#64748B');
    P(8, 6, 12, 2, '#94A3B8');
    P(13, 4, 2, 4, '#CBD5E1');
  } else if (c.hat === 'helmet') {
    P(8, 4, 12, 9, OUT);
    P(9, 5, 10, 7, '#334155');
    P(13, 4, 2, 4, '#38BDF8');
    P(10, 9, 8, 2, '#0EA5E9');
    P(10, 9, 3, 1, '#E0F2FE');
  } else if (c.hat === 'halo') {
    P(10, 1, 8, 2, '#FACC15');
    P(11, 2, 6, 1, '#FEF08A');
  } else if (c.hat === 'crown') {
    P(9, 2, 2, 3, OUT);
    P(13, 1, 2, 4, OUT);
    P(17, 2, 2, 3, OUT);
    P(9, 4, 10, 3, OUT);
    P(10, 3, 1, 3, '#FACC15');
    P(14, 2, 1, 4, '#FACC15');
    P(17, 3, 1, 3, '#FACC15');
    P(10, 4, 8, 2, '#EAB308');
    P(13, 4, 2, 1, '#EF4444');
  }

  // --- HELD RPG ITEMS & CUTE PIXEL PETS ---
  if (c.accessory === 'shield') {
    P(3, 14, 6, 7, OUT);
    P(4, 15, 4, 5, '#1D6FE2');
    P(4, 15, 4, 1, '#FACC15');
    P(5, 16, 2, 3, '#FACC15');
  } else if (c.accessory === 'bouquet') {
    P(20, 15, 2, 5, '#16A34A');
    P(19, 13, 2, 2, '#EC4899');
    P(21, 13, 2, 2, '#FACC15');
    P(20, 12, 2, 2, '#F43F5E');
  } else if (c.accessory === 'spellbook') {
    P(19, 15, 5, 5, OUT);
    P(20, 16, 3, 3, '#7C3AED');
    P(21, 17, 1, 1, '#FACC15');
  } else if (c.accessory === 'crystal_orb') {
    P(19, 14, 5, 5, OUT);
    P(20, 15, 3, 3, '#38BDF8');
    P(20, 15, 1, 1, '#FFFFFF');
  } else if (c.accessory === 'magic_wand') {
    P(20, 13, 1, 6, '#F472B6');
    P(19, 9, 3, 4, '#FACC15');
    P(20, 10, 1, 2, '#FFFFFF');
  } else if (c.accessory === 'bow') {
    P(20, 11, 2, 11, '#78350F');
    P(21, 13, 2, 7, '#92400E');
    P(19, 12, 1, 9, '#E2E8F0');
    P(18, 16, 5, 1, '#475569');
  } else if (c.accessory === 'sword') {
    P(20, 8, 2, 9, OUT);
    P(20, 9, 2, 7, '#E2E8F0');
    P(20, 9, 1, 6, '#FFFFFF');
    P(18, 16, 6, 1, '#FACC15');
    P(20, 17, 2, 2, '#78350F');
  } else if (c.accessory === 'energy_sword') {
    P(20, 6, 2, 11, '#38BDF8');
    P(20, 7, 1, 9, '#E0F2FE');
    P(19, 9, 1, 5, '#7DD3FC');
    P(22, 9, 1, 5, '#7DD3FC');
    P(18, 17, 6, 1, '#FACC15');
    P(20, 18, 2, 2, '#1E293B');
  } else if (c.accessory === 'dagger') {
    P(20, 13, 2, 5, OUT);
    P(20, 14, 2, 3, '#CBD5E1');
    P(19, 17, 4, 1, '#475569');
    P(20, 18, 2, 2, '#78350F');
  } else if (c.accessory === 'staff') {
    P(20, 10, 2, 14, '#78350F');
    P(19, 7, 4, 4, OUT);
    P(20, 8, 2, 2, '#38BDF8');
    P(20, 8, 1, 1, '#FFFFFF');
  } else if (c.accessory === 'axe') {
    P(20, 10, 2, 11, '#78350F');
    P(22, 10, 4, 5, OUT);
    P(22, 11, 3, 3, '#CBD5E1');
    P(24, 11, 1, 3, '#FFFFFF');
  } else if (c.accessory === 'guitar') {
    P(11, 18, 6, 3, '#92400E');
    P(13, 19, 2, 1, '#0F172A');
    P(17, 16, 4, 2, '#78350F');
    P(20, 15, 2, 2, '#D97706');
  } else if (c.accessory === 'cat_pet') {
    // Cute pixel cat standing beside the player!
    P(20, 19, 6, 6, OUT);
    P(20, 18, 2, 2, OUT);
    P(24, 18, 2, 2, OUT);
    P(21, 20, 4, 4, '#94A3B8');
    P(21, 19, 1, 1, '#F9A8D4');
    P(24, 19, 1, 1, '#F9A8D4');
    P(22, 21, 1, 1, OUT);
    P(24, 21, 1, 1, OUT);
    P(25, 22, 2, 1, '#64748B');
  } else if (c.accessory === 'dog_pet') {
    // Cute pixel dog standing beside the player!
    P(20, 19, 6, 6, OUT);
    P(19, 20, 2, 2, '#92400E');
    P(21, 20, 4, 4, '#D97706');
    P(22, 21, 1, 1, OUT);
    P(24, 21, 1, 1, OUT);
    P(23, 22, 1, 1, '#451A03');
    P(25, 22, 2, 1, '#B45309');
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ imageRendering: 'pixelated' }}
      aria-label="Personagem pixel art do jogador"
    >
      <rect x="0.5" y="0.5" width="27" height="27" rx="4" fill={c.bg} stroke={frameColor} strokeWidth="1.5" />
      {darkBg && (
        <g fill="#FEF08A" opacity="0.85">
          <rect x="3" y="4" width="1" height="1" />
          <rect x="24" y="3" width="1" height="1" />
          <rect x="23" y="8" width="1" height="1" />
          <rect x="4" y="9" width="1" height="1" />
        </g>
      )}
      {pixels}
    </svg>
  );
};
