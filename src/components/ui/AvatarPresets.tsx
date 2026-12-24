export type AvatarGender = 'girl' | 'boy';

export interface AvatarPreset {
  id: string;
  gender: AvatarGender;
  label: string;
  bg: string;
  shirt: string;
  skin: string;
  hair: string;
  hairStyle: 'long' | 'bun' | 'bob' | 'ponytail' | 'curls' | 'braids' | 'short' | 'parted' | 'curly' | 'buzz' | 'wave' | 'spiky';
  glasses?: boolean;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  // 6 Qız avatarı
  {
    id: 'girl-1',
    gender: 'girl',
    label: 'Qız 1',
    bg: '#E0F2FE',
    shirt: '#265C8F',
    skin: '#F3D2B3',
    hair: '#2D2424',
    hairStyle: 'long',
  },
  {
    id: 'girl-2',
    gender: 'girl',
    label: 'Qız 2',
    bg: '#FCE7F3',
    shirt: '#DB2777',
    skin: '#EAC09E',
    hair: '#5A3825',
    hairStyle: 'bun',
    glasses: true,
  },
  {
    id: 'girl-3',
    gender: 'girl',
    label: 'Qız 3',
    bg: '#D1FAE5',
    shirt: '#0F766E',
    skin: '#F5D6BA',
    hair: '#1E293B',
    hairStyle: 'bob',
  },
  {
    id: 'girl-4',
    gender: 'girl',
    label: 'Qız 4',
    bg: '#EDE9FE',
    shirt: '#6D28D9',
    skin: '#E6B89C',
    hair: '#7C4A2D',
    hairStyle: 'ponytail',
  },
  {
    id: 'girl-5',
    gender: 'girl',
    label: 'Qız 5',
    bg: '#FEF3C7',
    shirt: '#D97706',
    skin: '#F2CFB0',
    hair: '#3F2A1D',
    hairStyle: 'curls',
    glasses: true,
  },
  {
    id: 'girl-6',
    gender: 'girl',
    label: 'Qız 6',
    bg: '#CCFBF1',
    shirt: '#0284C7',
    skin: '#DFB18D',
    hair: '#18181B',
    hairStyle: 'braids',
  },

  // 6 Oğlan avatarı
  {
    id: 'boy-1',
    gender: 'boy',
    label: 'Oğlan 1',
    bg: '#DBEAFE',
    shirt: '#1D4ED8',
    skin: '#F1CBA8',
    hair: '#1E293B',
    hairStyle: 'short',
  },
  {
    id: 'boy-2',
    gender: 'boy',
    label: 'Oğlan 2',
    bg: '#E0E7FF',
    shirt: '#4338CA',
    skin: '#E8BC98',
    hair: '#4A3222',
    hairStyle: 'parted',
    glasses: true,
  },
  {
    id: 'boy-3',
    gender: 'boy',
    label: 'Oğlan 3',
    bg: '#D1FAE5',
    shirt: '#059669',
    skin: '#DFB18E',
    hair: '#18181B',
    hairStyle: 'curly',
  },
  {
    id: 'boy-4',
    gender: 'boy',
    label: 'Oğlan 4',
    bg: '#FEF3C7',
    shirt: '#0F766E',
    skin: '#F4D5B8',
    hair: '#5C3D28',
    hairStyle: 'wave',
  },
  {
    id: 'boy-5',
    gender: 'boy',
    label: 'Oğlan 5',
    bg: '#E0F2FE',
    shirt: '#0369A1',
    skin: '#D6A47E',
    hair: '#1C1917',
    hairStyle: 'buzz',
    glasses: true,
  },
  {
    id: 'boy-6',
    gender: 'boy',
    label: 'Oğlan 6',
    bg: '#ECFCCB',
    shirt: '#3F6212',
    skin: '#EBC39F',
    hair: '#3B2820',
    hairStyle: 'spiky',
  },
];

