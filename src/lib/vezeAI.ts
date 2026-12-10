// Podaci iz aplikacije za AI: ko je spomenut u tekstu, ko sve može biti učenik opisan posredno
// („učenica kojoj je Ermina razrednica“) i šta o njima već piše u evidenciji.
// Blok koji se vraća je SIROV (s mogućim imenima u starim zapisima) – pozivalac ga mora
// provući kroz anonimizujSve prije slanja AI-ju.

import { db } from '../db/db';
import { ucitajSvePodatke } from './podaci';
import { sviZapisi, type Zapis } from './zapisi';
import { napraviRazrjesavac, razrijesiPoRecenicama, spolUcenika, type Razrjesenje } from './veze';
import { prikaz } from './datum';
import type { Ucenik } from '../types';

/** Zapisi o zlostavljanju i sl. se nikad ne šalju AI-ju (ni kao kontekst). */
export const jeOsjetljivo = (t: string) => /zlostavlj|seksualn|pedofil|incest|silova|eksplicitn|gole slike|golih slika|samopovrijed|samopovređ|suicid|samoubist/i.test(t);

export interface KontekstVeza { rz: Razrjesenje; blok: string }

/** AI-ju se ne šalju imena iz lokalnih razloga („ime „Lanom“ iz teksta“). */
const razlogZaAI = (r: string) =>
  r.startsWith('ime „') ? 'ime se poklapa s imenom iz teksta' : r.startsWith('prezime „') ? 'prezime se poklapa s prezimenom iz teksta' : r;

function opisUcenika(u: Ucenik, zapisi: Zapis[], razlozi: string[], sZapisima: number): string {
  const s = spolUcenika(u);
  const glava = [u.sifra, u.razred || 'bez odjeljenja', s === 'Ž' ? 'ž' : s === 'M' ? 'm' : '', u.uPracenju ? 'u praćenju' : '', u.sTeskocama ? 's teškoćama' : '', `zapisa: ${zapisi.length}`]
    .filter(Boolean).join(' · ');
  const tragovi = razlozi.length ? ` · tragovi: ${[...new Set(razlozi.map(razlogZaAI))].join(', ')}` : '';
  const zadnji = [...zapisi].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, sZapisima).map((z) =>
    `    · ${prikaz(z.datum)} ${z.naslov}: ${jeOsjetljivo(`${z.naslov} ${z.tekst}`) ? '(osjetljiv sadržaj – ne prikazuje se)' : z.tekst.replace(/\s+/g, ' ').slice(0, 170)}`);
  return [`- ${glava}${tragovi}`, ...zadnji].join('\n');
}

/**
 * Prepoznaj učenike u tekstu i pripremi blok „PODACI IZ APLIKACIJE“ za AI.
 * - `iskljuciKljuc`: zapis koji se upravo obrađuje (da ne bude sam sebi kontekst)
 * - `poRecenicama`: za duži tekst (ispričan dan, pitanje asistentu)
 */
export async function kontekstVeza(tekst: string, opcije: { iskljuciKljuc?: string; poRecenicama?: boolean; maxUcenika?: number } = {}): Promise<KontekstVeza> {
  const [ucenici, razredi, sve] = await Promise.all([db.ucenici.toArray(), db.razredi.toArray(), ucitajSvePodatke()]);
  const zapisi = sviZapisi(sve).filter((z) => z.kljuc !== opcije.iskljuciKljuc);
  const poSifri = new Map<string, Zapis[]>();
  for (const z of zapisi) for (const s of new Set(z.sifre)) poSifri.set(s, [...(poSifri.get(s) ?? []), z]);
  const granica = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const aktivni = new Set(ucenici.filter((u) => u.uPracenju || (poSifri.get(u.sifra) ?? []).some((z) => z.datum >= granica)).map((u) => u.sifra));
  const rj = napraviRazrjesavac(ucenici, razredi, aktivni);
  const rz = opcije.poRecenicama ? razrijesiPoRecenicama(tekst, rj) : rj(tekst);

  const poS = new Map(ucenici.map((u) => [u.sifra, u]));
  const odjeljenja = [...new Set([...razredi.map((r) => r.razred), ...ucenici.map((u) => u.razred)].filter(Boolean))].sort();
  const dijelovi: string[] = [];
  if (odjeljenja.length) dijelovi.push(`ODJELJENJA U ŠKOLI: ${odjeljenja.join(', ')} (razrednici su u tekstu zamijenjeni oznakom „razrednik 7-2“ i sl.)`);
  const direktni = rz.direktno.map((s) => poS.get(s)).filter((u): u is Ucenik => !!u);
  if (direktni.length) {
    dijelovi.push('UČENICI SPOMENUTI U TEKSTU (šifrom ili imenom i prezimenom):');
    for (const u of direktni) dijelovi.push(opisUcenika(u, poSifri.get(u.sifra) ?? [], [], 3));
  }
  if (rz.kandidati.length) {
    const max = opcije.maxUcenika ?? 20;
    const bod = (k: { sifra: string; razlozi: string[] }) => {
      const u = poS.get(k.sifra);
      return (k.razlozi.some((r) => r.startsWith('ime') || r.startsWith('prezime')) ? 1000 : 0) + (u?.uPracenju ? 50 : 0) + Math.min((poSifri.get(k.sifra) ?? []).length, 40);
    };
    const kand = [...rz.kandidati].sort((a, b) => bod(b) - bod(a));
    dijelovi.push(`TRAGOVI IZ TEKSTA (prepoznala aplikacija): ${rz.tragoviAI || '—'}`);
    dijelovi.push('MOGUĆI UČENICI za učenika koji je opisan posredno (šifru biraj SAMO s ove liste; ako tragovi i raniji zapisi ne upućuju jasno na jednog – ostavi praznu šifru):');
    for (const k of kand.slice(0, max)) {
      const u = poS.get(k.sifra);
      if (u) dijelovi.push(opisUcenika(u, poSifri.get(u.sifra) ?? [], k.razlozi, 2));
    }
    if (kand.length > max) dijelovi.push(`- … i još ${kand.length - max} učenika koji odgovaraju tragovima, bez posebnih podataka`);
  }
  return { rz, blok: dijelovi.join('\n') };
}
