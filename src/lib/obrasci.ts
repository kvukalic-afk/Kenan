// Obrasci koje psiholog popunjava, štampa i čuva u dokumentaciji.
// Napomena: zvanični obrasci za USK nisu javno objavljeni – ovi su izrađeni prema uobičajenoj
// praksi školskih psihologa u BiH i mogu se prilagoditi obrascima škole/Pedagoškog zavoda.

import type { VrstaTeksta } from './ai';

export type TipPolja = 'tekst' | 'dugi' | 'datum' | 'ucenik' | 'izbor';

export interface PoljeObrasca {
  kljuc: string;
  labela: string;
  tip: TipPolja;
  opcije?: string[];
  obavezno?: boolean;
  ai?: VrstaTeksta;
  pomoc?: string;
  zadano?: string;
}

export interface DefinicijaObrasca {
  vrsta: string;
  naslov: string; // naslov na dokumentu
  naziv: string; // naziv u listi
  opis: string;
  polja: PoljeObrasca[];
  /** uvodni tekst na dokumentu; {ucenik}, {razred}, {roditelj}… se zamjenjuju vrijednostima */
  uvod?: string;
  zavrsetak?: string;
  potpisi: string[];
  mp?: boolean; // mjesto pečata
  aiNacrt?: boolean; // AI može napisati nacrt iz evidencije učenika
  /** sva polja u jednoj tabeli, redom kao u definiciji (kao zvanični obrazac s numerisanim rubrikama) */
  redom?: boolean;
}

