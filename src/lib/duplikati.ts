import type { Ucenik } from '../types';

export const normIme = (s: string) => s.toLocaleLowerCase('bs').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').replace(/\s+/g, ' ').trim();

/** Grupe učenika s istim imenom i prezimenom (vjerovatni duplikati). */
export function duplikatiUcenika(ucenici: Ucenik[]): Ucenik[][] {
  const m = new Map<string, Ucenik[]>();
  for (const x of ucenici) {
    if (!x.ime?.trim() || !x.prezime?.trim()) continue;
    const k = [normIme(x.ime), normIme(x.prezime)].sort().join('|');
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return [...m.values()].filter((g) => g.length > 1);
}

