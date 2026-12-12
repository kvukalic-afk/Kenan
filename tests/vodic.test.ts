import { expect, it } from 'vitest';
import { filtrirajInstrumente } from '../src/lib/instrumenti';
import { SKOLSKI_LISTOVI } from '../src/lib/skolskiListovi';

it('kombinuje pretragu, oblast i osobu koja popunjava', () => {
  expect(filtrirajInstrumente('sdq', 'nastavnik', 'Opšti skrining').map(i => i.id)).toEqual(['sdq']);
  expect(filtrirajInstrumente('KIDSCREEN', 'dijete', '')).toHaveLength(1);
  expect(filtrirajInstrumente('KIDSCREEN', 'nastavnik', '')).toHaveLength(0);
  expect(filtrirajInstrumente('sdq', 'nastavnik', 'Praćenje')).toHaveLength(0);
});
it('svaki razgovorni list ima vlastitu rutu i prostor za pet odgovora', () => {
  expect(new Set(SKOLSKI_LISTOVI.map(l => l.id)).size).toBe(2);
  for (const list of SKOLSKI_LISTOVI) expect(new Set(list.polja).size).toBe(5);
});
