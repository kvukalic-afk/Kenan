import { useState } from 'react';
import { db } from '../db/db';
import { Polje } from './Polja';
import { AIGreskaBlok, AIRazmislja, RucniAI, useAIPoziv } from './AIRad';
import { anonimizujSve } from '../lib/ai';
import { formatVrijednosti, type Instrument } from '../lib/instrumenti';
import { analizaProfila, percentilIz, standardniIzPercentila } from '../lib/zadaci';
import { prikaz } from '../lib/datum';
import { useToast } from './Toast';
import type { Testiranje } from '../types';

export const SISTEM_NALAZA = `Ti si iskusan školski psiholog u osnovnoj školi u BiH. Pišeš stručni psihološki nalaz (izvještaj) o primjeni jednog instrumenta, na bosanskom jeziku, ijekavicom.
Pravila:
- Koristi SAMO podatke koje dobiješ: rezultate skala, zapažanja i mišljenje psihologa. Ništa ne izmišljaj.
- Mišljenje psihologa je najvažniji izvor – uklopi ga i daj mu prednost; rezultat testa ga dopunjuje, ne poništava.
- Tumači oprezno („upućuje na“, „moguće je“). Instrument je orijentacioni/skrining, nije dijagnoza; ako nema normi za BiH, to kratko navedi.
- Ne koristi imena, samo šifru učenika.
- Kod upitnika ličnosti nijedna osobina nije „dobra“ ili „loša“ – opiši snage i izazove.
Struktura (naslovi tačno ovako, bez markdown zvjezdica):
1. Podaci o ispitivanju
2. Rezultati
3. Tumačenje
4. Mišljenje psihologa
5. Preporuke (za učenika, roditelje i nastavnike – kratko, konkretno)
Dužina: oko 1 stranica.`;

export function ulazNalaza(t: Testiranje, ins: Instrument, misljenje: string): string {
  const sk = t.rezultat.filter((r) => r.vrijednost !== null).map((r) => {
    const s = ins.skale.find((x) => x.id === r.id);
    const v = r.vrijednost as number;
    const dod = s?.percentil ? `, ekvivalentni standardni ≈ ${standardniIzPercentila(v)}` : s?.sd ? `, ${formatVrijednosti(percentilIz(v, s.sr, s.sd))}. percentil` : '';
    return `- ${r.naziv}: ${formatVrijednosti(v)}${s?.jedinica ? ` ${s.jedinica}` : ''}${dod}${r.opis ? ` (${r.opis})` : ''}`;
  }).join('\n');
  const profil = ins.profilIndeksa
    ? analizaProfila(ins.profilIndeksa.map((id) => ({ id, vrijednost: t.rezultat.find((r) => r.id === id)?.vrijednost ?? NaN })).filter((x) => !Number.isNaN(x.vrijednost)))
    : null;
  const nazivSkale = (id: string) => ins.skale.find((x) => x.id === id)?.naziv ?? id;
  return [
    `Instrument: ${ins.naziv} (${ins.kratko})`,
    `Učenik: ${t.sifra || '-'}, razred ${t.razred}; informant: ${t.informant}; datum: ${prikaz(t.datum)}`,
    `Skala odgovora / tumačenje instrumenta: ${ins.tumacenje.join(' ')}`,
    ins.prevod ? 'Napomena: radni prevod, bez normi za BiH.' : '',
    '', 'REZULTATI:', sk || '(nema)',
    profil ? `\nPROFIL INDEKSA: prosjek ${formatVrijednosti(profil.prosjek)}, raspon ${profil.raspon}.${profil.stavke.filter((x) => x.oznaka).map((x) => ` ${nazivSkale(x.id)}: ${x.razlika > 0 ? '+' : ''}${formatVrijednosti(x.razlika)} (relativna ${x.oznaka}).`).join('')}${profil.ukupniUpitan ? ' Raspon ≥ 23 – ukupni IQ slabo opisuje sposobnosti, opiši profil.' : ''}` : '',
    t.detalji ? `\nTOK ZADATKA: ${t.detalji}` : '',
    ins.nacin === 'zadatak' ? '\nVAŽNO: ovo je zadatak na računaru bez standardizovanih normi. Ne navodi IQ, percentile ni dijagnozu; opiši učinak, tok rada i preporuke, uz napomenu da je potrebna dalja procjena standardizovanim testom ako postoji sumnja na teškoće.' : '',
    ins.unosUputa ? '\nVAŽNO: rezultati su prepisani iz zapisnika standardizovanog testa; koristi opisne kategorije i percentile, ne izvodi dijagnozu samo iz brojeva.' : '',
    t.upozorenja.length ? `\nUPOZORENJA: ${t.upozorenja.join('; ')}` : '',
    t.napomena ? `\nZAPAŽANJA / RADNI PRIJEDLOG TUMAČENJA (provjeri u odnosu na mišljenje psihologa): ${t.napomena}` : '',
    `\nMIŠLJENJE PSIHOLOGA: ${misljenje.trim() || '(nije upisano – napiši tumačenje samo iz rezultata i jasno naznači da mišljenje psihologa treba dopuniti)'}`,
  ].filter(Boolean).join('\n');
}

