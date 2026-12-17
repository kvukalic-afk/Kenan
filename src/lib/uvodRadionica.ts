// Uvodne prezentacije (5–8 min) koje se pokazuju PRIJE radionice iz programa „Akademija vještina“:
// djeca prvo razumiju o čemu se radi i zašto je to važno, pa tek onda rade zadatak.

export type SlajdUvoda =
  | { tip: 'naslov'; naslov: string; podnaslov?: string }
  | { tip: 'pitanje'; naslov: string; tekst?: string }
  | { tip: 'lista'; naslov: string; stavke: string[]; tekst?: string }
  | { tip: 'kartice'; naslov: string; stavke: { e: string; n: string; t: string }[] }
  | { tip: 'kljucno'; naslov: string; tekst: string }
  | { tip: 'prelaz'; naslov: string; stavke: string[] };

const prelaz = (...stavke: string[]): SlajdUvoda => ({ tip: 'prelaz', naslov: 'Danas na radionici', stavke });

export const UVOD_RADIONICA: Record<string, SlajdUvoda[]> = {
  a1: [
    { tip: 'naslov', naslov: 'Rječnik emocija', podnaslov: 'Šta osjećam i kako se to zove?' },
    { tip: 'pitanje', naslov: 'Koliko riječi za osjećanja znaš?', tekst: 'Za 30 sekundi u sebi nabroji što više. Ko ima više od 10?' },
    { tip: 'kartice', naslov: 'Šest osnovnih emocija', stavke: [
      { e: '😊', n: 'Radost', t: 'nešto lijepo se desilo' }, { e: '😢', n: 'Tuga', t: 'nešto smo izgubili' }, { e: '😠', n: 'Ljutnja', t: 'nešto nije fer' },
      { e: '😨', n: 'Strah', t: 'osjećamo opasnost' }, { e: '😲', n: 'Iznenađenje', t: 'nešto neočekivano' }, { e: '🤢', n: 'Gađenje', t: 'nešto nam je odbojno' },
    ] },
    { tip: 'lista', naslov: 'Emocije imaju „rođake“', tekst: 'Ljutnja nije uvijek ista:', stavke: ['iznerviran/a – malo', 'ljut/a – srednje', 'bijesan/bijesna – jako'] },
    { tip: 'lista', naslov: 'Emocije se vide i osjećaju u tijelu', stavke: ['Lice: obrve, usta, oči', 'Tijelo: ramena, šake, stomak', 'Srce brže kuca, obrazi se zacrvene…'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Sve emocije su u redu. Ponašanje biramo mi. Kad znam tačno ime za ono što osjećam, lakše se smirim i lakše mi drugi pomognu.' },
    prelaz('Pantomima emocija – pogađamo bez riječi', 'Kotač emocija – tražimo „rođake“', 'Mapa tijela – gdje osjećam ljutnju, strah i radost'),
  ],
  a2: [
    { tip: 'naslov', naslov: 'Termometar ljutnje', podnaslov: 'Kako da ljutnja ne upravlja mnome' },
    { tip: 'pitanje', naslov: 'Šta se desi u tijelu kad se jako naljutiš?', tekst: 'Pokaži rukom gdje to prvo osjetiš.' },
    { tip: 'lista', naslov: 'Ljutnja raste kao termometar', stavke: ['🟢 1–3: smiren/a, malo iznerviran/a', '🟡 4–6: ljut/a, teško mi je slušati', '🔴 7–10: bijesan/bijesna – „vulkan“'] },
    { tip: 'lista', naslov: 'Tijelo nas upozorava', stavke: ['vruće lice', 'stisnute šake i vilica', 'brzo disanje i lupanje srca', 'glasniji glas'] },
    { tip: 'kartice', naslov: 'Šta pomaže prije „erupcije“', stavke: [
      { e: '🌬️', n: 'Disanje', t: 'udah 4 – izdah 6' }, { e: '🔢', n: 'Brojanje', t: 'polako do 10' }, { e: '🚶', n: 'Odmak', t: 'udaljim se na minut' }, { e: '🗣️', n: 'Riječi', t: '„Ljut/a sam jer…“' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Ljutnja je normalna i govori nam da nešto nije u redu. Ali udaranje, vikanje i vrijeđanje nisu rješenje. Što ranije primijetim ljutnju, lakše je smirim.' },
    prelaz('Pravimo svoj termometar ljutnje', 'Tražimo znakove upozorenja u tijelu', 'Vježbamo tehnike smirivanja'),
  ],
  a3: [
    { tip: 'naslov', naslov: 'Stres i moja kutija alata', podnaslov: 'Kad je pritisak velik' },
    { tip: 'pitanje', naslov: 'Kad si zadnji put bio/la pod stresom?', tekst: 'Test, svađa, takmičenje… Samo pomisli, ne moraš reći.' },
    { tip: 'lista', naslov: 'Šta je stres?', stavke: ['Reakcija tijela na izazov ili prijetnju', 'Malo stresa nas pokreće i fokusira', 'Previše i predugo stresa – iscrpljuje'] },
    { tip: 'lista', naslov: 'Kako izgleda stres', stavke: ['Tijelo: glavobolja, stomak, umor', 'Misli: „Neću uspjeti“', 'Ponašanje: izbjegavanje, razdražljivost'] },
    { tip: 'kartice', naslov: 'Krug kontrole', stavke: [
      { e: '✅', n: 'Mogu kontrolisati', t: 'svoj trud, pripremu, reakciju' }, { e: '🚫', n: 'Ne mogu', t: 'tuđe mišljenje, vrijeme, prošlost' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Energiju trošim na ono što mogu promijeniti. Za ostalo koristim alate koji me smiruju – i tražim pomoć kad mi je previše.' },
    prelaz('Pravimo krug kontrole', 'Punimo svoju „kutiju alata“ protiv stresa', 'Probamo vježbu disanja'),
  ],
  a4: [
    { tip: 'naslov', naslov: 'Misli koje pomažu', podnaslov: 'Postani detektiv svojih misli' },
    { tip: 'pitanje', naslov: 'Dobiješ trojku. Šta pomisliš?', tekst: '„Glup/a sam“ ili „Sljedeći put ću se bolje spremiti“? Kako se osjećaš poslije svake?' },
    { tip: 'lista', naslov: 'Misao → osjećaj → ponašanje', stavke: ['Ista situacija, različite misli', 'Različite misli – različiti osjećaji', 'Osjećaji vode naše ponašanje'] },
    { tip: 'kartice', naslov: 'Misaone zamke', stavke: [
      { e: '⚫', n: 'Sve ili ništa', t: '„Ako nije 5, ništa ne valjam.“' }, { e: '🔮', n: 'Čitanje misli', t: '„Sigurno misle da sam čudan/a.“' },
      { e: '🌋', n: 'Katastrofa', t: '„Ako pogriješim, sve propada.“' }, { e: '🏷️', n: 'Etiketa', t: '„Ja sam gubitnik.“' },
    ] },
    { tip: 'lista', naslov: 'Pitanja detektiva', stavke: ['Je li ova misao sigurno tačna?', 'Šta bih rekao/la prijatelju?', 'Koja misao bi mi više pomogla?'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Ne vjerujemo svakoj misli. Misli možemo provjeriti i zamijeniti onima koje su tačnije i koje nam pomažu.' },
    prelaz('Tražimo misaone zamke u primjerima', 'Pretvaramo misli koje sapliću u misli koje pomažu'),
  ],
  a5: [
    { tip: 'naslov', naslov: 'Moje snage', podnaslov: 'Šta je dobro u meni?' },
    { tip: 'pitanje', naslov: 'Zašto je lakše reći šta ne znamo nego šta znamo?' },
    { tip: 'lista', naslov: 'Snaga nije samo ocjena', stavke: ['Osobine: hrabar/a, uporan/na, duhovit/a', 'Vještine: crtam, igram, slušam druge', 'Vrijednosti: pošten/a, pomažem'] },
    { tip: 'kartice', naslov: 'Moje drvo', stavke: [
      { e: '🌱', n: 'Korijen', t: 'ko me podržava' }, { e: '🪵', n: 'Stablo', t: 'moje osobine i snage' }, { e: '🌿', n: 'Grane', t: 'šta sam postigao/la' }, { e: '🍎', n: 'Plodovi', t: 'šta želim postići' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Svako ima snage. Kad ih poznajem, lakše prolazim kroz teške dane. Snage rastu kad ih koristimo.' },
    prelaz('Crtamo svoje drvo snaga', 'Otkrivamo snage drugih – i čujemo šta drugi vide u nama'),
  ],
  b1: [
    { tip: 'naslov', naslov: 'Aktivno slušanje', podnaslov: 'Čuti i razumjeti nije isto' },
    { tip: 'pitanje', naslov: 'Kako se osjećaš kad te neko ne sluša?', tekst: 'Gleda u mobitel, prekida te, mijenja temu…' },
    { tip: 'kartice', naslov: 'Dobar slušalac', stavke: [
      { e: '👀', n: 'Gleda', t: 'okrenut je prema meni' }, { e: '🤐', n: 'Ne prekida', t: 'pusti da završim' }, { e: '🔁', n: 'Ponovi', t: '„Ako sam dobro razumio…“' }, { e: '❓', n: 'Pita', t: '„Kako si se osjećao?“' },
    ] },
    { tip: 'lista', naslov: 'Šta smeta slušanju', stavke: ['mobitel u ruci', 'odmah dajem savjet', 'pričam o sebi', 'smijem se ili osuđujem'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Kad nekoga zaista slušam, poručujem mu: „Važan/važna si mi.“ Slušanje je vještina – vježbom postaje sve bolja.' },
    prelaz('Igra u trojkama: govornik, slušalac i posmatrač', 'Posmatrač bilježi šta je slušalac dobro uradio'),
  ],
  b2: [
    { tip: 'naslov', naslov: 'U tuđim cipelama', podnaslov: 'Šta je empatija?' },
    { tip: 'pitanje', naslov: 'Novi učenik sjedi sam na odmoru. Šta misli? Šta osjeća?' },
    { tip: 'lista', naslov: 'Empatija znači…', stavke: ['zamisliti kako je drugome', 'razumjeti njegova osjećanja', 'ne znači da se uvijek slažem s njim'] },
    { tip: 'kartice', naslov: 'Mapa empatije', stavke: [
      { e: '💭', n: 'Misli', t: 'šta mu prolazi kroz glavu?' }, { e: '❤️', n: 'Osjeća', t: 'kako mu je?' }, { e: '💬', n: 'Govori', t: 'šta kaže?' }, { e: '🚶', n: 'Radi', t: 'kako se ponaša?' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Kad pokušam stati u tuđe cipele, manje osuđujem, a više pomažem. Empatija je prvi korak protiv nasilja.' },
    prelaz('Priče iz različitih uglova', 'Popunjavamo mapu empatije'),
  ],
  b3: [
    { tip: 'naslov', naslov: 'Ja-poruke i asertivnost', podnaslov: 'Miš, zmaj ili sova?' },
    { tip: 'pitanje', naslov: 'Drug ti uzme olovku bez pitanja. Šta uradiš?' },
    { tip: 'kartice', naslov: 'Tri načina reagovanja', stavke: [
      { e: '🐭', n: 'Miš', t: 'šuti, trpi, ne kaže šta želi' }, { e: '🐉', n: 'Zmaj', t: 'viče, vrijeđa, napada' }, { e: '🦉', n: 'Sova', t: 'smireno i jasno kaže šta želi' },
    ] },
    { tip: 'lista', naslov: 'Ja-poruka u 3 koraka', stavke: ['Osjećam se… (ljuto, tužno)', 'kad… (opišem šta se desilo)', 'Želim/molim… (šta mi treba)'] },
    { tip: 'pitanje', naslov: 'Probaj kao sova', tekst: '„Ljut/a sam kad mi uzmeš olovku bez pitanja. Molim te da me prvo pitaš.“' },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Asertivno znači: poštujem sebe I poštujem drugog. Mogu reći NE bez vikanja i bez straha.' },
    prelaz('Prepoznajemo miša, zmaja i sovu', 'Pišemo i glumimo ja-poruke'),
  ],
  b4: [
    { tip: 'naslov', naslov: 'Rješavanje sukoba', podnaslov: 'Priča o jednoj narandži' },
    { tip: 'pitanje', naslov: 'Dvoje se svađa oko jedne narandže. Kako je podijeliti?', tekst: 'Pola-pola? A šta ako jednom treba sok, a drugom kora za kolač?' },
    { tip: 'lista', naslov: 'Sukob nije uvijek loš', stavke: ['Sukobi su normalni dio života', 'Problem je kako ih rješavamo', 'Dobro riješen sukob – bolji odnos'] },
    { tip: 'lista', naslov: '6 koraka', stavke: ['1. Smirimo se', '2. Svako kaže šta se desilo', '3. Svako kaže šta mu treba', '4. Smislimo više rješenja', '5. Izaberemo ono koje je dobro za oboje', '6. Probamo i provjerimo'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Cilj nije pobijediti drugoga, nego zajedno pobijediti problem.' },
    prelaz('Igra s narandžom', 'Vježbamo 6 koraka na primjerima iz škole'),
  ],
  b5: [
    { tip: 'naslov', naslov: 'Poštovanje na mreži', podnaslov: 'I iza ekrana je čovjek' },
    { tip: 'pitanje', naslov: 'Da li bi to rekao/la u lice?', tekst: 'Zašto ljudi na mreži napišu ono što nikad ne bi rekli uživo?' },
    { tip: 'lista', naslov: 'Internet pamti', stavke: ['Snimak ekrana traje zauvijek', 'Jedna objava stigne do hiljade ljudi', 'Tuđa slika bez dozvole – povreda'] },
    { tip: 'kartice', naslov: 'Semafor objava', stavke: [
      { e: '🔴', n: 'Nikad', t: 'povređuje ili ponižava' }, { e: '🟡', n: 'Pitaj', t: 'tuđa slika, lični podaci' }, { e: '🟢', n: 'U redu', t: 'poštuje sve' },
    ] },
    { tip: 'lista', naslov: 'Ako vidiš nasilje na mreži', stavke: ['Snimi dokaz', 'Blokiraj', 'Prijavi', 'Reci odraslom kome vjeruješ', 'Podrži onoga koga ismijavaju'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Na mreži važe ista pravila kao uživo: poštujem druge. Ko proslijedi ponižavajući sadržaj – i on učestvuje.' },
    prelaz('Razvrstavamo objave po semaforu', 'Pišemo svoja pravila na mreži'),
  ],
  c1: [
    { tip: 'naslov', naslov: 'Trening pažnje', podnaslov: 'Pažnja je kao mišić' },
    { tip: 'pitanje', naslov: 'Koliko dugo možeš raditi nešto bez gledanja u mobitel?' },
    { tip: 'lista', naslov: 'Šta je pažnja?', stavke: ['Usmjeravanje uma na jednu stvar', 'Ignorisanje onoga što nas ometa', 'Može se trenirati – kao mišić'] },
    { tip: 'kartice', naslov: 'Kradljivci pažnje', stavke: [
      { e: '📱', n: 'Mobitel', t: 'obavještenja i igrice' }, { e: '🔊', n: 'Buka', t: 'TV, razgovor' }, { e: '😴', n: 'Umor', t: 'malo sna' }, { e: '😟', n: 'Brige', t: 'misli lutaju' },
    ] },
    { tip: 'lista', naslov: 'Mozak ne radi dvije stvari odjednom', stavke: ['„Multitasking“ je brzo preskakanje', 'Svako preskakanje troši energiju', 'Jedan zadatak = brže i tačnije'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Pažnju jačamo vježbom: jedan zadatak, bez mobitela, kratke pauze. Svaki dan malo bolje.' },
    prelaz('Igre pažnje i koncentracije', 'Tražimo svoje kradljivce pažnje'),
  ],
  c2: [
    { tip: 'naslov', naslov: 'Kako mozak pamti', podnaslov: 'Tajne dobrog pamćenja' },
    { tip: 'pitanje', naslov: 'Zašto pjesmu zapamtiš za dan, a lekciju zaboraviš za sat?' },
    { tip: 'lista', naslov: 'Put informacije', stavke: ['1. Primijetim (pažnja)', '2. Kratko držim u glavi (radna memorija)', '3. Pospremim u dugoročnu memoriju'] },
    { tip: 'lista', naslov: 'Kriva zaboravljanja', stavke: ['Bez ponavljanja – za jedan dan zaboravimo više od pola', 'Ponavljanje nakon 1 dana, 3 dana, sedmice – ostaje'] },
    { tip: 'kartice', naslov: 'Trikovi pamćenja', stavke: [
      { e: '🖼️', n: 'Slika', t: 'zamisli to' }, { e: '🔗', n: 'Veza', t: 'poveži s poznatim' }, { e: '📦', n: 'Grupe', t: 'podijeli u dijelove' }, { e: '🗣️', n: 'Ispričaj', t: 'objasni nekome' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Mozak pamti ono što ponavljamo, razumijemo i povežemo. Spavanje je dio učenja – tada mozak sprema naučeno.' },
    prelaz('Igre pamćenja', 'Isprobavamo trikove i poredimo rezultate'),
  ],
  c3: [
    { tip: 'naslov', naslov: 'Pametno učenje', podnaslov: 'Ne duže – nego pametnije' },
    { tip: 'pitanje', naslov: 'Kako ti učiš?', tekst: 'Čitaš više puta? Podvlačiš? Prepisuješ?' },
    { tip: 'kartice', naslov: 'Šta stvarno radi', stavke: [
      { e: '🧠', n: 'Prisjećanje', t: 'zatvori knjigu i reci šta znaš' }, { e: '📅', n: 'Razmak', t: 'malo svaki dan' }, { e: '❓', n: 'Pitanja', t: 'sam/a sebi pravi test' }, { e: '👩‍🏫', n: 'Objasni', t: 'kao da si nastavnik' },
    ] },
    { tip: 'lista', naslov: 'Šta manje pomaže', stavke: ['samo čitanje više puta', 'učenje sve noć prije testa', 'učenje uz mobitel'] },
    { tip: 'lista', naslov: 'Moj plan učenja', stavke: ['Šta treba naučiti?', 'Kada i koliko (npr. 25 min + 5 min pauze)?', 'Kako ću provjeriti da znam?'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Učenje je vještina. Kad znam KAKO učim, manje se mučim, a više zapamtim.' },
    prelaz('Testiramo tehnike učenja', 'Pravimo svoj plan učenja'),
  ],
  c4: [
    { tip: 'naslov', naslov: 'Problem kao tim', podnaslov: 'Zajedno smo pametniji' },
    { tip: 'pitanje', naslov: 'Šta je teže: riješiti problem sam/a ili u timu? Zašto?' },
    { tip: 'lista', naslov: 'Koraci rješavanja problema', stavke: ['1. Šta je tačno problem?', '2. Smislimo što više ideja (bez kritike!)', '3. Procijenimo ideje', '4. Izaberemo i probamo', '5. Šta smo naučili?'] },
    { tip: 'kartice', naslov: 'Uloge u timu', stavke: [
      { e: '🧭', n: 'Vođa', t: 'pazi na vrijeme i cilj' }, { e: '✍️', n: 'Zapisničar', t: 'bilježi ideje' }, { e: '💡', n: 'Ideje', t: 'svi predlažu' }, { e: '🗣️', n: 'Izvjestilac', t: 'predstavlja rješenje' },
    ] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'U dobrom timu svako dođe do riječi, ideje se ne ismijavaju, a greška je korak ka rješenju.' },
    prelaz('Timski izazov', 'Koristimo 5 koraka i uloge u timu'),
  ],
  c5: [
    { tip: 'naslov', naslov: 'STOP – RAZMISLI – KRENI', podnaslov: 'Kako donijeti dobru odluku' },
    { tip: 'pitanje', naslov: 'Drugovi te nagovaraju da pobjegneš s časa. Šta radiš?' },
    { tip: 'kartice', naslov: 'Semafor odluke', stavke: [
      { e: '🔴', n: 'STOP', t: 'zastani, udahni, ne reaguj odmah' }, { e: '🟡', n: 'RAZMISLI', t: 'koje imam izbore i posljedice?' }, { e: '🟢', n: 'KRENI', t: 'izaberi i uradi najbolje' },
    ] },
    { tip: 'lista', naslov: 'Pitanja prije odluke', stavke: ['Da li je sigurno?', 'Da li je fer prema drugima?', 'Kako ću se osjećati sutra?', 'Šta bi rekla osoba koju poštujem?'] },
    { tip: 'kljucno', naslov: 'Važno', tekst: 'Brze odluke su često loše odluke. Nekoliko sekundi STOP može promijeniti cijeli dan.' },
    prelaz('Vježbamo semafor na situacijama iz života', 'Igramo uloge i biramo različite ishode'),
  ],
};

export const uvodRadionice = (id: string) => UVOD_RADIONICA[id];
