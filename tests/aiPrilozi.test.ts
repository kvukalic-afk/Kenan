import { expect, it } from 'vitest';
import { pripremiPriloge } from '../src/lib/aiPrilozi';
import type { MojDokument } from '../src/types';

const primjer: MojDokument = { id: 'd', naziv: 'Primjer.txt', tip: 'text/plain', zaAI: true, velicina: 0,
  podaci: new Blob(['Primjer uči.']), kategorija: 'Ostalo', createdAt: '', updatedAt: '' };
const zamijeni = async (t: string) => t.replaceAll('Primjer', 'U019');
it('zamjenjuje ime u nazivu i UTF-8 sadržaju samo izabranog priloga', async () => {
  expect(await pripremiPriloge([], zamijeni)).toEqual([]);
  const [d] = await pripremiPriloge([primjer], zamijeni);
  expect(d.naziv).toBe('U019.txt');
  expect(Buffer.from(d.base64, 'base64').toString()).toBe('U019 uči.');
});
it('odbija nedozvoljen fajl ili prevelik izbor prije slanja', async () => {
  await expect(pripremiPriloge([{ ...primjer, zaAI: false }], zamijeni)).rejects.toThrow();
  const veliki = new Blob([new Uint8Array(20 * 1024 * 1024)]);
  await expect(pripremiPriloge([primjer, { ...primjer, podaci: veliki }], zamijeni)).rejects.toThrow('20 MB');
});
