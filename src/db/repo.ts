import { db } from './db';
import { pocetneStavke, pocetnePostavke } from './defaults';
import { normalizujRazred } from '../lib/sifra';
import type {
  Aktivnost, Kategorija, PlanStavka, Postavke, Radionica, Razgovor, Saradnja, StavkaSifrarnika, Tabela, Ucenik,
} from '../types';

export function uuid(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const sada = () => new Date().toISOString();

export async function inicijalizuj(): Promise<void> {
  await db.transaction('rw', db.postavke, db.sifrarnik, db.obrisano, async () => {
    if (!(await db.postavke.get('postavke'))) await db.postavke.put(pocetnePostavke());
    // dodaj početne stavke koje nedostaju (nova kategorija ili nova zadana stavka nakon ažuriranja appa);
    // stavke se ne brišu (samo sakrivaju), pa nedostajući ID znači novu stavku
    const postojeci = new Set(await db.sifrarnik.toCollection().primaryKeys());
    const obrisani = new Set((await db.obrisano.where('tabela').equals('sifrarnik').toArray()).map((o) => o.id));
    const nedostaju = pocetneStavke().filter((s) => !postojeci.has(s.id) && !obrisani.has(s.id));
    if (nedostaju.length) await db.sifrarnik.bulkPut(nedostaju);
  });
}

export async function ucitajPostavke(): Promise<Postavke> {
  return (await db.postavke.get('postavke')) ?? pocetnePostavke();
}

export async function sacuvajPostavke(izmjene: Partial<Postavke>, oznaciIzmjenu = true): Promise<void> {
  const p = await ucitajPostavke();
  await db.postavke.put({ ...p, ...izmjene, id: 'postavke', updatedAt: oznaciIzmjenu ? sada() : p.updatedAt });
}

// ---------- Učenici ----------

export async function ucenikPoSifri(sifra: string): Promise<Ucenik | undefined> {
  return db.ucenici.where('sifra').equals(sifra).first();
}

/** Vrati postojećeg učenika ili ga kreiraj (pri snimanju razgovora s novom šifrom). */
export async function osigurajUcenika(sifra: string, razred: string, ime = '', prezime = ''): Promise<Ucenik> {
  const postojeci = await ucenikPoSifri(sifra);
  if (postojeci) {
    if (!postojeci.razred && razred) {
      const azuriran = { ...postojeci, razred: normalizujRazred(razred), updatedAt: sada() };
      await db.ucenici.put(azuriran);
      return azuriran;
    }
    return postojeci;
  }
  const t = sada();
  const novi: Ucenik = {
    id: uuid(), sifra, ime: ime.trim(), prezime: prezime.trim(), razred: normalizujRazred(razred), status: 'Aktivan', uPracenju: false, napomena: '',
    createdAt: t, updatedAt: t,
  };
  await db.ucenici.add(novi);
  return novi;
}

export async function sacuvajUcenika(podaci: Omit<Ucenik, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Ucenik> {
  return db.transaction('rw', [db.ucenici, db.razgovori, db.saradnja, db.radionice, db.testiranja,
    db.brzeBiljeske, db.analize, db.obrasci, db.nacrti], async () => {
    const t = sada();
    const stari = podaci.id ? await db.ucenici.get(podaci.id) : undefined;
    const zapis: Ucenik = {
      ...podaci,
      razred: normalizujRazred(podaci.razred),
      id: stari?.id ?? uuid(),
      createdAt: stari?.createdAt ?? t,
      updatedAt: t,
    };
    if (stari && stari.sifra !== zapis.sifra) await promijeniSifruU(stari.sifra, zapis.sifra);
    await db.ucenici.put(zapis);
    return zapis;
  });
}

/** Promjena šifre se prenosi na sve zapise tog učenika. */
async function promijeniSifruU(stara: string, nova: string) {
  const t = sada();
  await db.razgovori.where('sifra').equals(stara).modify({ sifra: nova, updatedAt: t });
  await db.saradnja.where('sifra').equals(stara).modify({ sifra: nova, updatedAt: t });
  await db.radionice.where('ucenicizaPracenje').equals(stara).modify((r) => {
    r.ucenicizaPracenje = r.ucenicizaPracenje.map((s) => (s === stara ? nova : s));
    r.updatedAt = t;
  });
  await db.testiranja.where('sifra').equals(stara).modify({ sifra: nova, updatedAt: t });
  await db.brzeBiljeske.where('sifra').equals(stara).modify({ sifra: nova, updatedAt: t });
  await db.analize.where('sifra').equals(stara).modify({ sifra: nova, updatedAt: t });
  await db.obrasci.filter((o) => o.sifra === stara || o.polja.ucenik === stara).modify((o) => {
    if (o.sifra === stara) o.sifra = nova;
    if (o.polja.ucenik === stara) o.polja.ucenik = nova;
    o.updatedAt = t;
  });
  await db.nacrti.toCollection().modify((n) => {
    const lista = n.podaci.ucenicizaPracenje;
    const imaListu = Array.isArray(lista) && lista.includes(stara);
    if (n.podaci.sifra !== stara && !imaListu) return false;
    if (n.podaci.sifra === stara) n.podaci.sifra = nova;
    if (imaListu) n.podaci.ucenicizaPracenje = lista.map((s) => s === stara ? nova : s);
    n.updatedAt = t;
  });
  // sociometrija: izbori su zapisani po šiframa
  await db.testiranja.filter((z) => !!z.odsutni?.includes(stara) || (!!z.izbori && (stara in z.izbori || Object.values(z.izbori).some((l) => l.includes(stara))))).modify((z) => {
    const novi: Record<string, string[]> = {};
    for (const [k, l] of Object.entries(z.izbori ?? {})) novi[k === stara ? nova : k] = l.map((s) => (s === stara ? nova : s));
    z.izbori = novi;
    z.odsutni = (z.odsutni ?? []).map((s) => (s === stara ? nova : s));
    z.updatedAt = t;
  });
}

export async function postaviUPracenju(id: string, uPracenju: boolean) {
  await db.ucenici.update(id, { uPracenju, updatedAt: sada() });
}

// ---------- Zapisi ----------

type Novo<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

async function sacuvaj<T extends { id: string; createdAt: string; updatedAt: string }>(
  tabela: 'razgovori' | 'radionice' | 'saradnja' | 'aktivnosti',
  podaci: Novo<T>,
): Promise<T> {
  const t = sada();
  const tbl = db.table<T, string>(tabela);
  const stari = podaci.id ? await tbl.get(podaci.id) : undefined;
  const zapis = { ...podaci, id: stari?.id ?? podaci.id ?? uuid(), createdAt: stari?.createdAt ?? t, updatedAt: t } as T;
  await tbl.put(zapis);
  return zapis;
}

export async function sacuvajRazgovor(podaci: Novo<Razgovor>, noviUcenik?: { ime: string; prezime: string }): Promise<Razgovor> {
  return db.transaction('rw', db.razgovori, db.ucenici, async () => {
    await osigurajUcenika(podaci.sifra, podaci.razred, noviUcenik?.ime, noviUcenik?.prezime);
    return sacuvaj<Razgovor>('razgovori', { ...podaci, razred: normalizujRazred(podaci.razred) });
  });
}

export async function sacuvajRadionicu(podaci: Novo<Radionica>): Promise<Radionica> {
  return db.transaction('rw', db.radionice, db.ucenici, async () => {
    const razred = normalizujRazred(podaci.razred);
    const razredUcenika = /^\d{1,2}-\d{1,2}$/.test(razred) ? razred : '';
    for (const s of podaci.ucenicizaPracenje) await osigurajUcenika(s, razredUcenika);
    return sacuvaj<Radionica>('radionice', podaci);
  });
}

export async function sacuvajSaradnju(podaci: Novo<Saradnja>): Promise<Saradnja> {
  return db.transaction('rw', db.saradnja, db.ucenici, async () => {
    if (podaci.sifra) await osigurajUcenika(podaci.sifra, '');
    return sacuvaj<Saradnja>('saradnja', podaci);
  });
}

export async function sacuvajAktivnost(podaci: Novo<Aktivnost>): Promise<Aktivnost> {
  return sacuvaj<Aktivnost>('aktivnosti', { ...podaci, razred: normalizujRazred(podaci.razred) });
}

export async function sacuvajPlanStavku(podaci: Novo<PlanStavka>): Promise<PlanStavka> {
  const t = sada();
  const stari = podaci.id ? await db.plan.get(podaci.id) : undefined;
  const zapis: PlanStavka = { ...podaci, id: stari?.id ?? podaci.id ?? uuid(), createdAt: stari?.createdAt ?? t, updatedAt: t };
  await db.plan.put(zapis);
  return zapis;
}

/** Brisanje ostavlja "trag" (tombstone) da se brisanje prenese i kroz rezervnu kopiju. */
export async function obrisi(tabela: Tabela, id: string): Promise<void> {
  await db.transaction('rw', db.table(tabela), db.obrisano, async () => {
    await db.table(tabela).delete(id);
    await db.obrisano.put({ id, tabela, deletedAt: sada() });
  });
}

export async function obrisiUcenika(ucenik: Ucenik): Promise<void> {
  await db.transaction('rw', [db.ucenici, db.razgovori, db.saradnja, db.testiranja, db.obrisano], async () => {
    const t = sada();
    const razg = await db.razgovori.where('sifra').equals(ucenik.sifra).primaryKeys();
    await db.razgovori.bulkDelete(razg);
    const test = await db.testiranja.where('sifra').equals(ucenik.sifra).primaryKeys();
    await db.testiranja.bulkDelete(test);
    await db.saradnja.where('sifra').equals(ucenik.sifra).modify({ sifra: '', updatedAt: t });
    await db.ucenici.delete(ucenik.id);
    await db.obrisano.bulkPut([
      { id: ucenik.id, tabela: 'ucenici', deletedAt: t },
      ...razg.map((id) => ({ id, tabela: 'razgovori' as const, deletedAt: t })),
      ...test.map((id) => ({ id, tabela: 'testiranja' as const, deletedAt: t })),
    ]);
  });
}

// ---------- Razredi i razrednici ----------

export async function postaviRazrednika(razred: string, razrednik: string): Promise<void> {
  const r = normalizujRazred(razred);
  if (!r) return;
  const t = sada();
  const postojeci = await db.razredi.where('razred').equals(r).first();
  if (postojeci) {
    if (postojeci.razrednik !== razrednik.trim()) await db.razredi.put({ ...postojeci, razrednik: razrednik.trim(), updatedAt: t });
  } else if (razrednik.trim()) {
    await db.razredi.add({ id: uuid(), razred: r, razrednik: razrednik.trim(), createdAt: t, updatedAt: t });
  }
}

// ---------- Šifrarnik ----------

export async function dodajStavku(kategorija: Kategorija, naziv: string) {
  const t = sada();
  const max = await db.sifrarnik.where('kategorija').equals(kategorija).toArray();
  await db.sifrarnik.add({
    id: uuid(), kategorija, naziv: naziv.trim(), redoslijed: max.length ? Math.max(...max.map((s) => s.redoslijed)) + 1 : 0,
    sakriveno: false, createdAt: t, updatedAt: t,
  });
}

export async function izmijeniStavku(id: string, izmjene: Partial<StavkaSifrarnika>) {
  await db.sifrarnik.update(id, { ...izmjene, updatedAt: sada() });
}

// ---------- Sve ----------

export async function obrisiSvePodatke() {
  await db.delete();
  await db.open();
  await inicijalizuj();
}

/** Spoji duplikat učenika u pravog: svi zapisi prelaze na `u`, duplikat se uklanja (ništa se ne briše od zapisa). */
export async function spojiUcenike(iz: Ucenik, u: Ucenik): Promise<number> {
  if (iz.sifra === u.sifra) return 0;
  const t = sada();
  let n = 0;
  await db.transaction('rw', [db.ucenici, db.razgovori, db.saradnja, db.brzeBiljeske, db.analize, db.obrasci, db.testiranja, db.radionice, db.obrisano], async () => {
    for (const tab of [db.razgovori, db.saradnja, db.brzeBiljeske, db.analize, db.obrasci, db.testiranja] as const) {
      n += await (tab as typeof db.razgovori).where('sifra').equals(iz.sifra).modify({ sifra: u.sifra, updatedAt: t });
    }
    n += await db.radionice.filter((r) => (r.ucenicizaPracenje ?? []).includes(iz.sifra)).modify((r) => {
      r.ucenicizaPracenje = [...new Set(r.ucenicizaPracenje.map((s) => (s === iz.sifra ? u.sifra : s)))];
      r.updatedAt = t;
    });
    const dopuna: Partial<Ucenik> = { updatedAt: t };
    if (iz.sTeskocama && !u.sTeskocama) dopuna.sTeskocama = true;
    if (iz.teskoce && !(u.teskoce ?? '').includes(iz.teskoce)) dopuna.teskoce = [u.teskoce, iz.teskoce].filter(Boolean).join('; ');
    if (iz.teskoceZadatak && !u.teskoceZadatak) dopuna.teskoceZadatak = iz.teskoceZadatak;
    if (iz.napomena && !(u.napomena ?? '').includes(iz.napomena)) dopuna.napomena = [u.napomena, iz.napomena].filter(Boolean).join('\n');
    if (iz.uPracenju && !u.uPracenju) dopuna.uPracenju = true;
    await db.ucenici.update(u.id, dopuna);
    await db.ucenici.delete(iz.id);
    await db.obrisano.put({ id: iz.id, tabela: 'ucenici', deletedAt: t });
  });
  return n;
}

export { duplikatiUcenika } from '../lib/duplikati';

/** Ukloni (lažnog) učenika, a sve zapise zadrži – samo im se skida šifra. */
export async function ukloniUcenikaZadrziZapise(iz: Ucenik): Promise<number> {
  const t = sada();
  let n = 0;
  await db.transaction('rw', [db.ucenici, db.razgovori, db.saradnja, db.brzeBiljeske, db.analize, db.obrasci, db.testiranja, db.radionice, db.obrisano], async () => {
    for (const tab of [db.saradnja, db.brzeBiljeske, db.analize, db.obrasci] as const) {
      n += await (tab as typeof db.saradnja).where('sifra').equals(iz.sifra).modify({ sifra: '', updatedAt: t });
    }
    n += await db.radionice.filter((r) => (r.ucenicizaPracenje ?? []).includes(iz.sifra)).modify((r) => { r.ucenicizaPracenje = r.ucenicizaPracenje.filter((s) => s !== iz.sifra); r.updatedAt = t; });
    await db.ucenici.delete(iz.id);
    await db.obrisano.put({ id: iz.id, tabela: 'ucenici', deletedAt: t });
  });
  return n;
}
