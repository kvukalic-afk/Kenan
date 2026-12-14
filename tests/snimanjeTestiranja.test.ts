import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { db } from '../src/db/db';
import { snimiTestiranje } from '../src/db/testiranje';
import { instrument, provjeriOdgovore } from '../src/lib/instrumenti';
import type { Testiranje } from '../src/types';

it('zahtijeva sve osnovne odgovore ili valjane bodove svake podskale', () => {
  const gad = instrument('gad7')!;
  expect(provjeriOdgovore(gad, {})).toContain('7');
  expect(provjeriOdgovore(gad, { '1': 5 })).toContain('7');
  expect(provjeriOdgovore(gad, Object.fromEntries(Array.from({ length: 7 }, (_, i) => [i + 1, 0])))).toBe('');
  expect(provjeriOdgovore(instrument('sdq')!, { 's:emo': 0 })).toContain('4');
});
it('čuva jedan unos u dnevnik i vraća transakciju ako upis rezultata ne uspije', async () => {
  const zapis: Testiranje = { id: 'primjena', createdAt: '', updatedAt: '', instrument: 'gad7', sifra: 'U019', datum: '2026-11-20', razred: '6-2', informant: 'dijete', odgovori: {}, rezultat: [], upozorenja: [], napomena: '' };
  const podaci = { datum: zapis.datum, razred: zapis.razred, tema: 'Rad', trajanje: '20', ukljuceno: true };
  const sacuvan = await snimiTestiranje(zapis, podaci);
  expect((await snimiTestiranje(zapis, podaci)).aktivnostId).toBe(sacuvan.aktivnostId);
  const izazoviGresku = () => { throw new Error('Prekinuto'); };
  db.testiranja.hook('creating', izazoviGresku);
  try { await expect(snimiTestiranje({ ...zapis, id: 'drugi' }, podaci)).rejects.toThrow('Prekinuto'); }
  finally { db.testiranja.hook('creating').unsubscribe(izazoviGresku); }
  expect(await db.aktivnosti.count()).toBe(1);
  expect(await db.testiranja.count()).toBe(1);
});

it('čuva dostupni indeks iz zapisnika i provjerava granice skale', () => {
  const wisc = instrument('wisc5')!;
  expect(provjeriOdgovore(wisc, { 's:vci': 100 })).toBe('');
  expect(provjeriOdgovore(wisc, {})).not.toBe('');
  for (const v of [39, 161]) expect(provjeriOdgovore(wisc, { 's:vci': v })).not.toBe('');
});

it('prihvata rezultat zadatka s decimalnim vremenom ili bez izmjerenog vremena', () => {
  const stroop = instrument('stroop')!;
  expect(provjeriOdgovore(stroop, { 's:tac': 0 })).toBe('');
  expect(provjeriOdgovore(stroop, { 's:tac': 3, 's:rtn': 1.25 })).toBe('');
  expect(provjeriOdgovore(stroop, {})).not.toBe('');
  expect(provjeriOdgovore(stroop, { 's:tac': NaN })).not.toBe('');
});
