import { describe, expect, it } from 'vitest';
import { detaljanIzvjestaj, detaljnoZaAI, NASLOVI_SEKCIJA, type UlazDetaljno } from '../src/lib/detaljanIzvjestaj';

const t = '2026-11-20T10:00:00.000Z';
const ulaz: UlazDetaljno = {
  ucenici: [{ id: 'u1', sifra: 'U010', ime: 'Amina', prezime: 'Kovač', razred: '6-1', status: 'Aktivan', uPracenju: true, napomena: '', createdAt: t, updatedAt: t }],
  razgovori: [{ id: 'r1', datum: '2026-11-24', sifra: 'U010', razred: '6-1', vrstaKontakta: 'Individualni razgovor s učenikom', inicirao: 'Razrednik', razlog: 'Emocionalne teškoće', biljeske: 'Amina Kovač plače na odmoru.', zakljucak: 'Potrebna podrška.', preporuke: '', sljedeciKorak: 'Razgovor s majkom', datumSljedecegKontakta: '2026-12-01', statusSlucaja: 'U praćenju', trajanjeMin: 40, createdAt: t, updatedAt: t }],
  radionice: [{ id: 'w1', datum: '2026-11-25', razred: '6-1', tema: 'Rječnik emocija', oblast: 'Socio-emocionalno učenje', ciljnaGrupa: 'Učenici', brojUcesnika: 22, trajanjeMin: 45, cilj: 'Imenovanje emocija', tokAktivnosti: '', zapazanja: 'Odjeljenje aktivno.', ucenicizaPracenje: [], evaluacija: 'Pozitivne izlazne kartice.', napomena: '', createdAt: t, updatedAt: t }],
  saradnja: [{ id: 's1', datum: '2026-11-26', sifra: 'U010', ustanovaOsoba: 'Roditelj/staratelj', opisOsobe: 'majka', nacin: 'Telefon', razlog: 'Informisanje', dogovorIshod: 'Dolazi u ponedjeljak.', trajanjeMin: 15, createdAt: t, updatedAt: t }],
  aktivnosti: [{ id: 'a1', datum: '2026-11-26', vrsta: 'Zamjena nastavnika', razred: '7-2', cas: '3', umjestoKoga: 'nastavnik matematike', predmet: 'Matematika', tema: '', zapazanja: '', napomena: '', trajanjeMin: 45, createdAt: t, updatedAt: t }],
  brzeBiljeske: [], testiranja: [], obrasci: [], plan: [],
};

describe('detaljan izvještaj o radu', () => {
  it('ima pet dijelova popunjenih iz evidencije', () => {
    const d = detaljanIzvjestaj(ulaz, '2026-11-22', '2026-11-28', { biljeske: false, imeZa: (s) => s });
    for (const [k] of NASLOVI_SEKCIJA) expect(d.sekcije[k].length, k).toBeGreaterThan(0);
    expect(d.sekcije.sta.join(' ')).toMatch(/1 razgovor s 1 učenikom/);
    expect(d.sekcije.sta.join(' ')).toMatch(/Rad s roditeljima: 1 kontakt/);
    expect(d.sekcije.korist.join(' ')).toMatch(/22 učenika/);
    expect(d.sekcije.plan.join(' ')).toMatch(/U010: Razgovor s majkom \(sljedeći kontakt 01\.12\.2026\)/);
    expect(d.minuta).toBe(40 + 45 + 15 + 45);
  });

  it('tekst za AI ne sadrži ime učenika', () => {
    const t2 = detaljnoZaAI({ ...ulaz }, '2026-11-22', '2026-11-28', true);
    expect(t2).not.toMatch(/Amina|Kovač/);
    expect(t2).toMatch(/U010/);
  });
});
