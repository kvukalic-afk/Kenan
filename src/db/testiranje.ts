import { db } from './db';
import { obrisi, sacuvajAktivnost } from './repo';
import { izIso } from '../lib/datum';
import type { Testiranje } from '../types';

const VRSTA_TESTIRANJA = 'Psihološko testiranje / ispitivanje';

async function upisiUDnevnik(p: { aktivnostId?: string; datum: string; razred: string; tema: string; trajanje: string; ukljuceno: boolean }): Promise<string | undefined> {
  if (!izIso(p.datum)) throw new Error('Upiši ispravan datum.');
  if (p.ukljuceno && (!Number.isInteger(Number(p.trajanje)) || Number(p.trajanje) < 5 || Number(p.trajanje) > 240)) {
    throw new Error('Trajanje treba biti od 5 do 240 minuta.');
  }
  if (!p.ukljuceno) {
    if (p.aktivnostId && (await db.aktivnosti.get(p.aktivnostId))) await obrisi('aktivnosti', p.aktivnostId);
    return undefined;
  }
  const postojeca = p.aktivnostId ? await db.aktivnosti.get(p.aktivnostId) : undefined;
  const a = await sacuvajAktivnost({
    ...(postojeca ?? { cas: '', umjestoKoga: '', predmet: '', zapazanja: '', napomena: '', podrucje: null }),
    id: postojeca?.id,
    datum: p.datum,
    vrsta: VRSTA_TESTIRANJA,
    razred: p.razred,
    tema: p.tema,
    trajanjeMin: Number(p.trajanje) || null,
  });
  return a.id;
}

export function snimiTestiranje(zapis: Testiranje, dnevnik: Omit<Parameters<typeof upisiUDnevnik>[0], 'aktivnostId'>) {
  return db.transaction('rw', [db.testiranja, db.aktivnosti, db.obrisano], async () => {
    const stari = await db.testiranja.get(zapis.id);
    const aktivnostId = await upisiUDnevnik({ ...dnevnik, aktivnostId: stari?.aktivnostId });
    const novi = { ...stari, ...zapis, aktivnostId };
    await db.testiranja.put(novi);
    return novi;
  });
}
