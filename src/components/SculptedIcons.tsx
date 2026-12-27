import type { FC } from 'react';

interface IconProps {
  className?: string;
  active?: boolean;
}

/**
 * Shared sculptural SVG metallic/jewel gradients for 3D embossed icons.
 */
export const SculptedIconDefs: FC = () => (
  <svg aria-hidden="true" className="absolute h-0 w-0 overflow-hidden" width="0" height="0">
    <defs>
      <linearGradient id="sc-gold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fff3c9" />
        <stop offset="28%" stopColor="#e8bf67" />
        <stop offset="68%" stopColor="#a77729" />
        <stop offset="100%" stopColor="#5e3e11" />
      </linearGradient>
      <linearGradient id="sc-gold-bright" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffbe0" />
        <stop offset="40%" stopColor="#f2cb72" />
        <stop offset="100%" stopColor="#9d6f24" />
      </linearGradient>
      <linearGradient id="sc-chrome" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor="#d4cfc7" />
        <stop offset="72%" stopColor="#857d73" />
        <stop offset="100%" stopColor="#463f38" />
      </linearGradient>
      <radialGradient id="sc-emerald" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#dfffeb" />
        <stop offset="30%" stopColor="#4bf07b" />
        <stop offset="72%" stopColor="#0ea83e" />
        <stop offset="100%" stopColor="#054218" />
      </radialGradient>
      <radialGradient id="sc-ruby" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#ffe5e5" />
        <stop offset="32%" stopColor="#ff5f5f" />
        <stop offset="74%" stopColor="#c71c1c" />
        <stop offset="100%" stopColor="#4a0707" />
      </radialGradient>
      <radialGradient id="sc-amber" cx="34%" cy="26%" r="74%">
        <stop offset="0%" stopColor="#fff8d6" />
        <stop offset="36%" stopColor="#ffbf47" />
        <stop offset="76%" stopColor="#c97212" />
        <stop offset="100%" stopColor="#592e04" />
      </radialGradient>
      <radialGradient id="sc-globe" cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#d2f0ff" />
        <stop offset="35%" stopColor="#4ba3d6" />
        <stop offset="75%" stopColor="#1c5682" />
        <stop offset="100%" stopColor="#0b2438" />
      </radialGradient>
      <linearGradient id="sc-bakelite" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#504136" />
        <stop offset="50%" stopColor="#261d17" />
        <stop offset="100%" stopColor="#0e0907" />
      </linearGradient>
      <linearGradient id="sc-egypt-red" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f04a4a" />
        <stop offset="100%" stopColor="#8d1414" />
      </linearGradient>
      <linearGradient id="sc-egypt-white" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fffef8" />
        <stop offset="100%" stopColor="#d4cab8" />
      </linearGradient>
      <linearGradient id="sc-egypt-black" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#3c3734" />
        <stop offset="100%" stopColor="#0c0a09" />
      </linearGradient>
      <filter id="sc-drop" x="-20%" y="-20%" width="140%" height="150%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#000000" floodOpacity="0.65" />
      </filter>
      <filter id="sc-inner-bevel" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.6" floodColor="#fff4d1" floodOpacity="0.45" />
      </filter>
    </defs>
  </svg>
);

export const Power3DIcon: FC<IconProps> = ({ className = 'h-6 w-6', active }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="15" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="2.2" />
    <circle
      cx="18"
      cy="18"
      r="11.5"
      fill={active ? 'url(#sc-emerald)' : '#1c2b21'}
      opacity={active ? 0.25 : 0.6}
    />
    <path
      d="M12.2 12.6a8.2 8.2 0 1 0 11.6 0"
      fill="none"
      stroke={active ? '#58ff8a' : 'url(#sc-chrome)'}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <line
      x1="18"
      y1="7.5"
      x2="18"
      y2="16.5"
      stroke={active ? '#b8ffcb' : 'url(#sc-gold-bright)'}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <ellipse cx="14" cy="10" rx="5.5" ry="2.2" fill="#ffffff" opacity="0.22" transform="rotate(-22 14 10)" />
  </svg>
);

export const Play3DIcon: FC<IconProps> = ({ className = 'h-7 w-7', active }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle
      cx="18"
      cy="18"
      r="15.5"
      fill={active ? 'url(#sc-emerald)' : 'url(#sc-gold)'}
      stroke="#fff2c4"
      strokeOpacity="0.55"
      strokeWidth="1.2"
    />
    <circle cx="18" cy="18" r="12.6" fill="url(#sc-bakelite)" opacity="0.18" />
    <path
      d="M14.2 10.8L26.2 18L14.2 25.2Z"
      fill={active ? '#e8ffef' : '#261706'}
      stroke="#ffffff"
      strokeOpacity="0.45"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <ellipse cx="14.5" cy="9.2" rx="6" ry="2.4" fill="#ffffff" opacity="0.34" transform="rotate(-18 14.5 9.2)" />
  </svg>
);

