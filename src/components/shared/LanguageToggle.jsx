import { useTranslation } from 'react-i18next';
import { setLanguage } from '../../i18n';

export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const isSi = i18n.language === 'si';

  return (
    <button
      onClick={() => setLanguage(isSi ? 'en' : 'si')}
      className="flex items-center gap-1.5 rounded-full border border-venue-line bg-venue-panel2 px-3 py-1.5 text-xs font-semibold text-venue-text transition hover:border-boy/60"
      aria-label="Toggle language"
    >
      <span className={!isSi ? 'text-boy' : 'text-venue-sub'}>EN</span>
      <span className="text-venue-sub">/</span>
      <span className={isSi ? 'text-boy si-text' : 'text-venue-sub si-text'}>සිං</span>
    </button>
  );
}
