// „Zatvori sedmicu“: petkom za 5 minuta – šta je ostalo nedovršeno u evidenciji ove sedmice
// i šta se može riješiti jednim dodirom. Sve se računa lokalno.

import { ZAVRSENI_STATUSI } from '../db/defaults';
import { dodajDane, pocetakSedmice, razlikaDana } from './datum';
import { evidencijaPoPodrucjima, PODRUCJA, stavkeDnevnika, type UlazDnevnika } from './podrucja';
import { izracunajZakazano, type Zakazano } from './zakazano';
import type { Razrjesenje } from './veze';
import type { BrzaBiljeska, Ucenik } from '../types';

/** Mogući učenici za bilješku bez učenika (direktno spomenuti ili ≤ max kandidata po tragovima). */
export function moguciZaBiljesku(tekst: string, rjesavac: (t: string) => Razrjesenje, max = 6): string[] {
  const rz = rjesavac(tekst);
  const s = rz.direktno.length ? rz.direktno : rz.kandidati.map((k) => k.sifra);
  return s.length <= max ? s : [];
}

/** Bilješka povezana s učenikom po tragovima, a psiholog to još nije potvrdio. */
export const cekaPotvrdu = (b: BrzaBiljeska) => !!b.sifra && !!b.sifraZakljucena && !b.sifraRucno;

export interface NepotpunRazgovor { id: string; sifra: string; datum: string; fali: string[] }

export interface PregledSedmice {
  od: string; // ponedjeljak
  do: string; // petak
  brojke: { razgovori: number; radionice: number; saradnja: number; aktivnosti: number; biljeske: number; ucenika: number; minuta: number };
  neobradjene: number;
  potvrda: BrzaBiljeska[];
  bezUcenika: { b: BrzaBiljeska; moguci: string[] }[];
  nepotpuni: NepotpunRazgovor[];
  kasne: Zakazano[];
  kopijaDana: number | null; // dana od zadnje kopije (null = nikad)
  trebaKopija: boolean;
  bezEvidencije: { kod: number; naziv: string }[];
  /** koliko je stavki za sređivanje ostalo (0 = sedmica zatvorena) */
  ostalo: number;
}

export function pregledSedmice(p: {
  danas: string; ulaz: UlazDnevnika; biljeske: BrzaBiljeska[]; ucenici: Ucenik[];
  rjesavac: (t: string) => Razrjesenje; zadnjaKopija?: string;
}): PregledSedmice {
  const od = pocetakSedmice(p.danas);
  const kraj = dodajDane(od, 4);
  const doDanas = p.danas < kraj ? p.danas : kraj;
  const uSedmici = (d: string) => d >= od && d <= dodajDane(od, 6);
  const stavke = stavkeDnevnika(p.ulaz, od, dodajDane(od, 6));
  const biljeskeSedmice = p.biljeske.filter((b) => uSedmici(b.datum));
  const ucenika = new Set([...stavke.map((s) => s.sifra), ...biljeskeSedmice.map((b) => b.sifra)].filter(Boolean)).size;

  const potvrda = p.biljeske.filter(cekaPotvrdu).sort((a, b) => b.datum.localeCompare(a.datum));
  // bilješke bez učenika iz zadnjih 30 dana koje po tragovima vjerovatno pripadaju nekom učeniku
  const od30 = dodajDane(p.danas, -30);
  const bezUcenika = p.biljeske
    .filter((b) => !b.sifra && !b.sifraRucno && b.datum >= od30)
    .map((b) => ({ b, moguci: moguciZaBiljesku(b.tekst, p.rjesavac) }))
    .filter((x) => x.moguci.length > 0)
    .sort((a, b) => b.b.datum.localeCompare(a.b.datum));

  const nepotpuni: NepotpunRazgovor[] = p.ulaz.razgovori
    .filter((r) => uSedmici(r.datum))
    .map((r) => {
      const fali: string[] = [];
      if (!r.sifra) fali.push('učenik');
      if (!r.biljeske?.trim() && !r.zakljucak?.trim()) fali.push('bilješke');
      else if (!r.zakljucak?.trim()) fali.push('zaključak');
      const zavrsen = ZAVRSENI_STATUSI.includes(r.statusSlucaja);
      if (!r.statusSlucaja) fali.push('status');
      else if (!zavrsen && !r.sljedeciKorak?.trim() && !r.datumSljedecegKontakta) fali.push('sljedeći korak');
      return { id: r.id, sifra: r.sifra, datum: r.datum, fali };
    })
    .filter((r) => r.fali.length > 0)
    .sort((a, b) => a.datum.localeCompare(b.datum));

  const kasne = izracunajZakazano(p.ulaz.razgovori, p.danas).filter((z) => z.oznaka === 'kasni');
  const kopijaDana = p.zadnjaKopija ? razlikaDana(p.zadnjaKopija.slice(0, 10), p.danas) : null;
  const imaPodataka = p.ucenici.length > 0 || stavke.length > 0 || p.biljeske.length > 0;
  const trebaKopija = imaPodataka && (kopijaDana === null || kopijaDana >= 7);

  const bezEvidencije = doDanas >= dodajDane(od, 2)
    ? evidencijaPoPodrucjima(stavke, 1).filter((r) => r.kod && r.ostvareno === 0 && r.norma >= 2)
      .sort((a, b) => b.norma - a.norma).slice(0, 3)
      .map((r) => ({ kod: r.kod, naziv: PODRUCJA.find((x) => x.kod === r.kod)?.naziv ?? r.naziv }))
    : [];

  const neobradjene = p.biljeske.filter((b) => !b.obradjena).length;
  const ostalo = (neobradjene ? 1 : 0) + (potvrda.length ? 1 : 0) + (bezUcenika.length ? 1 : 0)
    + (nepotpuni.length ? 1 : 0) + (kasne.length ? 1 : 0) + (trebaKopija ? 1 : 0);

  return {
    od, do: kraj,
    brojke: {
      razgovori: stavke.filter((s) => s.vrsta === 'razgovor').length,
      radionice: stavke.filter((s) => s.vrsta === 'radionica').length,
      saradnja: stavke.filter((s) => s.vrsta === 'saradnja').length,
      aktivnosti: stavke.filter((s) => s.vrsta === 'aktivnost').length,
      biljeske: biljeskeSedmice.length,
      ucenika,
      minuta: stavke.reduce((s, x) => s + x.minuta, 0),
    },
    neobradjene, potvrda, bezUcenika, nepotpuni, kasne,
    kopijaDana, trebaKopija,
    bezEvidencije, ostalo,
  };
}

/** Treba li na Početnoj ponuditi „Zatvori sedmicu“ (četvrtak–nedjelja ili ima veza za potvrdu). */
export function ponuditiZatvaranje(danas: string, ps: Pick<PregledSedmice, 'ostalo' | 'potvrda'>): boolean {
  const dan = new Date(`${danas}T12:00:00`).getDay(); // 0 = nedjelja
  return ps.potvrda.length > 0 || (ps.ostalo > 0 && (dan === 0 || dan >= 4));
}
