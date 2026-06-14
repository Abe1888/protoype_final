// Complete English-to-Amharic UI translation dictionary
import translationsJson from './translations.json';

export type Language = 'EN' | 'AM';

export const TRANSLATIONS: Record<string, Record<Language, string>> = translationsJson as any;

// Simple translator function
export function t(key: string, language: Language): string {
  if (!key) return '';
  
  // If we have an exact matching key in the dictionary, return it
  if (TRANSLATIONS[key] && TRANSLATIONS[key][language]) {
    return TRANSLATIONS[key][language];
  }
  
  // Fuzzy fallback or clean lookup
  const cleanKey = key.trim();
  if (TRANSLATIONS[cleanKey] && TRANSLATIONS[cleanKey][language]) {
    return TRANSLATIONS[cleanKey][language];
  }

  // Fallback: If some keys contain spaces or minor trailing punctuation, let's try fuzzy match
  for (const dictKey in TRANSLATIONS) {
    if (dictKey.toLowerCase() === cleanKey.toLowerCase()) {
      return TRANSLATIONS[dictKey][language];
    }
  }

  return key; // Fallback to key itself (which is the English phrase)
}
