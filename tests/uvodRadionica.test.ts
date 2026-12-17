import { describe, expect, it } from 'vitest';
import { RADIONICE_PROGRAMA } from '../src/lib/programRadionica';
import { UVOD_RADIONICA } from '../src/lib/uvodRadionica';

describe('Uvodne prezentacije radionica', () => {
  it('svaka radionica ima uvod koji počinje naslovom i završava prelazom na radionicu', () => {
    for (const r of RADIONICE_PROGRAMA) {
      const s = UVOD_RADIONICA[r.id];
      expect(s, r.id).toBeTruthy();
      expect(s[0].tip).toBe('naslov');
      expect(s[s.length - 1].tip).toBe('prelaz');
      expect(s.some((x) => x.tip === 'kljucno')).toBe(true);
    }
  });
});
