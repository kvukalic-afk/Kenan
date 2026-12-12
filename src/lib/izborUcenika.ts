import { normIme } from './duplikati';
import { normalizujRazred, uporediSifre } from './sifra';
import type { Ucenik } from '../types';

export type UcenikZaIzbor = Pick<Ucenik, 'sifra' | 'razred' | 'ime' | 'prezime'>;

/** Ime za poređenje: bez kvačica, a „đ“ i „dj“ se svode na „d“ (Đačić = Djacic = Dacic). */
const zaPoredjenje = (s: string) => normIme(s).replace(/dj/g, 'd');

const ZANEMARI = new Set(['s', 'sa', 'i', 'u', 'za', 'od', 'kod', 'o', 'ucenik', 'ucenica', 'ucenikom', 'ucenicom', 'razgovor']);

/** „jasminom“, „testicem“, „dinu“ → ime/prezime u padežu (osnova bez zadnjeg samoglasnika + do 3 slova nastavka). */
const uPadezu = (rijec: string, ime: string) => {
  const osnova = ime.replace(/[aeiou]$/, '');
  return osnova.length >= 3 && rijec.startsWith(osnova) && rijec.length <= ime.length + 3 && /^[a-z]*$/.test(rijec.slice(osnova.length));
};

/**
 * Pretraga po imenu/prezimenu (početak riječi, bez kvačica), razredu („7-2“, „VII/2“) ili šifri.
 * Šifra se traži po dijelu samo kad upit ima cifru – „u“ ili „a“ ne smiju pogoditi sve šifre.
 */
export function prijedloziUcenika(ucenici: UcenikZaIzbor[], upit: string, iskljuci: string[] = [], max = 8) {
  const tekst = zaPoredjenje(upit);
  const sifra = upit.replace(/\s/g, '').toUpperCase();
  const poSifri = /\d/.test(sifra);
  const liciSifra = /^[A-ZČĆŽŠĐ_]*\d+$/.test(sifra); // „U02“ → redom po šifri; „7/1“ → po prezimenu
  const sveRijeci = tekst.split(' ').filter(Boolean);
  // „sa Lanom“, „razgovor s Dinom“ – prijedlozi i opšte riječi ne smetaju pretrazi
  const bitne = sveRijeci.filter((r) => !ZANEMARI.has(r));
  const rijeci = bitne.length ? bitne : sveRijeci;
  const razred = normalizujRazred(upit);
  const poImenu = (u: UcenikZaIzbor) => {
    const dijelovi = zaPoredjenje([u.ime, u.prezime].filter(Boolean).join(' ')).split(' ');
    return rijeci.length > 0 && rijeci.every((r) => dijelovi.some((d) => d.startsWith(r) || uPadezu(r, d)));
  };
  return ucenici.filter((u) => {
    if (iskljuci.includes(u.sifra)) return false;
    if (!tekst || u.sifra === sifra || (poSifri && u.sifra.includes(sifra)) || (!!u.razred && u.razred === razred)) return true;
    return poImenu(u);
  }).sort((a, b) => Number(b.sifra === sifra) - Number(a.sifra === sifra)
    || Number(b.sifra.startsWith(sifra)) - Number(a.sifra.startsWith(sifra))
    || (liciSifra ? uporediSifre(a.sifra, b.sifra) : 0)
    || (a.prezime ?? '').localeCompare(b.prezime ?? '', 'bs') || uporediSifre(a.sifra, b.sifra)).slice(0, max);
}

export function dodajSifru(tekst: string, sifra: string): string {
  return tekst && !/\s$/.test(tekst) ? tekst + ' ' + sifra : tekst + sifra;
}

/** Za prikaz na uređaju: šifre u tekstu (npr. AI-jev sročeni tekst „Razgovor s U062…“) → „Ime Prezime (U062)“. */
export function sifreUImena(tekst: string, poSifri: Map<string, Pick<UcenikZaIzbor, 'ime' | 'prezime'>>): string {
  if (!tekst) return tekst;
  return tekst.replace(/\b(U\d{2,4})\b/g, (s) => {
    const u = poSifri.get(s);
    const ime = u ? [u.ime, u.prezime].filter(Boolean).join(' ') : '';
    return ime ? `${ime} (${s})` : s;
  });
}
