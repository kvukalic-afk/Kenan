// „Akademija vještina“ – program od 15 radionica socio-emocionalnog učenja (SEL)
// i razvoja kognitivnih vještina. Struktura prati CASEL okvir i SAFE praksu
// (Durlak i sar., 2011); svaka radionica traje jedan školski čas (45 min).

import type { EtapaToka, PripremaRadionice } from './aiAlati';

export type DioLista =
  | { tip: 'tekst'; tekst: string }
  | { tip: 'linije'; pitanje: string; broj: number }
  | { tip: 'tabela'; kolone: string[]; redova: number; primjer?: string[] }
  | { tip: 'okviri'; stavke: { naslov: string; pomoc?: string; boja?: string }[]; kolone?: number; visina?: number }
  | { tip: 'kvadratici'; naslov?: string; stavke: string[] }
  | { tip: 'lista'; naslov?: string; stavke: string[] }
  | { tip: 'koraci'; stavke: string[] }
  | { tip: 'tijelo'; legenda: string }
  | { tip: 'termometar'; pitanje: string }
  | { tip: 'schulte'; seme: number }
  | { tip: 'stroop' };

export interface RadniList { naslov: string; uputa: string; dijelovi: DioLista[] }

export interface RadionicaPrograma {
  id: string;
  modul: 'A' | 'B' | 'C';
  broj: number;
  ikona: string;
  naziv: string;
  kompetencija: string;
  razredi: string;
  /** oblast iz šifrarnika radionica (za evidenciju) */
  oblast: string;
  priprema: PripremaRadionice;
  izlaznaKartica: string;
  zadatak: string;
  prilagodba: string;
  radniList: RadniList;
}

export const MODULI = [
  { kod: 'A' as const, naziv: 'Ja i moje emocije', opis: 'Samosvijest i samoregulacija: prepoznati, imenovati i smiriti emocije, misli koje pomažu, vlastite snage.', boja: '#7a5cc2' },
  { kod: 'B' as const, naziv: 'Ja i drugi', opis: 'Socijalna svjesnost i vještine u odnosima: slušanje, empatija, asertivnost, rješavanje sukoba, poštovanje na mreži.', boja: '#d6577a' },
  { kod: 'C' as const, naziv: 'Pametno razmišljanje', opis: 'Kognitivne vještine i odgovorno odlučivanje: pažnja, pamćenje, učenje, rješavanje problema, promišljene odluke.', boja: '#2f7d6b' },
];

export const PROGRAM = {
  naziv: 'Akademija vještina',
  podnaslov: 'Program socio-emocionalnog učenja i razvoja kognitivnih vještina – 15 radionica',
  svrha: 'Program sistematski razvija vještine koje djeci pomažu da razumiju sebe, slažu se s drugima, uče djelotvornije i donose odgovorne odluke. Vještine se uče kao i svako gradivo: redom, kroz vježbu i uz jasan cilj. Istraživanja pokazuju da takvi programi poboljšavaju ponašanje, odnose i školski uspjeh.',
  standardi: [
    'CASEL okvir socio-emocionalnog učenja: pet kompetencija – samosvijest, samoregulacija, socijalna svjesnost, vještine u odnosima i odgovorno odlučivanje.',
    'SAFE praksa (Durlak i sar., 2011; 213 programa, 270 000 učenika): Sekvencirano – vještine idu redom; Aktivno – igra uloga i vježba, ne predavanje; Fokusirano – jedna vještina po radionici; Eksplicitno – cilj je jasan učenicima. Programi sa sva četiri principa imali su najbolje efekte, uključujući rast školskog uspjeha za oko 11 percentilnih bodova.',
    'Kognitivni modul oslanja se na istraživanja izvršnih funkcija (pažnja, radna memorija, planiranje; Diamond, 2013) i djelotvornih tehnika učenja (Dunlosky i sar., 2013).',
    'Pedagoški standardi USK (Sl. glasnik USK 20/2024), čl. 13: područje 5 – stručni rad s učenicima.',
  ],
  format: [
    'Trajanje: 45 minuta (jedan školski čas), jednom sedmično.',
    'Grupa: 8–12 učenika, sjedenje u krugu.',
    'Svaka radionica ima istu strukturu: uvod i pravila (5 min) – zagrijavanje (5–7) – glavna aktivnost (20) – refleksija (8) – izlazna kartica i zadatak sedmice (5). Stalna struktura daje djeci sigurnost.',
    'Tri modula po pet radionica: A „Ja i moje emocije“, B „Ja i drugi“, C „Pametno razmišljanje“ – ukupno 15 sedmica, otprilike jedno polugodište.',
  ],
  modeli: [
    'Model 1 – odjeljenje: radionica na času odjeljenske zajednice, uz razrednika. Isti modul prolazi kroz sva odjeljenja jednog uzrasta.',
    'Model 2 – mala grupa („fokus grupa“): 8–10 učenika iz različitih odjeljenja istog uzrasta, zatvorena grupa kroz jedan modul (5 sedmica), zatim nova grupa. Stalnost grupe gradi povjerenje.',
  ],
  sastavGrupe: [
    'Mješovita grupa: otprilike trećina učenika kojima vještina treba (sociometrija – bez izbora, SDQ, zapažanja razrednika) i dvije trećine prosocijalnih učenika koji služe kao model. Grupa se nikad ne predstavlja kao grupa za „problematične“.',
    'Pozitivan naziv („Akademija vještina“) – učešće je prilika, a ne kazna.',
    'Razlika u uzrastu najviše dvije godine (npr. 4.–5., 6.–7., 8.–9. razred).',
    'Rotacija: svakih pet sedmica nova grupa. Uz jednu grupu sedmično to je 6–7 grupa godišnje, oko 60–80 učenika.',
  ],
  pravila: [
    'Ono što se kaže u grupi ostaje u grupi (osim ako je neko u opasnosti).',
    'Govori jedan po jedan, ostali slušaju.',
    'Bez ismijavanja i etiketa – govorimo o ponašanju, ne o osobi.',
    'Svako ima pravo reći „dalje“ i ne odgovoriti.',
    'Mobiteli su isključeni.',
  ],
  etika: [
    'Za rad u maloj grupi pribaviti pisanu saglasnost roditelja (obrazac „Saglasnost“ u appu).',
    'Ne ulaziti u lične traume pred grupom. Ako učenik otkrije nešto ozbiljno: zahvali, mirno zaustavi temu i razgovaraj individualno nakon radionice; po potrebi postupi po protokolu.',
    'Radionice nisu terapija: učenike s izraženim teškoćama uputiti na individualni rad.',
  ],
  evaluacija: [
    'Prije prve i nakon posljednje radionice modula: samoprocjena „Moje socio-emocionalne vještine“ (Instrumenti → SEL vještine).',
    'Na kraju svake radionice: izlazna kartica (jedna rečenica) i ocjena radionice 1–5.',
    'Razrednik: kratka procjena ponašanja u razredu prije i poslije (npr. SDQ – prosocijalna skala).',
    'Svaku održanu radionicu evidentiraj u appu (dugme „Evidentiraj održanu“) – ulazi u dnevnik rada i izvještaje.',
  ],
  literatura: 'CASEL (2020). CASEL’s SEL framework. Chicago: CASEL. · Durlak, J. A., Weissberg, R. P., Dymnicki, A. B., Taylor, R. D. i Schellinger, K. B. (2011). The impact of enhancing students’ social and emotional learning: A meta-analysis of school-based universal interventions. Child Development, 82(1), 405–432. · Diamond, A. (2013). Executive functions. Annual Review of Psychology, 64, 135–168. · Dunlosky, J. i sar. (2013). Improving students’ learning with effective learning techniques. Psychological Science in the Public Interest, 14(1), 4–58. · Goleman, D. (1995). Emocionalna inteligencija.',
};

const LIT = 'CASEL (2020). CASEL’s SEL framework; Durlak i sar. (2011). Child Development, 82(1), 405–432.';
const OBLICI = 'Frontalni rad, rad u parovima i malim grupama, rad u krugu';

const e = (etapa: string, minuta: number, voditelj: string, ucenici: string): EtapaToka => ({ etapa, minuta, voditelj, ucenici });

function priprema(p: {
  tema: string; cilj: string; zadaci: [string, string, string]; ishodi: string[]; metode: string; sredstva: string;
  tok: EtapaToka[]; evaluacija: string; napomena?: string; literatura?: string; korelacija?: string;
}): PripremaRadionice {
  return {
    tema: p.tema, cilj: p.cilj,
    zadaci: { obrazovni: p.zadaci[0], odgojni: p.zadaci[1], funkcionalni: p.zadaci[2] },
    ishodi: p.ishodi, obliciRada: OBLICI, metode: p.metode, sredstva: p.sredstva,
    korelacija: p.korelacija ?? 'Čas odjeljenske zajednice; Bosanski jezik (izražavanje); Biologija/Priroda (tijelo)',
    tok: p.tok, evaluacija: p.evaluacija, literatura: p.literatura ?? LIT, napomena: p.napomena ?? '',
    grupa: 'Učenici', trajanje: 45,
  };
}

const UVOD = (dodatak: string) => e('Uvod i pravila', 5,
  `Pozdrav i krug: svaki učenik kaže ime i jednom riječju kako se danas osjeća. Podsjetiti na pravila grupe (slušamo jedni druge, bez ismijavanja, pravo na „dalje“, ono što se kaže ostaje u grupi). ${dodatak}`,
  'Predstavljaju se, kažu riječ za svoje raspoloženje, ponove pravila.');
