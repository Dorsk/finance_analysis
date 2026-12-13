/** Dictionnaires anglais, un fichier par zone de l'application (voir ../i18n.ts pour le format des clés). */
import { CONGRESS, CONGRESS_PATTERNS } from './congress';
import { CORE, CORE_PATTERNS } from './core';
import { PAGES, PAGES_PATTERNS } from './pages';
import { SHELL, SHELL_PATTERNS } from './shell';
import { TARGETS, TARGETS_PATTERNS } from './targets';
import { REINFORCE_PATTERNS, SIMULATION, SIMULATION_LAST, SIMULATION_PATTERNS } from './simulation';

export type Pattern = [RegExp, (m: RegExpMatchArray, tr: (s: string) => string) => string];

export const EN: Record<string, string> = { ...CORE, ...SHELL, ...PAGES, ...TARGETS, ...CONGRESS, ...SIMULATION };
export const EN_PATTERNS: Pattern[] = [...SIMULATION_PATTERNS, ...REINFORCE_PATTERNS, ...CONGRESS_PATTERNS, ...TARGETS_PATTERNS, ...SHELL_PATTERNS, ...PAGES_PATTERNS, ...CORE_PATTERNS, ...SIMULATION_LAST];
