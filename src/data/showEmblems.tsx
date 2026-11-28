import React from 'react';

export interface ShowEmblem {
  id: string;
  title: string;
  ch: string;
  bgClass: string;
  accentTextClass: string;
  borderClass: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const SHOW_EMBLEMS: ShowEmblem[] = [
  {
    id: 'all-in-the-family',
    title: 'All in the Family',
    ch: 'CH 2',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#7C2D12,#111827)]',
    accentTextClass: 'text-[#FBBF24]',
    borderClass: 'border-[#FBBF24]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="14" y="20" width="36" height="24" rx="6" fill="#D97706" stroke="#FEF3C7" strokeWidth="2.5" />
        <rect x="10" y="28" width="8" height="18" rx="3" fill="#B45309" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="46" y="28" width="8" height="18" rx="3" fill="#B45309" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="18" y="38" width="28" height="8" rx="2" fill="#92400E" stroke="#FEF3C7" strokeWidth="2" />
        <line x1="16" y1="46" x2="16" y2="52" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
        <line x1="48" y1="46" x2="48" y2="52" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'mash',
    title: 'M*A*S*H',
    ch: 'CH 3',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#365314,#111827)]',
    accentTextClass: 'text-[#FEF08A]',
    borderClass: 'border-[#FEF08A]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="12" y1="16" x2="52" y2="16" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        <line x1="32" y1="16" x2="32" y2="23" stroke="#FEF08A" strokeWidth="3" />
        <ellipse cx="32" cy="31" rx="13" ry="9" fill="#65A30D" stroke="#FEF08A" strokeWidth="2.5" />
        <path d="M25 27 H39 V32 H25 Z" fill="#FEF08A" />
        <path d="M19 31 L8 28 L8 34 Z" fill="#65A30D" stroke="#FEF08A" strokeWidth="2" />
        <line x1="22" y1="44" x2="42" y2="44" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        <line x1="26" y1="40" x2="24" y2="44" stroke="#FEF08A" strokeWidth="2.5" />
        <line x1="38" y1="40" x2="40" y2="44" stroke="#FEF08A" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'happy-days',
    title: 'Happy Days',
    ch: 'CH 4',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#9A3412,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M18 50 V28 A14 14 0 0 1 46 28 V50 Z" fill="#EA580C" stroke="#FEF08A" strokeWidth="2.5" />
        <path d="M22 28 A10 10 0 0 1 42 28 Z" fill="#FACC15" stroke="#7C2D12" strokeWidth="1.5" />
        <rect x="23" y="33" width="18" height="12" rx="2" fill="#431407" stroke="#FEF08A" strokeWidth="1.5" />
        <line x1="26" y1="37" x2="38" y2="37" stroke="#FDE047" strokeWidth="2" />
        <line x1="26" y1="41" x2="38" y2="41" stroke="#38BDF8" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'brady-bunch',
    title: 'The Brady Bunch',
    ch: 'CH 5',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#1E3A8A,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="12" width="12" height="12" fill="#F97316" stroke="#FFF" strokeWidth="1.5" />
        <rect x="26" y="12" width="12" height="12" fill="#EAB308" stroke="#FFF" strokeWidth="1.5" />
        <rect x="40" y="12" width="12" height="12" fill="#22C55E" stroke="#FFF" strokeWidth="1.5" />
        <rect x="12" y="26" width="12" height="12" fill="#06B6D4" stroke="#FFF" strokeWidth="1.5" />
        <rect x="26" y="26" width="12" height="12" fill="#EC4899" stroke="#FFF" strokeWidth="1.5" />
        <rect x="40" y="26" width="12" height="12" fill="#A855F7" stroke="#FFF" strokeWidth="1.5" />
        <rect x="12" y="40" width="12" height="12" fill="#84CC16" stroke="#FFF" strokeWidth="1.5" />
        <rect x="26" y="40" width="12" height="12" fill="#F59E0B" stroke="#FFF" strokeWidth="1.5" />
        <rect x="40" y="40" width="12" height="12" fill="#3B82F6" stroke="#FFF" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'threes-company',
    title: "Three's Company",
    ch: 'CH 6',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#831843,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="22" cy="24" r="6" fill="#FBBF24" stroke="#FFF" strokeWidth="2" />
        <circle cx="42" cy="24" r="6" fill="#38BDF8" stroke="#FFF" strokeWidth="2" />
        <circle cx="32" cy="36" r="6" fill="#F472B6" stroke="#FFF" strokeWidth="2" />
        <path d="M14 48 C14 42, 24 42, 26 48" stroke="#FFF" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M38 48 C40 42, 50 42, 50 48" stroke="#FFF" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'sanford-and-son',
    title: 'Sanford and Son',
    ch: 'CH 7',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#78350F,#111827)]',
    accentTextClass: 'text-[#FCD34D]',
    borderClass: 'border-[#FCD34D]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="28" width="22" height="12" rx="2" fill="#B91C1C" stroke="#FEF3C7" strokeWidth="2" />
        <path d="M32 22 H44 L52 30 V40 H32 Z" fill="#DC2626" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="35" y="25" width="9" height="6" fill="#BAE6FD" />
        <circle cx="20" cy="42" r="5" fill="#1F2937" stroke="#FEF3C7" strokeWidth="2.5" />
        <circle cx="44" cy="42" r="5" fill="#1F2937" stroke="#FEF3C7" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'the-jeffersons',
    title: 'The Jeffersons',
    ch: 'CH 8',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#312E81,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="18" y="14" width="28" height="38" rx="2" fill="#4F46E5" stroke="#FEF08A" strokeWidth="2.5" />
        <line x1="24" y1="22" x2="28" y2="22" stroke="#FDE047" strokeWidth="3" />
        <line x1="36" y1="22" x2="40" y2="22" stroke="#FDE047" strokeWidth="3" />
        <line x1="24" y1="30" x2="28" y2="30" stroke="#FDE047" strokeWidth="3" />
        <line x1="36" y1="30" x2="40" y2="30" stroke="#FDE047" strokeWidth="3" />
        <line x1="24" y1="38" x2="28" y2="38" stroke="#FDE047" strokeWidth="3" />
        <line x1="36" y1="38" x2="40" y2="38" stroke="#FDE047" strokeWidth="3" />
        <rect x="29" y="44" width="6" height="8" fill="#FDE047" />
      </svg>
    ),
  },
  {
    id: 'charlies-angels',
    title: "Charlie's Angels",
    ch: 'CH 9',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#701A75,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="16" rx="14" ry="4" fill="none" stroke="#FDE047" strokeWidth="3" />
        <polygon
          points="32,22 36,33 48,33 38,40 42,51 32,44 22,51 26,40 16,33 28,33"
          fill="#F59E0B"
          stroke="#FEF9C3"
          strokeWidth="2"
        />
      </svg>
    ),
  },
  {
    id: 'good-times',
    title: 'Good Times',
    ch: 'CH 10',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#9A3412,#111827)]',
    accentTextClass: 'text-[#FEF08A]',
    borderClass: 'border-[#FEF08A]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon
          points="32,12 37,24 50,21 41,31 51,40 38,40 39,52 32,43 25,52 26,40 13,40 23,31 14,21 27,24"
          fill="#F97316"
          stroke="#FEF08A"
          strokeWidth="2"
        />
        <circle cx="32" cy="32" r="7" fill="#FDE047" />
      </svg>
    ),
  },
  {
    id: 'barney-miller',
    title: 'Barney Miller',
    ch: 'CH 11',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#1E3A8A,#111827)]',
    accentTextClass: 'text-[#FACC15]',
    borderClass: 'border-[#FACC15]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M32 12 L48 20 V34 C48 44 32 52 32 52 C32 52 16 44 16 34 V20 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2.5" />
        <circle cx="32" cy="31" r="8" fill="#1E3A8A" stroke="#FEF9C3" strokeWidth="2" />
        <text x="32" y="34" textAnchor="middle" fill="#FEF9C3" fontSize="8" fontWeight="bold" fontFamily="sans-serif">
          12
        </text>
      </svg>
    ),
  },
  {
    id: 'columbo',
    title: 'Columbo',
    ch: 'CH 12',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#44403C,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="28" cy="28" r="12" fill="#BAE6FD" stroke="#FDE047" strokeWidth="3.5" />
        <line x1="37" y1="37" x2="49" y2="49" stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
        <path d="M23 25 A6 6 0 0 1 30 22" stroke="#FFF" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'the-rockford-files',
    title: 'The Rockford Files',
    ch: 'CH 13',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#854D0E,#111827)]',
    accentTextClass: 'text-[#FEF08A]',
    borderClass: 'border-[#FEF08A]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="14" y="18" width="36" height="28" rx="4" fill="#D97706" stroke="#FEF3C7" strokeWidth="2.5" />
        <circle cx="25" cy="30" r="5" fill="#1F2937" stroke="#FEF3C7" strokeWidth="2" />
        <circle cx="39" cy="30" r="5" fill="#1F2937" stroke="#FEF3C7" strokeWidth="2" />
        <line x1="25" y1="30" x2="39" y2="30" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="20" y="39" width="24" height="4" rx="1" fill="#78350F" />
      </svg>
    ),
  },
  {
    id: 'mary-tyler-moore',
    title: 'The Mary Tyler Moore Show',
    ch: 'UHF 14',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#065F46,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="28" rx="16" ry="9" fill="#FACC15" stroke="#FFF" strokeWidth="2.5" />
        <circle cx="32" cy="18" r="3" fill="#FFF" />
        <path d="M20 39 Q32 47 44 39" stroke="#FEF08A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'wkrp-in-cincinnati',
    title: 'WKRP in Cincinnati',
    ch: 'UHF 17',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#991B1B,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="26" y="16" width="12" height="22" rx="6" fill="#E5E7EB" stroke="#FDE047" strokeWidth="2.5" />
        <line x1="26" y1="24" x2="38" y2="24" stroke="#374151" strokeWidth="2" />
        <line x1="26" y1="30" x2="38" y2="30" stroke="#374151" strokeWidth="2" />
        <path d="M21 30 A11 11 0 0 0 43 30" fill="none" stroke="#FDE047" strokeWidth="2.5" />
        <line x1="32" y1="41" x2="32" y2="50" stroke="#FDE047" strokeWidth="3" />
        <line x1="24" y1="50" x2="40" y2="50" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'laverne-and-shirley',
    title: 'Laverne & Shirley',
    ch: 'UHF 20',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#581C87,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="18" fill="#EC4899" stroke="#FEF9C3" strokeWidth="3" />
        <text x="32" y="41" textAnchor="middle" fill="#FEF9C3" fontSize="26" fontWeight="bold" fontFamily="cursive, Georgia, serif">
          L
        </text>
      </svg>
    ),
  },
  {
    id: 'six-million-dollar-man',
    title: 'The Six Million Dollar Man',
    ch: 'UHF 23',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#0F172A,#111827)]',
    accentTextClass: 'text-[#38BDF8]',
    borderClass: 'border-[#38BDF8]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M12 32 Q32 14 52 32 Q32 50 12 32 Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="8" fill="#EF4444" stroke="#FDE047" strokeWidth="2" />
        <line x1="32" y1="20" x2="32" y2="44" stroke="#38BDF8" strokeWidth="1.5" />
        <line x1="20" y1="32" x2="44" y2="32" stroke="#38BDF8" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'the-odd-couple',
    title: 'The Odd Couple',
    ch: 'UHF 26',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#115E59,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="23" cy="32" r="11" fill="#F8FAFC" stroke="#FDE047" strokeWidth="2" />
        <text x="23" y="36" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="bold">
          F
        </text>
        <circle cx="41" cy="32" r="11" fill="#F97316" stroke="#FDE047" strokeWidth="2" />
        <text x="41" y="36" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="bold">
          O
        </text>
      </svg>
    ),
  },
  {
    id: 'bob-newhart-show',
    title: 'The Bob Newhart Show',
    ch: 'UHF 29',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#1E40AF,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M14 38 H50 V46 H14 Z" fill="#B45309" stroke="#FEF3C7" strokeWidth="2" />
        <path d="M14 28 Q22 24 26 38 H14 Z" fill="#D97706" stroke="#FEF3C7" strokeWidth="2" />
        <line x1="18" y1="46" x2="18" y2="51" stroke="#FEF3C7" strokeWidth="2.5" />
        <line x1="46" y1="46" x2="46" y2="51" stroke="#FEF3C7" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'little-house-on-the-prairie',
    title: 'Little House on the Prairie',
    ch: 'UHF 34',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#3F6212,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon points="32,14 14,30 50,30" fill="#B45309" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="18" y="30" width="28" height="18" fill="#92400E" stroke="#FEF3C7" strokeWidth="2" />
        <rect x="29" y="37" width="6" height="11" fill="#FDE047" />
        <rect x="21" y="34" width="5" height="5" fill="#BAE6FD" />
        <rect x="38" y="34" width="5" height="5" fill="#BAE6FD" />
      </svg>
    ),
  },
  {
    id: 'wonder-woman',
    title: 'Wonder Woman',
    ch: 'UHF 38',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#991B1B,#111827)]',
    accentTextClass: 'text-[#FACC15]',
    borderClass: 'border-[#FACC15]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon points="14,38 32,16 50,38 42,38 32,26 22,38" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
        <polygon
          points="32,24 34,30 40,30 35,34 37,40 32,36 27,40 29,34 24,30 30,30"
          fill="#DC2626"
          stroke="#FEF9C3"
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
  {
    id: 'taxi',
    title: 'Taxi',
    ch: 'UHF 41',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#854D0E,#111827)]',
    accentTextClass: 'text-[#FACC15]',
    borderClass: 'border-[#FACC15]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="24" y="16" width="16" height="6" rx="2" fill="#FEF08A" stroke="#1F2937" strokeWidth="1.5" />
        <path d="M16 28 L22 21 H42 L48 28 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
        <rect x="11" y="28" width="42" height="14" rx="4" fill="#EAB308" stroke="#FEF9C3" strokeWidth="2" />
        <rect x="16" y="33" width="6" height="4" fill="#111827" />
        <rect x="22" y="37" width="6" height="4" fill="#111827" />
        <rect x="28" y="33" width="6" height="4" fill="#111827" />
        <rect x="34" y="37" width="6" height="4" fill="#111827" />
        <rect x="40" y="33" width="6" height="4" fill="#111827" />
        <circle cx="20" cy="44" r="5" fill="#1F2937" stroke="#FEF9C3" strokeWidth="2" />
        <circle cx="44" cy="44" r="5" fill="#1F2937" stroke="#FEF9C3" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'welcome-back-kotter',
    title: 'Welcome Back, Kotter',
    ch: 'UHF 44',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#14532D,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="16" width="40" height="28" rx="2" fill="#166534" stroke="#D97706" strokeWidth="3.5" />
        <text x="32" y="30" textAnchor="middle" fill="#FEF9C3" fontSize="9" fontWeight="bold" fontFamily="monospace">
          RM 211
        </text>
        <line x1="19" y1="36" x2="45" y2="36" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
        <rect x="20" y="44" width="24" height="4" rx="1" fill="#B45309" />
        <rect x="24" y="41" width="8" height="3" rx="1" fill="#F8FAFC" />
      </svg>
    ),
  },
  {
    id: 'starsky-and-hutch',
    title: 'Starsky & Hutch',
    ch: 'UHF 48',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#991B1B,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="26" width="44" height="16" rx="4" fill="#DC2626" stroke="#FEF9C3" strokeWidth="2" />
        <path d="M18 26 L24 19 H40 L46 26 Z" fill="#B91C1C" stroke="#FEF9C3" strokeWidth="2" />
        <path d="M12 35 H35 L43 22 H49 L40 38 H12 Z" fill="#F8FAFC" />
        <circle cx="20" cy="44" r="5" fill="#111827" stroke="#FEF9C3" strokeWidth="2" />
        <circle cx="44" cy="44" r="5" fill="#111827" stroke="#FEF9C3" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'carol-burnett-show',
    title: 'The Carol Burnett Show',
    ch: 'UHF 52',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#7E22CE,#111827)]',
    accentTextClass: 'text-[#FDE047]',
    borderClass: 'border-[#FDE047]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M12 14 H52 V50 H44 V26 Q32 18 20 26 V50 H12 Z" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />
        <path d="M22 46 Q32 34 42 46 Z" fill="#F59E0B" stroke="#FEF9C3" strokeWidth="1.5" />
        <circle cx="32" cy="30" r="6" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1.5" />
        <path d="M28 29 Q32 33 36 29" fill="none" stroke="#7C2D12" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'bionic-woman',
    title: 'The Bionic Woman',
    ch: 'UHF 56',
    bgClass: 'bg-[radial-gradient(circle_at_35%_30%,#0369A1,#111827)]',
    accentTextClass: 'text-[#7DD3FC]',
    borderClass: 'border-[#7DD3FC]',
    renderSvg: (className = 'w-8 h-8') => (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M25 22 C18 22, 16 32, 21 38 C23 41, 22 46, 26 47 C30 48, 32 43, 30 39 C27 34, 29 28, 33 27"
          fill="none"
          stroke="#7DD3FC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="28" cy="31" r="3" fill="#FDE047" />
        <path d="M38 25 A10 10 0 0 1 38 39" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M44 19 A17 17 0 0 1 44 45" fill="none" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

export const EMBLEMS_BY_ID: Record<string, ShowEmblem> = Object.fromEntries(
  SHOW_EMBLEMS.map((emblem) => [emblem.id, emblem])
);
