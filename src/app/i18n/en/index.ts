/** Dictionnaires anglais, un fichier par zone de l'application (voir ../i18n.ts pour le format des clés). */
import { CORE, CORE_PATTERNS } from './core';
import { PAGES, PAGES_PATTERNS } from './pages';
import { SHELL, SHELL_PATTERNS } from './shell';
import { TARGETS, TARGETS_PATTERNS } from './targets';

export type Pattern = [RegExp, (m: RegExpMatchArray, tr: (s: string) => string) => string];

export const EN: Record<string, string> = { ...CORE, ...SHELL, ...PAGES, ...TARGETS };
export const EN_PATTERNS: Pattern[] = [...TARGETS_PATTERNS, ...SHELL_PATTERNS, ...PAGES_PATTERNS, ...CORE_PATTERNS];
