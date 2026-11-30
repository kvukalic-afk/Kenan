import { describe, expect, it } from 'vitest';
import { parsirajSpisak, uskladi } from '../src/lib/teskoce';
import type { Ucenik } from '../src/types';

const t = '2026-11-01T00:00:00.000Z';
const u = (sifra: string, ime: string, prezime: string, razred: string): Ucenik => ({ id: sifra, sifra, ime, prezime, razred, status: 'Aktivan', uPracenju: false, napomena: '', createdAt: t, updatedAt: t });

describe('spisak učenika s teškoćama', () => {
  it('čita redove s rimskim razredom, nalazom i zadatkom', () => {
    const r = parsirajSpisak('1. Ana Anić ; III ; CRIP 2024 ;\nPetar Perić | VI-2 | | ispuniti obrazac\n# komentar');
    expect(r).toEqual([
      { red: 1, imePrezime: 'Ana Anić', razred: '3', nalaz: 'CRIP 2024', zadatak: '' },
      { red: 2, imePrezime: 'Petar Perić', razred: '6-2', nalaz: '', zadatak: 'ispuniti obrazac' },
    ]);
  });
  it('prepoznaje postojećeg učenika (i obrnut redoslijed), novima daje sljedeću šifru', () => {
    const ucenici = [u('U010', 'Petar', 'Perić', '6-2'), u('U217', 'Ivo', 'Ivić', '9-1')];
    const p = uskladi(parsirajSpisak('Perić Petar ; VI ;\nAna Anić ; III ;\nMarko Marić ; I ;'), ucenici);
    expect(p[0].ucenik?.sifra).toBe('U010');
    expect(p[1]).toMatchObject({ novaSifra: 'U218', ime: 'Ana', prezime: 'Anić' });
    expect(p[2].novaSifra).toBe('U219');
  });
});
