// Svi zapisi iz appa kao ravna lista (za pretragu i za „spominjanja“ u kartonu učenika).
//
// Učenik je „spomenut“ u zapisu ako je zapis direktno vezan za njega (šifra, učenik za
// praćenje, sociometrija) ili ako se u tekstu zapisa pojavljuje njegova šifra ili puno ime
// (ime + prezime bilo kojim redom, u bilo kojem padežu).

import { obrazacImena } from './periodIzvjestaj';
import { definicija } from './obrasci';
import { instrument } from './instrumenti';
import type { Aktivnost, Analiza, BrzaBiljeska, PopunjenObrazac, Radionica, Razgovor, Saradnja, Testiranje, Ucenik } from '../types';

export type VrstaZapisa = 'razgovor' | 'saradnja' | 'radionica' | 'aktivnost' | 'biljeska' | 'analiza' | 'obrazac' | 'testiranje' | 'sociometrija';

export const NAZIV_ZAPISA: Record<VrstaZapisa, string> = {
  razgovor: 'Razgovor',
  saradnja: 'Saradnja',
  radionica: 'Radionica',
  aktivnost: 'Aktivnost',
  biljeska: 'Bilješka',
  analiza: 'Analiza',
  obrazac: 'Obrazac',
  testiranje: 'Instrument',
  sociometrija: 'Sociometrija',
};

export interface Zapis {
  kljuc: string;
  vrsta: VrstaZapisa;
  id: string;
  datum: string;
  createdAt: string;
  naslov: string;
  tekst: string;
  href: string;
  /** šifre učenika za koje je zapis direktno vezan */
  sifre: string[];
  /** sociometrija: izbori po šiframa */
  izbori?: Record<string, string[]>;
}

export interface SviPodaci {
  razgovori: Razgovor[];
  saradnja: Saradnja[];
  radionice: Radionica[];
  aktivnosti: Aktivnost[];
  brzeBiljeske: BrzaBiljeska[];
  analize: Analiza[];
  obrasci: PopunjenObrazac[];
  testiranja: Testiranje[];
}

const spoji = (...dijelovi: (string | undefined | null | false)[]) => dijelovi.filter((x) => x && String(x).trim()).join('\n');

export function sviZapisi(d: SviPodaci): Zapis[] {
  const out: Zapis[] = [];
  for (const r of d.razgovori) out.push({
    kljuc: `razgovor:${r.id}`, vrsta: 'razgovor', id: r.id, datum: r.datum, createdAt: r.createdAt,
    naslov: [r.vrstaKontakta || 'Razgovor', r.razlog].filter(Boolean).join(' · '),
    tekst: spoji(r.biljeske, r.zakljucak, r.preporuke, r.sljedeciKorak), href: `#/zapis/razgovor/${r.id}`, sifre: r.sifra ? [r.sifra] : [],
  });
  for (const s of d.saradnja) out.push({
    kljuc: `saradnja:${s.id}`, vrsta: 'saradnja', id: s.id, datum: s.datum, createdAt: s.createdAt,
    naslov: [s.ustanovaOsoba || 'Saradnja', s.opisOsobe].filter(Boolean).join(' · '),
    tekst: spoji(s.razlog, s.dogovorIshod), href: `#/zapis/saradnja/${s.id}`, sifre: s.sifra ? [s.sifra] : [],
  });
  for (const r of d.radionice) out.push({
    kljuc: `radionica:${r.id}`, vrsta: 'radionica', id: r.id, datum: r.datum, createdAt: r.createdAt,
    naslov: [r.tema || 'Radionica', r.razred].filter(Boolean).join(' · '),
    tekst: spoji(r.cilj, r.tokAktivnosti, r.zapazanja, r.evaluacija, r.napomena), href: `#/zapis/radionica/${r.id}`, sifre: r.ucenicizaPracenje ?? [],
  });
  for (const a of d.aktivnosti) out.push({
    kljuc: `aktivnost:${a.id}`, vrsta: 'aktivnost', id: a.id, datum: a.datum, createdAt: a.createdAt,
    naslov: [a.vrsta || 'Aktivnost', a.razred].filter(Boolean).join(' · '),
    tekst: spoji(a.tema, a.zapazanja, a.napomena), href: `#/zapis/aktivnost/${a.id}`, sifre: [],
  });
  for (const b of d.brzeBiljeske) out.push({
    kljuc: `biljeska:${b.id}`, vrsta: 'biljeska', id: b.id, datum: b.datum, createdAt: b.createdAt,
    naslov: b.kategorija || 'Bilješka',
    tekst: spoji(b.sroceno || b.tekst, b.sroceno && b.tekst !== b.sroceno ? b.tekst : '', (b.osobe ?? []).join(', ')), href: '#/biljeske', sifre: b.sifra ? [b.sifra] : [],
  });
  for (const a of d.analize) out.push({
    kljuc: `analiza:${a.id}`, vrsta: 'analiza', id: a.id, datum: a.datum, createdAt: a.createdAt,
    naslov: a.naslov || 'Analiza', tekst: a.tekst ?? '', href: a.vrsta && a.vrsta !== 'analiza' ? `#/print/analiza/${a.id}` : `#/analiza/${a.id}`, sifre: a.sifra ? [a.sifra] : [],
  });
  for (const o of d.obrasci) out.push({
    kljuc: `obrazac:${o.id}`, vrsta: 'obrazac', id: o.id, datum: o.datum, createdAt: o.createdAt,
    naslov: definicija(o.vrsta)?.naziv ?? o.vrsta, tekst: Object.values(o.polja ?? {}).join('\n'),
    href: `#/obrazac/${o.vrsta}?id=${o.id}`, sifre: o.sifra ? [o.sifra] : [],
  });
  for (const t of d.testiranja) {
    const soc = t.instrument === 'sociometrija';
    const sifre = soc ? [...new Set([...Object.keys(t.izbori ?? {}), ...Object.values(t.izbori ?? {}).flat()])] : t.sifra ? [t.sifra] : [];
    out.push({
      kljuc: `testiranje:${t.id}`, vrsta: soc ? 'sociometrija' : 'testiranje', id: t.id, datum: t.datum, createdAt: t.createdAt,
      naslov: soc ? `Sociometrija razreda ${t.razred}` : (instrument(t.instrument)?.naziv ?? t.instrument),
      tekst: spoji(t.napomena, t.kriterij), href: `#/instrumenti/${t.instrument}/primjena?id=${t.id}`, sifre, izbori: soc ? t.izbori : undefined,
    });
  }
  return out;
}

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Regex za šifru i puno ime učenika (oba redoslijeda, svi padeži). */
export function obrazacUcenika(u: Pick<Ucenik, 'sifra' | 'ime' | 'prezime'>): RegExp | null {
  const dijelovi: string[] = [];
  if (u.sifra) dijelovi.push(`(?<![\\p{L}\\d])${esc(u.sifra)}(?![\\p{L}\\d])`);
  const ime = (u.ime ?? '').trim();
  const prez = (u.prezime ?? '').trim();
  if (ime.length >= 2 && prez.length >= 2) {
    const oi = obrazacImena(ime), op = obrazacImena(prez);
    dijelovi.push(`(?<!\\p{L})(?:${oi}\\s+${op}|${op}\\s+${oi})(?!\\p{L})`);
  }
  return dijelovi.length ? new RegExp(dijelovi.join('|'), 'iu') : null;
}

