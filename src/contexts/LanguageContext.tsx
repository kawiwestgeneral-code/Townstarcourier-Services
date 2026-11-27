import React, { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'en' | 'bemba' | 'nyanja';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.track': 'Track Parcel',
    'nav.services': 'Services',
    'nav.pricing': 'Pricing',
    'nav.signin': 'Sign In',
    'nav.join': 'Join',
    'nav.dashboard': 'Dashboard',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'hero.title': 'The Future of Zambian Logistics',
    'hero.subtitle': 'Townstarcourier Services: Speed, Security, and Real-time Precision.',
    'hero.cta': 'Track Package',
    'hero.secondary': 'Get a Quote',
    'track.placeholder': 'Enter Tracking Number',
    'track.button': 'Pulse Trace',
    'footer.rights': 'All rights reserved.',
  },
  bemba: {
    'nav.home': 'Pa Ng\'anda',
    'nav.track': 'Ukulonda Icipe',
    'nav.services': 'Imilimo',
    'nav.pricing': 'Imitengo',
    'nav.signin': 'Ingilepo',
    'nav.join': 'Ilembepo',
    'nav.dashboard': 'Dashboard',
    'nav.about': 'Ifyakulola',
    'nav.contact': 'Ukwipusha',
    'hero.title': 'Icalo ca Logistics mu Zambia',
    'hero.subtitle': 'Townstarcourier Services: Ulubilo, Umucinshi, na Mano.',
    'hero.cta': 'Londa Icipe',
    'hero.secondary': 'Fwaya Umutengo',
    'track.placeholder': 'Lembapo Inambala ya Icipe',
    'track.button': 'Fwaya Icipe',
    'footer.rights': 'Haki zyansungwa.',
  },
  nyanja: {
    'nav.home': 'Pakhomo',
    'nav.track': 'Kutsatira Katundu',
    'nav.services': 'Ntchito',
    'nav.pricing': 'Mitengo',
    'nav.signin': 'Lowani',
    'nav.join': 'Lembetsani',
    'nav.dashboard': 'Dashboard',
    'nav.about': 'Zambiri',
    'nav.contact': 'Contact',
    'hero.title': 'Tsogolo la Logistics ku Zambia',
    'hero.subtitle': 'Townstarcourier Services: Kuthamanga, Chisungiko, ndi Munthawi.',
    'hero.cta': 'Tsatirani Katundu',
    'hero.secondary': 'Pezani Mtengo',
    'track.placeholder': 'Lembani Nambala ya Katundu',
    'track.button': 'Pezani Katundu',
    'footer.rights': 'Maumwini onse ndi osungidwa.',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('en');

  const t = (key: string) => {
    return translations[lang][key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
