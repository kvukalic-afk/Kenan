import { describe, expect, it } from 'vitest';
import { podijeliDan, prepoznajDan } from '../src/lib/prepoznajDan';
import { parsirajTekst } from '../src/lib/unosIzTeksta';
import { POCETNI_SIFRARNIK } from '../src/db/defaults';

const sifrarnik = Object.entries(POCETNI_SIFRARNIK).flatMap(([kategorija, l]) => (l as string[]).map((naziv) => ({ kategorija, naziv, sakriveno: false })));
const k = { ucenici: [{ sifra: 'U056', ime: 'Test', prezime: 'Učenik', razred: '7-1' }], sifrarnik, danas: '2026-12-14' } as Parameters<typeof parsirajTekst>[1];
const razvrstaj = (t: string) => parsirajTekst(prepoznajDan(t), k);

describe('prepoznajDan (bez AI)', () => {
  it('čas odjeljenske zajednice s edukacijom je jedan unos s temom', () => {
    const r = razvrstaj('radio sam cas odjeljenske zajednice u 7-1, pricao ucenicima ,radio prezenaciju i edukaciju kako se uci odnosno kako nadograditi mozak itd');
    expect(r).toHaveLength(1);
    expect(r[0].tip).toBe('aktivnost');
    const p = r[0].podaci as { vrsta: string; tema: string; razred: string };
    expect(p.vrsta).toBe('Čas odjeljenske zajednice');
    expect(p.razred).toBe('7-1');
    expect(p.tema).toMatch(/Mozak u nadogradnji/);
    expect(r[0].greske).toEqual([]);
  });

  it('više aktivnosti u jednom tekstu', () => {
    const t = 'Prvi čas zamjena u 6-2, matematika umjesto razrednice. Poslije toga radionica u 8-1 o vršnjačkom nasilju. Zatim razgovor s majkom učenika zbog izostanaka, dogovorili smo sastanak za sedmicu. Na odmoru mi je razrednica rekla da U056 često plače. Na kraju sam pisao zapisnik.';
    const tipovi = razvrstaj(t).map((x) => `${x.tip}:${(x.podaci as { vrsta?: string }).vrsta ?? ''}`);
    expect(tipovi).toEqual(['aktivnost:Zamjena nastavnika', 'radionica:', 'saradnja:', 'biljeska:', 'aktivnost:Psihološka dokumentacija']);
    const rad = razvrstaj(t)[1].podaci as { oblast: string; razred: string };
    expect(rad.oblast).toBe('Prevencija nasilja');
    expect(rad.razred).toBe('8-1');
  });

  it('ne dijeli „3. čas“ kao kraj rečenice', () => {
    expect(podijeliDan('Imao sam zamjenu 3. čas u 7-2.')).toHaveLength(1);
  });

  it('razgovor s učenikom po šifri', () => {
    const r = razvrstaj('Razgovarao sam sa U056 jer je anksiozan pred testove.');
    expect(r[0].tip).toBe('razgovor');
    expect((r[0].podaci as { sifra: string; razlog: string }).sifra).toBe('U056');
    expect((r[0].podaci as { razlog: string }).razlog).toBe('Problemi u učenju');
  });
});
