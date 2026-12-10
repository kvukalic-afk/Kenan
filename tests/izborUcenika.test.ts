import { expect, it } from 'vitest';
import { dodajSifru, prijedloziUcenika } from '../src/lib/izborUcenika';

const primjer = { sifra: 'U019', razred: '6-2', ime: 'Žićko', prezime: 'Đačić' };
it('nalazi izmišljeni primjer po dva prefiksa bez kvačica, razredu ili šifri', () => {
  for (const upit of ['djaci zic', 'VI/2', 'u019']) expect(prijedloziUcenika([primjer], upit)).toEqual([primjer]);
  expect(prijedloziUcenika([primjer], '', ['U019'])).toEqual([]);
});

it('dodaje šifru na kraj rečenice bez viška interpunkcije', () => {
  expect(dodajSifru('Razgovor sa', 'U019')).toBe('Razgovor sa U019');
  expect(dodajSifru('', 'U019')).toBe('U019');
});
