interface EtapaCasa {
  naslov: string;
  minuta: number;
  slajd: string[];
  uputa: string;
}

export interface TemaCasa {
  id: string;
  naslov: string;
  grupa: string;
  ishod: string;
  pribor: string;
  provjera: string;
  etape: EtapaCasa[];
}

export const teme: TemaCasa[] = [
  {
    id: 'mjesto-u-igri', naslov: 'I za mene ima mjesta u igri', grupa: '1–3. razred',
    ishod: 'Učenik može pozvati druga u igru i ponuditi mu smislenu ulogu.',
    pribor: 'Lopta od papira i tri kartice s nacrtanim ulogama: igrač, dodavač i čuvar vremena.',
    provjera: 'Svaki par pokaže poziv i ponudi izbor. Zabilježi koliko je parova uradilo oboje.',
    etape: [
      { naslov: 'Ko još čeka na red?', minuta: 5, slajd: ['Lopta kruži između troje djece. Četvrto dijete stoji pored njih.', 'Šta vidiš? Šta bi ga mogao pitati?'], uputa: 'Odglumi prizor olovkama kao figurama. Prihvati više mogućnosti, uključujući i to da dijete želi samo posmatrati.' },
      { naslov: 'Poziv koji daje izbor', minuta: 8, slajd: ['„Želiš li igrati s nama ili gledati ovaj krug?“', 'Kako možemo odgovoriti ako dijete kaže „kasnije“?'], uputa: 'S lutkom ili papirnom loptom pokaži dva kratka razgovora. Neka razred predloži odgovor kojim je i kasniji povratak dobrodošao.' },
      { naslov: 'Promijeni pravilo igre', minuta: 15, slajd: ['U grupi osmislite igru jednom loptom. Svi koji žele igrati trebaju dobiti red.', 'Isprobajte pravilo. Može li se pridružiti i neko ko stigne poslije?'], uputa: 'Podijeli učenike u grupe po četiri. Ponudi sjedeću varijantu s dodavanjem po stolu. Nakon prvog kruga svaka grupa mijenja jedno pravilo i pokušava ponovo.' },
      { naslov: 'Probaj poziv svojim riječima', minuta: 12, slajd: ['U paru odglumite dolazak na igralište i poziv u igru.', 'Zamijenite uloge. Ovaj put gost bira drugu mogućnost.'], uputa: 'Obiđi parove. Pitaj ko je objasnio pravilo novom igraču i kako je saznao šta taj igrač želi. Dijete može pokazati karticu umjesto govora.' },
      { naslov: 'Šta ćeš reći na odmoru?', minuta: 5, slajd: ['Dovrši: „Ako želiš, možeš…“', 'Pokaži ili nacrtaj jednu ulogu koju možeš ponuditi.'], uputa: 'Prikupi rečenice usmeno ili kao crteže. Izaberite jedan poziv koji razred želi isprobati na sljedećem odmoru.' },
    ],
  },
  {
    id: 'podrska-na-odmoru', naslov: 'Kad svjedočim ismijavanju', grupa: '4–6. razred',
    ishod: 'Učenik može odabrati siguran korak podrške i reći odrasloj osobi šta je primijetio.',
    pribor: 'Papir i olovka za svaku grupu, tabla za tri prijedloga podrške.',
    provjera: 'Na izlaznom listiću učenik navodi jednu sigurnu radnju i osobu kojoj se može obratiti u školi.',
    etape: [
      { naslov: 'Na odmoru', minuta: 5, slajd: ['Grupa se smije načinu na koji jedno dijete čita. Dijete odlazi do vrata.', 'Šta je posmatrač mogao vidjeti i čuti?'], uputa: 'Pročitaj izmišljeni primjer bez oponašanja ismijavanja. Razgovarajte o likovima iz primjera. Učenik može preskočiti odgovor.' },
      { naslov: 'Tri načina da pomogneš', minuta: 8, slajd: ['Priđi djetetu kada je sigurno. Pozovi ga da bude s tobom.', 'Potraži odraslu osobu. Ako prijeti neposredna opasnost, odmah se udalji i pozovi pomoć.'], uputa: 'Na tabli izdvoji podršku djetetu, uključivanje u društvo i traženje pomoći. Pokaži gdje se na odmoru može naći dežurni nastavnik.' },
      { naslov: 'Izaberi siguran korak', minuta: 15, slajd: ['Grupa je još kod vrata. Nastavnica je u susjednom hodniku.', 'U trojkama dogovorite ko traži pomoć, šta govori i kako kasnije provjerava je li dijete dobro.'], uputa: 'Dodijeli uloge posmatrača, odrasle osobe i izvjestioca. U drugom krugu promijeni uslov: najbliži nastavnik je zauzet. Traži drugu dostupnu odraslu osobu.' },
      { naslov: 'Reci šta si primijetio', minuta: 12, slajd: ['„Kod vrata sam čuo… Vidio sam… Treba nam pomoć.“', 'Šta odrasla osoba treba znati da bi mogla odmah reagovati?'], uputa: 'Parovi vježbaju prijavu izmišljenog događaja. Podsjeti da se o stvarnom događaju razgovara nasamo. Ako dijete zatraži pomoć, dogovori siguran razgovor i postupi prema školskom protokolu.' },
      { naslov: 'Kome mogu prići?', minuta: 5, slajd: ['Zapiši ulogu jedne odrasle osobe u školi koju možeš potražiti.', 'Koji je tvoj prvi siguran korak iz današnje priče?'], uputa: 'Provjeri jesu li učenici naveli dostupnu osobu i sigurnu radnju. Listići mogu ostati bez imena.' },
    ],
  },
  {
    id: 'prije-provjere', naslov: 'Kad me uhvati trema prije provjere', grupa: '7–9. razred',
    ishod: 'Učenik sastavlja kratak plan za početak rada kada osjeti tremu.',
    pribor: 'Papir, olovka i zadatak za probu koji se ne ocjenjuje.',
    provjera: 'Učenik zapisuje prepoznatljiv znak treme i jednu izvodljivu radnju povezanu s tim znakom.',
    etape: [
      { naslov: 'Prva minuta provjere', minuta: 5, slajd: ['Učenica zna gradivo. Kad dobije list, pročita prvo pitanje tri puta.', 'Šta bi joj pomoglo da načini prvi korak?'], uputa: 'Prikupi prijedloge za izmišljenu učenicu. Najavi kratku probu bez ocjene i ponudi mogućnost posmatranja.' },
      { naslov: 'Od znaka do radnje', minuta: 8, slajd: ['Znak može biti napetost u ramenima ili misao „ništa ne znam“.', 'Mogu spustiti stopala na pod, pročitati uputu i podvući prvi poznati pojam.'], uputa: 'Pokaži postupak na primjeru „Navedi dvije sličnosti između knjige i filma“. Razgovarajte o tome koji dio postupka učenik može sam izabrati.' },
      { naslov: 'Isprobaj dvije strategije', minuta: 15, slajd: ['Napiši dvije sličnosti između autobusa i voza. Prvo podvuci ključne riječi.', 'Sada usporedi razgovor uživo i poruku. Ovaj put počni primjerom kojeg se odmah sjetiš.'], uputa: 'Daj par minuta za svaki pokušaj. U paru neka učenici uporede šta im je olakšalo početak. Dopusti usmeni odgovor ili skicu.' },
      { naslov: 'Moj plan za prvi zadatak', minuta: 12, slajd: ['„Ako primijetim ___, onda ću ___.“', 'Ako prvi korak ne pomogne, koji je moj sljedeći izbor?'], uputa: 'U paru provjerite je li radnja ostvariva u jednoj minuti i u skladu s pravilima provjere. Ponudi mogućnost traženja pojašnjenja upute ili prelaska na drugi zadatak.' },
      { naslov: 'Šta nosim sa sobom?', minuta: 5, slajd: ['Zapiši svoju rečenicu i sačuvaj je za sljedeću provjeru.', 'Poslije provjere pitaj se: „Šta mi je pomoglo da počnem?“'], uputa: 'Ponudi razgovor nasamo učenicima kojima trema često ometa rad. Kartica ostaje učeniku.' },
    ],
  },
  {
    id: 'povratna-informacija', naslov: 'Povratna informacija koja vodi do sljedećeg pokušaja', grupa: 'Nastavnici',
    ishod: 'Nastavnik oblikuje kratku povratnu informaciju s opažanjem i jednim narednim korakom.',
    pribor: 'Izmišljeni učenički odgovor, papir i olovka za rad u paru.',
    provjera: 'Par provjerava može li kolega iz napisane poruke samostalno prepraviti odgovor.',
    etape: [
      { naslov: 'Šta učenik može uraditi dalje?', minuta: 5, slajd: ['Zadatak glasi: „Objasni zašto je junak promijenio odluku.“ Učenik piše: „Zato što je bio dobar.“', 'Koji bi mu komentar pomogao pri doradi?'], uputa: 'Zatraži dvije kratke poruke za ovaj isti odgovor. Radite na izmišljenom primjeru bez prepričavanja prepoznatljivih slučajeva.' },
      { naslov: 'Tri dijela korisne poruke', minuta: 8, slajd: ['Imenuj šta već postoji: „Naveo si osobinu junaka.“', 'Poveži s ciljem i predloži radnju: „Trebamo razlog odluke. Dodaj jedan postupak iz priče koji ga pokazuje.“'], uputa: 'Podvuci opažanje, cilj i radnju različitim oznakama. Pitaj koji dio učenik može odmah primijeniti.' },
      { naslov: 'Od komentara do upute', minuta: 15, slajd: ['„Budi precizniji.“ „Više se potrudi.“ „Dobro.“', 'Izaberite komentar. Osmislite kratki izmišljeni odgovor iz svog predmeta i napišite naredni korak za učenika.'], uputa: 'U parovima jedan kolega pripremi primjer, drugi napiše povratnu informaciju. Promijenite uloge i izaberite drugi predmet ili uzrast.' },
      { naslov: 'Testiraj poruku', minuta: 12, slajd: ['Predaj kolegi samo primjer i poruku. Neka na osnovu njih doradi odgovor.', 'Šta je bilo dovoljno jasno? Gdje je trebao dodatno objašnjenje?'], uputa: 'Uporedite doradu s ciljem zadatka. Svaki par skraćuje komentar na najviše dvije rečenice i ostavlja samo jedan naredni korak.' },
      { naslov: 'Prenos u učionicu', minuta: 5, slajd: ['Izaberite jedan zadatak koji ćete dati ove sedmice.', 'Kada ćete učeniku dati vrijeme da iskoristi povratnu informaciju?'], uputa: 'Dogovorite provjeru na sljedećem stručnom aktivu: svaki kolega donosi anoniman primjer komentara i opis jedne promjene u radu.' },
    ],
  },
];

export function prikazCasa(hash: string) {
  const [id, broj, ...visak] = hash.replace(/^#/, '').split('/');
  const tema = teme.find((t) => t.id === id);
  if (!tema || visak.length) return {};
  const indeks = broj && /^[1-9]\d*$/.test(broj) ? Number(broj) - 1 : -1;
  return indeks >= 0 && indeks < tema.etape.length ? { tema, indeks } : { tema };
}