export const Pause3DIcon: FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="15.5" fill="url(#sc-emerald)" stroke="#d9ffe4" strokeOpacity="0.6" strokeWidth="1.2" />
    <rect x="12" y="10.5" width="4.8" height="15" rx="1.6" fill="#062e14" stroke="#d9ffe4" strokeOpacity="0.5" strokeWidth="0.8" />
    <rect x="19.2" y="10.5" width="4.8" height="15" rx="1.6" fill="#062e14" stroke="#d9ffe4" strokeOpacity="0.5" strokeWidth="0.8" />
    <ellipse cx="14.5" cy="9" rx="6" ry="2.4" fill="#ffffff" opacity="0.36" transform="rotate(-18 14.5 9)" />
  </svg>
);

export const Record3DIcon: FC<IconProps> = ({ className = 'h-6 w-6', active }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="15" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="2" />
    <circle cx="18" cy="18" r="9.2" fill="url(#sc-ruby)" stroke="#ffcccc" strokeOpacity="0.5" strokeWidth="1" />
    {active ? (
      <rect x="14.5" y="14.5" width="7" height="7" rx="1.3" fill="#fff3f3" />
    ) : (
      <ellipse cx="15" cy="13.8" rx="3.4" ry="1.8" fill="#ffffff" opacity="0.52" transform="rotate(-24 15 13.8)" />
    )}
  </svg>
);

export const Stop3DIcon: FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="15" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="2" />
    <rect x="12" y="12" width="12" height="12" rx="2" fill="url(#sc-ruby)" stroke="#ffd6d6" strokeOpacity="0.5" strokeWidth="1" />
    <ellipse cx="15" cy="14" rx="3.5" ry="1.3" fill="#ffffff" opacity="0.35" />
  </svg>
);

export const Prev3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="14.5" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="1.8" />
    <rect x="11" y="11.5" width="3" height="13" rx="1" fill="url(#sc-gold-bright)" />
    <path d="M24 11.2L15 18L24 24.8Z" fill="url(#sc-gold-bright)" stroke="#fff4cc" strokeOpacity="0.4" strokeWidth="0.7" strokeLinejoin="round" />
  </svg>
);

export const Next3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="14.5" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="1.8" />
    <rect x="22" y="11.5" width="3" height="13" rx="1" fill="url(#sc-gold-bright)" />
    <path d="M12 11.2L21 18L12 24.8Z" fill="url(#sc-gold-bright)" stroke="#fff4cc" strokeOpacity="0.4" strokeWidth="0.7" strokeLinejoin="round" />
  </svg>
);

export const Heart3DIcon: FC<IconProps> = ({ className = 'h-6 w-6', active }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <path
      d="M18 30.8C18 30.8 5.2 22.8 5.2 13.6C5.2 8.7 8.9 5.5 13.2 5.5C15.8 5.5 17.4 7 18 8.3C18.6 7 20.2 5.5 22.8 5.5C27.1 5.5 30.8 8.7 30.8 13.6C30.8 22.8 18 30.8 18 30.8Z"
      fill={active ? 'url(#sc-ruby)' : 'url(#sc-bakelite)'}
      stroke={active ? '#ffd6d6' : 'url(#sc-gold)'}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <ellipse
      cx="12"
      cy="11"
      rx="3.4"
      ry="1.7"
      fill="#ffffff"
      opacity={active ? 0.56 : 0.25}
      transform="rotate(-28 12 11)"
    />
  </svg>
);

export const Equalizer3DIcon: FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <rect x="3" y="4" width="30" height="28" rx="6" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="2" />
    <line x1="11" y1="9.5" x2="11" y2="26.5" stroke="#080504" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="18" y1="9.5" x2="18" y2="26.5" stroke="#080504" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="25" y1="9.5" x2="25" y2="26.5" stroke="#080504" strokeWidth="3.2" strokeLinecap="round" />
    <rect x="8.2" y="13" width="5.6" height="4.2" rx="1.2" fill="url(#sc-gold-bright)" />
    <rect x="15.2" y="18.8" width="5.6" height="4.2" rx="1.2" fill="url(#sc-emerald)" />
    <rect x="22.2" y="11.2" width="5.6" height="4.2" rx="1.2" fill="url(#sc-amber)" />
  </svg>
);

