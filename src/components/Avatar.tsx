import type { Ucenik } from '../types';

/** Kružić s inicijalima učenika; boja po razredu (1–9), da se odjeljenja lako razlikuju. */
const BOJE = ['#17556b', '#2f6f4f', '#7a4fb5', '#b5582f', '#2b6cb0', '#a23d6b', '#5f6f1f', '#8a5a14', '#3d5a80', '#6b4f8a'];

export function inicijali(u: Pick<Ucenik, 'ime' | 'prezime' | 'sifra'>): string {
  const i = (u.ime ?? '').trim()[0] ?? '', p = (u.prezime ?? '').trim()[0] ?? '';
  return (i + p).toLocaleUpperCase('bs') || (u.sifra ?? '?').replace(/^U/, '').slice(-2);
}

export function bojaRazreda(razred?: string): string {
  const g = Number(/^\d+/.exec(razred ?? '')?.[0] ?? 0);
  return BOJE[g % BOJE.length];
}

export function Avatar({ u, velicina = 'srednji' }: { u: Pick<Ucenik, 'ime' | 'prezime' | 'sifra' | 'razred'>; velicina?: 'mali' | 'srednji' | 'veliki' }) {
  return (
    <span className={`avatar ${velicina}`} style={{ ['--av' as string]: bojaRazreda(u.razred) }} aria-hidden>
      {inicijali(u)}
    </span>
  );
}
