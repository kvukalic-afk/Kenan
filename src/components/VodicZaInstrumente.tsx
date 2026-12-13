import { SKOLSKI_LISTOVI } from '../lib/skolskiListovi';

export function VodicZaInstrumente({ upit }: { upit: string }) {
  return <details className="kartica">
    <summary><strong>Šta odabrati za učenika, nastavnika ili razred?</strong></summary>
    <p><strong>Teškoće i snage učenika.</strong> SDQ ima verzije za roditelja i nastavnika za uzrast 4–17 godina te samoprocjenu od 11 godina. Razlike između odgovora iskoristi za razgovor o tome u kojim se situacijama teškoća javlja. Odaberi službenu verziju za uzrast i jezik. <a href={'#/instrumenti/sdq' + upit}>Otvori SDQ</a></p>
    <p><strong>Kako se dijete osjeća u svakodnevnom životu?</strong> KIDSCREEN-10 je kratka mjera kvaliteta života za uzrast 8–18 godina. Dostupni su učenički i roditeljski obrazac. <a href={'#/instrumenti/kidscreen10' + upit}>Otvori KIDSCREEN-10</a></p>
    <p><strong>Nastavnik primjećuje promjenu ponašanja.</strong> SRSS-IE je nastavnički skrining za procjenu potrebe za podrškom, uključujući učenike koji se povlače. Prije primjene provjeri jezik, podatke o valjanosti i školski postupak za daljnju podršku. <a href="https://www.ci3t.org/measures/screening/" target="_blank" rel="noreferrer">Materijali Ci3T</a></p>
    <p><strong>Kako učenici i osoblje doživljavaju školu?</strong> EDSCLS nudi upitnike o školskoj klimi. Učenički obrazac namijenjen je razredima 5–12 u američkom sistemu. Rezultate koristi zbirno, uz zaštitu malih grupa od prepoznavanja. <a href="https://nces.ed.gov/use-work/elementarysecondary/ed-school-climate-surveys-edscls" target="_blank" rel="noreferrer">Službeni vodič NCES</a></p>
    <p>Za razgovor bez bodovanja možeš odmah odštampati radni list. Sačuvaj samo podatke potrebne za dogovorenu podršku.</p>
    <div className="red-dugmadi">{SKOLSKI_LISTOVI.map((l) => <a className="dugme" key={l.id} href={'#/print/instrument/' + l.id + upit}>{l.naziv}</a>)}</div>
  </details>;
}
