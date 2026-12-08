import * as React from 'react';
import { translator, type T } from './i18n';

/**
 * The page's language for components inside an island. The island's root takes `lang` as a
 * prop and wraps its tree in <LangProvider>; anything inside calls useT(). Outside a
 * provider the words stay English.
 */
const LangContext = React.createContext<string | undefined>(undefined);

export function LangProvider({ lang, children }: { lang?: string; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useT(): T {
  const lang = React.useContext(LangContext);
  return React.useMemo(() => translator(lang), [lang]);
}

export const useLang = () => React.useContext(LangContext);
