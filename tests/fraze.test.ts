import { describe, expect, it } from 'vitest';
import { nadjiFraze, ocistiFraze, sifreUTekstu, tokenPrijeKursora, umetni, ZADANE_FRAZE } from '../src/lib/fraze';

describe('brze fraze i @učenici', () => {
  it('prepoznaje token samo na početku riječi', () => {
    expect(tokenPrijeKursora('Razgovor sa @lan', 16)).toEqual({ vrsta: '@', upit: 'lan', od: 12 });
    expect(tokenPrijeKursora('/povj', 5)).toEqual({ vrsta: '/', upit: 'povj', od: 0 });
    expect(tokenPrijeKursora('učenik iz 7/2', 13)).toBeNull(); // razred, ne fraza
    expect(tokenPrijeKursora('mail ime@skola', 14)).toBeNull(); // e-mail
    expect(tokenPrijeKursora('sa @lana i', 10)).toBeNull(); // token završen razmakom
  });

  it('umeće šifru/tekst na mjesto tokena i pomjera kursor', () => {
    const t = 'Razgovor sa @lan iz 7-2';
    const tok = tokenPrijeKursora(t, 16)!;
    expect(umetni(t, tok, 16, 'U010')).toEqual({ tekst: 'Razgovor sa U010 iz 7-2', kursor: 16 });
    const t2 = 'Kraj. /zak';
    expect(umetni(t2, tokenPrijeKursora(t2, 10)!, 10, 'Zaključak: ')).toEqual({ tekst: 'Kraj. Zaključak: ', kursor: 17 });
  });

  it('nalazi fraze po nazivu pa po tekstu, uključujući datume', () => {
    expect(nadjiFraze(ZADANE_FRAZE, 'povj')[0].kljuc).toBe('povjerljivost');
    expect(nadjiFraze(ZADANE_FRAZE, 'za7')[0].tekst).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
    expect(nadjiFraze(ZADANE_FRAZE, 'mentalno').map((f) => f.kljuc)).toContain('uputa');
    expect(nadjiFraze(ZADANE_FRAZE, '').length).toBeGreaterThan(5);
  });

  it('čisti uređene fraze', () => {
    expect(ocistiFraze([{ kljuc: '/moja fraza', tekst: '  Tekst ' }, { kljuc: 'Moja-fraza', tekst: 'dupla' }, { kljuc: '', tekst: 'x' }, { kljuc: 'prazna', tekst: '  ' }]))
      .toEqual([{ kljuc: 'moja-fraza', tekst: 'Tekst ' }]);
  });

  it('pronalazi šifre učenika u tekstu', () => {
    const ima = (s: string) => ['U010', 'U011'].includes(s);
    expect(sifreUTekstu('U010 i u011, a 7-2 nije šifra, U999 ne postoji, U010 opet', ima)).toEqual(['U010', 'U011']);
  });
});
