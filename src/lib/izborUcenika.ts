import { normIme } from './duplikati';
import { normalizujRazred, uporediSifre } from './sifra';
import type { Ucenik } from '../types';

export type UcenikZaIzbor = Pick<Ucenik, 'sifra' | 'razred' | 'ime' | 'prezime'>;

/** Ime za poređenje: bez kvačica, a „đ“ i „dj“ se svode na „d“ (Đačić = Djacic = Dacic). */
const zaPoredjenje = (s: string) => normIme(s).replace(/dj/g, 'd');

/**
 * Pretraga po imenu/prezimenu (početak riječi, bez kvačica), razredu („7-2“, „VII/2“) ili šifri.
 * Šifra se traži po dijelu samo kad upit ima cifru – „u“ ili „a“ ne smiju pogoditi sve šifre.
 */
export function prijedloziUcenika(ucenici: UcenikZaIzbor[], upit: string, iskljuci: string[] = [], max = 8) {
  const tekst = zaPoredjenje(upit);
  const sifra = upit.replace(/\s/g, '').toUpperCase();
  const poSifri = /\d/.test(sifra);
  const liciSifra = /^[A-ZČĆŽŠĐ_]*\d+$/.test(sifra); // „U02“ → redom po šifri; „7/1“ → po prezimenu
  const rijeci = tekst.split(' ').filter(Boolean);
  const razred = normalizujRazred(upit);
  const poImenu = (u: UcenikZaIzbor) => {
    const dijelovi = zaPoredjenje([u.ime, u.prezime].filter(Boolean).join(' ')).split(' ');
    return rijeci.length > 0 && rijeci.every((r) => dijelovi.some((d) => d.startsWith(r)));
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
