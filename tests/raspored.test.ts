import { describe, expect, it } from 'vitest';
import { ODJELJENJA, RASPORED, rasporedZa, trenutniCas, danUSedmici } from '../src/lib/raspored';

describe('raspored časova', () => {
  it('ima sva odjeljenja s 6 časova i 5 dana', () => {
    expect(ODJELJENJA.length).toBe(14);
    for (const o of ODJELJENJA) { expect(RASPORED.odjeljenja[o]).toHaveLength(6); for (const r of RASPORED.odjeljenja[o]) expect(r).toHaveLength(5); }
  });
  it('prepoznaje odjeljenje iz appa i trenutni čas', () => {
    expect(rasporedZa('6-2')).toBeDefined();
    expect(rasporedZa('3-1')).toBe(RASPORED.odjeljenja['3']);
    expect(trenutniCas(new Date(2026, 11, 1, 8, 10))).toEqual({ cas: 1, odmor: false });
    expect(trenutniCas(new Date(2026, 11, 1, 9, 40))).toEqual({ cas: 3, odmor: true });
    expect(trenutniCas(new Date(2026, 11, 1, 15, 0))).toBeNull();
    expect(danUSedmici(new Date(2026, 10, 30))).toBe(0);
  });
});
