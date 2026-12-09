import { anonimizuj } from './periodIzvjestaj';
import type { BrzaBiljeska, Ucenik } from '../types';

/** Da li tekst bilješke spominje učenika (šifrom, imenom i prezimenom, imenom ili prezimenom). */
export function spominjeUcenika(tekst: string, u: Pick<Ucenik, 'sifra' | 'ime' | 'prezime'>): boolean {
  if (!tekst) return false;
  if (new RegExp(`\\b${u.sifra}\\b`, 'i').test(tekst)) return true;
  const a = anonimizuj(tekst, [u]);
  return a.includes(u.sifra) || a.includes('[učenik]');
}

/** Bilješke svrstane kod učenika u čijem tekstu taj učenik uopšte nije spomenut. */
export function sumnjiveBiljeske(biljeske: BrzaBiljeska[], u: Pick<Ucenik, 'sifra' | 'ime' | 'prezime'>): BrzaBiljeska[] {
  return biljeske.filter((b) => b.sifra === u.sifra && !spominjeUcenika(`${b.tekst}\n${b.sroceno ?? ''}`, u));
}
