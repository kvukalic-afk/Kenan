// Pregled svih zapisa: duplikati učenika, „lažni“ učenici, pogrešno svrstane bilješke, razgovori i saradnja.
// Čista funkcija (bez baze) – primjena je u db/popravka.ts.

import { jeSumnjivoIme, obrazacImena } from './periodIzvjestaj';
import { spominjeUcenika } from './provjeraBiljeski';
import { duplikatiUcenika } from './duplikati';
import { napraviRazrjesavac, type RazredZaVeze } from './veze';
import type { BrzaBiljeska, Razgovor, Saradnja, Testiranje, Ucenik } from '../types';

type Osnova = Pick<Ucenik, 'sifra' | 'ime' | 'prezime'>;

/** Prepoznavač: koji su učenici spomenuti punim imenom (bilo kojim redom, u padežu, bez kvačica) ili šifrom. */
export function napraviPrepoznavac(ucenici: Osnova[]): (tekst: string) => string[] {
  const sifre = new Set(ucenici.map((u) => u.sifra.toUpperCase()));
  const obrasci: [RegExp, string][] = [];
  for (const u of ucenici) {
    const ime = (u.ime ?? '').trim(), prez = (u.prezime ?? '').trim();
    if (!ime || !prez || jeSumnjivoIme(ime, prez)) continue;
    const oi = obrazacImena(ime), op = obrazacImena(prez);
    obrasci.push([new RegExp(`(?<!\\p{L})(?:${oi}\\s+${op}|${op}\\s+${oi})(?!\\p{L})`, ime.length >= 4 ? 'iu' : 'u'), u.sifra]);
  }
  return (tekst: string) => {
    if (!tekst) return [];
    const nadjeno = new Set<string>();
    for (const m of tekst.matchAll(/\bU\d{2,4}\b/gi)) if (sifre.has(m[0].toUpperCase())) nadjeno.add(ucenici.find((u) => u.sifra.toUpperCase() === m[0].toUpperCase())!.sifra);
    for (const [re, s] of obrasci) if (re.test(tekst)) nadjeno.add(s);
    return [...nadjeno];
  };
}

export interface GrupaDuplikata { grupa: Ucenik[]; pravi: string }
export interface PromjenaUcenika<T> { zapis: T; sa: string; na: string; razlog: string }

export interface PlanPopravke {
  duplikati: GrupaDuplikata[];
  lazni: { u: Ucenik; zapisa: number }[];
  /** bilješka kod učenika koji u njoj nije spomenut → na drugog (spomenutog) ili bez učenika */
  biljeskeSkini: PromjenaUcenika<BrzaBiljeska>[];
  /** bilješka bez učenika, a u tekstu je tačno jedan učenik punim imenom ili šifrom */
  biljeskeDodijeli: PromjenaUcenika<BrzaBiljeska>[];
  razgovori: PromjenaUcenika<Razgovor>[];
  saradnja: PromjenaUcenika<Saradnja>[];
  /** zapisi vezani za šifru koja ne postoji, a ne može se odrediti kome pripadaju */
  sirocad: { vrsta: string; id: string; sifra: string; datum: string; opis: string }[];
  /** bilješke s učenikom, a bez odjeljenja */
  bezOdjeljenja: number;
}

export const ukupnoProblema = (p: PlanPopravke) =>
  p.duplikati.length + p.lazni.length + p.biljeskeSkini.length + p.biljeskeDodijeli.length + p.razgovori.length + p.saradnja.length + p.sirocad.length;

const broj = (s: string) => Number(/\d+/.exec(s)?.[0] ?? 1e9);

/** Koji je od duplikata „pravi“: ima odjeljenje (npr. 7-2), više zapisa, nižu šifru. */
export function praviUcenik(grupa: Ucenik[], zapisa: (s: string) => number): string {
  const bod = (u: Ucenik) => (/^\d+-\d+$/.test(u.razred ?? '') ? 1000 : 0) + Math.min(zapisa(u.sifra), 50) * 10 - broj(u.sifra) / 1000;
  return [...grupa].sort((a, b) => bod(b) - bod(a))[0].sifra;
}

