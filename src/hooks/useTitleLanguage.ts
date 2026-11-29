import { usePreferencesStore } from '@/stores/usePreferencesStore';

/** The viewer's title language, for `infoTitle(info, language)` */
export const useTitleLanguage = () => usePreferencesStore((state) => state.titleLanguage);
