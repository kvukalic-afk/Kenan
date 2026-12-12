import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { db } from '../src/db/db';
import { primijeniPlan } from '../src/db/kopija';
import { napraviPlan } from '../src/lib/backup';
import { snimakBaze } from '../src/lib/podaci';

it('traži novi pregled kada je nakon pregleda nastao svježiji lokalni zapis', async () => {
  const prije = await snimakBaze();
  const kopija = { ...prije, brzeBiljeske: [{ id: 'b', createdAt: '', updatedAt: '2026-11-01', datum: '2026-11-01', tekst: 'Ranije', sroceno: '', sifra: '', obradjena: false }] };
  const pregled = napraviPlan(prije, kopija);
  await db.brzeBiljeske.put({ ...kopija.brzeBiljeske[0], tekst: 'Novije', updatedAt: '2026-11-02' });
  expect((await primijeniPlan(pregled, kopija))?.broj.dodati).toBe(0);
  expect((await db.brzeBiljeske.get('b'))?.tekst).toBe('Novije');
});