export function analizirajPodatke(d: { ucenici: Ucenik[]; biljeske: BrzaBiljeska[]; razgovori: Razgovor[]; saradnja: Saradnja[]; testiranja: Testiranje[]; razredi?: RazredZaVeze[] }): PlanPopravke {
  const zapisaPo = new Map<string, number>();
  for (const r of [...d.razgovori, ...d.testiranja]) zapisaPo.set(r.sifra, (zapisaPo.get(r.sifra) ?? 0) + 1);
  const zapisa = (s: string) => zapisaPo.get(s) ?? 0;

  const duplikati = duplikatiUcenika(d.ucenici).map((g) => ({ grupa: [...g].sort((a, b) => broj(a.sifra) - broj(b.sifra)), pravi: praviUcenik(g, zapisa) }));
  const alias = new Map<string, string>();
  for (const g of duplikati) for (const u of g.grupa) if (u.sifra !== g.pravi) alias.set(u.sifra, g.pravi);
  const uDuplikatu = new Set(alias.keys());
  const lazni = d.ucenici.filter((u) => !uDuplikatu.has(u.sifra) && jeSumnjivoIme(u.ime, u.prezime)).map((u) => ({ u, zapisa: zapisa(u.sifra) }));
  const lazneSifre = new Set(lazni.map((x) => x.u.sifra));

  // „pravi“ učenici: bez duplikata i bez lažnih
  const pravi = d.ucenici.filter((u) => !uDuplikatu.has(u.sifra) && !lazneSifre.has(u.sifra));
  const poSifri = new Map(d.ucenici.map((u) => [u.sifra, u]));
  const postoji = new Set(pravi.map((u) => u.sifra));
  const prepoznaj = napraviPrepoznavac(pravi);
  const kome = (s: string) => alias.get(s) ?? s;
  // povezivanje po tragovima (samo ime + razred, razrednik, „učenica“…)
  const rjesavac = napraviRazrjesavac(pravi, d.razredi ?? []);

  const biljeskeSkini: PromjenaUcenika<BrzaBiljeska>[] = [];
  const biljeskeDodijeli: PromjenaUcenika<BrzaBiljeska>[] = [];
  let bezOdjeljenja = 0;
  for (const b of d.biljeske) {
    const tekst = `${b.tekst}\n${b.sroceno ?? ''}`;
    const spomenuti = prepoznaj(tekst);
    if (b.sifra) {
      if (b.sifraRucno) { if (!b.razred) bezOdjeljenja++; continue; }
      const u = poSifri.get(b.sifra);
      // povezan po tragovima koji i dalje vode do njega → nije greška (potvrđuje se na bilješci)
      if (b.sifraZakljucena && u && rjesavac(b.tekst).kandidati.some((k) => k.sifra === kome(b.sifra))) { if (!b.razred) bezOdjeljenja++; continue; }
      const spomenut = !!u && !lazneSifre.has(u.sifra) && spominjeUcenika(tekst, u);
      if (!spomenut) {
        const na = spomenuti.length === 1 ? spomenuti[0] : '';
        biljeskeSkini.push({ zapis: b, sa: b.sifra, na, razlog: na ? `u tekstu je spomenut ${na}` : !u ? 'učenik ne postoji' : 'učenik nije spomenut u tekstu' });
      } else if (!b.razred) bezOdjeljenja++;
    } else if (spomenuti.length === 1) {
      biljeskeDodijeli.push({ zapis: b, sa: '', na: spomenuti[0], razlog: 'u tekstu je spomenut punim imenom' });
    } else if (!spomenuti.length) {
      const rz = rjesavac(b.tekst);
      if (rz.siguran) biljeskeDodijeli.push({ zapis: b, sa: '', na: kome(rz.jedini), razlog: `po tragovima: ${rz.razlog}` });
    }
  }

  const tekstRazgovora = (r: Razgovor) => [r.razlog, r.biljeske, r.zakljucak, r.preporuke, r.sljedeciKorak].filter(Boolean).join('\n');
  const razgovori: PromjenaUcenika<Razgovor>[] = [];
  const sirocad: PlanPopravke['sirocad'] = [];
  for (const r of d.razgovori) {
    const cilj = kome(r.sifra);
    const spomenuti = prepoznaj(tekstRazgovora(r));
    if (postoji.has(cilj)) {
      // pogrešan učenik: u tekstu je spomenut tačno jedan drugi učenik, a ovaj nije
      const u = poSifri.get(cilj)!;
      if (spomenuti.length === 1 && spomenuti[0] !== cilj && !spominjeUcenika(tekstRazgovora(r), u)) {
        razgovori.push({ zapis: r, sa: r.sifra, na: spomenuti[0], razlog: `u tekstu je spomenut ${spomenuti[0]}, a ne ${cilj}` });
      }
    } else if (spomenuti.length === 1) {
      razgovori.push({ zapis: r, sa: r.sifra, na: spomenuti[0], razlog: `${r.sifra} ne postoji, u tekstu je ${spomenuti[0]}` });
    } else if (!lazneSifre.has(r.sifra)) {
      sirocad.push({ vrsta: 'Razgovor', id: r.id, sifra: r.sifra, datum: r.datum, opis: (r.razlog || r.biljeske || '').slice(0, 90) });
    }
  }

  const saradnja: PromjenaUcenika<Saradnja>[] = [];
  for (const s of d.saradnja) {
    if (!s.sifra) continue;
    const cilj = kome(s.sifra);
    const tekst = [s.razlog, s.dogovorIshod, s.opisOsobe].filter(Boolean).join('\n');
    const spomenuti = prepoznaj(tekst);
    if (postoji.has(cilj)) {
      const u = poSifri.get(cilj)!;
      if (spomenuti.length === 1 && spomenuti[0] !== cilj && !spominjeUcenika(tekst, u)) saradnja.push({ zapis: s, sa: s.sifra, na: spomenuti[0], razlog: `u tekstu je spomenut ${spomenuti[0]}` });
    } else if (!lazneSifre.has(s.sifra) || spomenuti.length === 1) {
      saradnja.push({ zapis: s, sa: s.sifra, na: spomenuti.length === 1 ? spomenuti[0] : '', razlog: `${s.sifra} ne postoji` });
    }
  }

  for (const t of d.testiranja) {
    if (t.sifra && !poSifri.has(t.sifra)) sirocad.push({ vrsta: 'Testiranje', id: t.id, sifra: t.sifra, datum: t.datum, opis: t.instrument });
  }

  return { duplikati, lazni, biljeskeSkini, biljeskeDodijeli, razgovori, saradnja, sirocad, bezOdjeljenja };
}

