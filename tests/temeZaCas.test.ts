import { describe, expect, it } from 'vitest';
import { prikazCasa, teme } from '../src/prezentacije/teme';

describe('pripreme i prezentacije za čas', () => {
  it('svaka priprema ima jedinstven link, 45 minuta i sadržaj za svaki slajd', () => {
    expect(new Set(teme.map(t => t.id)).size).toBe(teme.length);
    for (const tema of teme) {
      expect(tema.etape.reduce((z, e) => z + e.minuta, 0)).toBe(45);
      expect(prikazCasa('#' + tema.id)).toEqual({ tema });
      tema.etape.forEach((e, i) => {
        expect(e.slajd.length).toBeGreaterThan(0);
        expect(e.uputa.trim()).not.toBe('');
        expect(prikazCasa('#' + tema.id + '/' + (i + 1))).toEqual({ tema, indeks: i });
      });
    }
  });
  it('ne prikazuje nepostojeći slajd niti pogrešnu temu', () => {
    const tema = teme[0];
    for (const broj of ['0', '99', 'abc', '-1']) expect(prikazCasa('#' + tema.id + '/' + broj)).toEqual({ tema });
    expect(prikazCasa('#nepoznata')).toEqual({});
  });
});
