import { describe, expect, it } from 'vitest';
import { POCETNI_SIFRARNIK } from '../src/db/defaults';
import { MODULI, pripremaZaPrint, RADIONICE_PROGRAMA, schulte } from '../src/lib/programRadionica';

describe('Akademija vještina', () => {
  it('15 radionica, po pet u svakom modulu, redni brojevi 1–15', () => {
    expect(RADIONICE_PROGRAMA).toHaveLength(15);
    for (const m of MODULI) expect(RADIONICE_PROGRAMA.filter((r) => r.modul === m.kod)).toHaveLength(5);
    expect(RADIONICE_PROGRAMA.map((r) => r.broj)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(new Set(RADIONICE_PROGRAMA.map((r) => r.id)).size).toBe(15);
  });

  it('svaka radionica traje 45 minuta, ima pet etapa, radni list i oblast iz šifrarnika', () => {
    for (const r of RADIONICE_PROGRAMA) {
      expect(r.priprema.tok, r.id).toHaveLength(5);
      expect(r.priprema.tok.reduce((s, e) => s + e.minuta, 0), r.id).toBe(45);
      expect(r.priprema.ishodi.length, r.id).toBeGreaterThanOrEqual(3);
      expect(r.radniList.dijelovi.length, r.id).toBeGreaterThan(0);
      expect(POCETNI_SIFRARNIK.oblast, r.id).toContain(r.oblast);
    }
  });

  it('priprema za print sadrži izlaznu karticu i prilagodbu', () => {
    const p = pripremaZaPrint(RADIONICE_PROGRAMA[0]);
    expect(p.evaluacija).toMatch(/Izlazna kartica/);
    expect(p.napomena).toMatch(/Prilagodba uzrastu/);
  });

  it('Schulte tablica ima brojeve 1–25 i ista je za isto seme', () => {
    const a = schulte(7);
    expect([...a].sort((x, y) => x - y)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(schulte(7)).toEqual(a);
    expect(schulte(12)).not.toEqual(a);
  });
});
