import 'fake-indexeddb/auto';
import { it, expect } from 'vitest';
import { sacuvajUcenika } from '../src/db/repo';
import { db } from '../src/db/db';
it('promjena šifre čuva veze na bilješku, obrazac i nacrt te poništava sukob', async () => {
  const podaci = { sifra: 'U100', ime: '', prezime: '', razred: '7-1', status: 'Aktivan' as const, uPracenju: false, napomena: '' };
  const prvi = await sacuvajUcenika(podaci);
  await sacuvajUcenika({ ...podaci, sifra: 'U200' });
  await db.brzeBiljeske.add({ id: 'b', tekst: 'Primjer', sifra: prvi.sifra, datum: '', sroceno: '', obradjena: false, createdAt: '', updatedAt: '' });
  await db.nacrti.add({ kljuc: 'test', vrsta: 'razgovor', editId: '', podaci: { sifra: prvi.sifra }, updatedAt: '' });
  await db.obrasci.add({ id: 'o', sifra: prvi.sifra, vrsta: 'saglasnost', polja: { ucenik: prvi.sifra }, createdAt: '', updatedAt: '', datum: '' });
  await expect(sacuvajUcenika({ ...prvi, sifra: 'U200' })).rejects.toThrow();
  expect((await db.brzeBiljeske.get('b'))?.sifra).toBe('U100');
  await sacuvajUcenika({ ...prvi, sifra: 'U300' });
  expect((await db.brzeBiljeske.get('b'))?.sifra).toBe('U300');
  expect((await db.nacrti.get('test'))?.podaci.sifra).toBe('U300');
  expect((await db.obrasci.get('o'))?.polja.ucenik).toBe('U300');
});
