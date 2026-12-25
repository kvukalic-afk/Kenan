import { useState } from 'react';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { sacuvajAktivnost } from '../db/repo';
import { danasIso } from '../lib/datum';

export interface Prezentacija {
  fajl: string; naslov: string; emoji: string; boja: string;
  uzrast: string; trajanje: string; vrsta: 'Čas odjeljenske zajednice' | 'Sjednica vijeća / aktiva';
  tema: string; ukratko: string; uce: string[]; benefiti: string[]; igre: string[];
}

export const PREZENTACIJE: Prezentacija[] = [
  {
    fajl: 'vulkan-u-meni', naslov: 'Vulkan u meni', emoji: '🌋', boja: '#c2410c', uzrast: '2–5. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Vulkan u meni – kako upravljati ljutnjom',
    ukratko: 'Ljutnja kao vulkan: kako je prepoznati u tijelu na vrijeme i ohladiti prije „erupcije“.',
    uce: ['Ljutnja je normalna – problem je šta uradimo s njom', 'Znakovi u tijelu (vrućina, stisnute šake) kao rano upozorenje', 'Tehnike hlađenja: disanje, brojanje, odlazak na mirno mjesto', 'Kako reći šta me ljuti bez udaranja i vikanja'],
    benefiti: ['Manje sukoba i tuča u razredu', 'Djeca dobijaju zajednički jezik („moj vulkan se puni“) koji i učitelj može koristiti', 'Rana vještina samoregulacije – temelj za učenje i odnose'],
    igre: ['Animirani vulkan', 'Prepoznaj znakove', 'Vježba disanja'],
  },
  {
    fajl: 'jedan-klik', naslov: 'Jedan klik', emoji: '📱', boja: '#7c3aed', uzrast: '6–8. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Jedan klik – online nasilje i dijeljenje sadržaja',
    ukratko: 'Šta se desi kad proslijedimo „smiješnu“ sliku – i zašto najviše moći imaju oni koji samo gledaju.',
    uce: ['Kako se sadržaj širi eksponencijalno i zašto se ne može „obrisati“', 'Psihologija iza klika: difuzija odgovornosti, pritisak grupe, dopamin', '4 uloge u nasilju – i kako posmatrač postaje branitelj', 'Plan u 4 koraka ako se desi njima: ne odgovaraj, sačuvaj dokaz, prijavi, reci nekome', 'Prijava nije cinkarenje; dijeljenje intimnih snimaka je krivično djelo'],
    benefiti: ['Prevencija cyber nasilja prije nego što se desi u razredu', 'Učenici dobijaju gotove rečenice za reagovanje („Ovo nije smiješno, brišite“)', 'Razred dogovara svoja „Pravila grupe“ – osjećaj vlasništva, ne naređenja', 'Djeca koja su bila meta čuju da nisu kriva i gdje da traže pomoć'],
    igre: ['Mit ili istina', 'Chat u telefonu', 'Animacija širenja poruke', 'Dileme A/B/C', 'Izazov 5 sekundi', 'Lanac koji puca'],
  },
  {
    fajl: 'pod-pritiskom', naslov: 'Pod pritiskom', emoji: '🌊', boja: '#0e7490', uzrast: '6–9. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Pod pritiskom – stres i trema',
    ukratko: 'Šta se desi u tijelu pod stresom i 5 alata za smirivanje koje djeca mogu koristiti već sutra.',
    uce: ['Zašto se pred test „ugasi glava“ (amigdala, adrenalin, „pilot se gasi“)', 'Malo stresa je gorivo, previše je kočnica – zona performanse', 'Kutija za disanje 4-4-4-4 i tehnika 5-4-3-2-1', 'Kako zamijeniti misli-zamke („sigurno ću pasti“) rečenicama trenera', 'Strategija na testu: 3 izdaha, preskoči, kreni od lakšeg'],
    benefiti: ['Manje treme i blokada na testovima i odgovaranju', 'Konkretni alati koji se uvježbaju na samom času, ne samo slušaju', 'Normalizuje stres – djeca vide da nisu sama (anketa uživo)', 'Prepoznavanje kad stres traje predugo i kome se obratiti'],
    igre: ['Stres-o-metar (anketa uživo)', 'Balon stresa', 'EKG srca koje se smiruje', 'Kutija za disanje', '10 sekundi tišine'],
  },
  {
    fajl: 'ko-je-uljez', naslov: 'Ko je uljez?', emoji: '🕵️', boja: '#0f5a4c', uzrast: '6–9. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Ko je uljez? – samopouzdan govor i istina o laganju',
    ukratko: 'Igra „Impostor“ obrađena psihološki: kako zvučati samouvjereno, zašto se laž teško prepoznaje i zašto ne optužujemo bez dokaza.',
    uce: ['Teorija uma: kako procjenjujemo šta drugi znaju i misle', 'Šta se dešava u tijelu kad nešto krijemo (alarm tijela = trema)', 'Mitovi o laganju: pogled u oči i crvenilo nisu dokaz; ljudi prepoznaju laž u oko 54 % slučajeva', '3 pravila samouvjerenog govora: mirno, polako, jasno', 'Optužba bez dokaza i glasine; laž u igri i laž u životu; „sindrom uljeza“ (8–9. razred)'],
    benefiti: ['Učenici igru već vole – visoka motivacija i učešće', 'Vježba samouvjerenog govora koja se odmah koristi pri odgovaranju pred tablom', 'Prevencija glasina i „lova na krivca“ u razredu', 'Rad u malim grupama: i stidljiva djeca dođu do riječi'],
    igre: ['Primjer runde na tabli', 'Tajmer i odbrojavanje 3, 2, 1', 'Glasanje: po čemu ste ga prepoznali', 'Istina ili mit', 'Znam ili samo mislim'],
  },
  {
    fajl: 'mozak-te-vara', naslov: 'Mozak te vara', emoji: '🌀', boja: '#24317e', uzrast: '8–9. razred', trajanje: '30–45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Mozak te vara – klasični psihološki pokusi',
    ukratko: 'Poznati pokusi iz psihologije koje razred isproba na sebi, i šta s njima može u učenju, svađi i grupi.',
    uce: ['Müller-Lyerova iluzija i Stroopov test: navika je brža od namjere', 'Lažno sjećanje: zašto dvoje ljudi pamti istu svađu različito', 'Aschov pokus: grupa nas povuče, ali dovoljan je jedan koji kaže drugačije', 'Efekat posmatrača: kako tražiti pomoć', 'Učenje: ispitivanje sebe daje više od ponovnog čitanja'],
    benefiti: ['Odgovara tihim razredima: glasa se rukom, niko nije prozvan', 'Konkretan savjet za učenje', 'Podstiče da kažu svoje mišljenje'],
    igre: ['Koja je linija duža?', 'Reci boju, ne riječ', 'Zapamti riječi', 'Svi kažu A', 'Glasanje na tabli'],
  },
  {
    fajl: 'mozak-u-nadogradnji', naslov: 'Mozak u nadogradnji', emoji: '🧠', boja: '#6d28d9', uzrast: '6–9. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Mozak u nadogradnji – kako učiti pametnije',
    ukratko: 'Kako učiti kraće, a zapamtiti više – metode koje nauka o učenju potvrđuje.',
    uce: ['Neuroplastičnost: svako ponavljanje „utabava stazu“ u mozgu', 'Kriva zaboravljanja i ponavljanje 1 – 3 – 7 dana', 'Aktivno prisjećanje, Feynman tehnika, Pomodoro 25 + 5', 'Zašto je višestruko čitanje varka i zašto telefon mora iz sobe', 'Mentalitet rasta: „još nisam naučio/la“ umjesto „nisam pametan/na“'],
    benefiti: ['Bolji rezultati uz manje vremena učenja', 'Djeca na samom času probaju metodu (igra pamćenja, Feynman u paru) i vide da radi', 'Više samopouzdanja kod učenika koji misle da „nisu za školu“', 'Svaki učenik izlazi s jednim konkretnim trikom za tu sedmicu'],
    igre: ['Igra pamćenja (20 s)', 'Staza između neurona', 'Kriva zaboravljanja', 'Kartice koje se okreću', 'Feynman tajmer 30 s'],
  },
  {
    fajl: 'moje-ne', naslov: 'Moje NE', emoji: '💥', boja: '#dc2626', uzrast: '6–9. razred', trajanje: '45 min', vrsta: 'Čas odjeljenske zajednice',
    tema: 'Moje NE – pritisak vršnjaka i granice',
    ukratko: 'Pritisak društva, granice i kako reći „ne“ – a da ostaneš svoj/a i ne izgubiš prijatelje.',
    uce: ['Zašto je teško reći ne: pripadanje, publika, konformizam, strah', 'Asch eksperiment: jedan glas koji kaže istinu mijenja ponašanje cijele grupe', '6 načina da kažeš NE (pokvarena ploča, promjena teme, šala, odlazak…)', 'Kako zvuči jasno „ne“: pogled, glas, držanje', 'Online pritisak i slike: ko te voli, ne ucjenjuje te'],
    benefiti: ['Prevencija pušenja/vejpanja, rizičnog ponašanja i online iskorištavanja', 'Učenici uvježbaju odbijanje naglas – lakše ga koriste u stvarnoj situaciji', 'Jačanje samopoštovanja i prava na vlastite granice', 'Poruka da je reći odraslom osobi hrabro, ne cinkarenje'],
    igre: ['Strip pritiska s pečatom „NE, HVALA“', 'Asch eksperiment kao strip', 'Kartice „6 načina“', 'Veliko NE dugme s konfetama'],
  },
  {
    fajl: 'dijete-iza-ponasanja', naslov: 'Dijete iza ponašanja', emoji: '🧑‍🏫', boja: '#b45309', uzrast: 'Nastavnici', trajanje: '30–45 min', vrsta: 'Sjednica vijeća / aktiva',
    tema: 'Dijete iza ponašanja – nastavničko vijeće',
    ukratko: 'Za nastavničko vijeće: kako „teško“ ponašanje čitati kao poruku i kada uputiti psihologu.',
    uce: ['Ponašanje kao komunikacija potrebe', 'Kako funkcioniše mozak djeteta pod stresom', 'Šta nastavnik može uraditi isti dan, odmah', 'Kada i kako uputiti učenika psihologu'],
    benefiti: ['Zajednički pristup cijelog kolektiva teškim situacijama', 'Manje eskalacija na času', 'Ranije i bolje upućivanje učenika na podršku'],
    igre: [],
  },
];

