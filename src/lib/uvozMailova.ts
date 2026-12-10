import { INSTRUMENTI, type Instrument } from './instrumenti';
import type { Ucenik } from '../types';

export interface UvezeniRezultat {
  ins?: Instrument;
  imeIzMaila: string;
  razredIzMaila: string;
  sifra: string; // '' ako nije pronađen
  datum: string; // ISO yyyy-mm-dd ili ''
  odgovoriTekst: string;
  misljenje: string;
}

const norm = (s: string) =>
  s.toLowerCase().replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj').replace(/dž/g, 'dz')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Nađi učenika po šifri ili imenu i prezimenu (bez obzira na kvačice i redoslijed). */
export function nadjiUcenika(tekst: string, ucenici: Ucenik[]): string {
  const sif = /\bU\d{2,4}\b/i.exec(tekst);
  if (sif) {
    const s = sif[0].toUpperCase();
    if (ucenici.some((u) => u.sifra.toUpperCase() === s)) return ucenici.find((u) => u.sifra.toUpperCase() === s)!.sifra;
  }
  const t = ` ${norm(tekst)} `;
  const pogodci = ucenici.filter((u) => {
    const i = norm(u.ime), p = norm(u.prezime);
    return i && p && (t.includes(` ${i} ${p} `) || t.includes(` ${p} ${i} `));
  });
  return pogodci.length === 1 ? pogodci[0].sifra : '';
}

/** Razdvoji zalijepljene e-mailove (jedan ili više) u pojedinačne rezultate. */
export function parsirajMailove(tekst: string, ucenici: Ucenik[]): UvezeniRezultat[] {
  const bez = tekst.replace(/^\s*>+ ?/gm, '');
  const dijelovi = bez.split(/(?=^\s*Instrument:)/im).filter((d) => /ODGOVORI:/i.test(d));
  const vidjeno = new Set<string>();
  const out: UvezeniRezultat[] = [];
  for (const d of dijelovi) {
    const insNaziv = /Instrument:\s*(.+)/i.exec(d)?.[1]?.trim() ?? '';
    const ins = INSTRUMENTI.find((i) => insNaziv.includes(i.kratko) || insNaziv.includes(i.naziv));
    const ucLinija = /U[čc]enik:\s*(.+)/i.exec(d)?.[1]?.trim() ?? '';
    const [imeDio, razDio] = ucLinija.split(/,\s*razred\s*/i);
    const dm = /Datum:\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/i.exec(d);
    const datum = dm ? `${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}` : '';
    const odgovoriTekst = (/ODGOVORI:\s*([0-9 ]+)/i.exec(d)?.[1] ?? '').trim();
    const misljenje = (/MI[ŠS]LJENJE:\s*([\s\S]*?)(?=^\s*-{3,}|$(?![\s\S]))/im.exec(d)?.[1] ?? '').trim();
    const sifra = nadjiUcenika(ucLinija, ucenici);
    const kljuc = `${ins?.id}|${sifra || imeDio}|${odgovoriTekst}`;
    if (vidjeno.has(kljuc)) continue; // isti mail proslijeđen dvaput
    vidjeno.add(kljuc);
    out.push({ ins, imeIzMaila: (imeDio ?? '').trim(), razredIzMaila: (razDio ?? '').trim(), sifra, datum, odgovoriTekst, misljenje });
  }
  return out;
}