export function AvatarPortraitSvg({ preset }: { preset: AvatarPreset }) {
  const { bg, shirt, skin, hair, hairStyle, glasses } = preset;
  const isGirl = preset.gender === 'girl';

  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
      <rect width="64" height="64" rx="32" fill={bg} />

      {/* Back hair layer for long / curly girl styles */}
      {hairStyle === 'long' && (
        <path d="M16 32 A16 18 0 0 1 48 32 L50 56 L14 56 Z" fill={hair} />
      )}
      {hairStyle === 'bob' && (
        <path d="M16 31 A16 17.5 0 0 1 48 31 L49 44 L15 44 Z" fill={hair} />
      )}
      {hairStyle === 'curls' && (
        <g fill={hair}>
          <circle cx="17.5" cy="27" r="7.5" />
          <circle cx="46.5" cy="27" r="7.5" />
          <circle cx="16.5" cy="36" r="7.5" />
          <circle cx="47.5" cy="36" r="7.5" />
          <circle cx="18" cy="44" r="6" />
          <circle cx="46" cy="44" r="6" />
        </g>
      )}
      {hairStyle === 'bun' && <circle cx="32" cy="10.5" r="8" fill={hair} />}
      {hairStyle === 'ponytail' && (
        <path d="M43.5 17 C54 18 55 35 49 45 C46 42 46 30 43.5 24 Z" fill={hair} />
      )}
      {hairStyle === 'braids' && (
        <g fill={hair}>
          <rect x="14" y="26" width="6.5" height="26" rx="3.2" />
          <rect x="43.5" y="26" width="6.5" height="26" rx="3.2" />
        </g>
      )}

      {/* Shoulders & Shirt */}
      <path d="M12 64 C13 48 22 45 32 45 C42 45 51 48 52 64 Z" fill={shirt} />
      {/* Neck */}
      <rect x="27" y="38" width="10" height="9" rx="4" fill={skin} />

      {/* Ears */}
      <circle cx="19" cy="31" r="3.2" fill={skin} />
      <circle cx="45" cy="31" r="3.2" fill={skin} />

      {/* Head */}
      <ellipse cx="32" cy="29" rx="13" ry="14" fill={skin} />

      {/* Full crown & front hair coverage (arc encloses top of head ellipse cleanly) */}
      {isGirl ? (
        <path
          d="M18.2 27.5 A13.8 14.8 0 0 1 45.8 27.5 C42 20.5 36.5 18.8 32 21 C27.5 18.8 22 20.5 18.2 27.5 Z"
          fill={hair}
        />
      ) : hairStyle === 'curly' ? (
        <g fill={hair}>
          <path d="M18.2 26 A13.8 14.2 0 0 1 45.8 26 C41 20 23 20 18.2 26 Z" />
          <circle cx="24" cy="16.5" r="6" />
          <circle cx="32" cy="14.5" r="7" />
          <circle cx="40" cy="16.5" r="6" />
          <circle cx="19.5" cy="22" r="4.5" />
          <circle cx="44.5" cy="22" r="4.5" />
        </g>
      ) : hairStyle === 'spiky' ? (
        <g fill={hair}>
          <path d="M18.4 25.5 A13.7 13.8 0 0 1 45.6 25.5 C41 19.8 23 19.8 18.4 25.5 Z" />
          <path d="M19.5 21 L22 10 L27 14.5 L32 8 L37 14.5 L42 10 L44.5 21 Z" />
        </g>
      ) : hairStyle === 'wave' ? (
        <path
          d="M18.2 26 A13.8 15 0 0 1 45.8 26 C40.5 19 32 23.5 25.5 20 C21.8 19 19.8 22.5 18.2 26 Z"
          fill={hair}
        />
      ) : hairStyle === 'parted' ? (
        <path
          d="M18.2 26 A13.8 14.5 0 0 1 45.8 26 C40.5 20.5 34.5 18.5 28 21.5 C24 23.2 20.5 23 18.2 26 Z"
          fill={hair}
        />
      ) : hairStyle === 'buzz' ? (
        <path
          d="M18.5 25 A13.5 13.8 0 0 1 45.5 25 C40.5 20.2 23.5 20.2 18.5 25 Z"
          fill={hair}
        />
      ) : (
        <path
          d="M18.2 25.5 A13.8 14.2 0 0 1 45.8 25.5 C41.5 19.5 22.5 19.5 18.2 25.5 Z"
          fill={hair}
        />
      )}

      {/* Eyes */}
      <circle cx="27" cy="29.5" r="1.7" fill="#1E293B" />
      <circle cx="37" cy="29.5" r="1.7" fill="#1E293B" />

      {/* Smile */}
      <path
        d="M27.5 35.5 Q32 39 36.5 35.5"
        fill="none"
        stroke="#7C2D12"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Glasses */}
      {glasses && (
        <g fill="none" stroke="#1E293B" strokeWidth="1.5">
          <rect x="22" y="26.5" width="8.5" height="6" rx="2" />
          <rect x="33.5" y="26.5" width="8.5" height="6" rx="2" />
          <line x1="30.5" y1="29.5" x2="33.5" y2="29.5" />
        </g>
      )}
    </svg>
  );
}
