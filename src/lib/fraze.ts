// Brze fraze: u tekst polju se kuca „/“ + početak naziva (npr. /povj) i bira gotova rečenica.
// Fraze psiholog uređuje u Postavkama; čuvaju se u postavkama (idu i u sigurnosnu kopiju).

import { dodajDane, danasIso, prikaz } from './datum';
import { normIme } from './duplikati';

export interface Fraza { kljuc: string; tekst: string }

export const ZADANE_FRAZE: Fraza[] = [
  { kljuc: 'povjerljivost', tekst: 'Učenik/ca je upoznat/a sa svrhom razgovora i granicama povjerljivosti.' },
  { kljuc: 'dogovor', tekst: 'Dogovoreno: ' },
  { kljuc: 'pracenje', tekst: 'Nastavlja se praćenje; sljedeći razgovor za 7 dana.' },
  { kljuc: 'roditelj', tekst: 'Obavljen razgovor s roditeljem; roditelj je informisan o zapažanjima i preporukama, dogovorena je saradnja.' },
  { kljuc: 'razrednik', tekst: 'Razrednik/ca je informisan/a; dogovoreno praćenje ponašanja i povratna informacija za 7 dana.' },
  { kljuc: 'uputa', tekst: 'Roditelju je preporučeno obraćanje Centru za mentalno zdravlje radi dodatne procjene.' },
  { kljuc: 'nasilje', tekst: 'Postupljeno prema protokolu škole o postupanju u slučaju nasilja; obaviješteni su direktor i razrednik, sačinjena je službena bilješka.' },
  { kljuc: 'radionica', tekst: 'Učenici su aktivno učestvovali; cilj radionice je ostvaren, povratna informacija učenika je pozitivna.' },
  { kljuc: 'opservacija', tekst: 'Opservacija na času: ' },
  { kljuc: 'zakljucak', tekst: 'Zaključak: ' },
];

/** Fraze koje se računaju u trenutku umetanja (datumi). */
export function dinamickeFraze(danas = danasIso()): Fraza[] {
  const sat = new Date().toTimeString().slice(0, 5);
  return [
    { kljuc: 'danas', tekst: prikaz(danas) },
    { kljuc: 'sad', tekst: `${prikaz(danas)} u ${sat}` },
    { kljuc: 'sutra', tekst: prikaz(dodajDane(danas, 1)) },
    { kljuc: 'za7', tekst: prikaz(dodajDane(danas, 7)) },
    { kljuc: 'za14', tekst: prikaz(dodajDane(danas, 14)) },
  ];
}

const norm = (s: string) => normIme(s).replace(/dj/g, 'd');

/** Fraze za upit iza „/“: prvo one čiji naziv počinje upitom, pa one koje ga sadrže u tekstu. */
export function nadjiFraze(fraze: Fraza[], upit: string, max = 8): Fraza[] {
  const u = norm(upit);
  const sve = [...fraze, ...dinamickeFraze()];
  if (!u) return sve.slice(0, max);
  const pocetak = sve.filter((f) => norm(f.kljuc).startsWith(u));
  const sadrzi = sve.filter((f) => !pocetak.includes(f) && (norm(f.kljuc).includes(u) || norm(f.tekst).includes(u)));
  return [...pocetak, ...sadrzi].slice(0, max);
}

/** Očisti fraze iz uređivača: naziv bez razmaka i „/“, bez praznih i duplih. */
export function ocistiFraze(fraze: Fraza[]): Fraza[] {
  const vidjeno = new Set<string>();
  const out: Fraza[] = [];
  for (const f of fraze) {
    const kljuc = f.kljuc.trim().replace(/^\/+/, '').replace(/\s+/g, '-').slice(0, 30);
    const tekst = f.tekst.replace(/^\s+/, ''); // razmak na kraju ostaje („Dogovoreno: “)
    if (!kljuc || !tekst.trim() || vidjeno.has(kljuc.toLowerCase())) continue;
    vidjeno.add(kljuc.toLowerCase());
    out.push({ kljuc, tekst });
  }
  return out;
}

/** Token koji se upravo kuca prije kursora: „@ime“ (učenik) ili „/fraza“. */
export interface Token { vrsta: '@' | '/'; upit: string; od: number }

export function tokenPrijeKursora(tekst: string, kursor: number): Token | null {
  const prije = tekst.slice(0, kursor);
  const m = /(^|[\s(„"'])([@/])([^\s@/]{0,30})$/.exec(prije);
  if (!m) return null;
  return { vrsta: m[2] as '@' | '/', upit: m[3], od: kursor - m[3].length - 1 };
}

/** Zamijeni token (od „@“/„/“ do kursora) umetkom; vraća novi tekst i poziciju kursora. */
export function umetni(tekst: string, token: Token, kursor: number, umetak: string): { tekst: string; kursor: number } {
  const poslije = tekst.slice(kursor);
  const razmak = /^\s/.test(poslije) || /\s$/.test(umetak) ? '' : ' ';
  const novi = tekst.slice(0, token.od) + umetak + razmak + poslije;
  return { tekst: novi, kursor: token.od + umetak.length + razmak.length };
}

/** Šifre učenika napisane u tekstu (za podsjetnik „U010 = ime“ ispod polja). */
export function sifreUTekstu(tekst: string, postoji: (s: string) => boolean): string[] {
  const out: string[] = [];
  for (const m of tekst.matchAll(/\b[A-Za-z]{0,3}\d{1,5}\b/g)) {
    const s = m[0].toUpperCase();
    if (postoji(s) && !out.includes(s)) out.push(s);
  }
  return out;
}
