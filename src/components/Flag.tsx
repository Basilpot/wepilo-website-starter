import { cn } from 'cn';

/**
 * Small flat flags for the language switcher, drawn inline so they look the same on every
 * system (emoji flags don't show on Windows). A flag stands for the language, so English is
 * the UK flag and Spanish the Spanish one. Languages without a drawing get their code.
 */
type Props = { lang: string; className?: string };

const stripes = (colors: string[], dir: 'h' | 'v' = 'h') =>
  colors.map((c, i) =>
    dir === 'h' ? (
      <rect key={i} x="0" y={(i * 18) / colors.length} width="24" height={18 / colors.length} fill={c} />
    ) : (
      <rect key={i} x={(i * 24) / colors.length} y="0" width={24 / colors.length} height="18" fill={c} />
    ),
  );

const FLAGS: Record<string, React.ReactNode> = {
  en: (
    <>
      <rect width="24" height="18" fill="#012169" />
      <path d="M0 0l24 18M24 0L0 18" stroke="#fff" strokeWidth="3.6" />
      <path d="M0 0l24 18M24 0L0 18" stroke="#C8102E" strokeWidth="1.2" />
      <path d="M12 0v18M0 9h24" stroke="#fff" strokeWidth="6" />
      <path d="M12 0v18M0 9h24" stroke="#C8102E" strokeWidth="3.6" />
    </>
  ),
  de: stripes(['#000', '#DD0000', '#FFCE00']),
  es: (
    <>
      {stripes(['#AA151B', '#F1BF00', '#F1BF00', '#AA151B'])}
      <rect x="5" y="6.5" width="3" height="5" rx="0.6" fill="#AA151B" opacity="0.75" />
    </>
  ),
  fr: stripes(['#002395', '#fff', '#ED2939'], 'v'),
  it: stripes(['#009246', '#fff', '#CE2B37'], 'v'),
  nl: stripes(['#AE1C28', '#fff', '#21468B']),
  pt: (
    <>
      <rect width="24" height="18" fill="#FF0000" />
      <rect width="9.6" height="18" fill="#006600" />
      <circle cx="9.6" cy="9" r="3.2" fill="#FFCC00" />
    </>
  ),
  ja: (
    <>
      <rect width="24" height="18" fill="#fff" />
      <circle cx="12" cy="9" r="5" fill="#BC002D" />
    </>
  ),
  vi: (
    <>
      <rect width="24" height="18" fill="#DA251D" />
      <path d="M12 4.2l1.3 4h4.2l-3.4 2.5 1.3 4-3.4-2.5-3.4 2.5 1.3-4-3.4-2.5h4.2z" fill="#FFFF00" />
    </>
  ),
  'zh-Hant': (
    <>
      <rect width="24" height="18" fill="#FE0000" />
      <rect width="12" height="9" fill="#000095" />
      <circle cx="6" cy="4.5" r="2.2" fill="#fff" />
    </>
  ),
  da: (
    <>
      <rect width="24" height="18" fill="#C8102E" />
      <path d="M9 0v18M0 9h24" stroke="#fff" strokeWidth="2.4" />
    </>
  ),
  fi: (
    <>
      <rect width="24" height="18" fill="#fff" />
      <path d="M9 0v18M0 9h24" stroke="#003580" strokeWidth="3.6" />
    </>
  ),
  sv: (
    <>
      <rect width="24" height="18" fill="#006AA7" />
      <path d="M9 0v18M0 9h24" stroke="#FECC00" strokeWidth="2.8" />
    </>
  ),
  nb: (
    <>
      <rect width="24" height="18" fill="#BA0C2F" />
      <path d="M9 0v18M0 9h24" stroke="#fff" strokeWidth="4" />
      <path d="M9 0v18M0 9h24" stroke="#00205B" strokeWidth="2" />
    </>
  ),
  cs: (
    <>
      {stripes(['#fff', '#D7141A'])}
      <path d="M0 0l11 9-11 9z" fill="#11457E" />
    </>
  ),
  pl: stripes(['#fff', '#DC143C']),
  ru: stripes(['#fff', '#0039A6', '#D52B1E']),
  hi: stripes(['#FF9933', '#fff', '#138808']),
  ne: (
    <>
      <rect width="24" height="18" fill="#fff" />
      <path d="M7 1l9 7.5H9.5L16 17H7z" fill="#DC143C" stroke="#003893" strokeWidth="1" strokeLinejoin="round" />
    </>
  ),
};
FLAGS.no = FLAGS.nb;

export default function Flag({ lang, className }: Props) {
  const art = FLAGS[lang] ?? FLAGS[lang.split('-')[0]];
  if (!art) {
    return (
      <span className={cn('inline-grid h-[15px] w-5 shrink-0 place-items-center rounded-[2px] bg-muted text-[8px] font-bold uppercase', className)} aria-hidden="true">
        {lang.slice(0, 2)}
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 18" className={cn('h-[15px] w-5 shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_0.5px_rgb(0_0_0/0.15)]', className)} aria-hidden="true">
      {art}
    </svg>
  );
}

/** The language's own name, e.g. de → Deutsch, es → Español. */
export function nativeName(code: string) {
  try {
    const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;
    return name.charAt(0).toLocaleUpperCase(code) + name.slice(1);
  } catch {
    return code.toUpperCase();
  }
}
