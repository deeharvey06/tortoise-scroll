import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

const resources = {
  'en-US': {
    translation: {
      navigation: {
        overview: 'Overview',
        trading: 'Trading',
        edge: 'Edge',
        tools: 'Tools',
        intelligence: 'Intelligence',
        system: 'System',
        dashboard: 'Dashboard',
        trades: 'Trades',
        accounts: 'Accounts',
        calendar: 'Calendar',
        journal: 'The Scroll',
        dailyProcess: 'Daily Process',
        knowledge: 'Knowledge',
        developmentPlan: 'Development Plan',
        strategies: 'Strategies',
        playbooks: 'Playbooks',
        reports: 'Reports',
        analytics: 'Analytics',
        replay: 'Replay',
        backtesting: 'Backtesting',
        setupLab: 'Setup Lab',
        evaluationReadiness: 'Evaluation Readiness',
        risk: 'Risk',
        ai: 'Tortoise AI',
        import: 'Import',
        settings: 'Settings',
        security: 'Security',
        administration: 'Administration',
      },
      settings: {
        language: 'Language',
        languageHelp:
          'Choose the interface language. Missing translations use English.',
        timezone: 'Timezone',
        locale: 'Regional format',
        timeFormat: 'Time format',
        save: 'Save',
        saved: 'Settings saved',
        englishUS: 'English (United States)',
        spanishES: 'Español (España)',
        spanishLATAM: 'Español (Latinoamérica)',
        french: 'Français',
        german: 'Deutsch',
        portugueseBR: 'Português (Brasil)',
      },
      pages: {
        dashboard: 'Dashboard',
        accounts: 'Accounts & Instruments',
        calendar: 'Calendar',
        journal: 'The Scroll',
        knowledge: 'Knowledge',
        developmentPlan: 'Development Plan',
        dailyProcess: 'Daily Process',
        strategies: 'Strategies',
        playbooks: 'Playbooks',
        reports: 'Reports',
        analytics: 'Analytics',
        replay: 'Replay',
        backtesting: 'Backtesting',
        setupLab: 'Setup Lab',
        evaluationReadiness: 'Evaluation Readiness',
        risk: 'Risk',
        aiPartner: 'Tortoise AI',
        import: 'Import',
        settings: 'Settings',
        security: 'Account & Security',
        administration: 'Administration',
        tradeDetail: 'Trade Detail',
        trades: 'Trades',
      },
    },
  },
  'es-ES': {
    translation: {
      navigation: {
        overview: 'Resumen',
        trading: 'Trading',
        edge: 'Ventaja',
        tools: 'Herramientas',
        intelligence: 'Inteligencia',
        system: 'Sistema',
        dashboard: 'Panel',
        trades: 'Operaciones',
        accounts: 'Cuentas',
        calendar: 'Calendario',
        journal: 'El Diario',
        dailyProcess: 'Proceso diario',
        methodology: 'Metodología',
        settings: 'Configuración',
      },
      settings: {
        language: 'Idioma',
        languageHelp:
          'Elige el idioma de la interfaz. Las traducciones faltantes usan inglés.',
        timezone: 'Zona horaria',
        locale: 'Formato regional',
        timeFormat: 'Formato de hora',
        save: 'Guardar',
        saved: 'Configuración guardada',
        englishUS: 'English (United States)',
        spanishES: 'Español (España)',
        spanishLATAM: 'Español (Latinoamérica)',
        french: 'Français',
        german: 'Deutsch',
        portugueseBR: 'Português (Brasil)',
      },
      pages: {
        dashboard: 'Panel',
        accounts: 'Cuentas e instrumentos',
        calendar: 'Calendario',
        journal: 'El Diario',
        methodology: 'Metodología',
        developmentPlan: 'Plan de desarrollo',
        dailyProcess: 'Proceso diario',
        strategies: 'Estrategias',
        playbooks: 'Playbooks',
        reports: 'Informes',
        analytics: 'Analítica',
        replay: 'Replay',
        backtesting: 'Backtesting',
        setupLab: 'Laboratorio de setups',
        evaluationReadiness: 'Preparación para evaluación',
        risk: 'Riesgo',
        aiPartner: 'Tortoise AI',
        import: 'Importar',
        settings: 'Configuración',
        security: 'Cuenta y seguridad',
        administration: 'Administración',
        tradeDetail: 'Detalle de operación',
        trades: 'Operaciones',
      },
    },
  },
  'es-419': { translation: {} },
  'fr-FR': { translation: {} },
  'de-DE': { translation: {} },
  'pt-BR': { translation: {} },
};

export const getSupportedLanguage = (language) =>
  Object.prototype.hasOwnProperty.call(resources, language)
    ? language
    : 'en-US';

const applyDocumentLocale = (language) => {
  if (typeof document === 'undefined') return;
  const normalized = getSupportedLanguage(language);
  document.documentElement.lang = normalized;
  document.documentElement.dir = 'ltr';
};

export const setLocalePreference = ({ locale, timezone, timeFormat } = {}) => {
  if (locale) {
    i18n.localePreference = getSupportedLanguage(locale);
    i18n.localePreferenceExplicit = true;
  } else if (!i18n.localePreferenceExplicit) {
    i18n.localePreference = getSupportedLanguage(i18n.language);
  }
  i18n.timezonePreference = timezone || i18n.timezonePreference || 'UTC';
  i18n.timeFormatPreference = timeFormat === '24h' ? '24h' : '12h';
  applyDocumentLocale(i18n.language);
};

if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      fallbackLng: 'en-US',
      supportedLngs: Object.keys(resources),
      ns: ['translation'],
      defaultNS: 'translation',
      interpolation: { escapeValue: false },
      detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage'],
        lookupLocalStorage: 'ts-language',
      },
      react: { useSuspense: false },
    });
}

i18n.on('languageChanged', (language) => {
  if (!i18n.localePreferenceExplicit) {
    i18n.localePreference = getSupportedLanguage(language);
  }
  applyDocumentLocale(language);
});
setLocalePreference();
applyDocumentLocale(i18n.language);

export const LANGUAGE_OPTIONS = [
  { value: 'en-US', key: 'settings.englishUS' },
  { value: 'es-ES', key: 'settings.spanishES' },
  { value: 'es-419', key: 'settings.spanishLATAM' },
  { value: 'fr-FR', key: 'settings.french' },
  { value: 'de-DE', key: 'settings.german' },
  { value: 'pt-BR', key: 'settings.portugueseBR' },
];

export default i18n;
