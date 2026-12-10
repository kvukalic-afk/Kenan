import { normIme } from './duplikati';
import { normalizujRazred, uporediSifre } from './sifra';
import type { Ucenik } from '../types';

export type UcenikZaIzbor = Pick<Ucenik, 'sifra' | 'razred' | 'ime' | 'prezime'>;

export function prijedloziUcenika(ucenici: UcenikZaIzbor[], upit: string, iskljuci: string[] = []) {
  const tekst = normIme(upit);
  const sifra = tekst.replace(/\s/g, '').toUpperCase();
  const rijeci = tekst.split(' ');
  const razred = normalizujRazred(upit);
  return ucenici.filter((u) => {
    if (iskljuci.includes(u.sifra)) return false;
    if (!tekst || u.sifra.includes(sifra) || u.razred === razred) return true;
    const dijelovi = normIme([u.ime, u.prezime].filter(Boolean).join(' ')).split(' ');
    return rijeci.every((r) => dijelovi.some((d) => d.startsWith(r)));
  }).sort((a, b) => Number(b.sifra === sifra) - Number(a.sifra === sifra)
    || Number(b.sifra.startsWith(sifra)) - Number(a.sifra.startsWith(sifra))
    || (a.prezime ?? '').localeCompare(b.prezime ?? '', 'bs') || uporediSifre(a.sifra, b.sifra)).slice(0, 8);
}

export function dodajSifru(tekst: string, sifra: string): string {
  return tekst && !/\s$/.test(tekst) ? tekst + ' ' + sifra : tekst + sifra;
}