export function IzvjestajTestiranja({ t, ins }: { t: Testiranje; ins: Instrument }) {
  const toast = useToast();
  const ai = useAIPoziv();
  const [misljenje, setMisljenje] = useState(t.misljenje ?? '');
  const [izvjestaj, setIzvjestaj] = useState(t.izvjestaj ?? '');
  const [rucno, setRucno] = useState(false);

  const poruka = async () => anonimizujSve(ulazNalaza(t, ins, misljenje));
  const napravi = async () => {
    const r = await ai.posalji({ sistem: SISTEM_NALAZA, poruke: [{ uloga: 'user', tekst: await poruka() }], napor: 'medium', maxTokens: 3000 });
    if (r) setIzvjestaj(r.trim());
  };
  const sacuvaj = async () => {
    await db.testiranja.update(t.id, { misljenje, izvjestaj, updatedAt: new Date().toISOString() });
    toast('Izvještaj sačuvan u karton ✓');
  };

  return (
    <section className="kartica">
      <h2>🧠 Izvještaj (AI + moje mišljenje)</h2>
      <Polje labela="Moje mišljenje / zapažanja" id="t-misljenje" pomoc="Šta ti kao psiholog misliš: ponašanje u razgovoru, šta znaš iz drugih izvora, šta se slaže ili ne slaže s rezultatom. AI ovo stavlja na prvo mjesto.">
        <textarea id="t-misljenje" rows={4} value={misljenje} onChange={(e) => setMisljenje(e.target.value)}
          placeholder="npr. U razgovoru djeluje povučeno, ali s vršnjacima je opušten. Ocjene dobre, ali se jako brine pred kontrolne. Zainteresovan za IT…" />
      </Polje>
      {ai.faza === 'salje' ? <AIRazmislja tekst="AI piše izvještaj…" /> :
        ai.faza === 'greska' ? <AIGreskaBlok greska={ai.greska} onNazad={() => ai.setFaza('unos')} onPonovo={() => void napravi()} /> : (
        <div className="red-dugmadi">
          {ai.automatski
            ? <button type="button" className="dugme primarno" onClick={() => void napravi()}>🧠 {izvjestaj ? 'Napravi ponovo' : 'Napravi izvještaj'}</button>
            : <button type="button" className="dugme" onClick={() => setRucno(!rucno)}>🧠 Napravi izvještaj (preko ChatGPT/Claude)</button>}
        </div>
      )}
      {!ai.automatski && rucno && (
        <RucniAI pripremi={async () => `${SISTEM_NALAZA}\n\n---\n\n${await poruka()}`} dugme="Koristi kao izvještaj" onOdgovor={(o) => { setIzvjestaj(o.trim()); setRucno(false); }} />
      )}
      {izvjestaj && (
        <>
          <Polje labela="Izvještaj (možeš ga urediti)" id="t-izvj">
            <textarea id="t-izvj" rows={16} value={izvjestaj} onChange={(e) => setIzvjestaj(e.target.value)} />
          </Polje>
          <p className="malo blijedo">Pregledaj i ispravi prije potpisivanja – odgovornost za nalaz je tvoja.</p>
        </>
      )}
      <div className="red-dugmadi" style={{ marginTop: 8 }}>
        <button type="button" className="dugme primarno" onClick={() => void sacuvaj()} disabled={!misljenje.trim() && !izvjestaj.trim()}>Sačuvaj izvještaj</button>
        {t.izvjestaj && <a className="dugme" href={`#/print/testiranje/${t.id}`}>🖨 Print s izvještajem</a>}
      </div>
    </section>
  );
}
