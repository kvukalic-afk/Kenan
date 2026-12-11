// Automatska AI obrada brze bilješke: odmah nakon spremanja AI je
//  1) stručno sroči, 2) razvrsta (vrsta bilješke, učenik, osobe), 3) uporedi s ranijim zapisima
//  o istom učeniku/osobama i 4) arhivira (označi obrađenom).
// Sve što ide AI-ju se prvo anonimizuje (imena → šifre).

import { db } from '../db/db';
import { anonimizujSve, generisi, imaKljuc } from './ai';
import { KATEGORIJE_BILJESKI } from './unosIzTeksta';
import { ucitajSvePodatke } from './podaci';
import { sviZapisi } from './zapisi';
import { jeIspravnaSifra, ocistiSifru } from './sifra';
import { spominjeUcenika } from './provjeraBiljeski';
import { kontekstVeza, jeOsjetljivo } from './vezeAI';
import type { Razrjesenje } from './veze';
import type { BrzaBiljeska, Ucenik } from '../types';

export const OBRADA_SISTEM = `Ti si iskusan školski psiholog u osnovnoj školi u BiH. Dobijaš jednu sirovu bilješku kolege i kratak pregled ranijih zapisa.
Zadatak:
1. "sroceno": prepiši bilješku stručno, jasno i sažeto (ijekavica, bosanski jezik, bez izmišljanja činjenica).
2. "kategorija": izaberi TAČNO jednu od ponuđenih vrsta.
3. "sifra": učenik na kojeg se bilješka odnosi:
   a) ako je u tekstu NOVE BILJEŠKE šifra (npr. U056) – ta šifra;
   b) ako je učenik opisan posredno – samo imenom („[učenik]“), preko razrednika („učenica kojoj je razrednik 7-2 razrednica“), razreda, ili kao nastavak ranijeg slučaja („ona djevojčica od prošle sedmice“) – poveži ga: izaberi JEDNU šifru ISKLJUČIVO iz liste MOGUĆI UČENICI, koristeći tragove i njihove ranije zapise (tema, razred, spol, praćenje). Biraj samo kad podaci jasno upućuju na jednog učenika;
   c) inače "". Ako je razgovor s razrednikom/nastavnikom/roditeljem bez konkretnog učenika – "". Nikad ne biraj učenika kojeg nema ni u tekstu ni u listi MOGUĆI UČENICI.
3a. "sifraRazlog": ako si šifru izabrao po b), jedna kratka rečenica zašto (npr. „jedina učenica razrednika 7-2 u praćenju; raniji zapis o istoj temi“); inače "".
4. "osobe": uloge osoba (npr. "razrednik 7-1", "majka", "nastavnik matematike"), bez imena.
4a. "razred": odjeljenje na koje se bilješka odnosi, TAČNO u obliku iz liste PONUĐENA ODJELJENJA (npr. "6-3"). Prepoznaj ga iz teksta: "šesti razred", "VI-3", "6/3", "razrednica šestog trećeg", "učenik šestog razreda"… Ako je spomenut samo razred bez broja odjeljenja (npr. "šesti razred") a postoji samo jedno takvo odjeljenje, uzmi njega; inače "". Ako je učenik (šifra) poznat, može ostati "".
5. "veza": 1–2 rečenice – poveži s ranijim zapisima (ponavlja li se, pogoršanje/poboljšanje, šta je ranije dogovoreno). Ako nema veze, "".
6. "prijedlog": jedan kratak sljedeći korak ako je potreban, inače "".
Vrati SAMO JSON objekat s ključevima sroceno, kategorija, sifra, sifraRazlog, razred, osobe, veza, prijedlog.`;

export interface RezultatObrade { sroceno: string; kategorija: string; sifra: string; sifraRazlog?: string; razred?: string; osobe: string[]; veza: string; prijedlog: string }

export function parsirajOdgovor(t: string): RezultatObrade | null {
  const m = /\{[\s\S]*\}/.exec(t);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]) as Partial<RezultatObrade>;
    return {
      sroceno: String(o.sroceno ?? '').trim(),
      kategorija: String(o.kategorija ?? '').trim(),
      sifra: ocistiSifru(String(o.sifra ?? '')),
      sifraRazlog: String(o.sifraRazlog ?? '').trim(),
      razred: String(o.razred ?? '').trim(),
      osobe: Array.isArray(o.osobe) ? o.osobe.map(String).map((x) => x.trim()).filter(Boolean) : [],
      veza: String(o.veza ?? '').trim(),
      prijedlog: String(o.prijedlog ?? '').trim(),
    };
  } catch { return null; }
}