const ZATVARANJE = (kartica: string, zadatak: string) => e('Zatvaranje i izlazna kartica', 5,
  `Sažeti glavnu poruku radionice. Podijeliti izlazne kartice: „${kartica}“ i ocjena radionice 1–5. Zadatak sedmice: ${zadatak}`,
  'Popunjavaju izlaznu karticu, zapisuju zadatak sedmice.');

export const RADIONICE_PROGRAMA: RadionicaPrograma[] = [
  // ================= MODUL A – Ja i moje emocije =================
  {
    id: 'a1', modul: 'A', broj: 1, ikona: '🎭', naziv: 'Rječnik emocija', kompetencija: 'Samosvijest', razredi: '2.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Nova riječ za emociju koju sam danas naučio/la je…',
    zadatak: 'tri puta dnevno zastani i imenuj šta osjećaš i gdje to osjećaš u tijelu.',
    prilagodba: 'Mlađi (2.–4.): četiri osnovne emocije i emotikoni umjesto riječi. Stariji (7.–9.): miješane emocije („radujem se, ali me je i strah“) i razlika između emocije i raspoloženja.',
    priprema: priprema({
      tema: 'Rječnik emocija – prepoznajem i imenujem šta osjećam',
      cilj: 'Učenici prepoznaju, imenuju i razlikuju emocije i njihove tjelesne znakove.',
      zadaci: ['Upoznati osnovne emocije i njihove nijanse.', 'Razvijati stav da su sve emocije normalne, a da biramo kako ćemo se ponašati.', 'Vježbati imenovanje emocija i prepoznavanje emocija u tijelu i na licu.'],
      ishodi: ['nabrojati najmanje šest emocija i po dvije njihove nijanse', 'prepoznati emociju po izrazu lica i držanju tijela', 'pokazati gdje u tijelu osjećaju ljutnju, strah i radost'],
      metode: 'Pantomima, igra pogađanja, rad na „kotaču emocija“, mapa tijela, vođeni razgovor',
      sredstva: 'Kartice s nazivima emocija (radost, tuga, ljutnja, strah, iznenađenje, gađenje, ponos, stid, ljubomora, dosada), radni list „Kotač emocija i mapa tijela“, bojice, tabla',
      tok: [
        UVOD('Na prvoj radionici modula zajedno napisati pravila na plakat; učenici popune samoprocjenu „Moje socio-emocionalne vještine“ (prije).'),
        e('Zagrijavanje: emocionalna pantomima', 7, 'Učenik izvlači karticu i bez riječi pokazuje emociju licem i tijelom; ostali pogađaju. Nakon svake: „Po čemu ste prepoznali?“', 'Pokazuju i pogađaju emocije, opisuju znakove (obrve, usta, ramena).'),
        e('Glavna aktivnost: kotač emocija i mapa tijela', 20, 'Na tabli nacrtati šest osnovnih emocija. Grupe po četiri dopisuju „rođake“ svake emocije (ljutnja: iznerviran, bijesan, ogorčen…). Zatim svako na mapi tijela boji gdje osjeća ljutnju (crveno), strah (plavo) i radost (žuto). Naglasiti: sve emocije su u redu, a ponašanja nisu uvijek.', 'Rade u grupama, dopunjavaju kotač, boje mapu tijela, upoređuju sa susjedom.'),
        e('Refleksija', 8, 'Pitanja: Koju emociju je bilo najteže pokazati? Zašto je korisno znati tačno ime za ono što osjećamo? Gdje u tijelu prvo primijetiš ljutnju?', 'Dobrovoljno dijele u krugu.'),
        ZATVARANJE('Nova riječ za emociju koju sam danas naučio/la je…', 'tri puta dnevno zastani i imenuj šta osjećaš i gdje to osjećaš u tijelu.'),
      ],
      evaluacija: 'Izlazna kartica, posmatranje učešća u pantomimi i grupnom radu, broj imenovanih nijansi emocija.',
      napomena: 'Ne tražiti od djece da pričaju lična iskustva. Ako dijete pokaže izraženu tugu ili strah, porazgovarati individualno nakon radionice.',
      literatura: 'Brackett, M. (2019). Permission to feel. New York: Celadon; ' + LIT,
    }),
    radniList: {
      naslov: 'Kotač emocija i mapa tijela',
      uputa: 'Uz svaku osnovnu emociju dopiši 2–3 riječi „rođake“. Zatim oboji gdje u tijelu osjećaš emocije.',
      dijelovi: [
        { tip: 'okviri', kolone: 3, visina: 22, stavke: [
          { naslov: '😊 Radost', pomoc: 'npr. zadovoljstvo…', boja: '#f2b705' }, { naslov: '😢 Tuga', pomoc: 'npr. razočaranje…', boja: '#3a7bd5' }, { naslov: '😠 Ljutnja', pomoc: 'npr. iznerviranost…', boja: '#d64545' },
          { naslov: '😨 Strah', pomoc: 'npr. briga…', boja: '#7a5cc2' }, { naslov: '😲 Iznenađenje', pomoc: 'npr. čuđenje…', boja: '#e8833a' }, { naslov: '🤢 Gađenje', pomoc: 'npr. odbojnost…', boja: '#2f7d6b' },
        ] },
        { tip: 'tijelo', legenda: 'Radost – žuto · Ljutnja – crveno · Strah – plavo' },
        { tip: 'linije', pitanje: 'Kad sam ljut/a, u tijelu prvo primijetim…', broj: 2 },
      ],
    },
  },
  {
    id: 'a2', modul: 'A', broj: 2, ikona: '🌡️', naziv: 'Termometar ljutnje', kompetencija: 'Samoregulacija', razredi: '3.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Kad sljedeći put dođem do 6 na termometru, ja ću…',
    zadatak: 'isprobaj svoj plan smirivanja barem jednom i zapamti šta se desilo.',
    prilagodba: 'Mlađi: termometar s bojama (zeleno–žuto–crveno) i „disanje balona“. Stariji: okidači na društvenim mrežama i u porodici, razlika između ljutnje i agresije.',
    priprema: priprema({
      tema: 'Termometar ljutnje – smirim se prije nego reagujem',
      cilj: 'Učenici prepoznaju rane znakove ljutnje i nauče tri načina smirivanja prije reakcije.',
      zadaci: ['Razumjeti da ljutnja raste postepeno i ima tjelesne znakove.', 'Razvijati odgovornost za vlastito ponašanje kad su ljuti.', 'Uvježbati disanje 4–4–6, brojanje unazad i „pauzu“.'],
      ishodi: ['opisati svoje znakove ljutnje na niskom, srednjem i visokom nivou', 'pokazati tehniku disanja 4–4–6', 'napisati lični plan smirivanja'],
      metode: 'Živi termometar (stajanje na skali na podu), vođena vježba disanja, razgovor, izrada ličnog plana',
      sredstva: 'Ljepljiva traka ili kreda za skalu 0–10 na podu, kartice sa situacijama, radni list „Moj termometar ljutnje“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: šta me nervira', 6, 'Učenici anonimno na papirić napišu jednu stvar koja ih nervira. Voditelj čita naglas nekoliko papirića – „Ko se prepoznaje, neka podigne ruku.“', 'Pišu, slušaju, dižu ruku.'),
        e('Glavna aktivnost: živi termometar i plan smirivanja', 20, 'Na podu skala 0–10. Voditelj čita situacije (neko ti uzme loptu, nastavnik te prekori pred razredom, brat ti uzme mobitel, neko te gurne u redu) – učenici stanu na broj koliko bi se naljutili. Razgovor: različiti ljudi, različite reakcije; šta se dešava u tijelu na 3, 6 i 9. Vježba: disanje 4–4–6 (udah 4, zadrži 4, izdah 6) tri puta, brojanje od 10 unazad, „pauza“ – udaljim se i vratim kad se smirim. Svako popunjava lični plan.', 'Biraju broj na skali, opisuju znakove, vježbaju disanje, pišu plan.'),
        e('Refleksija', 9, 'Pitanja: Na kojem broju još možeš birati šta ćeš uraditi? Koja tehnika ti je najviše pomogla? Kome se možeš obratiti kad si „na 9“?', 'Odgovaraju, upoređuju planove u parovima.'),
        ZATVARANJE('Kad sljedeći put dođem do 6 na termometru, ja ću…', 'isprobaj svoj plan smirivanja barem jednom i zapamti šta se desilo.'),
      ],
      evaluacija: 'Izlazna kartica, kvalitet ličnog plana, učešće u vježbi disanja.',
      napomena: 'Kod situacija ne koristiti konkretne događaje iz razreda. Učenike koji opisuju čestu, jaku ljutnju ili nasilje kod kuće pratiti individualno.',
    }),
    radniList: {
      naslov: 'Moj termometar ljutnje',
      uputa: 'Za svaki nivo upiši šta te dovede do njega, kako to osjetiš u tijelu i šta tada možeš uraditi.',
      dijelovi: [
        { tip: 'termometar', pitanje: 'Koliko se obično naljutim kad me neko prekine ili mi uzme stvar?' },
        { tip: 'tabela', kolone: ['Nivo', 'Šta me dovede do toga?', 'Znakovi u tijelu', 'Šta mogu uraditi?'], redova: 3, primjer: ['3 – iznerviran/a', 'neko me prekida', 'stisnem zube', 'kažem mirno da me pusti da završim'] },
        { tip: 'koraci', stavke: ['STOP – primijetim znakove', 'Disanje 4–4–6, tri puta', 'Brojim od 10 unazad', 'Pauza: udaljim se i vratim', 'Kažem šta mi smeta, mirno'] },
        { tip: 'linije', pitanje: 'Moj plan: kad sam na 6, ja ću…', broj: 2 },
      ],
    },
  },
  {
    id: 'a3', modul: 'A', broj: 3, ikona: '🧰', naziv: 'Stres i moja kutija alata', kompetencija: 'Samoregulacija', razredi: '5.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Alat iz moje kutije koji ću prvi isprobati je…',
    zadatak: 'kad osjetiš stres, odaberi jedan alat iz kutije i zapiši da li je pomogao.',
    prilagodba: 'Mlađi: „balon i oblak briga“, crtanje umjesto pisanja. Stariji: stres zbog ocjena, upisa u srednju školu i društvenih mreža.',
    priprema: priprema({
      tema: 'Stres i moja kutija alata',
      cilj: 'Učenici razumiju kako stres djeluje na tijelo, misli i ponašanje i grade ličnu „kutiju“ zdravih strategija.',
      zadaci: ['Upoznati znakove stresa i razliku između onoga što možemo i ne možemo kontrolisati.', 'Razvijati brigu o sebi i spremnost da potraže podršku.', 'Uvježbati progresivnu mišićnu relaksaciju i izbor zdravih strategija.'],
      ishodi: ['navesti znakove stresa u tijelu, mislima i ponašanju', 'razvrstati situaciju na „mogu“ i „ne mogu kontrolisati“', 'izabrati pet ličnih strategija za stres'],
      metode: 'Demonstracija s balonom, krug kontrole, sortiranje kartica, vođena relaksacija',
      sredstva: 'Baloni, kartice sa strategijama (zdrave i nezdrave), radni list „Krug kontrole i kutija alata“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: balon', 5, 'Naduvavati balon dok učenici kažu šta im stvara pritisak. Šta se desi kad se balon previše napuni? Kako ispuštamo zrak polako, a ne „pucanjem“?', 'Navode izvore stresa, razgovaraju o metafori.'),
        e('Glavna aktivnost: krug kontrole i kutija alata', 22, 'Krug kontrole: u unutrašnji krug upisujemo šta mogu kontrolisati (trud, pripremu, svoju reakciju), u vanjski šta ne mogu (pitanja na testu, tuđe mišljenje). Sortiranje kartica: zdrave strategije (šetnja, razgovor, disanje, muzika, sport, plan) i nezdrave (izbjegavanje, satima na mobitelu, istresanje na drugima). Vođena relaksacija 4 min: stisni šake, ramena, lice… pa opusti. Svako upisuje svojih pet alata.', 'Popunjavaju krug kontrole, sortiraju kartice, rade relaksaciju, pišu kutiju alata.'),
        e('Refleksija', 8, 'Kako se tijelo osjećalo prije i poslije relaksacije (0–10)? Koji alat koriste odrasli koje poznaješ? Kome se možeš obratiti kad je stresa previše?', 'Procjenjuju stres na skali, dijele ideje.'),
        ZATVARANJE('Alat iz moje kutije koji ću prvi isprobati je…', 'kad osjetiš stres, odaberi jedan alat iz kutije i zapiši da li je pomogao.'),
      ],
      evaluacija: 'Promjena na skali stresa prije i poslije relaksacije, izlazna kartica, popunjena kutija alata.',
      napomena: 'Učenike koji navode jak i dugotrajan stres, probleme sa spavanjem ili beznađe pozvati na individualni razgovor (po potrebi GAD-7 ili SCARED).',
    }),
    radniList: {
      naslov: 'Krug kontrole i moja kutija alata',
      uputa: 'Razvrstaj šta te brine u dva okvira. Zatim upiši pet zdravih načina na koje se možeš smiriti.',
      dijelovi: [
        { tip: 'termometar', pitanje: 'Koliko sam pod stresom ovih dana?' },
        { tip: 'okviri', kolone: 2, visina: 40, stavke: [{ naslov: '✅ Mogu kontrolisati', pomoc: 'moj trud, priprema, reakcija…', boja: '#2f7d6b' }, { naslov: '🚫 Ne mogu kontrolisati', pomoc: 'tuđe mišljenje, vrijeme…', boja: '#d64545' }] },
        { tip: 'kvadratici', naslov: 'Šta mi već pomaže?', stavke: ['Disanje', 'Šetnja ili sport', 'Razgovor s nekim', 'Muzika', 'Crtanje ili pisanje', 'Plan i lista obaveza', 'Boravak u prirodi', 'Dovoljno sna'] },
        { tip: 'linije', pitanje: 'Mojih pet alata za stres:', broj: 5 },
      ],
    },
  },
  {
    id: 'a4', modul: 'A', broj: 4, ikona: '🔍', naziv: 'Misli koje pomažu', kompetencija: 'Samosvijest i samoregulacija', razredi: '6.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Misaona zamka u koju najčešće upadnem je…',
    zadatak: 'uhvati jednu „misaonu zamku“ ove sedmice i zapiši misao koja pomaže.',
    prilagodba: 'Mlađi (4.–5.): „misli-pomagači i misli-gnjavatori“ uz crteže. Stariji: zamke kod ocjena, izgleda i poređenja na društvenim mrežama.',
    priprema: priprema({
      tema: 'Misli koje pomažu – detektiv misli',
      cilj: 'Učenici povezuju misli, osjećanja i ponašanje i uče da preoblikuju „misaone zamke“ u realne misli koje pomažu.',
      zadaci: ['Upoznati vezu situacija – misao – osjećanje – ponašanje i najčešće misaone zamke.', 'Razvijati blagonaklon i realan odnos prema sebi.', 'Vježbati prepoznavanje zamke i pisanje misli koja pomaže.'],
      ishodi: ['objasniti kako ista situacija može izazvati različita osjećanja', 'prepoznati četiri misaone zamke', 'preoblikovati negativnu misao u realnu'],
      metode: 'Analiza situacije, igra „detektiv misli“ s karticama, rad u grupama',
      sredstva: '16 kartica s mislima (2 po grupi), radni list „Detektiv misli“ (1 po grupi + 1 po učeniku za zadatak), izlazne kartice',
      tok: [
        UVOD(''),
        e('Zagrijavanje: ista situacija, različite misli', 6, 'Situacija: „Drug ti nije odgovorio na poruku cijeli dan.“ Šta pomisliš? Zapisati na tablu različite misli i uz svaku osjećanje.', 'Predlažu misli i osjećanja.'),
        e('Glavna aktivnost: detektiv misli', 21, 'Objasniti model: situacija → misao → osjećanje → ponašanje. Četiri zamke: „sve ili ništa“, „čitanje misli“, „katastrofiziranje“, „etiketiranje sebe“. Grupe po 4 dobiju 2 kartice i 1 radni list: prepišu misao, zaokruže zamku, procijene osjećaj 0–10, napišu misao koja pomaže i ponovo procijene osjećaj – realnu, ne lažno pozitivnu („Ovaj zadatak mi je težak, ali mogu pitati za pomoć“). Svaka grupa predstavi jedan primjer.', 'Rade u grupama, prepoznaju zamke, pišu nove misli, predstavljaju.'),
        e('Refleksija', 8, 'Koja zamka vam je najpoznatija? Kako se mijenja osjećanje kad promijenimo misao? Kada misao nije zamka nego stvaran problem koji treba rješavati?', 'Dijele zapažanja.'),
        ZATVARANJE('Misaona zamka u koju najčešće upadnem je…', 'uhvati jednu „misaonu zamku“ ove sedmice i zapiši misao koja pomaže.'),
      ],
      evaluacija: 'Tačnost prepoznavanja zamki u grupnom radu, kvalitet preoblikovanih misli, izlazna kartica.',
      napomena: 'Ne pretvarati radionicu u „pozitivno razmišljanje po svaku cijenu“. Kod učenika sa stalno negativnim mislima o sebi razmisliti o SMFQ i individualnom razgovoru.',
      literatura: 'Beck, J. S. (2011). Cognitive behavior therapy: Basics and beyond; ' + LIT,
    }),
    radniList: {
      naslov: 'Detektiv misli',
      uputa: 'GRUPA: za svaku karticu prepiši misao, zaokruži zamku, procijeni osjećaj, pa napiši misao koja pomaže. Misao koja pomaže mora biti TAČNA, ne lažno pozitivna.',
      dijelovi: [
        { tip: 'lista', naslov: '4 misaone zamke', stavke: ['SVE ILI NIŠTA – „uvijek“, „nikad“, „svi“, „niko“', 'ČITANJE MISLI – mislim da znam šta drugi misle', 'KATASTROFA – od male stvari pravim smak svijeta', 'ETIKETA – „ja sam glup / gubitnik“'] },
        { tip: 'lista', naslov: '3 pitanja detektiva', stavke: ['Je li ova misao sigurno tačna?', 'Šta bih rekao/la prijatelju?', 'Koja misao bi mi više pomogla?'] },
        { tip: 'tabela', kolone: ['Misao s kartice', 'Zamka', 'Osjećaj (0–10)', 'Misao koja pomaže', 'Osjećaj sada (0–10)'], redova: 2, primjer: ['Pašću sigurno.', 'Katastrofa', 'strah 8', 'Bojim se, ali naučio/la sam pola. Večeras ponavljam ostatak.', 'strah 4'] },
        { tip: 'linije', pitanje: 'MOJ ZADATAK ZA OVU SEDMICU: zamka koju sam uhvatio/la u svojoj glavi i misao koja pomaže:', broj: 3 },
      ],
    },
  },
  {
    id: 'a5', modul: 'A', broj: 5, ikona: '🌳', naziv: 'Moje snage', kompetencija: 'Samosvijest', razredi: '3.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Snaga koju su drugi vidjeli u meni, a ja je nisam znao/la je…',
    zadatak: 'iskoristi jednu svoju snagu da pomogneš nekome i zapiši kako je bilo.',
    prilagodba: 'Mlađi: crtež drveta i naljepnice snaga. Stariji: povezati snage s izborom srednje škole (Instrumenti → IPIP-50, RIASEC).',
    priprema: priprema({
      tema: 'Moje snage – drvo snaga i pozitivna leđa',
      cilj: 'Učenici prepoznaju vlastite snage i izvore podrške i jačaju samopoštovanje kroz iskrene pozitivne povratne informacije.',
      zadaci: ['Upoznati pojam snaga karaktera i vještina.', 'Razvijati samopoštovanje i poštovanje prema drugima.', 'Vježbati davanje i primanje iskrenih pohvala.'],
      ishodi: ['navesti najmanje pet vlastitih snaga', 'imenovati osobe koje ih podržavaju', 'dati konkretnu, iskrenu pohvalu drugom učeniku'],
      metode: 'Igra s loptom, izrada „drveta snaga“, „pozitivna leđa“, razgovor',
      sredstva: 'Mekana lopta, papiri A4 i selotejp za leđa, flomasteri, radni list „Drvo snaga“',
      tok: [
        UVOD('Na posljednjoj radionici modula učenici ponovo popune samoprocjenu „Moje socio-emocionalne vještine“ (poslije).'),
        e('Zagrijavanje: ja sam dobar/dobra u…', 5, 'Lopta ide po krugu; ko je uhvati, kaže jednu stvar u kojoj je dobar/dobra (može i sitnica: „dobro pravim palačinke“).', 'Svako kaže svoju snagu.'),
        e('Glavna aktivnost: drvo snaga i pozitivna leđa', 22, 'Drvo snaga: korijen – ljudi koji me podržavaju; stablo – moje osobine i snage; grane – šta sam postigao/la; plodovi – šta želim postići. Zatim „pozitivna leđa“: svako ima papir na leđima, učenici hodaju i pišu jednu iskrenu, lijepu stvar o osobi. Voditelj prati da sve poruke budu pozitivne i konkretne.', 'Crtaju i popunjavaju drvo, pišu pozitivne poruke drugima.'),
        e('Refleksija', 8, 'Učenici čitaju svoje papire u tišini. Pitanja: Šta vas je iznenadilo? Kako je bilo davati, a kako primati pohvale? Zašto nam je ponekad lakše vidjeti tuđe snage nego svoje?', 'Čitaju poruke, dobrovoljno dijele.'),
        ZATVARANJE('Snaga koju su drugi vidjeli u meni, a ja je nisam znao/la je…', 'iskoristi jednu svoju snagu da pomogneš nekome i zapiši kako je bilo.'),
      ],
      evaluacija: 'Izlazna kartica, broj navedenih snaga, ponovljena samoprocjena SEL vještina (kraj modula A).',
      napomena: 'Unaprijed provjeriti da li u grupi ima izolovanog djeteta (sociometrija) i sam/a prvi/a napisati njemu poruku, da niko ne ostane s praznim papirom.',
      literatura: 'Park, N. i Peterson, C. (2006). Character strengths and happiness among young children; ' + LIT,
    }),
    radniList: {
      naslov: 'Moje drvo snaga',
      uputa: 'Popuni dijelove drveta. Zaokruži snage koje vidiš u sebi i dopiši svoje.',
      dijelovi: [
        { tip: 'okviri', kolone: 2, visina: 30, stavke: [
          { naslov: '🍎 Plodovi – šta želim postići', boja: '#d64545' }, { naslov: '🌿 Grane – šta sam već postigao/la', boja: '#2f7d6b' },
          { naslov: '🪵 Stablo – moje osobine i snage', boja: '#b8692e' }, { naslov: '🌱 Korijen – ko me podržava', boja: '#7a5cc2' },
        ] },
        { tip: 'kvadratici', naslov: 'Moje snage', stavke: ['hrabar/hrabra', 'uporan/na', 'duhovit/a', 'pošten/a', 'kreativan/na', 'ljubazan/na', 'vrijedan/na', 'smiren/a', 'radoznao/la', 'pouzdan/a', 'dobar drug', 'pomažem drugima'] },
        { tip: 'linije', pitanje: 'Jednu snagu ću ove sedmice iskoristiti tako što ću…', broj: 2 },
      ],
    },
  },

  // ================= MODUL B – Ja i drugi =================
  {
    id: 'b1', modul: 'B', broj: 6, ikona: '👂', naziv: 'Aktivno slušanje', kompetencija: 'Vještine u odnosima', razredi: '3.–9. razred', oblast: 'Komunikacija i saradnja',
    izlaznaKartica: 'Dobar slušalac je neko ko…',
    zadatak: 'u jednom razgovoru kod kuće ponovi svojim riječima ono što ti je neko rekao.',
    prilagodba: 'Mlađi: „uši, oči, srce“ – slušam ušima, gledam očima, osjećam srcem. Stariji: slušanje u svađi i u grupnim porukama.',
    priprema: priprema({
      tema: 'Aktivno slušanje – čujem te',
      cilj: 'Učenici razlikuju pasivno i aktivno slušanje i vježbaju parafraziranje i postavljanje pitanja.',
      zadaci: ['Upoznati znakove aktivnog slušanja.', 'Razvijati poštovanje prema sagovorniku.', 'Vježbati parafraziranje i otvorena pitanja.'],
      ishodi: ['nabrojati pet znakova aktivnog slušanja', 'ponoviti svojim riječima šta je drugi rekao', 'postaviti otvoreno pitanje'],
      metode: 'Igra „pokvareni telefon“, demonstracija, rad u trojkama (govornik – slušalac – posmatrač)',
      sredstva: 'Radni list „Lista za posmatrača“, štoperica',
      tok: [
        UVOD('Na prvoj radionici modula B učenici popune samoprocjenu SEL vještina (prije).'),
        e('Zagrijavanje: pokvareni telefon', 5, 'Rečenica se šapuće u krugu. Uporediti početnu i krajnju rečenicu: zašto se poruka promijenila?', 'Igraju, komentarišu.'),
        e('Glavna aktivnost: trojke', 22, 'Voditelj odglumi loše slušanje (gleda u mobitel, prekida, mijenja temu), pa dobro. Učenici navode razlike. Trojke: govornik 2 min priča (npr. „Najbolji dan ljeta“), slušalac sluša i na kraju kaže „Ako sam dobro razumio/la…“, posmatrač čekira listu. Tri runde, uloge se mijenjaju.', 'Posmatraju demonstraciju, rade u trojkama, mijenjaju uloge.'),
        e('Refleksija', 8, 'Kako je bilo biti slušan/a? Šta je bilo najteže kao slušalac? Šta je posmatrač primijetio?', 'Dijele iskustva iz trojki.'),
        ZATVARANJE('Dobar slušalac je neko ko…', 'u jednom razgovoru kod kuće ponovi svojim riječima ono što ti je neko rekao.'),
      ],
      evaluacija: 'Liste posmatrača, izlazna kartica, učešće u trojkama.',
    }),
    radniList: {
      naslov: 'Lista za posmatrača – aktivno slušanje',
      uputa: 'Dok gledaš razgovor, označi šta slušalac radi. Na kraju mu reci jednu stvar koja je bila dobra.',
      dijelovi: [
        { tip: 'kvadratici', naslov: 'Slušalac je…', stavke: ['gledao/la govornika', 'bio/la okrenut/a prema govorniku', 'nije prekidao/la', 'klimao/la glavom, pokazivao/la da prati', 'postavio/la pitanje', 'ponovio/la svojim riječima', 'pitao/la kako se govornik osjećao', 'nije gledao/la u mobitel'] },
        { tip: 'lista', naslov: 'Rečenice koje pomažu slušanju', stavke: ['„Ako sam dobro razumio/la, ti kažeš da…“', '„Kako si se tada osjećao/la?“', '„Šta se desilo poslije?“', '„Zvuči kao da ti je bilo…“'] },
        { tip: 'linije', pitanje: 'Jedna dobra stvar koju je slušalac uradio:', broj: 2 },
      ],
    },
  },
  {
    id: 'b2', modul: 'B', broj: 7, ikona: '👟', naziv: 'U tuđim cipelama', kompetencija: 'Socijalna svjesnost', razredi: '4.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Danas sam shvatio/la da se neko drugi može osjećati…',
    zadatak: 'primijeti nekoga kome je teško i uradi jednu malu stvar za njega/nju.',
    prilagodba: 'Mlađi: slike lica i priče iz slikovnica. Stariji: predrasude, isključivanje iz grupe i grupe na mrežama.',
    priprema: priprema({
      tema: 'U tuđim cipelama – empatija',
      cilj: 'Učenici razvijaju sposobnost razumijevanja tuđe perspektive i osjećanja i smišljaju konkretne načine podrške.',
      zadaci: ['Upoznati pojam empatije i razliku između empatije i sažaljenja.', 'Razvijati brigu za druge i prihvatanje različitosti.', 'Vježbati zauzimanje tuđe perspektive kroz mapu empatije i igru uloga.'],
      ishodi: ['opisati šta osoba u priči misli, osjeća, govori i radi', 'predložiti dva načina da pomognu', 'prepoznati sličnosti s drugima'],
      metode: 'Igra „isto ili različito“, rad na scenarijima, mapa empatije, igra uloga',
      sredstva: 'Kartice sa scenarijima (novi učenik koji nikoga ne zna; učenik kojem se smiju zbog odjeće; drug kojem je umro djed; učenik koji je dobio lošu ocjenu pred svima), radni list „Mapa empatije“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: isto ili različito', 6, 'Voditelj čita tvrdnje („volim kišu“, „imam brata ili sestru“, „nekad se osjećam usamljeno“); ko se slaže, prelazi na lijevu stranu. Koliko imamo zajedničkog, a koliko smo različiti?', 'Prelaze s jedne strane na drugu, primjećuju sličnosti.'),
        e('Glavna aktivnost: mapa empatije', 21, 'Grupe dobiju scenarij i popune mapu empatije: šta osoba misli, osjeća, govori, radi. Zatim smisle šta bi joj pomoglo. Dvije grupe kratko odglume scenu „prije“ i „poslije“ podrške.', 'Popunjavaju mapu, smišljaju podršku, glume.'),
        e('Refleksija', 8, 'Kako se mijenja naše ponašanje kad zamislimo kako je drugome? Šta je razlika između „jadan on“ i „mogu li ti pomoći“?', 'Razgovaraju.'),
        ZATVARANJE('Danas sam shvatio/la da se neko drugi može osjećati…', 'primijeti nekoga kome je teško i uradi jednu malu stvar za njega/nju.'),
      ],
      evaluacija: 'Popunjene mape empatije, prijedlozi podrške, izlazna kartica.',
      napomena: 'Scenariji ne smiju podsjećati na stvarne događaje u razredu. Ako se neko prepozna, prekinuti temu i porazgovarati individualno.',
    }),
    radniList: {
      naslov: 'Mapa empatije',
      uputa: 'Zamisli da si osoba iz priče. Popuni četiri polja, pa napiši šta bi joj pomoglo.',
      dijelovi: [
        { tip: 'okviri', kolone: 2, visina: 36, stavke: [{ naslov: '💭 Šta misli?', boja: '#7a5cc2' }, { naslov: '❤️ Šta osjeća?', boja: '#d64545' }, { naslov: '💬 Šta govori?', boja: '#3a7bd5' }, { naslov: '🚶 Šta radi?', boja: '#2f7d6b' }] },
        { tip: 'linije', pitanje: 'Šta bih ja mogao/la uraditi da pomognem?', broj: 3 },
      ],
    },
  },
  {
    id: 'b3', modul: 'B', broj: 8, ikona: '🦉', naziv: 'Ja-poruke i asertivnost', kompetencija: 'Vještine u odnosima', razredi: '4.–9. razred', oblast: 'Komunikacija i saradnja',
    izlaznaKartica: 'Moja ja-poruka za situaciju koja mi smeta: Osjećam se… kad… Volio/la bih…',
    zadatak: 'iskoristi jednu ja-poruku ove sedmice i primijeti kako je druga osoba reagovala.',
    prilagodba: 'Mlađi: lutke ili crteži miša, zmaja i sove. Stariji: asertivnost prema odraslima i u grupi vršnjaka, „pokvarena ploča“.',
    priprema: priprema({
      tema: 'Miš, zmaj i sova – ja-poruke i asertivnost',
      cilj: 'Učenici razlikuju pasivno, agresivno i asertivno ponašanje i vježbaju ja-poruke.',
      zadaci: ['Upoznati tri stila komunikacije i formulu ja-poruke.', 'Razvijati poštovanje sebe i drugih u neslaganju.', 'Uvježbati ja-poruke i tehniku „pokvarena ploča“ za odbijanje.'],
      ishodi: ['prepoznati pasivan, agresivan i asertivan odgovor', 'izgovoriti ja-poruku po formuli', 'mirno odbiti zahtjev koji ne žele ispuniti'],
      metode: 'Demonstracija tri stila, rad u parovima s karticama situacija, igra uloga',
      sredstva: 'Kartice situacija (drug uzme olovku bez pitanja; neko te stalno prekida; drug traži da mu daš zadaću; sestra uđe u sobu bez kucanja), radni list „Miš, zmaj ili sova?“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: tri reakcije', 6, 'Voditelj odglumi istu situaciju (drug ti uzme olovku bez pitanja) na tri načina: miš (šuti i povuče se), zmaj (viče i vrijeđa), sova (mirno i jasno kaže šta mu smeta). Šta se desi poslije svake?', 'Posmatraju i imenuju stilove.'),
        e('Glavna aktivnost: ja-poruke u parovima', 21, 'Formula na tabli: „Osjećam se … kad … jer … Volio/la bih da …“. Parovi izvlače kartice situacija i vježbaju ja-poruke, pa zamijene uloge. Zatim „pokvarena ploča“: mirno ponavljanje odbijanja („Ne, ne mogu ti dati zadaću“) dok drugi nagovara.', 'Pišu i izgovaraju ja-poruke, vježbaju odbijanje.'),
        e('Refleksija', 8, 'Zašto ja-poruka manje izaziva svađu od „ti-poruke“? Kada je teško biti sova? Kome je lakše, a kome teže reći „ne“?', 'Dijele iskustva.'),
        ZATVARANJE('Moja ja-poruka za situaciju koja mi smeta…', 'iskoristi jednu ja-poruku ove sedmice i primijeti kako je druga osoba reagovala.'),
      ],
      evaluacija: 'Kvalitet ja-poruka u parovima, izlazna kartica.',
      literatura: 'Gordon, T. (2000). Parent effectiveness training; ' + LIT,
    }),
    radniList: {
      naslov: 'Miš, zmaj ili sova?',
      uputa: 'Za svaku situaciju napiši kako bi odgovorili miš, zmaj i sova. Zatim napiši svoje ja-poruke.',
      dijelovi: [
        { tip: 'tabela', kolone: ['Situacija', '🐭 Miš (pasivno)', '🐉 Zmaj (agresivno)', '🦉 Sova (asertivno)'], redova: 3, primjer: ['Drug mi uzme olovku', 'šutim', '„Daj to, lopove!“', '„Smeta mi kad uzmeš bez pitanja. Pitaj me prvo.“'] },
        { tip: 'tekst', tekst: 'Ja-poruka: Osjećam se ______ kad ______, jer ______. Volio/la bih da ______.' },
        { tip: 'linije', pitanje: 'Moje ja-poruke:', broj: 4 },
      ],
    },
  },
  {
    id: 'b4', modul: 'B', broj: 9, ikona: '🍊', naziv: 'Rješavanje sukoba', kompetencija: 'Vještine u odnosima', razredi: '4.–9. razred', oblast: 'Prevencija nasilja',
    izlaznaKartica: 'Korak koji mi je najteži u sukobu je…, a pomoći će mi…',
    zadatak: 'kad dođe do svađe, isprobaj barem prva tri koraka.',
    prilagodba: 'Mlađi: „most mira“ – dvoje stoji na krajevima trake i korak po korak se približava. Stariji: vršnjačka medijacija i sukobi u grupama na mrežama.',
    priprema: priprema({
      tema: 'Narandža – rješavanje sukoba u šest koraka',
      cilj: 'Učenici uče korake mirnog rješavanja sukoba i traže rješenja u kojima obje strane dobijaju.',
      zadaci: ['Upoznati razliku između zahtjeva i stvarne potrebe te šest koraka rješavanja sukoba.', 'Razvijati nenasilno rješavanje sukoba i poštovanje tuđih potreba.', 'Vježbati medijaciju i pregovaranje kroz igru uloga.'],
      ishodi: ['navesti šest koraka rješavanja sukoba', 'razlikovati šta neko traži i šta mu zaista treba', 'predložiti rješenje u kojem obje strane dobijaju'],
      metode: 'Priča o narandži, demonstracija, igra uloga u trojkama (dvoje u sukobu + medijator)',
      sredstva: 'Narandža, kartice sukoba (lopta na odmoru; grupni projekat u kojem jedan ne radi; posuđena stvar vraćena oštećena; ogovaranje), radni list „Šest koraka“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: narandža', 6, 'Dvoje se svađa oko jedne narandže. Kako je podijeliti? Otkriti: jedan želi sok, drugi koru za kolač – oboje mogu dobiti sve. Šta smo naučili?', 'Predlažu rješenja, otkrivaju razliku između zahtjeva i potrebe.'),
        e('Glavna aktivnost: šest koraka i medijacija', 21, 'Šest koraka na tabli: 1. Smiri se. 2. Svako kaže šta se desilo, bez prekidanja. 3. Svako kaže kako se osjeća. 4. Šta mi zapravo treba? 5. Ideje rješenja – sve se zapisuju. 6. Izaberemo i probamo. Trojke izvlače kartice sukoba: dvoje glumi sukob, treći vodi kroz korake. Uloge se mijenjaju.', 'Glume sukobe i vode medijaciju, zapisuju ideje.'),
        e('Refleksija', 8, 'Koji korak je bio najteži? Šta je radio medijator što je pomoglo? Kada sukob treba prijaviti odrasloj osobi (nasilje, prijetnje)?', 'Razgovaraju.'),
        ZATVARANJE('Korak koji mi je najteži u sukobu je…', 'kad dođe do svađe, isprobaj barem prva tri koraka.'),
      ],
      evaluacija: 'Posmatranje medijacije, broj rješenja „obje strane dobijaju“, izlazna kartica.',
      napomena: 'Naglasiti razliku između sukoba (ravnopravne strane) i vršnjačkog nasilja (nejednaka moć, ponavljanje) – nasilje se ne „medijira“, nego prijavljuje.',
      literatura: 'Fisher, R. i Ury, W. (2011). Getting to yes; ' + LIT,
    }),
    radniList: {
      naslov: 'Rješavanje sukoba u šest koraka',
      uputa: 'Prođi kroz korake za jedan sukob. Upiši ideje i provjeri šta svaka strana dobija.',
      dijelovi: [
        { tip: 'koraci', stavke: ['Smiri se', 'Svako kaže šta se desilo', 'Svako kaže kako se osjeća', 'Šta mi zapravo treba?', 'Ideje rješenja', 'Izaberemo i probamo'] },
        { tip: 'tabela', kolone: ['Naša ideja', 'Šta dobija prvi', 'Šta dobija drugi', '✔'], redova: 4 },
        { tip: 'linije', pitanje: 'Rješenje koje smo izabrali:', broj: 2 },
      ],
    },
  },
  {
    id: 'b5', modul: 'B', broj: 10, ikona: '📱', naziv: 'Poštovanje na mreži', kompetencija: 'Socijalna svjesnost i odgovorno odlučivanje', razredi: '5.–9. razred', oblast: 'Prevencija nasilja',
    izlaznaKartica: 'Jedno pravilo koje ću od danas poštovati na mreži je…',
    zadatak: 'pregledaj postavke privatnosti na svom profilu zajedno s roditeljem.',
    prilagodba: 'Mlađi: igrice i video pozivi, „ne pričam s nepoznatima“. Stariji: pristanak, grupe u kojima se ismijava, prosljeđivanje slika, posljedice.',
    priprema: priprema({
      tema: 'Poštovanje na mreži – digitalni otisak i uloga promatrača',
      cilj: 'Učenici razumiju trajnost digitalnog otiska, važnost pristanka i poštovanja na internetu te znaju kako postupiti i kome se obratiti kod uznemiravanja.',
      zadaci: ['Upoznati pojmove digitalni otisak, pristanak i elektronsko nasilje.', 'Razvijati odgovornost i poštovanje prema drugima na mreži.', 'Vježbati procjenu objava i korake „snimi – blokiraj – prijavi – reci“.'],
      ishodi: ['objasniti zašto se objava ne može „vratiti“', 'razvrstati objave na prihvatljive i neprihvatljive', 'navesti četiri koraka kod uznemiravanja i kome se mogu obratiti'],
      metode: 'Demonstracija s pastom za zube, semafor objava (rad u grupama), razgovor',
      sredstva: 'Pasta za zube i tanjir, kartice situacija (podijeliti tuđu sliku bez pitanja; komentar „ružna si“; proslijediti ponižavajuću sliku ili snimak; objaviti rezultat utakmice; grupa u kojoj se ismijava drug; poslati čestitku), radni list „Semafor objava“',
      tok: [
        UVOD('Napomenuti da se na radionici ne govori o stvarnim osobama i događajima iz škole.'),
        e('Zagrijavanje: pasta za zube', 5, 'Učenik istisne pastu na tanjir, pa je pokuša vratiti u tubu. Isto je s objavom ili porukom – kad ode, ne može se vratiti.', 'Posmatraju, povezuju s objavama.'),
        e('Glavna aktivnost: semafor objava', 22, 'Grupe svrstavaju kartice u crveno (nikad), žuto (razmisli, pitaj) i zeleno (u redu). Razgovor o pristanku: tuđu sliku objavljujem samo uz dozvolu; ne prosljeđujem ponižavajuće sadržaje. Kad me neko uznemirava: snimi dokaz – blokiraj – prijavi – reci odrasloj osobi. Uloga promatrača: ne lajkaj, ne prosljeđuj, podrži osobu, prijavi. Naglasiti: pravljenje, posjedovanje i prosljeđivanje intimnih slika maloljetnika je krivično djelo – i za onoga ko prosljeđuje.', 'Svrstavaju kartice, obrazlažu, zapisuju pravila.'),
        e('Refleksija', 8, 'Zašto ljudi na mreži pišu ono što ne bi rekli u lice? Šta možeš uraditi kao promatrač? Kome se u školi i kod kuće možeš obratiti?', 'Razgovaraju, navode osobe od povjerenja.'),
        ZATVARANJE('Jedno pravilo koje ću od danas poštovati na mreži je…', 'pregledaj postavke privatnosti na svom profilu zajedno s roditeljem.'),
      ],
      evaluacija: 'Tačnost svrstavanja kartica, izlazna kartica, pitanja učenika nakon radionice.',
      napomena: 'Ako u školi postoji aktuelan slučaj, radionicu prilagoditi da ne bude „suđenje“ i da se niko ne prepozna. Učenike koji nakon radionice nešto prijave saslušati individualno i postupiti po protokolu.',
      literatura: 'UNICEF (2017). Djeca u digitalnom svijetu; ' + LIT,
    }),
    radniList: {
      naslov: 'Semafor objava',
      uputa: 'Upiši primjere objava i poruka u boju koja im odgovara. Zatim označi svoja pravila na mreži.',
      dijelovi: [
        { tip: 'okviri', kolone: 3, visina: 34, stavke: [{ naslov: '🔴 Nikad', pomoc: 'povređuje ili je zabranjeno', boja: '#d64545' }, { naslov: '🟡 Razmisli i pitaj', pomoc: 'treba dozvola', boja: '#e8a33a' }, { naslov: '🟢 U redu', pomoc: 'poštuje druge', boja: '#2f7d6b' }] },
        { tip: 'kvadratici', naslov: 'Moja pravila na mreži', stavke: ['Pitam prije nego objavim tuđu sliku', 'Ne prosljeđujem ponižavajuće sadržaje', 'Ne pišem ono što ne bih rekao/la u lice', 'Profil mi je privatan', 'Ne dijelim lozinku', 'Ne šaljem svoje slike nepoznatima', 'Snimim dokaz, blokiram, prijavim i kažem odraslom', 'Podržim onoga koga ismijavaju'] },
        { tip: 'linije', pitanje: 'Kome se mogu obratiti (kod kuće i u školi):', broj: 2 },
      ],
    },
  },

  // ================= MODUL C – Pametno razmišljanje =================
  {
    id: 'c1', modul: 'C', broj: 11, ikona: '🎯', naziv: 'Trening pažnje', kompetencija: 'Kognitivne vještine (izvršne funkcije)', razredi: '3.–9. razred', oblast: 'Tehnike učenja',
    izlaznaKartica: 'Moj najveći „kradljivac pažnje“ je…, a pobijediću ga tako što ću…',
    zadatak: 'uči 25 minuta bez mobitela, pa napravi pauzu 5 minuta – barem dva puta ove sedmice.',
    prilagodba: 'Mlađi: tablice 3×3 i 4×4, „Simon kaže“. Stariji: podijeljena pažnja i „multitasking“ mit.',
    priprema: priprema({
      tema: 'Trening pažnje – Schulte tablica, Stroop i kradljivci pažnje',
      cilj: 'Učenici vježbaju usmjerenu pažnju i kontrolu impulsa i prepoznaju šta im remeti koncentraciju.',
      zadaci: ['Upoznati vrste pažnje i ulogu pažnje u učenju.', 'Razvijati samodisciplinu i odgovoran odnos prema mobitelu.', 'Vježbati pažnju kroz Schulte tablicu, Stroop zadatak i igru „zuj“.'],
      ishodi: ['izmjeriti i poboljšati vrijeme na Schulte tablici', 'objasniti zašto je Stroop zadatak težak', 'navesti tri kradljivca pažnje i način da ih smanje'],
      metode: 'Igre pažnje, mjerenje vremena, razgovor, tehnika „pomodoro“',
      sredstva: 'Štoperica (mobitel voditelja), radni list s dvije Schulte tablice i Stroop zadatkom, olovke',
      tok: [
        UVOD('Na prvoj radionici modula C učenici popune samoprocjenu SEL vještina i, po želji, upitnik „Kako učim“.'),
        e('Zagrijavanje: zuj', 6, 'Brojanje u krugu; umjesto broja djeljivog s 3 (ili koji sadrži 3) kaže se „zuj“. Ko pogriješi, kreće se ispočetka.', 'Igraju, prate pravila.'),
        e('Glavna aktivnost: Schulte i Stroop', 21, 'Schulte tablica: pronaći brojeve 1–25 redom, prstom, što brže; tri pokušaja, upisati vrijeme. Stroop: izgovoriti BOJU kojom je riječ napisana, a ne riječ. Razgovor: zašto mozak „griješi“? Kradljivci pažnje: mobitel, buka, glad, umor, brige. Tehnika 25 + 5 („pomodoro“).', 'Rade tablice, mjere vrijeme, upoređuju napredak, navode kradljivce.'),
        e('Refleksija', 8, 'Da li se vrijeme poboljšalo u trećem pokušaju? Zašto? Šta vam najviše krade pažnju dok učite?', 'Dijele rezultate i zaključke.'),
        ZATVARANJE('Moj najveći „kradljivac pažnje“ je…', 'uči 25 minuta bez mobitela, pa napravi pauzu 5 minuta – barem dva puta ove sedmice.'),
      ],
      evaluacija: 'Napredak u vremenu na Schulte tablici, izlazna kartica.',
      napomena: 'Naglasiti da je cilj lični napredak, ne takmičenje. Učenike s izraženim teškoćama pažnje pratiti (SNAP-IV, razgovor s nastavnicima).',
      literatura: 'Diamond, A. (2013). Executive functions. Annual Review of Psychology, 64, 135–168.',
    }),
    radniList: {
      naslov: 'Trening pažnje',
      uputa: 'Pokaži prstom brojeve od 1 do 25 redom, što brže. Upiši vrijeme za svaki pokušaj. Zatim izgovori BOJU svake riječi.',
      dijelovi: [
        { tip: 'schulte', seme: 7 },
        { tip: 'tabela', kolone: ['Pokušaj', 'Tablica 1 (sekunde)', 'Tablica 2 (sekunde)'], redova: 2 },
        { tip: 'stroop' },
        { tip: 'kvadratici', naslov: 'Moji kradljivci pažnje', stavke: ['mobitel', 'televizor', 'buka', 'glad ili žeđ', 'umor', 'brige', 'brat ili sestra', 'dosada'] },
      ],
    },
  },
  {
    id: 'c2', modul: 'C', broj: 12, ikona: '🧠', naziv: 'Kako mozak pamti', kompetencija: 'Kognitivne vještine (pamćenje)', razredi: '3.–9. razred', oblast: 'Tehnike učenja',
    izlaznaKartica: 'Tehnika pamćenja koju ću isprobati za školu je…',
    zadatak: 'nauči jednu definiciju ili listu iz škole pomoću priče ili puta.',
    prilagodba: 'Mlađi: 8 predmeta i slikovne priče. Stariji: „memorijska palata“ za historiju i biologiju, akronimi za hemiju.',
    priprema: priprema({
      tema: 'Kako mozak pamti – tehnike pamćenja',
      cilj: 'Učenici upoznaju kako funkcioniše pamćenje i isprobavaju tehnike koje povećavaju broj zapamćenih informacija.',
      zadaci: ['Upoznati radnu i dugoročnu memoriju i zašto zaboravljamo.', 'Razvijati samopouzdanje u učenju („mogu naučiti kako se uči“).', 'Isprobati grupisanje, priču, put (memorijsku palatu) i akronime.'],
      ishodi: ['objasniti razliku između radne i dugoročne memorije', 'primijeniti barem dvije tehnike pamćenja', 'uporediti rezultat prije i poslije tehnike'],
      metode: 'Kimova igra, lanac riječi, eksperiment „prije i poslije“, rad u parovima',
      sredstva: '15 sitnih predmeta i krpa, radni list s listom od 12 riječi, štoperica',
      tok: [
        UVOD(''),
        e('Zagrijavanje: Kimova igra', 6, 'Na stolu 15 predmeta, jedna minuta gledanja, pa se pokriju. Učenici zapisuju koliko se sjete.', 'Gledaju, zapisuju, broje.'),
        e('Glavna aktivnost: tehnike pamćenja', 21, 'Lanac „Idem na pijacu i kupujem…“ (svako ponovi sve prethodno i doda jedno). Kratko objasniti radnu memoriju (7 ± 2 stavke). Eksperiment: lista od 12 riječi – 1 minuta učenja, zapisati. Zatim tehnike: grupisanje u kategorije, smiješna priča koja povezuje riječi, put od kuće do škole s riječima na mjestima, akronim. Nova lista, nova tehnika – uporediti rezultat.', 'Igraju lanac, rade eksperiment, primjenjuju tehnike, upoređuju rezultat.'),
        e('Refleksija', 8, 'Koja tehnika je najviše pomogla? Zašto mozak bolje pamti priče i slike nego liste? Kako ovo iskoristiti za kontrolni?', 'Dijele rezultate.'),
        ZATVARANJE('Tehnika pamćenja koju ću isprobati za školu je…', 'nauči jednu definiciju ili listu iz škole pomoću priče ili puta.'),
      ],
      evaluacija: 'Razlika u broju zapamćenih riječi prije i poslije tehnike, izlazna kartica.',
      literatura: 'Dunlosky, J. i sar. (2013). Psychological Science in the Public Interest, 14(1), 4–58.',
    }),
    radniList: {
      naslov: 'Moje pamćenje – prije i poslije',
      uputa: 'Prva lista: gledaj 1 minutu, pokrij i zapiši koliko se sjetiš. Druga lista: upotrijebi tehniku (priča ili put), pa zapiši.',
      dijelovi: [
        { tip: 'lista', naslov: 'Lista 1', stavke: ['traktor, jabuka, olovka, oblak, mačka, kišobran', 'most, sat, lopta, cipela, hljeb, ključ'] },
        { tip: 'linije', pitanje: 'Zapamtio/la sam (lista 1):', broj: 2 },
        { tip: 'lista', naslov: 'Lista 2', stavke: ['krava, prozor, gitara, mlijeko, raketa, čarapa', 'knjiga, rijeka, bicikl, šešir, med, vrata'] },
        { tip: 'linije', pitanje: 'Moja priča ili put za listu 2:', broj: 3 },
        { tip: 'linije', pitanje: 'Zapamtio/la sam (lista 2):', broj: 2 },
        { tip: 'lista', naslov: 'Tehnike pamćenja', stavke: ['Grupisanje: složi riječi u kategorije (životinje, hrana, stvari).', 'Priča: poveži riječi u smiješnu priču.', 'Put: „postavi“ riječi na mjesta na putu od kuće do škole.', 'Akronim: od prvih slova napravi riječ.'] },
      ],
    },
  },
  {
    id: 'c3', modul: 'C', broj: 13, ikona: '📚', naziv: 'Pametno učenje', kompetencija: 'Kognitivne vještine (metakognicija)', razredi: '5.–9. razred', oblast: 'Tehnike učenja',
    izlaznaKartica: 'Od sada ću umjesto ponovnog čitanja…',
    zadatak: 'za sljedeći kontrolni uči po planu: prisjećanje i ponavljanje u razmacima.',
    prilagodba: 'Mlađi (5.): plan za jedan predmet, „mali kontrolni za sebe“. Stariji: priprema za prijemni i velike cjeline.',
    priprema: priprema({
      tema: 'Pametno učenje – tehnike koje zaista djeluju',
      cilj: 'Učenici upoznaju djelotvorne tehnike učenja (prisjećanje, ponavljanje u razmacima, objašnjavanje) i prave sedmični plan učenja.',
      zadaci: ['Upoznati tehnike učenja potvrđene istraživanjima i česte zablude.', 'Razvijati odgovornost i samostalnost u učenju.', 'Vježbati prisjećanje i izradu plana učenja.'],
      ishodi: ['objasniti zašto je prisjećanje bolje od ponovnog čitanja', 'primijeniti tehniku „objasni kao nastavnik“', 'napraviti realan sedmični plan učenja'],
      metode: 'Kviz „mit ili činjenica“, vježba prisjećanja u parovima, izrada plana',
      sredstva: 'Kratak tekst iz udžbenika (pola strane), radni list „Moj plan učenja“; po želji upitnik „Kako učim“ iz appa',
      tok: [
        UVOD(''),
        e('Zagrijavanje: mit ili činjenica', 6, 'Tvrdnje: „Čitanje lekcije pet puta je najbolji način učenja“ (mit), „Ispitivanje sebe pomaže pamćenju“ (činjenica), „Učenje cijelu noć prije kontrolnog je djelotvorno“ (mit), „Pauze pomažu“ (činjenica). Učenici dižu zeleni ili crveni karton.', 'Glasaju i obrazlažu.'),
        e('Glavna aktivnost: tehnike i plan', 21, 'Pet tehnika: 1) prisjećanje – zatvori knjigu i zapiši sve što znaš; 2) ponavljanje u razmacima – dan 1, 2, 4, 7; 3) objasni kao nastavnik; 4) 25 + 5 minuta; 5) miješanje zadataka. Vježba: tekst 3 minute, zatvoriti, zapisati sve što se sjećaju, pa u paru objasniti jedno drugom. Svako pravi sedmični plan učenja.', 'Čitaju, prisjećaju se, objašnjavaju u paru, prave plan.'),
        e('Refleksija', 8, 'Kako je bilo prisjećati se bez knjige? Zašto je to „teže, ali bolje“? Šta u vašem planu je realno, a šta previše?', 'Dijele planove.'),
        ZATVARANJE('Od sada ću umjesto ponovnog čitanja…', 'za sljedeći kontrolni uči po planu: prisjećanje i ponavljanje u razmacima.'),
      ],
      evaluacija: 'Izlazna kartica, kvalitet sedmičnog plana; nakon 4 sedmice ponoviti upitnik „Kako učim“.',
      literatura: 'Dunlosky, J. i sar. (2013). Psychological Science in the Public Interest, 14(1), 4–58; Brown, P. C., Roediger, H. L. i McDaniel, M. A. (2014). Make it stick.',
    }),
    radniList: {
      naslov: 'Moj plan učenja',
      uputa: 'Upiši šta ćeš učiti svaki dan i koliko dugo. Planiraj prisjećanje i ponavljanje, ne samo čitanje.',
      dijelovi: [
        { tip: 'kvadratici', naslov: 'Tehnike koje ću koristiti', stavke: ['Prisjećanje: zatvorim knjigu i zapišem šta znam', 'Ponavljanje u razmacima (dan 1, 2, 4, 7)', 'Objasnim kao nastavnik', '25 minuta učenja + 5 minuta pauze', 'Miješam različite zadatke', 'Napravim pitanja i odgovorim na njih'] },
        { tip: 'tabela', kolone: ['Dan', 'Predmet', 'Šta tačno?', 'Koliko min?', '✔'], redova: 7, primjer: ['Ponedjeljak', 'Biologija', 'Ćelija – prisjećanje', '25', ''] },
        { tip: 'linije', pitanje: 'Moj cilj ove sedmice:', broj: 2 },
      ],
    },
  },
  {
    id: 'c4', modul: 'C', broj: 14, ikona: '🧩', naziv: 'Problem kao tim', kompetencija: 'Kognitivne vještine (rješavanje problema) i saradnja', razredi: '4.–9. razred', oblast: 'Komunikacija i saradnja',
    izlaznaKartica: 'Moja uloga u timu danas je bila…, a sljedeći put bih…',
    zadatak: 'riješi jedan problem kod kuće ili u školi po pet koraka i zapiši kako je išlo.',
    prilagodba: 'Mlađi: toranj od kocki ili čaša, jednostavnije zagonetke. Stariji: ograničeni resursi i „budžet“ za materijal.',
    priprema: priprema({
      tema: 'Problem kao tim – najviši toranj',
      cilj: 'Učenici primjenjuju korake rješavanja problema i vježbaju saradnju i podjelu uloga u timu.',
      zadaci: ['Upoznati pet koraka rješavanja problema.', 'Razvijati saradnju, uvažavanje ideja i odgovornost u timu.', 'Vježbati planiranje, isprobavanje i ispravljanje rješenja.'],
      ishodi: ['primijeniti pet koraka na zadatak', 'preuzeti ulogu u timu', 'procijeniti šta je timu pomoglo, a šta odmoglo'],
      metode: 'Logička zagonetka, timski izazov, refleksija',
      sredstva: 'Za svaki tim: 20 listova papira A4 i 1 m selotejpa; metar; radni list „Problem kao tim“',
      tok: [
        UVOD(''),
        e('Zagrijavanje: zagonetka', 6, 'Seljak mora prevesti vuka, kozu i kupus preko rijeke čamcem u koji staje samo jedno. Vuk ne smije ostati s kozom, ni koza s kupusom. Kako? Učenici rješavaju u parovima.', 'Rješavaju i objašnjavaju korake.'),
        e('Glavna aktivnost: najviši toranj', 21, 'Pet koraka na tabli: 1. Šta je tačno problem? 2. Ideje (bez kritike). 3. Izaberi. 4. Planiraj i podijeli uloge. 5. Probaj i provjeri. Timovi od četiri: vođa vremena, graditelj, provjerivač, zapisničar. 3 min planiranja bez dodirivanja papira, 12 min gradnje samostojećeg tornja. Mjerenje.', 'Planiraju, dijele uloge, grade, mjere.'),
        e('Refleksija', 8, 'Koji korak je vašem timu bio najvažniji? Šta biste uradili drugačije? Kako ste odlučivali kad niste bili složni?', 'Razgovaraju u timovima, pa svi zajedno.'),
        ZATVARANJE('Moja uloga u timu danas je bila…', 'riješi jedan problem kod kuće ili u školi po pet koraka i zapiši kako je išlo.'),
      ],
      evaluacija: 'Posmatranje saradnje (svi uključeni, uvažavanje ideja), refleksija tima, izlazna kartica.',
      napomena: 'Pratiti učenike koji ostaju po strani i dati im ulogu. Pobjednik nije važan – važno je šta je tim naučio.',
    }),
    radniList: {
      naslov: 'Problem kao tim',
      uputa: 'Zapiši korake vašeg tima, uloge i zaključke. Riješi zagonetke kod kuće.',
      dijelovi: [
        { tip: 'koraci', stavke: ['Šta je tačno problem?', 'Ideje – bez kritike', 'Izaberi najbolju', 'Planiraj i podijeli uloge', 'Probaj i provjeri'] },
        { tip: 'tabela', kolone: ['Uloga', 'Ime', 'Šta je radio/la'], redova: 4, primjer: ['Vođa vremena', '', 'pazi na vrijeme'] },
        { tip: 'lista', naslov: 'Zagonetke za kod kuće', stavke: ['Kako izmjeriti tačno 4 litre vode ako imaš posude od 3 i 5 litara?', 'Imaš 9 kuglica, jedna je teža. Kako je naći s dva mjerenja na vagi?', 'Koji broj nedostaje: 2, 6, 12, 20, 30, ?'] },
        { tip: 'linije', pitanje: 'Sljedeći put bismo uradili drugačije:', broj: 2 },
      ],
    },
  },
  {
    id: 'c5', modul: 'C', broj: 15, ikona: '🚦', naziv: 'STOP – RAZMISLI – KRENI', kompetencija: 'Odgovorno odlučivanje', razredi: '4.–9. razred', oblast: 'Socio-emocionalno učenje',
    izlaznaKartica: 'Način na koji mi je najlakše reći „ne“ je…',
    zadatak: 'kod jedne odluke ove sedmice prođi kroz semafor i zapiši šta si odlučio/la.',
    prilagodba: 'Mlađi: semafor od papira i jednostavne dileme. Stariji: odluke o upisu u srednju školu, pritisak vršnjaka, cigarete i alkohol.',
    priprema: priprema({
      tema: 'STOP – RAZMISLI – KRENI: odgovorne odluke',
      cilj: 'Učenici uče model promišljenog donošenja odluka i vježbaju odupiranje pritisku vršnjaka.',
      zadaci: ['Upoznati model semafora i razliku između brzih i promišljenih odluka.', 'Razvijati odgovornost za posljedice vlastitih odluka.', 'Vježbati procjenu mogućnosti i posljedica i pet načina da se kaže „ne“.'],
      ishodi: ['primijeniti tri koraka semafora na dilemu', 'navesti posljedice izbora za sebe i druge', 'pokazati dva načina odbijanja pritiska'],
      metode: 'Razgovor, rad u grupama s karticama dilema, igra uloga',
      sredstva: 'Crveni, žuti i zeleni papir (semafor), kartice dilema (drugovi nagovaraju na bježanje s časa; nađeš novčanik; drug traži da mu daš zadaću; nagovaraju te da probaš cigaretu; vidiš da se nekome rugaju), radni list „Semafor odluka“',
      tok: [
        UVOD('Ovo je posljednja radionica programa: učenici ponovo popune samoprocjenu SEL vještina (poslije).'),
        e('Zagrijavanje: brza ili spora odluka?', 5, 'Primjeri odluka (šta obući, da li prepisati na testu, kojoj srednjoj školi se upisati) – koje se donose brzo, a koje traže razmišljanje?', 'Razvrstavaju odluke i obrazlažu.'),
        e('Glavna aktivnost: semafor i reći „ne“', 22, 'Semafor: CRVENO – STOP, smiri se i reci šta je problem; ŽUTO – RAZMISLI: koje su mogućnosti i šta se može desiti meni i drugima; ZELENO – KRENI: izaberi i poslije provjeri kako je bilo. Grupe prolaze kroz kartice dilema. Zatim pet načina da se kaže „ne“: „Ne, hvala“; promijeni temu; predloži nešto drugo; otiđi; reci istinu („Ne želim nevolje“). Kratka igra uloga.', 'Rade u grupama, popunjavaju semafor, glume odbijanje.'),
        e('Refleksija', 8, 'Zašto je teško reći „ne“ prijateljima? Šta pravi prijatelj radi kad kažeš „ne“? Koju veliku odluku uskoro donosite (npr. srednja škola)?', 'Razgovaraju.'),
        ZATVARANJE('Način na koji mi je najlakše reći „ne“ je…', 'kod jedne odluke ove sedmice prođi kroz semafor i zapiši šta si odlučio/la.'),
      ],
      evaluacija: 'Kvalitet analize dilema, izlazna kartica, poređenje samoprocjene SEL vještina prije i poslije programa.',
      napomena: 'Završiti program svečano: zahvalnice učesnicima „Akademije vještina“ i kratka evaluacija cijelog programa (šta im je najviše koristilo).',
    }),
    radniList: {
      naslov: 'Semafor odluka',
      uputa: 'Izaberi dilemu i prođi kroz semafor. Upiši mogućnosti i posljedice za sebe i za druge.',
      dijelovi: [
        { tip: 'okviri', kolone: 3, visina: 30, stavke: [{ naslov: '🔴 STOP', pomoc: 'Smiri se. Šta je problem?', boja: '#d64545' }, { naslov: '🟡 RAZMISLI', pomoc: 'Mogućnosti i posljedice?', boja: '#e8a33a' }, { naslov: '🟢 KRENI', pomoc: 'Šta biram? Kako je bilo?', boja: '#2f7d6b' }] },
        { tip: 'tabela', kolone: ['Mogućnost', 'Posljedica za mene', 'Posljedica za druge'], redova: 3 },
        { tip: 'kvadratici', naslov: 'Načini da kažem „ne“', stavke: ['„Ne, hvala.“', 'Promijenim temu', 'Predložim nešto drugo', 'Odem', 'Kažem istinu: „Ne želim nevolje.“', 'Pozovem prijatelja da ide sa mnom'] },
      ],
    },
  },
];

