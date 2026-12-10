// Spisak učenika s teškoćama: uvoz iz zalijepljenog teksta i usklađivanje s učenicima u appu.
// Red: „Ime Prezime ; razred ; nalazi ; zadatak“ (odvaja se s ; | ili tabom).

import { normalizujRazred } from './sifra';
import type { Ucenik } from '../types';

export interface RedTeskoca { red: number; imePrezime: string; razred: string; nalaz: string; zadatak: string }
export interface StavkaUskladjivanja { r: RedTeskoca; ucenik?: Ucenik; novaSifra?: string; ime: string; prezime: string }

const RIMSKI: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
export function razredIzUnosa(t: string): string {
  const x = t.trim();
  if (RIMSKI[x.toUpperCase()]) return String(RIMSKI[x.toUpperCase()]);
  return normalizujRazred(x);
}

export function parsirajSpisak(tekst: string): RedTeskoca[] {
  return tekst.split(/\r?\n/).map((l, i) => ({ l: l.trim(), i })).filter(({ l }) => l && !l.startsWith('#')).map(({ l, i }) => {
    const d = l.split(/\s*[;|\t]\s*/);
    return { red: i + 1, imePrezime: (d[0] ?? '').replace(/^\d+[.)]\s*/, '').trim(), razred: razredIzUnosa(d[1] ?? ''), nalaz: (d[2] ?? '').trim(), zadatak: (d[3] ?? '').trim() };
  }).filter((r) => r.imePrezime);
}

const n = (s: string) => s.toLocaleLowerCase('bs').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').trim();

/** Postojeći učenik po imenu i prezimenu (bilo kojim redom; razred mora odgovarati ako je poznat). */
export function uskladi(redovi: RedTeskoca[], ucenici: Ucenik[]): StavkaUskladjivanja[] {
  const brojevi = ucenici.map((u) => Number(/^U(\d+)$/.exec(u.sifra)?.[1] ?? 0));
  let sljedeci = Math.max(0, ...brojevi) + 1;
  return redovi.map((r) => {
    const dijelovi = r.imePrezime.split(/\s+/);
    const kandidati = ucenici.filter((u) => {
      const a = n(`${u.ime} ${u.prezime}`), b = n(`${u.prezime} ${u.ime}`), q = n(r.imePrezime);
      return (a === q || b === q) && (!r.razred || !u.razred || u.razred.split('-')[0] === r.razred.split('-')[0]);
    });
    if (kandidati.length === 1) return { r, ucenik: kandidati[0], ime: kandidati[0].ime, prezime: kandidati[0].prezime };
    // isto ime, drugi razred (npr. spisak iz prošle godine) – ne pravi duplikat ako je ime jedinstveno
    const poImenu = ucenici.filter((u) => { const a = n(`${u.ime} ${u.prezime}`), b = n(`${u.prezime} ${u.ime}`), q = n(r.imePrezime); return a === q || b === q; });
    if (poImenu.length === 1) return { r, ucenik: poImenu[0], ime: poImenu[0].ime, prezime: poImenu[0].prezime };
    // nov učenik: pretpostavka „Prezime Ime“ ako je prvo slovo prezimena ćirilično/… – koristi redoslijed kako je upisan: Ime Prezime
    const ime = dijelovi[0] ?? '', prezime = dijelovi.slice(1).join(' ');
    return { r, novaSifra: `U${String(sljedeci++).padStart(3, '0')}`, ime, prezime };
  });
}