/** Kratak isječak teksta oko pogotka. */
export function isjecak(tekst: string, pozicija: number, duzina: number, okolo = 70): string {
  const od = Math.max(0, pozicija - okolo);
  const doK = Math.min(tekst.length, pozicija + duzina + okolo);
  return `${od > 0 ? '…' : ''}${tekst.slice(od, doK).replace(/\s+/g, ' ').trim()}${doK < tekst.length ? '…' : ''}`;
}

export interface Spominjanje {
  zapis: Zapis;
  /** direktno = zapis je vezan za učenika; tekst = učenik se spominje u tekstu */
  nacin: 'direktno' | 'tekst';
  opis: string;
}

/** Sva mjesta gdje se učenik pojavljuje, osim zapisa koji su već direktno njegovi (njih karton već prikazuje). */
export function spominjanja(u: Pick<Ucenik, 'sifra' | 'ime' | 'prezime'>, zapisi: Zapis[], vecPrikazano: Set<string> = new Set()): Spominjanje[] {
  const re = obrazacUcenika(u);
  const out: Spominjanje[] = [];
  for (const z of zapisi) {
    if (vecPrikazano.has(z.kljuc)) continue;
    if (z.vrsta === 'sociometrija' && z.sifre.includes(u.sifra)) {
      const izbori = z.izbori ?? {};
      const primio = Object.entries(izbori).filter(([k, l]) => k !== u.sifra && l.includes(u.sifra)).length;
      const dao = (izbori[u.sifra] ?? []).length;
      const uzajamni = (izbori[u.sifra] ?? []).filter((x) => (izbori[x] ?? []).includes(u.sifra)).length;
      out.push({ zapis: z, nacin: 'direktno', opis: `Izabran/a ${primio} ${primio === 1 ? 'put' : 'puta'}, dao/la ${dao} izbora, uzajamnih: ${uzajamni}${primio === 0 ? ' – bez ijednog izbora' : ''}.` });
      continue;
    }
    if (z.sifre.includes(u.sifra)) {
      out.push({ zapis: z, nacin: 'direktno', opis: z.tekst ? isjecak(z.tekst, 0, 0, 120) : '' });
      continue;
    }
    if (!re || !z.tekst) continue;
    const m = re.exec(z.tekst);
    if (m) out.push({ zapis: z, nacin: 'tekst', opis: isjecak(z.tekst, m.index, m[0].length) });
  }
  return out.sort((a, b) => b.zapis.datum.localeCompare(a.zapis.datum) || b.zapis.createdAt.localeCompare(a.zapis.createdAt));
}

// ---------------- Pretraga ----------------

/** Bez dijakritika i malim slovima – „Đuro“ = „djuro“ = „đuro“. */
export function normalizuj(t: string): string {
  return t.toLocaleLowerCase('bs').replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function pretraziZapise(zapisi: Zapis[], upit: string, max = 60): { zapis: Zapis; isjecak: string }[] {
  const q = normalizuj(upit.trim());
  if (q.length < 2) return [];
  const rijeci = q.split(/\s+/).filter(Boolean);
  const out: { zapis: Zapis; isjecak: string }[] = [];
  for (const z of zapisi) {
    const pun = `${z.naslov}\n${z.tekst}`;
    const n = normalizuj(pun);
    if (!rijeci.every((r) => n.includes(r) || z.sifre.some((s) => normalizuj(s) === r))) continue;
    const i = n.indexOf(rijeci[0]);
    out.push({ zapis: z, isjecak: i >= 0 ? isjecak(pun, i, rijeci[0].length, 60) : z.tekst.slice(0, 140) });
  }
  return out.sort((a, b) => b.zapis.datum.localeCompare(a.zapis.datum)).slice(0, max);
}