export function radionicaPrograma(id: string): RadionicaPrograma | undefined {
  return RADIONICE_PROGRAMA.find((r) => r.id === id);
}

/** Priprema za print: izlazna kartica, zadatak i prilagodba idu u evaluaciju i napomenu. */
export function pripremaZaPrint(r: RadionicaPrograma, razred = '', datum = ''): PripremaRadionice {
  return {
    ...r.priprema,
    razred,
    datum,
    evaluacija: `${r.priprema.evaluacija}\nIzlazna kartica: „${r.izlaznaKartica}“\nZadatak sedmice: ${r.zadatak.charAt(0).toUpperCase()}${r.zadatak.slice(1)}`,
    napomena: [r.priprema.napomena, `Prilagodba uzrastu: ${r.prilagodba}`, `Program „${PROGRAM.naziv}“, modul ${r.modul}, radionica ${r.broj}/15 · ${r.kompetencija} · ${r.razredi}`].filter(Boolean).join('\n'),
  };
}

/** Deterministički raspored brojeva 1–25 za Schulte tablicu. */
export function schulte(seme: number, n = 5): number[] {
  const niz = Array.from({ length: n * n }, (_, i) => i + 1);
  let s = seme * 9301 + 49297;
  for (let i = niz.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [niz[i], niz[j]] = [niz[j], niz[i]];
  }
  return niz;
}
