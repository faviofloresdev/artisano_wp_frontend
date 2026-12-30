import type { Locale } from './i18n';

/** Select the highest-priority supported language from the browser's HTTP header. */
export function browserLocale(acceptLanguage: string | null): Locale {
 const preferences = (acceptLanguage || '').split(',').map((entry, index) => {
  const [tag, ...parameters] = entry.trim().toLowerCase().split(';');
  const qualityParameter = parameters.find(parameter => parameter.trim().startsWith('q='));
  const rawQuality = qualityParameter?.trim().slice(2);
  const quality = rawQuality === undefined ? 1 : /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(rawQuality) ? Number(rawQuality) : 0;
  return { language: tag.trim().split('-')[0], quality, index };
 }).filter(preference => preference.quality > 0 && ['es', 'en'].includes(preference.language))
   .sort((a, b) => b.quality - a.quality || a.index - b.index);
 return preferences[0]?.language === 'es' ? 'es' : 'en';
}