export const Globe3DIcon: FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="14.2" fill="url(#sc-globe)" stroke="url(#sc-gold)" strokeWidth="2" />
    <ellipse cx="18" cy="18" rx="6.5" ry="13.5" fill="none" stroke="#d2f2ff" strokeOpacity="0.65" strokeWidth="1.2" />
    <line x1="4.5" y1="18" x2="31.5" y2="18" stroke="#d2f2ff" strokeOpacity="0.65" strokeWidth="1.2" />
    <path d="M6.5 12h23M6.5 24h23" stroke="#d2f2ff" strokeOpacity="0.45" strokeWidth="1" />
    <ellipse cx="13" cy="10.5" rx="4.8" ry="2.4" fill="#ffffff" opacity="0.4" transform="rotate(-24 13 10.5)" />
  </svg>
);

export const Egypt3DIcon: FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <clipPath id="sc-egypt-clip">
      <circle cx="18" cy="18" r="13.5" />
    </clipPath>
    <g clipPath="url(#sc-egypt-clip)">
      <rect x="4" y="4" width="28" height="9.4" fill="url(#sc-egypt-red)" />
      <rect x="4" y="13.4" width="28" height="9.2" fill="url(#sc-egypt-white)" />
      <rect x="4" y="22.6" width="28" height="9.4" fill="url(#sc-egypt-black)" />
      {/* Stylized golden eagle emblem */}
      <path d="M18 14.5l1.6 2.1h2.1l-1.5 1.8.8 2.4-3-1.4-3 1.4.8-2.4-1.5-1.8h2.1z" fill="url(#sc-gold-bright)" />
    </g>
    <circle cx="18" cy="18" r="13.8" fill="none" stroke="url(#sc-gold)" strokeWidth="2.4" />
    <ellipse cx="13" cy="10" rx="5.2" ry="2.3" fill="#ffffff" opacity="0.32" transform="rotate(-22 13 10)" />
  </svg>
);

export const Tape3DIcon: FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <rect x="3" y="7" width="30" height="22" rx="4" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="2" />
    <rect x="7" y="11" width="22" height="10" rx="2" fill="#17110d" stroke="#85632f" strokeWidth="1" />
    <circle cx="12.5" cy="16" r="3.4" fill="url(#sc-gold-bright)" />
    <circle cx="23.5" cy="16" r="3.4" fill="url(#sc-gold-bright)" />
    <circle cx="12.5" cy="16" r="1.4" fill="#1d130b" />
    <circle cx="23.5" cy="16" r="1.4" fill="#1d130b" />
    <path d="M9 28l2-3.5h14l2 3.5" fill="url(#sc-gold)" opacity="0.8" />
  </svg>
);

export const Volume3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <path d="M6 14h6l8-6v20l-8-6H6z" fill="url(#sc-gold)" stroke="#fff4cc" strokeOpacity="0.4" strokeWidth="1" strokeLinejoin="round" />
    <path d="M24 13.2a6.5 6.5 0 0 1 0 9.6" fill="none" stroke="url(#sc-emerald)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M27.6 9.5a11.5 11.5 0 0 1 0 17" fill="none" stroke="url(#sc-gold-bright)" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const Mute3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <path d="M6 14h6l8-6v20l-8-6H6z" fill="url(#sc-chrome)" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" strokeLinejoin="round" />
    <path d="M23.5 13.5l7.5 9M31 13.5l-7.5 9" stroke="url(#sc-ruby)" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const Download3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="14.5" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="1.8" />
    <path d="M18 9.5v11.5m0 0l-4.8-4.8M18 21l4.8-4.8" fill="none" stroke="url(#sc-emerald)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M11 24.5h14" stroke="url(#sc-gold-bright)" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const Trash3DIcon: FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} filter="url(#sc-drop)">
    <circle cx="18" cy="18" r="14.5" fill="url(#sc-bakelite)" stroke="url(#sc-gold)" strokeWidth="1.8" />
    <path d="M12.5 14h11l-1 11.5h-9z" fill="url(#sc-ruby)" stroke="#ffd6d6" strokeOpacity="0.4" strokeWidth="0.8" strokeLinejoin="round" />
    <path d="M10.5 12h15M15 10h6" stroke="url(#sc-chrome)" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const RadioMedallion3D: FC<IconProps> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 40 40" className={className} filter="url(#sc-drop)">
    <circle cx="20" cy="20" r="18" fill="url(#sc-gold)" />
    <circle cx="20" cy="20" r="14.5" fill="url(#sc-bakelite)" stroke="#fff4cc" strokeOpacity="0.35" strokeWidth="1" />
    <circle cx="20" cy="20" r="5" fill="url(#sc-emerald)" />
    <path d="M12.2 13.5a11 11 0 0 0 0 13M27.8 13.5a11 11 0 0 1 0 13" fill="none" stroke="url(#sc-gold-bright)" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);
