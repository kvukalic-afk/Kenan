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

it('slovo bez cifre ne pogađa sve šifre, a đ/dj/d se poklapaju', () => {
  const lista = [primjer, { sifra: 'U020', razred: '7-1', ime: 'Una', prezime: 'Testić' }, { sifra: 'U021', razred: '7-1', ime: 'Lana', prezime: 'Probić' }];
  expect(prijedloziUcenika(lista, 'u').map((u) => u.sifra)).toEqual(['U020']);
  expect(prijedloziUcenika(lista, 'dacic').map((u) => u.sifra)).toEqual(['U019']);
  expect(prijedloziUcenika(lista, 'U02').map((u) => u.sifra)).toEqual(['U020', 'U021']);
  expect(prijedloziUcenika(lista, '7/1').map((u) => u.sifra)).toEqual(['U021', 'U020']); // po prezimenu
});
