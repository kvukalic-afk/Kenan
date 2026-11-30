// Raspored časova škole (preuzet sa os-stijena.edu.ba/raspored, važi od datuma u fajlu).
import podaci from '../data/raspored.json';

export type Cas = [predmet: string, info: string][];
export interface Raspored { izvor: string; vazi: string; casovi: { cas: number; vrijeme: string }[]; odjeljenja: Record<string, Cas[][]> }
export const RASPORED = podaci as unknown as Raspored;
export const DANI = ['Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak'];

/** Odjeljenja poredana: 3, 4-1, 5-1, 6-1 … 9-3 */
export const ODJELJENJA = Object.keys(RASPORED.odjeljenja).sort((a, b) => a.localeCompare(b, 'bs', { numeric: true }));

/** Indeks dana (0 = ponedjeljak) ili -1 za vikend. */
export function danUSedmici(d: Date): number { const x = d.getDay(); return x >= 1 && x <= 5 ? x - 1 : -1; }

const uMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
/** Trenutni čas (1–6) ili null; vraća i odmor između časova. */
export function trenutniCas(d: Date): { cas: number; odmor: boolean } | null {
  const t = d.getHours() * 60 + d.getMinutes();
  for (const [i, c] of RASPORED.casovi.entries()) {
    const [od, doK] = c.vrijeme.split(/[–-]/).map(uMin);
    if (t >= od && t < doK) return { cas: c.cas, odmor: false };
    const sljedeci = RASPORED.casovi[i + 1];
    if (sljedeci && t >= doK && t < uMin(sljedeci.vrijeme.split(/[–-]/)[0])) return { cas: sljedeci.cas, odmor: true };
  }
  return null;
}

/** Raspored razreda iz appa („6-2“, „3“, „3-1“ → „3“). */
export function rasporedZa(razred: string): Cas[][] | undefined {
  return RASPORED.odjeljenja[razred] ?? RASPORED.odjeljenja[razred.split('-')[0]];
}

export const tekstCasa = (c: Cas) => c.map(([p, i]) => `${p}${i ? ` (${i})` : ''}`).join(' / ');