export function Prezentacije() {
  const toast = useToast();
  const [razredi, setRazredi] = useState<Record<string, string>>({});
  const [otvorena, setOtvorena] = useState<string | null>(null);

  const evidentiraj = async (p: Prezentacija) => {
    const razred = (razredi[p.fajl] ?? '').trim();
    if (p.vrsta === 'Čas odjeljenske zajednice' && !razred) { toast('Upiši razred (npr. 7-1)', 'greska'); return; }
    await sacuvajAktivnost({
      datum: danasIso(), vrsta: p.vrsta, razred, cas: '', umjestoKoga: '',
      predmet: p.vrsta === 'Čas odjeljenske zajednice' ? 'Čas odjeljenske zajednice' : '',
      tema: p.tema, zapazanja: `Održana interaktivna prezentacija „${p.naslov}“. Obrađeno: ${p.uce.join('; ')}.`, napomena: '', trajanjeMin: 45,
    });
    toast(`Evidentirano ✓ ${p.naslov}${razred ? ' · ' + razred : ''}`);
    setRazredi({ ...razredi, [p.fajl]: '' });
  };

  return (
    <>
      <Zaglavlje naslov="Prezentacije za čas" nazadNa="/radionice" />
      <main className="sadrzaj">
        <p className="blijedo">Interaktivne prezentacije s animacijama i igrama. Rade i bez interneta kad su jednom otvorene. Na projektoru: <strong>F</strong> = cijeli ekran, strelica → dalje, <strong>N</strong> = bilješke za tebe.</p>
        <div className="prez-mreza">
          {PREZENTACIJE.map((p) => {
            const otv = otvorena === p.fajl;
            return (
              <section key={p.fajl} className="kartica prez-kartica" style={{ borderTop: `6px solid ${p.boja}` }}>
                <div className="razdvoji" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ fontSize: 40, lineHeight: 1 }}>{p.emoji}</div>
                  <div className="rastegni">
                    <h2 style={{ margin: 0 }}>{p.naslov}</h2>
                    <div className="tagovi" style={{ marginTop: 6 }}>
                      <span className="chip mali">{p.uzrast}</span><span className="chip mali">{p.trajanje}</span>
                      {!!p.igre.length && <span className="chip mali">🎮 {p.igre.length} interaktivnih dijelova</span>}
                    </div>
                  </div>
                </div>
                <p style={{ margin: '10px 0' }}>{p.ukratko}</p>
                {otv && (
                  <>
                    <h3 className="malo" style={{ margin: '12px 0 4px' }}>📚 Šta djeca nauče</h3>
                    <ul className="malo" style={{ margin: 0, paddingLeft: 20 }}>{p.uce.map((x) => <li key={x}>{x}</li>)}</ul>
                    <h3 className="malo" style={{ margin: '12px 0 4px' }}>✅ Benefiti</h3>
                    <ul className="malo" style={{ margin: 0, paddingLeft: 20 }}>{p.benefiti.map((x) => <li key={x}>{x}</li>)}</ul>
                    {!!p.igre.length && <><h3 className="malo" style={{ margin: '12px 0 4px' }}>🎮 Interaktivno</h3><p className="malo" style={{ margin: 0 }}>{p.igre.join(' · ')}</p></>}
                  </>
                )}
                <button type="button" className="chip mali" style={{ marginTop: 8 }} onClick={() => setOtvorena(otv ? null : p.fajl)}>
                  {otv ? 'Sakrij detalje' : 'Šta uče i benefiti ▾'}
                </button>
                <div className="red-dugmadi" style={{ marginTop: 12, flexWrap: 'wrap' }}>
                  <a className="dugme primarno" href={`./prezentacije/${p.fajl}.html`} target="_blank" rel="noopener">▶ Pokreni</a>
                  <a className="dugme" href={`./prezentacije/${p.fajl}.html`} download={`${p.naslov}.html`}>⬇ Za USB</a>
                </div>
                <div className="red-dugmadi" style={{ marginTop: 8, alignItems: 'center' }}>
                  {p.vrsta === 'Čas odjeljenske zajednice' && (
                    <input aria-label="Razred" placeholder="Razred, npr. 7-1" value={razredi[p.fajl] ?? ''} style={{ maxWidth: 150 }}
                      onChange={(e) => setRazredi({ ...razredi, [p.fajl]: e.target.value })} />
                  )}
                  <button type="button" className="dugme" onClick={() => void evidentiraj(p)}>✓ Održano danas – evidentiraj</button>
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}