/** Kratak pregled ranijih zapisa (zadnjih 30 dana + sve o šiframa iz teksta), već anonimizovan izvor. */
async function kontekst(b: BrzaBiljeska): Promise<string> {
  const zapisi = sviZapisi(await ucitajSvePodatke()).filter((z) => z.kljuc !== `biljeska:${b.id}`);
  const sifreUTekstu = new Set([b.sifra, ...(b.tekst.match(/\bU\d{2,4}\b/gi) ?? []).map((s) => s.toUpperCase())].filter(Boolean));
  const granica = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const relevantni = zapisi
    .filter((z) => z.sifre.some((s) => sifreUTekstu.has(s)) || [...sifreUTekstu].some((s) => z.tekst.includes(s)) || z.datum >= granica)
    .sort((a, c) => c.datum.localeCompare(a.datum))
    .slice(0, 25);
  return relevantni.map((z) => `- ${z.datum} · ${z.naslov}${z.sifre.length ? ` · ${z.sifre.join(', ')}` : ''}: ${jeOsjetljivo(`${z.naslov} ${z.tekst}`) ? '(osjetljiv sadržaj – ne prikazuje se)' : z.tekst.replace(/\s+/g, ' ').slice(0, 240)}`).join('\n');
}

export { odjeljenjaUTekstu } from './veze';

/**
 * Ko je učenik bilješke, redom:
 *  1) izabrao ga je psiholog, ili je stari učenik spomenut u tekstu → ostaje
 *  2) AI-jev izbor – samo ako je učenik spomenut u tekstu ILI je na listi mogućih učenika (tragovi)
 *  3) tačno jedan učenik spomenut imenom i prezimenom / šifrom
 *  4) tragovi jasno vode do jednog učenika (npr. samo ime + razred)
 *  5) ranije zaključen učenik koji i dalje odgovara tragovima
 * AI nikad ne smije dodijeliti učenika kojeg nema ni u tekstu ni među mogućim.
 */
export function izaberiUcenika(
  b: Pick<BrzaBiljeska, 'sifra' | 'tekst' | 'sroceno' | 'sifraRucno' | 'sifraZakljucena' | 'sifraRazlog'>,
  r: Pick<RezultatObrade, 'sifra' | 'sifraRazlog'>,
  rz: Razrjesenje,
  ucenici: Ucenik[],
  tekstAnonVeliko: string,
): { sifra: string; zakljucena: boolean; razlog: string } {
  const sifre = new Set(ucenici.map((u) => u.sifra));
  const kand = new Set(rz.kandidati.map((k) => k.sifra));
  const stari = ucenici.find((u) => u.sifra === b.sifra);
  if (b.sifra && (b.sifraRucno || (!!stari && spominjeUcenika(`${b.tekst}\n${b.sroceno ?? ''}`, stari)))) {
    return { sifra: b.sifra, zakljucena: false, razlog: '' };
  }
  const aiSpomenut = jeIspravnaSifra(r.sifra) && (new RegExp(`\\b${r.sifra}\\b`).test(tekstAnonVeliko) || rz.direktno.includes(r.sifra));
  if (sifre.has(r.sifra) && (aiSpomenut || kand.has(r.sifra))) {
    return aiSpomenut ? { sifra: r.sifra, zakljucena: false, razlog: '' } : { sifra: r.sifra, zakljucena: true, razlog: r.sifraRazlog || rz.razlog };
  }
  if (rz.direktno.length === 1) return { sifra: rz.direktno[0], zakljucena: false, razlog: '' };
  if (rz.siguran) return { sifra: rz.jedini, zakljucena: true, razlog: rz.razlog };
  if (b.sifra && b.sifraZakljucena && kand.has(b.sifra)) return { sifra: b.sifra, zakljucena: true, razlog: b.sifraRazlog ?? rz.razlog };
  return { sifra: b.sifra, zakljucena: !!b.sifraZakljucena, razlog: b.sifraRazlog ?? '' };
}

/** Ako je bilješka samo o jednom učeniku, „[učenik]“ / „nepoznati učenik“ u AI tekstu → njegova šifra. */
export function popuniUcenika(tekst: string, sifra: string, rz: Pick<Razrjesenje, 'direktno' | 'kandidati'>): string {
  if (!tekst || !sifra) return tekst;
  const drugi = new Set([...rz.direktno, ...rz.kandidati.map((k) => k.sifra)].filter((s) => s !== sifra));
  if (drugi.size) return tekst;
  return tekst
    .replace(/\[u[čc]eni(?:k|ca)[^\]]*\]/gi, sifra)
    .replace(/\b(nepoznat(?:i|a|og|oj|om|u)?|neimenovan(?:i|a|og|oj|om|u)?)\s+(u[čc]eni(?:k|ca|ka|ku|kom|ce|ci|com|cu))\b/gi, `$2 ${sifra}`);
}