export const OBRASCI: DefinicijaObrasca[] = [
  {
    vrsta: 'sluzbena-biljeska', naslov: 'SLUŽBENA BILJEŠKA', naziv: 'Službena bilješka',
    opis: 'Zapis o događaju, informativnom razgovoru ili saznanju (npr. iz brze bilješke).',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'mjesto', labela: 'Mjesto i vrijeme', tip: 'tekst', pomoc: 'npr. hodnik škole, veliki odmor' },
      { kljuc: 'ucenik', labela: 'Učenik (ako se odnosi na učenika)', tip: 'ucenik' },
      { kljuc: 'prisutni', labela: 'Prisutni / izvor informacije', tip: 'tekst', pomoc: 'npr. razrednik 7-1, majka učenika' },
      { kljuc: 'povod', labela: 'Povod', tip: 'tekst' },
      { kljuc: 'sadrzaj', labela: 'Sadržaj bilješke', tip: 'dugi', obavezno: true, ai: 'biljeska' },
      { kljuc: 'mjere', labela: 'Preduzete mjere / naredni koraci', tip: 'dugi', ai: 'preporuke' },
    ],
    potpisi: ['Psiholog'],
  },
  {
    vrsta: 'saglasnost', naslov: 'SAGLASNOST RODITELJA / STARATELJA', naziv: 'Saglasnost roditelja',
    opis: 'Za individualni savjetodavni rad, psihološko testiranje ili upućivanje.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'roditelj', labela: 'Ime i prezime roditelja/staratelja', tip: 'tekst', pomoc: 'može ostati prazno – roditelj upisuje rukom' },
      { kljuc: 'svrha', labela: 'Saglasnost se daje za', tip: 'izbor', obavezno: true, opcije: [
        'individualni savjetodavni rad sa školskim psihologom',
        'psihološko testiranje i procjenu',
        'uključivanje u grupni/preventivni rad',
        'upućivanje stručnoj ustanovi i razmjenu potrebnih informacija',
      ] },
      { kljuc: 'napomena', labela: 'Napomena', tip: 'dugi' },
    ],
    uvod: 'Ja, {roditelj}, roditelj/staratelj učenika/ce {ucenik}, razred {razred}, saglasan/saglasna sam za: {svrha}.\n\nUpoznat/a sam da su svi podaci povjerljivi, da se koriste isključivo u svrhu pružanja stručne podrške djetetu, u skladu sa propisima o zaštiti ličnih podataka, te da ovu saglasnost mogu povući u bilo kojem trenutku.',
    potpisi: ['Roditelj/staratelj', 'Psiholog'],
  },
  {
    vrsta: 'poziv', naslov: 'POZIV RODITELJU / STARATELJU', naziv: 'Poziv roditelju',
    opis: 'Poziv na razgovor sa školskim psihologom.',
    polja: [
      { kljuc: 'datum', labela: 'Datum izdavanja', tip: 'datum', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'roditelj', labela: 'Roditelj/staratelj', tip: 'tekst' },
      { kljuc: 'termin', labela: 'Datum razgovora', tip: 'datum', obavezno: true },
      { kljuc: 'vrijeme', labela: 'Vrijeme', tip: 'tekst', pomoc: 'npr. 10:30' },
      { kljuc: 'mjesto', labela: 'Mjesto', tip: 'tekst', zadano: 'kabinet psihologa' },
      { kljuc: 'razlog', labela: 'Povod (opšte, bez detalja)', tip: 'dugi', zadano: 'razgovor o napredovanju i dobrobiti Vašeg djeteta' },
    ],
    uvod: 'Poštovani/a {roditelj},\n\npozivamo Vas na razgovor sa školskim psihologom u vezi sa učenikom/com {ucenik}, razred {razred}, dana {termin} u {vrijeme} sati ({mjesto}).\n\nPovod: {razlog}.\n\nUkoliko niste u mogućnosti doći u navedenom terminu, molimo Vas da kontaktirate školu radi dogovora o drugom terminu.',
    zavrsetak: 'S poštovanjem,',
    potpisi: ['Psiholog'], mp: true,
  },
  {
    vrsta: 'misljenje', naslov: 'MIŠLJENJE PSIHOLOGA', naziv: 'Mišljenje psihologa o učeniku',
    opis: 'Za stručni tim/IOOP, upis/prelazak, Centar za socijalni rad ili roditelje. AI može napisati nacrt iz evidencije.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'svrha', labela: 'Svrha mišljenja', tip: 'izbor', opcije: [
        'za stručni tim škole / izradu IOOP-a', 'za upis/prelazak u drugu školu', 'za Centar za socijalni rad', 'na zahtjev roditelja', 'za odjeljensko/nastavničko vijeće', 'ostalo',
      ] },
      { kljuc: 'naslovljeno', labela: 'Dostavlja se', tip: 'tekst' },
      { kljuc: 'osnov', labela: 'Osnov (izvori podataka)', tip: 'dugi', zadano: 'Mišljenje je dato na osnovu individualnih razgovora sa učenikom, opservacije, razgovora s razrednikom i roditeljima te uvida u pedagošku dokumentaciju.' },
      { kljuc: 'nalaz', labela: 'Zapažanja i nalaz', tip: 'dugi', obavezno: true, ai: 'biljeske' },
      { kljuc: 'misljenje', labela: 'Mišljenje i preporuke', tip: 'dugi', obavezno: true, ai: 'preporuke' },
    ],
    potpisi: ['Psiholog', 'Direktor'], mp: true, aiNacrt: true,
  },
  {
    vrsta: 'izvjestaj-roditelji', naslov: 'IZVJEŠTAJ ZA RODITELJE', naziv: 'Izvještaj za roditelje',
    opis: 'Jednostavnim jezikom, bez bodova i dijagnoza: šta je rađeno, šta je uočeno i kako roditelji mogu pomoći. Dugme ispod popuni nacrt iz testiranja učenika.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'roditelj', labela: 'Roditelj/staratelj', tip: 'tekst', pomoc: 'može ostati prazno' },
      { kljuc: 'povod', labela: 'Zašto je dijete bilo kod psihologa', tip: 'dugi', obavezno: true, pomoc: 'npr. na prijedlog učiteljice, zbog čestih bolova u stomaku' },
      { kljuc: 'radjeno', labela: 'Šta smo radili', tip: 'dugi' },
      { kljuc: 'vidjeli', labela: 'Šta smo uočili', tip: 'dugi', obavezno: true },
      { kljuc: 'jake', labela: 'Jake strane djeteta', tip: 'dugi' },
      { kljuc: 'preporuke', labela: 'Preporuke (pregledi, stručnjaci)', tip: 'dugi' },
      { kljuc: 'kuca', labela: 'Kako možete pomoći kod kuće', tip: 'dugi' },
      { kljuc: 'skola', labela: 'Šta radi škola', tip: 'dugi' },
      { kljuc: 'dalje', labela: 'Sljedeći korak', tip: 'dugi' },
    ],
    uvod: 'Poštovani roditelji, u ovom izvještaju ukratko i jednostavno pišem šta smo radili s vašim djetetom, šta smo uočili i kako mu zajedno možemo pomoći.',
    zavrsetak: 'Ovo je orijentaciona procjena školskog psihologa, a ne dijagnoza. Sve informacije su povjerljive i služe samo da djetetu bude lakše.',
    potpisi: ['Školski psiholog', 'Upoznat/a sam (roditelj/staratelj)'],
  },
  {
    vrsta: 'dopis', naslov: 'DOPIS', naziv: 'Dopis / uputnica ustanovi',
    opis: 'Centar za socijalni rad, Centar za mentalno zdravlje, dom zdravlja…',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'broj', labela: 'Broj (djelovodni)', tip: 'tekst' },
      { kljuc: 'ustanova', labela: 'Ustanova', tip: 'izbor', obavezno: true, opcije: [
        'Centar za socijalni rad', 'Centar za mentalno zdravlje', 'Dom zdravlja', 'Pedagoški zavod USK', 'Ministarstvo obrazovanja USK', 'Policijska uprava', 'Ostalo',
      ] },
      { kljuc: 'predmet', labela: 'Predmet', tip: 'tekst', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik (ako se odnosi)', tip: 'ucenik' },
      { kljuc: 'tekst', labela: 'Tekst dopisa', tip: 'dugi', obavezno: true, ai: 'opste' },
    ],
    potpisi: ['Psiholog', 'Direktor'], mp: true,
  },
  {
    vrsta: 'zapisnik', naslov: 'ZAPISNIK SA SASTANKA', naziv: 'Zapisnik sa sastanka',
    opis: 'Nastavničko ili odjeljensko vijeće, aktiv, roditeljski sastanak, sastanak stručne službe.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'vrstaSastanka', labela: 'Vrsta sastanka', tip: 'izbor', obavezno: true, opcije: ['Nastavničko vijeće', 'Odjeljensko vijeće', 'Stručni aktiv', 'Sastanak stručne službe', 'Roditeljski sastanak', 'Sastanak s direktorom', 'Sastanak s vanjskom ustanovom', 'Ostalo'] },
      { kljuc: 'mjesto', labela: 'Mjesto i vrijeme', tip: 'tekst', pomoc: 'npr. zbornica, 12:30–13:30' },
      { kljuc: 'prisutni', labela: 'Prisutni', tip: 'dugi', pomoc: 'Uloge: direktor, pedagog, psiholog, razrednici 6. razreda…' },
      { kljuc: 'dnevniRed', labela: 'Dnevni red', tip: 'dugi', obavezno: true },
      { kljuc: 'tok', labela: 'Tok sastanka', tip: 'dugi', ai: 'biljeske' },
      { kljuc: 'zakljucci', labela: 'Zaključci', tip: 'dugi', obavezno: true, ai: 'zakljucak' },
      { kljuc: 'zaduzenja', labela: 'Zaduženja i rokovi', tip: 'dugi' },
    ],
    potpisi: ['Zapisničar', 'Predsjedavajući'],
  },
  {
    vrsta: 'strucni-tim', naslov: 'ZAPISNIK SA SASTANKA STRUČNOG TIMA', naziv: 'Zapisnik stručnog tima',
    opis: 'Sastanak stručnog tima škole (IOOP, podrška učeniku, nasilje).',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'prisutni', labela: 'Prisutni', tip: 'dugi', pomoc: 'npr. direktor, pedagog, psiholog, razrednik 7-1, roditelj' },
      { kljuc: 'ucenik', labela: 'Učenik (ako se odnosi)', tip: 'ucenik' },
      { kljuc: 'dnevniRed', labela: 'Dnevni red', tip: 'dugi', obavezno: true },
      { kljuc: 'tok', labela: 'Tok sastanka', tip: 'dugi', ai: 'biljeske' },
      { kljuc: 'zakljucci', labela: 'Zaključci', tip: 'dugi', obavezno: true, ai: 'zakljucak' },
      { kljuc: 'zaduzenja', labela: 'Zaduženja i rokovi', tip: 'dugi' },
    ],
    potpisi: ['Zapisničar', 'Članovi tima'],
  },
  {
    vrsta: 'nasilje', naslov: 'EVIDENCIJA O POSTUPANJU U SLUČAJU NASILJA', naziv: 'Evidencija – slučaj nasilja',
    opis: 'Postupanje prema Protokolu o postupanju u slučaju nasilja (provjeri školski protokol).',
    polja: [
      { kljuc: 'datum', labela: 'Datum događaja', tip: 'datum', obavezno: true },
      { kljuc: 'mjesto', labela: 'Mjesto', tip: 'tekst' },
      { kljuc: 'ucenik', labela: 'Učenik (glavni akter/žrtva)', tip: 'ucenik' },
      { kljuc: 'ukljuceni', labela: 'Ostali uključeni (šifre)', tip: 'tekst' },
      { kljuc: 'oblik', labela: 'Oblik nasilja', tip: 'izbor', opcije: ['fizičko', 'verbalno', 'socijalno/relaciono', 'elektronsko/digitalno', 'seksualno', 'kombinovano', 'ostalo'] },
      { kljuc: 'nivo', labela: 'Nivo', tip: 'izbor', opcije: ['I nivo', 'II nivo', 'III nivo'] },
      { kljuc: 'opis', labela: 'Opis događaja', tip: 'dugi', obavezno: true, ai: 'biljeska' },
      { kljuc: 'mjere', labela: 'Preduzete mjere', tip: 'dugi', obavezno: true, ai: 'preporuke' },
      { kljuc: 'obavijesteni', labela: 'Obaviješteni', tip: 'tekst', pomoc: 'npr. roditelji, razrednik, direktor, CSR, policija' },
      { kljuc: 'pracenje', labela: 'Praćenje i evaluacija', tip: 'dugi' },
    ],
    potpisi: ['Psiholog', 'Direktor'],
  },
  {
    vrsta: 'zapisnik-postupanje', naslov: 'ZAPISNIK O POSTUPANJU', naziv: 'Zapisnik o postupanju (Obrazac 1 – nasilje)',
    opis: 'Obrazac 1 iz Protokola o postupanju u slučaju nasilja nad djecom: datum, uključene osobe, opis, koraci, ko je i kad izviješten, rješenje. Provjeri školski protokol.',
    polja: [
      { kljuc: 'datum', labela: '1. Datum', tip: 'datum', obavezno: true },
      { kljuc: 'ukljuceni', labela: '2. Zaposlenici i ostale uključene osobe', tip: 'dugi', obavezno: true, pomoc: 'Uloge (npr. dežurni nastavnik, razrednik, psiholog, direktor); učenici samo šiframa.' },
      { kljuc: 'ucenik', labela: '3. Dijete', tip: 'ucenik', obavezno: true },
      { kljuc: 'nivo', labela: 'Nivo nasilja', tip: 'izbor', opcije: ['I nivo', 'II nivo', 'III nivo'], pomoc: 'I – rješava razrednik/škola; II – uz psihologa/pedagoga i roditelje; III – uz vanjske institucije (CSR, policija, zdravstvo).' },
      { kljuc: 'oblik', labela: 'Oblik nasilja', tip: 'izbor', opcije: ['fizičko', 'verbalno', 'socijalno/relaciono', 'elektronsko/digitalno', 'seksualno', 'kombinovano', 'zanemarivanje', 'ostalo'] },
      { kljuc: 'opis', labela: '4. Kraći opis situacije', tip: 'dugi', obavezno: true, ai: 'biljeska', pomoc: 'Činjenice: šta se desilo, gdje, kada, ko je prijavio. Bez procjena i dijagnoza.' },
      { kljuc: 'koraci', labela: '5. Koraci postupanja', tip: 'dugi', obavezno: true, ai: 'preporuke', zadano:
        '1. Zaustavljeno nasilje i osigurana sigurnost djeteta.\n2. Obaviješten direktor/odgovorna osoba.\n3. Obavljen razgovor s djetetom (odvojeno od ostalih uključenih).\n4. Obaviješteni roditelji/staratelji.\n5. ' },
      { kljuc: 'izvijesten', labela: '6. Sat i ime osobe koja je izviještena telefonski', tip: 'tekst', pomoc: 'npr. 10:40 – majka (telefonom); 11:15 – CSR, dežurni radnik' },
      { kljuc: 'rjesenje', labela: '7. Rješenje situacije', tip: 'dugi', obavezno: true, ai: 'zakljucak' },
      { kljuc: 'pracenje', labela: 'Praćenje / preventivne mjere', tip: 'dugi' },
    ],
    potpisi: ['Zapisničar', 'Odgovorna osoba (direktor)'],
    mp: true,
    redom: true,
  },
  {
    vrsta: 'zapisnik-roditelj', naslov: 'ZAPISNIK O RAZGOVORU S RODITELJEM/STARATELJEM', naziv: 'Zapisnik o razgovoru s roditeljem',
    opis: 'Radni zadatak 8 (čl. 13.): savjetodavni razgovor s roditeljem – povod, tok, dogovor; roditelj potpisuje da je upoznat.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'mjesto', labela: 'Mjesto i vrijeme', tip: 'tekst', zadano: 'kabinet psihologa' },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'roditelj', labela: 'Roditelj/staratelj', tip: 'tekst', pomoc: 'Ime i prezime ili uloga (majka, otac, staratelj).' },
      { kljuc: 'prisutni', labela: 'Ostali prisutni', tip: 'tekst', pomoc: 'npr. razrednik, pedagog' },
      { kljuc: 'inicirao', labela: 'Razgovor inicirao', tip: 'izbor', opcije: ['psiholog', 'roditelj', 'razrednik', 'direktor/pedagog', 'drugo'] },
      { kljuc: 'povod', labela: 'Povod razgovora', tip: 'dugi', obavezno: true },
      { kljuc: 'tok', labela: 'Tok razgovora (bitno)', tip: 'dugi', obavezno: true, ai: 'biljeske' },
      { kljuc: 'dogovor', labela: 'Dogovor i preporuke', tip: 'dugi', obavezno: true, ai: 'preporuke' },
      { kljuc: 'sljedeci', labela: 'Sljedeći kontakt', tip: 'datum' },
    ],
    zavrsetak: 'Roditelj/staratelj je upoznat sa sadržajem zapisnika i dogovorenim koracima, što potvrđuje potpisom.',
    potpisi: ['Roditelj/staratelj', 'Psiholog'],
  },
  {
    vrsta: 'plan-podrske', naslov: 'PLAN INDIVIDUALNE PODRŠKE UČENIKU', naziv: 'Plan individualne podrške',
    opis: 'Ciljevi, aktivnosti, nosioci i evaluacija podrške učeniku.',
    polja: [
      { kljuc: 'datum', labela: 'Datum izrade', tip: 'datum', obavezno: true },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'period', labela: 'Period realizacije', tip: 'tekst', pomoc: 'npr. novembar 2026 – januar 2027' },
      { kljuc: 'teskoce', labela: 'Uočene teškoće i potrebe', tip: 'dugi', obavezno: true, ai: 'biljeske' },
      { kljuc: 'jake', labela: 'Jake strane učenika', tip: 'dugi' },
      { kljuc: 'ciljevi', labela: 'Ciljevi', tip: 'dugi', obavezno: true, ai: 'preporuke' },
      { kljuc: 'aktivnosti', labela: 'Aktivnosti i metode', tip: 'dugi', ai: 'preporuke' },
      { kljuc: 'nosioci', labela: 'Nosioci (ko radi šta)', tip: 'tekst' },
      { kljuc: 'evaluacija', labela: 'Način i rok evaluacije', tip: 'dugi' },
    ],
    potpisi: ['Psiholog', 'Razrednik', 'Roditelj/staratelj'],
  },
  {
    vrsta: 'dogovor-zastita', naslov: 'ZAPISNIK O SASTANKU I DOGOVORU O ZAŠTITI I PODRŠCI UČENIKU', naziv: 'Zapisnik o dogovoru o zaštiti učenika',
    opis: 'Kad je ugrožena sigurnost ili zdravlje učenika (npr. gutanje predmeta, samopovređivanje): upoznavanje roditelja i dogovoreni koraci. Nije izjava o odricanju odgovornosti.',
    polja: [
      { kljuc: 'datum', labela: 'Datum', tip: 'datum', obavezno: true },
      { kljuc: 'mjesto', labela: 'Mjesto i vrijeme', tip: 'tekst', zadano: 'kabinet psihologa' },
      { kljuc: 'ucenik', labela: 'Učenik', tip: 'ucenik', obavezno: true },
      { kljuc: 'prisutni', labela: 'Prisutni', tip: 'dugi', pomoc: 'Uloge: roditelj/staratelj, psiholog, direktor, razrednik…' },
      { kljuc: 'povod', labela: '1. Povod sastanka', tip: 'dugi', obavezno: true, pomoc: 'Opisno i bez dijagnoza, npr. zabrinutost škole da učenik stavlja u usta i guta nejestive predmete.' },
      { kljuc: 'informacije', labela: '2. Dostupne informacije (opaženo / ko je prenio)', tip: 'dugi', obavezno: true, ai: 'biljeske', pomoc: 'Samo potvrđeno ili s navedenim izvorom. Medicinske podatke ne pisati kao činjenicu ako škola nema nalaz.' },
      { kljuc: 'koraci', labela: '3. Dogovoreni koraci', tip: 'dugi', obavezno: true, zadano:
        '1. Roditelji će se javiti nadležnom ljekaru i, prema mogućnosti, dostaviti školi upute važne za boravak i sigurnost učenika u školi.\n'
        + '2. Škola će, u okviru svojih mogućnosti, organizovati nadzor primjeren procjeni rizika i uklanjati dostupne sitne predmete iz neposrednog okruženja učenika.\n'
        + '3. Ako se posumnja da je učenik progutao predmet ili se pojave bolovi ili drugi zabrinjavajući simptomi, škola će odmah kontaktirati hitnu pomoć (124) i roditelje te postupati po uputama zdravstvenih radnika.\n'
        + '4. Kontakti roditelja i hitnih službi provjereni su i dostupni ovlaštenim osobama.' },
      { kljuc: 'koordinator', labela: 'Koordinator u školi / zamjena', tip: 'tekst', pomoc: 'npr. razrednik; zamjena: psiholog' },
      { kljuc: 'dodatno', labela: 'Dodatni dogovori i rokovi', tip: 'dugi' },
      { kljuc: 'provjera', labela: 'Novi sastanak / provjera dogovora', tip: 'datum' },
    ],
    zavrsetak: 'Potpisom potvrđujemo da smo prisustvovali sastanku i da smo upoznati sa sadržajem zapisnika i dogovorenim koracima. Potpis ne predstavlja odricanje od prava niti oslobađanje bilo koje strane njenih obaveza.\n\nAko roditelj/staratelj odbije potpisati, zabilježiti da je upoznat sa sadržajem i da je potpis odbio: ____________________',
    potpisi: ['Roditelj/staratelj', 'Psiholog', 'Direktor / predstavnik škole', 'Razrednik'],
    mp: true,
  },
  {
    vrsta: 'spremnost', naslov: 'ZAPISNIK O ISPITIVANJU SPREMNOSTI DJETETA ZA POLAZAK U ŠKOLU', naziv: 'Spremnost za školu (upis)',
    opis: 'Ispitivanje djeteta pri upisu u prvi razred.',
    polja: [
      { kljuc: 'datum', labela: 'Datum ispitivanja', tip: 'datum', obavezno: true },
      { kljuc: 'dijete', labela: 'Ime i prezime djeteta', tip: 'tekst', obavezno: true },
      { kljuc: 'rodjen', labela: 'Datum rođenja', tip: 'tekst' },
      { kljuc: 'roditelj', labela: 'Roditelj/staratelj', tip: 'tekst' },
      { kljuc: 'instrumenti', labela: 'Primijenjeni postupci/instrumenti', tip: 'tekst' },
      { kljuc: 'kognitivno', labela: 'Kognitivni razvoj', tip: 'dugi' },
      { kljuc: 'socioemocionalno', labela: 'Socio-emocionalni razvoj', tip: 'dugi' },
      { kljuc: 'motorika', labela: 'Motorika i grafomotorika', tip: 'dugi' },
      { kljuc: 'govor', labela: 'Govor i komunikacija', tip: 'dugi' },
      { kljuc: 'misljenje', labela: 'Mišljenje', tip: 'izbor', obavezno: true, opcije: [
        'dijete je spremno za polazak u školu', 'dijete je spremno uz preporučenu podršku', 'preporučuje se dodatna procjena', 'preporučuje se odgoda upisa (uz saglasnost komisije)',
      ] },
      { kljuc: 'preporuke', labela: 'Preporuke roditeljima i učitelju', tip: 'dugi', ai: 'preporuke' },
    ],
    potpisi: ['Psiholog', 'Roditelj/staratelj'],
  },
];

export const definicija = (vrsta: string) => OBRASCI.find((o) => o.vrsta === vrsta);

/** Zamjena {kljuc} u uvodu vrijednostima; prazno → crta za ručni upis. */
export function popuniUvod(uvod: string, vr: Record<string, string>): string {
  return uvod.replace(/\{(\w+)\}/g, (_m, k: string) => (vr[k]?.trim() ? vr[k].trim() : '________________'));
}