/** Obradi jednu bilješku. Vraća true ako je obrađena. Baca AIGreska ako AI nije dostupan. */
export async function obradiBiljesku(id: string, opcije: { zadrziTekst?: boolean } = {}): Promise<boolean> {
  const b = await db.brzeBiljeske.get(id);
  if (!b) return false;
  const ucenici = await db.ucenici.toArray();
  const odjeljenja = [...new Set([...(await db.razredi.toArray()).map((r) => r.razred), ...ucenici.map((u) => u.razred)].filter(Boolean))].sort();
  // ko je spomenut i ko sve može biti učenik opisan posredno (razrednik, razred, samo ime…)
  const { rz, blok } = await kontekstVeza(b.tekst, { iskljuciKljuc: `biljeska:${b.id}` });
  // učenik kojeg je psiholog izabrao (ili ga je aplikacija povezala po imenu) – njegovo ime u tekstu ide AI-ju kao šifra
  const poznati = b.sifra && (b.sifraRucno || !b.sifraZakljucena) ? [b.sifra] : [];
  const poruka = await anonimizujSve(
    `PONUĐENE VRSTE: ${KATEGORIJE_BILJESKI.join(' | ')}\nPONUĐENA ODJELJENJA: ${odjeljenja.join(', ') || '(nema)'}\n\nRANIJI ZAPISI:\n${(await kontekst(b)) || '(nema)'}\n\n` +
    (blok ? `PODACI IZ APLIKACIJE:\n${blok}\n\n` : '') +
    `NOVA BILJEŠKA (${b.datum}${b.sifra ? `, označen učenik ${b.sifra}` : ''}${b.osobe?.length ? `, osobe: ${b.osobe.join(', ')}` : ''}):\n${b.tekst}`,
    { poznati },
  );
  const odgovor = await generisi({ sistem: OBRADA_SISTEM, poruke: [{ uloga: 'user', tekst: poruka }], napor: 'low', maxTokens: 1500 });
  const r = parsirajOdgovor(odgovor);
  if (!r) return false;
  const kategorija = KATEGORIJE_BILJESKI.includes(r.kategorija) ? r.kategorija : b.kategorija;
  const izbor = izaberiUcenika(b, r, rz, ucenici, (await anonimizujSve(b.tekst, { poznati })).toUpperCase());
  const sifra = izbor.sifra;
  const sroceno = popuniUcenika(r.sroceno, sifra, rz);
  const osobe = [...new Set([...(b.osobe ?? []), ...r.osobe])];
  // odjeljenje: ručno > tragovi iz teksta (6-3, „razrednica Ermina“, „šestog trećeg“) > odjeljenje učenika > AI > „razrednik X-Y“ iz osoba
  const izOsoba = osobe.map((o) => /razrednik\S*\s+(\S+)/i.exec(o)?.[1]).find((x) => x && odjeljenja.includes(x));
  const razred = b.razred || (rz.odjeljenja.length === 1 ? rz.odjeljenja[0] : '') || ucenici.find((u) => u.sifra === sifra)?.razred || (r.razred && odjeljenja.includes(r.razred) ? r.razred : '') || izOsoba || '';
  await db.brzeBiljeske.update(id, {
    sroceno: opcije.zadrziTekst && b.sroceno?.trim() ? b.sroceno : sroceno || b.sroceno, kategorija, sifra, razred, osobe,
    sifraZakljucena: izbor.zakljucena, sifraRazlog: izbor.razlog,
    aiVeza: r.veza, aiPrijedlog: r.prijedlog, aiObradjeno: new Date().toISOString(),
    obradjena: true, updatedAt: new Date().toISOString(),
  });
  return true;
}

/** Obradi sve neobrađene redom. Vraća broj obrađenih. */
export async function obradiSveNeobradjene(napredak?: (gotovo: number, ukupno: number) => void): Promise<number> {
  const lista = (await db.brzeBiljeske.toArray()).filter((b) => !b.obradjena);
  let n = 0;
  for (const [i, b] of lista.entries()) {
    if (await obradiBiljesku(b.id)) n++;
    napredak?.(i + 1, lista.length);
  }
  return n;
}

/** Ponovo razvrstaj SVE bilješke: ukloni učenika tamo gdje nije spomenut u tekstu, pa AI ponovo
 *  odredi učenika / odjeljenje / razrednika. Vraća broj obrađenih. */
export async function razvrstajSve(napredak?: (gotovo: number, ukupno: number) => void): Promise<number> {
  const ucenici = await db.ucenici.toArray();
  const lista = await db.brzeBiljeske.toArray();
  let n = 0;
  for (const [i, b] of lista.entries()) {
    const u = ucenici.find((x) => x.sifra === b.sifra);
    const ocisti = b.sifra && !b.sifraRucno && !b.sifraZakljucena && (!u || !spominjeUcenika(`${b.tekst}\n${b.sroceno ?? ''}`, u));
    await db.brzeBiljeske.update(b.id, { ...(ocisti ? { sifra: '' } : {}), razred: '' });
    if (await obradiBiljesku(b.id, { zadrziTekst: true })) n++;
    napredak?.(i + 1, lista.length);
  }
  return n;
}

export const autoObradaMoguca = imaKljuc;
