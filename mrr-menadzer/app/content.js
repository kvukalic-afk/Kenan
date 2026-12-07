/* Sadržaj sistema: odluke, plan, blueprint, pravila, playbooki. Stanje (odluke, statusi, brojke) živi u bazi, ne ovdje. */
const C={START:'2026-12-06',CEIL:500,KM:1.95583};

C.PH=[
 {id:0,n:'Temelji',d:'Dan 0–3'},{id:1,n:'Dobavljač i usklađenost',d:'Dan 1–10'},{id:2,n:'Shop i kreative',d:'Dan 5–14'},
 {id:3,n:'Plaćeni test',d:'Dan 14–28'},{id:4,n:'Go / No-Go',d:'Dan 28–30'},{id:5,n:'Retention test',d:'Dan 30–75'}];

/* ODLUKE: kind = one | many | text | approve. rec = preporuka (Claude). */
C.DEC=[
 {id:'d_market',t:'Tržište za start',q:'Gdje prodajemo prvo?',kind:'one',opts:[
  {id:'bih_cod',l:'BiH, plaćanje pri dostavi (COD), dostava na adresu',d:'Domaći teren: jezik, navika COD-a (46,4% online plaćanja u BiH u 2024.), jeftini oglasi.',rec:1},
  {id:'region',l:'BiH + Srbija + Hrvatska',d:'Isti jezik, oko 13 mil. ljudi; više pravnog posla (Hrvatska je u EU).'},
  {id:'eu',l:'EU zemlja (PL/IT/ES/AT)',d:'Veće tržište, ali treba EU operator, notifikacija, lokalni jezik i skuplji oglasi.'}]},
 {id:'d_country',t:'Zemlja za dropshipping (poslije BiH)',q:'Koju drugu zemlju testiramo kad BiH prođe validaciju?',why:'Tab Zemlje pokazuje bodove i mijenja se s tvojim prioritetima. Uz budžet do 500 € i bez EU firme, druga zemlja ima smisla tek nakon BiH testa.',kind:'one',opts:[
  {id:'rs_hr',l:'Srbija / Hrvatska',d:'Isti jezik, COD navika, Srbija ima najniži CPM (oko $2,77).',rec:1},
  {id:'pl',l:'Poljska',d:'Najbolji niskobudžetni EU kandidat: oko 17,4 mil. muškaraca, CPM oko $5,55. Plaćanje: BLIK i bankovni prijenos dominiraju.'},
  {id:'it',l:'Italija',d:'Oko 28,7 mil. muškaraca; u studiji 8 zemalja ima najvišu prijavljenu učestalost ED (48,6%). Jaka konkurencija.'},
  {id:'es',l:'Španija',d:'Oko 24 mil. muškaraca; CPM oko $6,65.'},
  {id:'at',l:'Austrija',d:'Malo tržište (oko 4,5 mil. muškaraca), najskuplji oglasi (CPM oko $8,63).'}]},
 {id:'d_model',t:'Model realizacije u BiH',q:'Kako roba stiže do kupca u BiH?',why:'Proizvod mora biti dozvoljen za tržište BiH. Prijedlog pravilnika o dodacima ishrani još nije usvojen: prema njemu zahtjev podnosi subjekt registrovan u BiH ministarstvu zdravstva entiteta, a do tada važe starija pravila (provjeri s ministarstvom šta tačno traže). Direktna dostava iz EU kupcu ne uklanja tu obavezu, a nosi carinu, PDV i dug rok.',kind:'one',opts:[
  {id:'local_dropship',l:'Regionalni/lokalni dobavljač s prijavljenim proizvodom + COD kurir',d:'Bez zaliha i bez uvoza: dobavljač pakuje, kurir naplaćuje pouzeće.',rec:1},
  {id:'import_pl',l:'Uvoz serije preko BiH firme (private label)',d:'Bolja marža i vlastiti brend, ali minimalna količina, uvoz (PDV 17%) i prijava proizvoda. Ne stane u 500 €.'},
  {id:'direct_eu',l:'Dobavljač iz EU šalje direktno kupcu u BiH',d:'Rizik: neprijavljen proizvod, carina i PDV, rok 7–14 dana, povrati. Ne preporučujem.'},
  {id:'cn_dropship',l:'Kina: dropshipping ili mali proizvođač s vlastitim brendom (CJ i slično)',d:'Brendiranje od malih količina, ali dostava, carina (oko 10%) i PDV 17%, skriveni lijekovi u kategoriji i nema pouzeća. Samo uz uzorak i laboratoriju.'}]},
 {id:'d_cat',t:'Kategorija',q:'Koja je glavna kategorija?',kind:'one',opts:[
  {id:'men_vitality',l:'Muška vitalnost i zdravlje (usklađeno s propisima)',d:'Pozicioniranje: energija, normalna plodnost i nivo testosterona uz odobrene tvrdnje. Ne „potencija“.',rec:1},
  {id:'sleep_mg',l:'Magnezij: san i stres',d:'Niži regulatorni rizik, šira publika.'},
  {id:'creatine',l:'Kreatin',d:'Odobrena EU tvrdnja (3 g/dan); manje se poklapa s tvojim fokusom.'},
  {id:'body_care',l:'Njega tijela (kozmetika)',d:'Lakša regulativa, slabiji retention.'}]},
 {id:'d_hero',t:'Hero proizvod (prvi SKU)',q:'Koji proizvod vodi shop?',why:'Hero nosi većinu reklamnog budžeta. Biram ga prema odobrenim tvrdnjama, a ne prema onome što konkurenti obećavaju.',kind:'one',opts:[
  {id:'zn_se_d3',l:'Cink + selen + vitamin D3 + B6 (60 kapsula)',d:'Odobreno: normalna plodnost i reprodukcija, održavanje normalnog nivoa testosterona (cink), normalna spermatogeneza (selen), regulacija hormonske aktivnosti (B6).',rec:1},
  {id:'mg_sleep',l:'Magnezij bisglicinat (san, umor)',d:'Odobreno: smanjenje umora i malaksalosti, normalna psihološka funkcija.'},
  {id:'b_complex',l:'B-kompleks (energija)',d:'Odobreno: smanjenje umora i malaksalosti (B6, B12, folat).'},
  {id:'creatine_gummy',l:'Kreatin (gummy)',d:'3 g/dan; format kao diferencijacija.'}]},
 {id:'d_avatar',t:'Ulazni avatar (Entry Opportunity)',q:'Kroz koju jednu ciljnu grupu ulazimo?',why:'PDF: ne moraš odmah prodavati svima. Biraš veliko tržište, ulaziš kroz jednu specifičnu grupu i kasnije širiš brend. U tabeli konkurenata većina brendova za muškarce cilja dob 40–70 i probleme; grupa 30–55 s fokusom na energiju i rutinu je manje pokrivena (tab Prilike).',kind:'one',opts:[
  {id:'m35_55',l:'Muškarci 35–55: energija i dnevna rutina',d:'Radno aktivni, često s porodicom; kupuju i žene za partnera. Najviše odobrenih tvrdnji (cink, selen, D3, B6).',rec:1},
  {id:'m28_40',l:'Muškarci 28–40: planiranje porodice',d:'Zanimljiv angle (normalna plodnost), ali veći reklamni rizik: Meta ograničava oglase o reproduktivnom zdravlju.'},
  {id:'m50',l:'Muškarci 50+: aktivan život',d:'Angle iz PDF-a (ostati fizički aktivan). Više konkurencije u tabeli i veći rizik da se tekst približi bolestima.'},
  {id:'f_partner',l:'Žene 30–50 koje kupuju za partnera ili oca',d:'Angle iz PDF-a: porodica i briga. Drugačiji kanali i poruka.'}]},
 {id:'d_format',t:'Format proizvoda',q:'Kapsula ili gummy za prvi test?',why:'PDF: promijeni format, ne sastojak (Grüns, Create Wellness). U klasteru „Men’s drive & erections“ 5 od 6 brendova koristi kapsule ili softgels, a samo jedan gummy. Gummy je jasna diferencijacija, ali teže drži dozu cinka, selena i D3, skuplji je i osjetljiviji na toplotu u transportu.',kind:'one',opts:[
  {id:'caps',l:'Kapsule (60 kom)',d:'Najlakše naći dobavljača s CoA i stabilnim dozama; najniža nabavna cijena. Razlika dolazi iz avatara, anglea i mehanizma (transparentnost). Traži ponudu i za gummy.',rec:1},
  {id:'gummy',l:'Gummy',d:'Format kao diferencijacija. Provjeri dozu, rok trajanja, šećer i minimalnu količinu.'},
  {id:'sachet',l:'Vrećice (stick) ili šumeće tablete',d:'Rijedak format u tom klasteru; više logističkih komplikacija i viša cijena.'}]},
 {id:'d_range',t:'Asortiman na startu (do 3 SKU)',q:'Šta ulazi u shop na početku?',why:'Budžet do 500 € ne trpi više od 3 SKU: jedan hero i dvije pratnje.',kind:'many',opts:[
  {id:'zn_se_d3',l:'Muška vitalnost (cink + selen + D3 + B6)',rec:1},
  {id:'mg_sleep',l:'Magnezij: san i smirenje',rec:1},
  {id:'b_complex',l:'B-kompleks: energija',rec:1},
  {id:'hair',l:'Kosa i nokti (cink + selen)'},
  {id:'creatine_gummy',l:'Kreatin gummy'}]},
 {id:'d_budget',t:'Maksimalni gubitak',q:'Koliko smijemo izgubiti na testu?',kind:'one',opts:[
  {id:'b500',l:'Do 500 € (oko 978 KM)',d:'Samo validacija, bez zaliha.',rec:1},{id:'b2000',l:'500–2.000 €'},{id:'b5000',l:'2.000–5.000 €'}]},
 {id:'d_entity',t:'Pravni subjekt',q:'Imaš li registrovan obrt ili firmu za trgovinu?',why:'Bez registrovanog subjekta nema legalne prodaje, računa ni ugovora s kurirom.',kind:'one',opts:[
  {id:'have',l:'Imam s.p. ili d.o.o.'},
  {id:'open_sp',l:'Otvaram s.p. (obrt)',d:'Obično najbrže i najjeftinije; potvrdi s knjigovođom.',rec:1},
  {id:'none_test',l:'Test bez firme (samo lista čekanja, bez naplate)',d:'Možeš mjeriti interes, ali ne smiješ naplaćivati.'}]},
 {id:'d_name',t:'Naziv branda',q:'Kako se zove brend?',why:'Pokreni playbook „Imena branda“ u tabu AI i upiši izabrani naziv.',kind:'text',ph:'Izabrani naziv'},
 {id:'d_platform',t:'Platforma shopa',q:'Gdje gradimo shop?',kind:'one',opts:[
  {id:'shopify',l:'Shopify',d:'Probna prodavnica je odobrena. COD ide kao ručni način plaćanja. Provjeri aktuelni mjesečni plan.',rec:1},
  {id:'woo',l:'WooCommerce (WordPress)',d:'Jeftiniji hosting, više tehničkog posla.'},
  {id:'landing',l:'Jedna stranica + forma narudžbe',d:'Najbrže za test, slabije za rast.'}]},
 {id:'d_supplier',t:'Dobavljač',q:'Koji dobavljač ide u test?',why:'Odlučuje se poslije ponuda, certifikata analize i uzorka. Tab Proizvod → Dobavljači.',kind:'text',ph:'Naziv dobavljača'},
 {id:'d_price',t:'Cijena i ponuda',q:'Cijena 1 / 2 / 3 kutije (KM)?',why:'Odlučuje se poslije nabavne cijene i kalkulacije u tabu Finansije. Uporedi s domaćim ponudama u tabu Prilike (OLX, 6. 12. 2026: dva oglasa imaju 55 / 85 / 100 KM s besplatnom dostavom i pouzećem).',kind:'text',ph:'npr. 59 / 99 / 139'},
 {id:'d_spend',t:'ODOBRENJE: reklamni budžet',q:'Odobravaš li potrošnju do 300 € (oko 587 KM) na plaćene reklame u 14 dana?',why:'Novac uplaćuješ ti, na svom Meta nalogu. Ništa ne pokrećem bez tvog „da“. Prije toga moraju biti gotovi: provjera tvrdnji, shop, potvrda narudžbi i kurir.',kind:'approve',gate:'novac'},
 {id:'d_p_gmail',t:'Dozvola: Gmail nacrti',q:'Smijem praviti nacrte mailova (dobavljači, kuriri, Agencija). Ništa ne šaljem.',kind:'approve',perm:1},
 {id:'d_p_weekly',t:'Dozvola: sedmični pregled',q:'Smijem svakog ponedjeljka pročitati stanje aplikacije i pripremiti plan sedmice.',kind:'approve',perm:1},
 {id:'d_p_shop',t:'Dozvola: Shopify probna prodavnica',q:'Smijem napraviti probnu (preview) prodavnicu, bez objave i bez plaćanja.',kind:'approve',perm:1},
 {id:'d_p_creative',t:'Dozvola: generisanje kreativa',q:'Smijem generisati slike/video/glas za reklame (troši kredite); prije svakog javljam cijenu.',kind:'approve',perm:1}];

/* PLAN: o = ti | claude | zajedno; d = dan roka; dep = odluke koje moraju biti donesene; pb = playbook; tab = povezani tab */
C.TASKS=[
 {id:'t01',ph:0,o:'claude',d:0,pre:1,x:'Istraživanje: zemlje, zakon o suplementima, pravila Meta reklama',n:'Završeno. Izvori su u tabovima Zemlje i Usklađenost.'},
 {id:'t02',ph:0,o:'claude',d:0,pre:1,x:'Aplikacija + baza 61 konkurenta + blueprint',n:'Gotovo.'},
 {id:'t03',ph:0,o:'claude',d:0,x:'Gmail nacrti: dobavljači, kuriri, Agencija za sigurnost hrane, laboratorija',n:'Nacrti su u tvom Gmailu (Nacrti). Ništa nije poslano.'},
 {id:'t04',ph:0,o:'ti',d:1,x:'Pregledaj tab Odluke: potvrdi ili promijeni preporuke (model, zemlja, hero, asortiman)',tab:'odluke',n:'Svaka kartica ima preporuku i razlog. „Prihvati preporuku“ je jedan klik.'},
 {id:'t05',ph:0,o:'ti',d:3,x:'Status firme: ako nemaš s.p./d.o.o., pokreni registraciju',dep:['d_entity'],n:'Pitaj knjigovođu ili općinu za obrt (trgovina na malo putem interneta): troškovi i rok. Trebaju ti lična karta, adresa i poslovni račun u banci. Prema Prijedlogu pravilnika zahtjev za stavljanje dodatka na tržište može podnijeti samo subjekt registrovan u BiH.'},
 {id:'t06',ph:0,o:'claude',d:2,x:'10 prijedloga imena branda',dep:['d_hero'],pb:'names',n:'Pokreni playbook „Imena branda“.'},
 {id:'t07',ph:0,o:'ti',d:3,x:'Izaberi ime, kupi domen (oko 12 €) i poslovni email',dep:['d_name'],n:'Provjeri slobodan .ba i .com domen kod registrara. Ne kupuj dok nisi siguran u ime.'},
 {id:'t08',ph:0,o:'ti',d:3,x:'Provjeri domaće tržište: 10 domaćih ponuda (OLX, Instagram, webshopovi, apoteke): cijena, format, tvrdnje',tab:'prilike',pb:'bih_market',n:'Claude je unio 10 oglasa s OLX-a (stranice pročitane 6. 12. 2026.). Ti dodaj ponude s Instagrama, webshopova i apoteka, provjeri cijene i potvrdi poziciju u tabu Prilike.'},
 {id:'t09',ph:0,o:'zajedno',d:4,x:'Unique Mechanism: odgovori na 3 pitanja i provjeri uz Claudea',tab:'prilike',pb:'mechanism',dep:['d_avatar'],n:'Radni list je u tabu Prilike. Mehanizam mora imati vjerodostojnu logiku i dokument iza sebe.'},
 {id:'t10',ph:1,o:'ti',d:2,x:'Pregledaj i pošalji Gmail nacrte (dodaj adrese primalaca i potpis)',n:'Gmail → Nacrti. Odgovore kopiraj u tab Proizvod → Dobavljači.'},
 {id:'t11',ph:1,o:'ti',d:3,x:'Pošalji upit Agenciji za sigurnost hrane BiH i ministarstvu zdravstva svog entiteta; traži pisani odgovor',n:'Prema Prijedlogu pravilnika zahtjev za stavljanje na tržište ide ministarstvu zdravstva entiteta (ili Odjeljenju za zdravstvo Brčko distrikta). Sačuvaj odgovor: to je dokaz da si pitao nadležnog i šta ti je rekao.'},
 {id:'t12',ph:1,o:'ti',d:6,x:'Pozovi 2 kurirske službe: cijena, otkupnina (COD), rok isplate, povrat',n:'Pitaj: cijena pošiljke do 1 kg u BiH, naknada za otkupninu, rok isplate novca, cijena povrata, broj pokušaja dostave, integracija sa Shopify ili CSV, SMS obavijest kupcu.'},
 {id:'t13',ph:1,o:'zajedno',d:8,x:'Unesi ponude dobavljača; Claude ih ocjenjuje po scorecardu',tab:'proizvod',pb:'supplier_score'},
 {id:'t14',ph:1,o:'ti',d:8,x:'Zatraži uzorak i certifikat analize (CoA) uz izjavu da nema nedeklarisanih lijekova',n:'Cilj: dokument po seriji (sastav, mikrobiologija, teški metali) + izjava da nema sildenafila, tadalafila, vardenafila i analoga. Bez toga ne idemo dalje.'},
 {id:'t15',ph:1,o:'zajedno',d:9,x:'Odredi cijenu i ponudu (1/2/3 kutije) u tabu Finansije',dep:['d_supplier'],tab:'finansije'},
 {id:'t16',ph:1,o:'claude',d:9,x:'Provjera usklađenosti sastava i deklaracije prije objave',pb:'compliance_fix',tab:'uskladjenost'},
 {id:'t17',ph:1,o:'zajedno',d:9,x:'Format: kapsula ili gummy. Odluči uz ponude dobavljača (cijena, doza, rok trajanja)',dep:['d_format'],tab:'odluke'},
 {id:'t20',ph:2,o:'claude',d:5,x:'Shopify probna prodavnica (preview): struktura i tema',dep:['d_platform'],n:'Probna prodavnica bez objave; poslije ovog koraka dodajem proizvode kad su cijena i dobavljač potvrđeni.'},
 {id:'t21',ph:2,o:'claude',d:7,x:'Stranica proizvoda + advertorial (uz provjeru tvrdnji)',dep:['d_hero'],pb:'product_page'},
 {id:'t22',ph:2,o:'claude',d:8,x:'10 angleova + 6 skripti za video + 3 statične reklame',pb:'angles'},
 {id:'t23',ph:2,o:'ti',d:9,x:'Odobri tekstove (samo one koji su prošli provjeru tvrdnji)',tab:'uskladjenost'},
 {id:'t24',ph:2,o:'claude',d:9,x:'Nacrt pravnih stranica: uslovi, povrat, privatnost',pb:'legal_pages',n:'Nacrt mora pregledati pravnik prije objave.'},
 {id:'t25',ph:2,o:'ti',d:12,x:'Shopify plan + plaćanje pri dostavi + dostava + domen',dep:['d_platform','d_entity'],n:'Postavke → Plaćanja → ručni način plaćanja „Plaćanje pri dostavi“. Provjeri aktuelnu cijenu plana.'},
 {id:'t26',ph:2,o:'ti',d:10,x:'Meta Business nalog, Facebook stranica, verifikacija domena, Pixel',n:'Potrebna je tvoja identifikacija i kartica. Nikad nikome ne daj lozinku.'},
 {id:'t27',ph:2,o:'zajedno',d:12,x:'Proces potvrde narudžbe (poziv ili Viber u roku 2 h) i šabloni poruka',pb:'cod_flow',n:'Potvrda narudžbi značajno smanjuje odbijene pošiljke. Brojku mjerimo u testu.'},
 {id:'t28',ph:2,o:'ti',d:13,x:'Snimi 2–3 kratka UGC videa ili odobri AI kreative (troši kredite)',n:'Prije generisanja javljam cijenu u kreditima.'},
 {id:'t30',ph:3,o:'ti',d:14,x:'ODOBRENJE: uplata reklamnog budžeta (do 300 €)',dep:['d_spend'],n:'Tvoj novac i tvoja odluka. Uplati tek kad su zeleni: tvrdnje, shop, potvrda narudžbi, kurir.'},
 {id:'t31',ph:3,o:'claude',d:14,x:'6 reklama (3 angle × 2 kreative), UTM linkovi i pravila gašenja',pb:'ads_pack',tab:'marketing'},
 {id:'t32',ph:3,o:'ti',d:15,x:'Pokreni kampanju prema vodiču',n:'Cilj: prodaja/narudžbe, jedan skup oglasa po angleu, 10–15 KM dnevno po oglasu, BiH, muškarci 30–55.'},
 {id:'t33',ph:3,o:'zajedno',d:28,x:'Dnevni unos brojki (ekran Danas) i rezultati po oglasu (Marketing); Claude daje preporuku (ugasi/skaliraj)',pb:'test_review',tab:'marketing'},
 {id:'t34',ph:3,o:'claude',d:28,x:'Sedmični izvještaj svakog ponedjeljka (automatski)',pb:'weekly'},
 {id:'t40',ph:4,o:'zajedno',d:29,x:'Go/No-Go: pragovi iz taba Finansije (CPA, potvrda, preuzimanje)',pb:'go_nogo',tab:'finansije'},
 {id:'t41',ph:4,o:'claude',d:30,x:'Plan skaliranja ili gašenja (ukupni gubitak do 500 €)'},
 {id:'t42',ph:4,o:'zajedno',d:30,x:'Ako Go: pokreni retention test (podsjetnik 25. dan, paket od 3 mjeseca). Drugi proizvod i druga zemlja tek poslije njega',tab:'finansije'},
 {id:'t43',ph:5,o:'zajedno',d:45,x:'Retention test: koliko kupaca iz prve sedmice testa ponovo naručuje (dan 35–45)',tab:'finansije',n:'Mjeri se tek kad prvi kupci potroše mjesečnu zalihu. Upiši brojke u tab Finansije → Retention i LTV.'},
 {id:'t44',ph:5,o:'zajedno',d:60,x:'Retention Go/No-Go: skaliraj samo ako ponovna kupovina ≥ 25% i LTV pokriva trošak privlačenja',tab:'finansije',pb:'retention_review'}];

/* BLUEPRINT: [ključ, naslov, uputa, prijedlog Claudea] */
C.BP=[
 {n:'Proizvod',s:[
  ['trziste','Tržište i problem','Veliki, hronični problem koji se ponavlja.','Muško zdravlje i vitalnost. U tabeli konkurenata klaster „Men’s drive & erections“ ima 6 brendova, 2,5 mil. posjeta mjesečno i oko 26 hiljada aktivnih oglasa (tab Prilike). BiH je malo tržište (procjena za sve vitamine i minerale oko 30 mil. USD godišnje), pa je test validacija, a širenje ide u region.'],
  ['avatar','Avatar','Uska ulazna grupa: dob, spol, situacija.','Muškarci 35–55, zaposleni, često s porodicom, na mobitelu. Sekundarni avatar: žene koje kupuju za partnera.'],
  ['zelja','Želja kupca','Šta zapravo kupuje.','Osjećati se snažno i prisutno: energija za posao, porodicu i sebe. Ne prodajemo „potenciju“, nego osjećaj vitalnosti.'],
  ['sastojak','Sastojak i dokazi','Poznat sastojak s dokazima.','Cink, selen, vitamin D3, B6 (+ magnezij): sastojci s odobrenim EU tvrdnjama. Bez biljnih „boostera“ i bez ikakvih lijekova.'],
  ['mehanizam','Unique Mechanism','Zašto djeluje drugačije od onoga što je kupac probao.','Radni list s tri pitanja je u tabu Prilike. Nacrt: jedna doza dnevno u jutarnjoj rutini, transparentan sastav (doze u % NRV), certifikat analize po seriji. Mehanizam je jednostavnost i provjerljivost, ne tajna formula.'],
  ['format','Format','Kapsula, gummy, ulje, kapi…','Odluka d_format (tab Odluke). Preporuka za test: kapsule, jer je lakše naći dobavljača s CoA i stabilnom dozom. PDF: promijeni format, ne sastojak. U klasteru muškog zdravlja samo 1 od 6 brendova koristi gummy, pa je to najjasnija diferencijacija za fazu 2. Traži ponudu za oba formata.'],
  ['doza','Doza i kvalitet','Stvarna doza, testovi, certifikati.','Doze unutar EFSA gornjih granica (provjeriti aktuelne vrijednosti sa stručnjakom). Svaka serija: CoA, mikrobiologija, teški metali.'],
  ['linija','Linija proizvoda','Hero + dopune.','Start: 1 hero (vitalnost) + 2 pratnje (magnezij, B-kompleks). Zatim paketi od 3 mjeseca.'],
  ['dobavljac','Dobavljač','Proizvođač/distributer.','Regionalni dobavljač s prijavljenim proizvodom i COD dostavom; najmanje 3 ponude; CoA obavezan.']]},
 {n:'Shop',s:[
  ['platforma','Platforma','Shopify, plaćanje, jezici.','Shopify (probna prodavnica) s plaćanjem pri dostavi kao ručnom metodom.'],
  ['advertorial','Advertorial','Članak koji vodi na proizvod.','„Šta muškarci poslije 35 najčešće propuste u dnevnoj rutini“ → proizvod. Bez medicinskih tvrdnji.'],
  ['prodajna','Prodajna stranica','Naslov, koristi, dokazi, garancija.','Naslov = želja (energija), 3 koristi uz odobrene tvrdnje, sastav i doze, garancija povrata, FAQ, „Plaćanje pri dostavi“ istaknuto.'],
  ['ponuda','Ponuda','Paketi, popusti, garancija.','1 kutija / 2 + 1 gratis / 3 mjeseca; besplatna dostava iznad praga; podsjetnik za dopunu umjesto pretplate u startu.'],
  ['cijena','Cijena i AOV','Cijena po mjesecu, prosječna narudžba.','Ciljana bruto marža od najmanje 60%; AOV od najmanje 80 KM kroz paket.'],
  ['upsell','Upsell','Dodatna ponuda.','Pri telefonskoj potvrdi ponuditi dodatni proizvod (magnezij) u istoj pošiljci.'],
  ['povjerenje','Povjerenje','Garancija, recenzije, priča.','Povrat novca 30 dana, lokalna kontakt adresa, CoA kao PDF. Nikakvih izmišljenih recenzija.'],
  ['lokalizacija','Lokalizacija','Jezici i valute.','Bosanski/hrvatski/srpski, cijene u KM, dostava BiH; kasnije Srbija/Hrvatska.']]},
 {n:'Marketing',s:[
  ['angles','Lista angleova','5–10 razloga za kupovinu.','Pad energije poslije 35; jutarnja rutina; mikronutrijenti koje muškarci zaboravljaju; poklon za muža; transparentna formula; zimski imunitet (D, cink, selen).'],
  ['kanali','Kanali','Meta, TikTok, Google…','Meta (FB/IG) za test; TikTok organski; Viber/WhatsApp za retention.'],
  ['kreative','Kreative','UGC, edukacija, statične.','UGC video 20–30 s bez zdravstvenih tvrdnji u govoru + 3 statične reklame s odobrenim formulacijama.'],
  ['hook','Hookovi','Prve 3 sekunde.','„Šta muškarci 35+ najčešće propuste u dnevnoj rutini?“; „Cink: mineral koji doprinosi održavanju normalnog nivoa testosterona u krvi.“'],
  ['volumen','Volumen reklama','Koliko reklama, koliko često.','6 reklama na startu (3 angle × 2 kreative); novi set sedmično; ukupno do 300 € u 14 dana.'],
  ['testiranje','Plan testiranja','Šta testiramo i kojim redom.','Prvo angle, pa kreativa. Pragovi gašenja unaprijed (tab Marketing).'],
  ['organski','Organski sadržaj','Društvene mreže, zajednica.','TikTok/Instagram 3 objave sedmično poslije prvih narudžbi; edukacija o mikronutrijentima.']]},
 {n:'Retention',s:[
  ['pretplata','Pretplata','Ritam isporuke.','Faza 1: „mjesečni paket“ bez automatske naplate; podsjetnik Viberom 25. dana, isti COD. Faza 2: kartična pretplata kad postoji procesor.'],
  ['onboarding','Onboarding','Prvih 30 dana.','Dan 0 potvrda; dan 2 dostava; dan 7 „kako ide“; dan 14 savjeti o rutini; dan 25 dopuna.'],
  ['email','Viber / SMS / email','Šabloni.','Potvrda, dostava, savjeti, dopuna, povratak neaktivnih (playbook „Proces potvrde i retention“).'],
  ['otkaz','Spašavanje otkaza','Prije odlaska kupca.','Opcije „pauziraj“ i „manji paket“; razlog nezadovoljstva ide u podršku.'],
  ['lojalnost','Lojalnost','Nagrade i preporuke.','10% popusta na 3. kutiju; preporuka prijatelju poslije prvih 30 narudžbi.']]},
 {n:'Operacije',s:[
  ['zalihe','Zalihe','Ko drži robu.','Dobavljač drži zalihe; mi ne držimo robu u fazi testa.'],
  ['dostava','Dostava i kurir','COD kurir.','2 ponude kurira; rok 1–3 radna dana; isplata otkupnine najviše 7 dana.'],
  ['podrska','Podrška','Kanali i vrijeme odgovora.','Viber/WhatsApp Business + email; odgovor unutar 2 h u radno vrijeme; šabloni.'],
  ['alati','Alati','Softver.','Shopify, Viber Business, ova aplikacija, Claude.'],
  ['tim','Tim','Ko šta radi.','Ti: odluke, novac, pozivi. Claude: analiza, tekstovi, planovi. Freelancer za video po potrebi.']]},
 {n:'Finansije i pravo',s:[
  ['unit','Unit economics','Marža po narudžbi.','Vidi tab Finansije: break-even CPA za COD model (potvrda i preuzimanje).'],
  ['ciljevi','Ciljevi metrika','Pragovi uspjeha.','CPA najviše 70% break-eva; potvrda narudžbi najmanje 65%; preuzimanje najmanje 80%.'],
  ['budzet','Budžet','Početni kapital.','Najviše 500 € (oko 978 KM): reklame do 300 €, uzorci, domen i shop do 150 €, rezerva.'],
  ['regulativa','Regulativa','Registracija, tvrdnje.','Trenutno važi stari pravilnik iz SFRJ; Prijedlog pravilnika o dodacima ishrani nije usvojen. Prema prijedlogu zahtjev za stavljanje na tržište podnosi subjekt registrovan u BiH ministarstvu zdravstva entiteta (ili Odjeljenju za zdravstvo Brčko distrikta), uz specifikaciju, ambalažu, dokaz o hemijskim oblicima vitamina i minerala i potvrdu da je proizvod na tržištu EU. Prije prodaje: pisani odgovor nadležnog organa, sastav bez lijekova (CoA), samo odobrene tvrdnje.'],
  ['gdpr','Privatnost i uslovi','Pravne stranice.','Politika privatnosti, uslovi, povrat za kupovinu na daljinu (provjeriti rok u BiH), podaci kupaca samo za narudžbe.']]}];

/* ZEMLJE: men u milionima (procjena), cpm u USD (Lebesgue 2026), s = bodovi 1–5 (size i ad se računaju ako nisu upisani) */
C.CRIT=[
 {k:'size',n:'Veličina tržišta (muškarci)',w:15,h:'Računa se iz broja muškaraca (log skala).'},
 {k:'demand',n:'Potražnja (prijavljene tegobe)',w:5,h:'Studije nisu uporedive među zemljama; zato mala težina.'},
 {k:'ad',n:'Cijena reklama (CPM)',w:20,h:'Niži CPM = više bodova.'},
 {k:'cod',n:'Plaćanje pri dostavi / navike plaćanja',w:20,h:'Koliko kupci prihvataju COD.'},
 {k:'reg',n:'Regulatorna lakoća',w:20,h:'Za prodavca izvan EU; EU zemlje traže EU operatora i notifikaciju.'},
 {k:'lang',n:'Jezik i podrška',w:20,h:'Možeš li sam voditi oglase i podršku.'}];
C.CTRY=[
 {id:'ba',n:'BiH',men:1.6,cpm:null,cpmEst:3,s:{demand:3,cod:5,reg:3,lang:5},why:'COD 46,4% online plaćanja (2024), kartice 43,1%. CPM nije u izvorima, procjena. Pravila o dodacima prehrani u izmjeni (nacrt pravilnika).'},
 {id:'rs',n:'Srbija',men:3.2,cpm:2.77,s:{demand:3,cod:5,reg:3,lang:4.5},why:'Najniži CPM u uzorku (Lebesgue: $2,77). COD navika je procjena, nije potvrđena u ovoj sesiji.'},
 {id:'hr',n:'Hrvatska',men:1.9,cpm:5.39,s:{demand:3,cod:3.5,reg:2.5,lang:4.5},why:'EU zemlja: notifikacija proizvoda u Hrvatskoj i EU operator. Isti jezik.'},
 {id:'pl',n:'Poljska',men:17.4,cpm:5.55,s:{demand:3.5,cod:3,reg:2,lang:1.5},why:'Studija: ED 30,1–61,1% zavisno od definicije. Plaćanje: BLIK/prijenos dominiraju (A2A 70%), COD opada; stariji izvor 48% online kupaca.'},
 {id:'it',n:'Italija',men:28.7,cpm:6.06,s:{demand:4,cod:3,reg:2,lang:1},why:'Studija 8 zemalja: ED 48,6%, najviše u uzorku. COD tradicija postoji, podaci o udjelu su kontradiktorni.'},
 {id:'es',n:'Španija',men:24,cpm:6.65,s:{demand:3,cod:2.5,reg:2,lang:1},why:'Nacionalna ED studija nije nađena u ovom istraživanju. Najveći medijan broja spermatozoida u starijoj evropskoj studiji.'},
 {id:'at',n:'Austrija',men:4.5,cpm:8.63,s:{demand:3,cod:1.5,reg:2,lang:2},why:'Nema austrijskog COD ni ED podatka u izvorima. Skupi oglasi.'}];

/* MARKETING: bank angleova (svi predloženi u okviru odobrenih tvrdnji) */
C.ANG=[
 {id:'a1',w:'Da se probudi i kroz dan radi kao prije, bez umora pred porodicom',t:'Pad energije poslije 35',av:'Muškarci 35–50, radno aktivni',hook:'Šta muškarci poslije 35 najčešće propuste u dnevnoj rutini?',cl:'B6, B12, folat: smanjenje umora i malaksalosti',r:'nizak'},
 {id:'a2',w:'Jednostavnu naviku koja ne traži razmišljanje',t:'Jutarnja rutina',av:'Muškarci 30–50',hook:'Jedna kapsula uz doručak. To je cijela rutina.',cl:'Cink: normalna kognitivna funkcija',r:'nizak'},
 {id:'a3',w:'Da ne propusti nešto što drugi muškarci znaju',t:'Mikronutrijenti koje muškarci zaboravljaju',av:'Muškarci 30–55',hook:'Cink i selen: dva minerala o kojima se rijetko govori.',cl:'Cink: održavanje normalnog nivoa testosterona u krvi; selen: normalna spermatogeneza',r:'srednji'},
 {id:'a4',w:'Da pokaže brigu a da ne otvara osjetljivu temu',t:'Poklon za muža/partnera',av:'Žene 30–50',hook:'Poklon koji govori: brinem o tebi.',cl:'Opšte, bez tvrdnji u naslovu',r:'nizak'},
 {id:'a5',w:'Da bude spreman kao budući otac i učini sve što je do njega',t:'Planiranje porodice (normalna plodnost)',av:'Muškarci 28–40',hook:'Za muškarce koji o zdravlju razmišljaju unaprijed.',cl:'Cink: normalna plodnost i reprodukcija; selen: normalna spermatogeneza',r:'visok (Meta, zdravlje reprodukcije, samo 18+)'},
 {id:'a6',w:'Da vjeruje proizvodu poslije razočaranja proizvodima koji obećavaju čuda',t:'Transparentna formula',av:'Skeptični kupci',hook:'Sve doze na etiketi. Certifikat analize za svaku seriju.',cl:'Bez tvrdnji; dokaz je dokument',r:'nizak'},
 {id:'a7',w:'Da nastavi trenirati i igrati se s djecom',t:'Rekreacija 35+',av:'Muškarci koji treniraju',hook:'Rekreacija ne prestaje s godinama.',cl:'Magnezij i D: normalna funkcija mišića',r:'nizak'},
 {id:'a8',w:'Da izgleda zdravo i drži korak s godinama',t:'Kosa i nokti',av:'Muškarci 30–50',hook:'Rutina za kosu počinje iznutra.',cl:'Cink i selen: održavanje normalne kose',r:'srednji'},
 {id:'a9',w:'Da prođe zimu bez bolovanja',t:'Zimski imunitet (sezonski, decembar)',av:'Odrasli 30–55',hook:'Zima traži rutinu. Počni s vitaminom D i cinkom.',cl:'D, cink, selen: normalna funkcija imunološkog sistema',r:'nizak'},
 {id:'a10',w:'Jasnu glavu i fokus poslije podne',t:'Kancelarijski umor',av:'Muškarci 30–50, uredski posao',hook:'Poslije 15 sati glava ne radi isto?',cl:'Magnezij i B vitamini: smanjenje umora i malaksalosti',r:'srednji (pitanje o stanju)'},
 {id:'a11',w:'Da se brine o sebi prije nego išta zaškripi',t:'Prevencija: briga prije problema',av:'Muškarci 30–55',hook:'Zdravlje se ne gradi kad zaškripi. Rutina počinje prije.',cl:'Bez tvrdnji u naslovu; dokaz je sastav i certifikat analize',r:'nizak'},
 {id:'a12',w:'Da pokaže brigu za oca a da ga ne uvrijedi',t:'Za oca: poklon s brigom',av:'Odrasla djeca 30–50 koja kupuju roditelju',hook:'Šta pokloniti ocu koji kaže da mu ništa ne treba?',cl:'Opšte, bez tvrdnji u naslovu; odobrene tvrdnje samo na stranici proizvoda',r:'nizak'},
 {id:'a13',w:'Da ostane fizički aktivan i samostalan',t:'Aktivan poslije 50',av:'Muškarci 50+',hook:'Šetnja, planina, unuci: rutina za one koji žele nastaviti.',cl:'Vitamin D i magnezij: normalna funkcija mišića',r:'srednji'}];

C.RED=[
 'Nudi „prirodnu Viagru“, „booster testosterona“ ili „garantovano povećanje“.',
 'Neće dati certifikat analize (CoA) po seriji ili nudi samo „opšti certifikat“.',
 '„Proprietary blend“: nema pojedinačnih doza sastojaka.',
 'Cijena nenormalno niska u odnosu na ostale ponude.',
 'Traži da u reklamama koristiš medicinske tvrdnje ili „kliničke studije“ koje ne možeš provjeriti.',
 'Ne zna odgovoriti o prijavi/notifikaciji proizvoda za BiH ili EU.',
 'Šalje robu bez deklaracije na jeziku tržišta.'];

/* PROVJERA TVRDNJI: re se kompajlira kao /re/iu; \p{L} umjesto \b zbog č, ć, š, ž, đ */
const L='(?<![\\p{L}])';
C.BAN=[
 {id:'ed',sev:'visok',re:L+'(impotenc\\p{L}*|erektiln\\p{L}*|erekcij\\p{L}*|disfunkcij\\p{L}*|erectile|erection|impoten\\p{L}*)',why:'Tvrdnja o erekciji/impotenciji je medicinska (liječenje poremećaja). Za dodatke prehrani nije dozvoljena.',alt:'„Cink doprinosi održavanju normalnog nivoa testosterona u krvi.“ ili „Cink doprinosi normalnoj plodnosti i reprodukciji.“'},
 {id:'drug',sev:'visok',re:L+'(viagr\\p{L}*|cialis|sildenafil|tadalafil|vardenafil)',why:'Spominjanje lijekova za potenciju. Nikad.',alt:'Ukloni cijelu rečenicu.'},
 {id:'pot',sev:'visok',re:L+'(potencij\\p{L}*|libid\\p{L}*|penis\\p{L}*|male enhancement|enlarg\\p{L}*|erekt\\p{L}*|seksualn\\p{L}*\\s+(moć|performans\\p{L}*|snag\\p{L}*|poboljšanj\\p{L}*|izdržljivost))',why:'„Potencija“, libido i veličina nisu odobrene tvrdnje; Meta zabranjuje fokus na seksualno poboljšanje.',alt:'Piši o energiji, rutini i odobrenim tvrdnjama o plodnosti/testosteronu.'},
 {id:'cure',sev:'visok',re:L+'(liječ\\p{L}*|izliječ\\p{L}*|lijek\\p{L}*|terapij\\p{L}*|cure[sd]?|treat(s|ment)?)',why:'Obećanje liječenja. Dodatak prehrani ne liječi bolesti.',alt:'„Doprinosi normalnom…“ (formulacija iz registra).'},
 {id:'dis',sev:'visok',re:L+'(dijabet\\p{L}*|karcinom\\p{L}*|tumor\\p{L}*|hipertenzij\\p{L}*|prostat\\p{L}*|neplodn\\p{L}*|depresij\\p{L}*|anksiozn\\p{L}*|nesanic\\p{L}*|diabet\\p{L}*|prostate|infertil\\p{L}*)',why:'Naziv bolesti ili poremećaja u tvrdnji.',alt:'Opiši rutinu ili sastav, ne bolest.'},
 {id:'tboost',sev:'visok',re:L+'((povećava|podiže|diže|pojačava|boost\\p{L}*)\\s+(\\p{L}+\\s+){0,2}testosteron\\p{L}*|testosteron\\p{L}*\\s+booster|booster\\s+testosteron\\p{L}*|testosterone booster)',why:'Dozvoljeno je samo „održavanje normalnog nivoa testosterona u krvi“ (cink). „Povećanje“ i „booster“ nisu odobreni.',alt:'„Cink doprinosi održavanju normalnog nivoa testosterona u krvi.“'},
 {id:'guar',sev:'visok',re:L+'(garantovan\\p{L}*|garantuje\\p{L}*|100\\s*%\\s*(efikasn\\p{L}*|rezultat\\p{L}*|uspješn\\p{L}*|siguran|sigurn\\p{L}*)|trajn\\p{L}*\\s+(rješenj\\p{L}*|rezultat\\p{L}*)|čud\\p{L}*|bez nuspojav\\p{L}*)',why:'Garancija rezultata ili sigurnosti nije dokaziva.',alt:'Opiši sastav, dozu i jasno navedi šta tvrdnja kaže.'},
 {id:'time',sev:'srednji',re:L+'(za|već za|u roku od)\\s+\\d+\\s*(dan\\p{L}*|sat\\p{L}*|sedmic\\p{L}*)',why:'Vremenski specifično obećanje rezultata.',alt:'Ukloni vremenski okvir.'},
 {id:'tst',sev:'srednji',re:L+'testosteron\\p{L}*',why:'Testosteron smije stajati samo u formulaciji „održavanje normalnog nivoa testosterona u krvi“ (cink).',alt:'„Cink doprinosi održavanju normalnog nivoa testosterona u krvi.“'},
 {id:'attr',sev:'srednji',re:L+'(imaš|imate|patiš|patite|muči li te|mučite li se|da li imaš|da li imate)\\s+(li\\s+)?(problem\\p{L}*|poteškoć\\p{L}*|tegob\\p{L}*)',why:'Pitanje koje pretpostavlja zdravstveno stanje čitaoca (pravila Meta reklama o ličnim atributima).',alt:'Piši o rutini ili informaciji, ne o stanju čitaoca.'},
 {id:'ba',sev:'srednji',re:L+'(prije i poslije|before and after|before\\/after)',why:'Prikaz „prije/poslije“ za zdravlje je restriktivan u reklamama.',alt:'Ukloni.'},
 {id:'auth',sev:'srednji',re:L+'((ljekari|doktori|urolozi|stručnjaci)\\s+(preporučuju|savjetuju)|klinički\\s+(dokazan\\p{L}*|testiran\\p{L}*)|naučno\\s+dokazan\\p{L}*)',why:'Autoritet ili studija koje moraš moći dokazati dokumentom.',alt:'Navedi samo ono što imaš u dokumentu; ili ukloni.'}];

/* Rečenice koje se ne smatraju tvrdnjom (odricanja) */
C.OKPH=['nije lijek','ne liječi','nije namijenjen liječenju','nije zamjena za','dodatak prehrani nije'];

/* OSNOVNE ODOBRENE TVRDNJE: [nutrijent u registru, ključna riječ, radni prijevod] */
C.CORE=[
 ['Zinc','fertility','Cink doprinosi normalnoj plodnosti i reprodukciji.'],
 ['Zinc','testosterone','Cink doprinosi održavanju normalnog nivoa testosterona u krvi.'],
 ['Zinc','cognitive','Cink doprinosi normalnoj kognitivnoj funkciji.'],
 ['Zinc','immune','Cink doprinosi normalnom funkcionisanju imunološkog sistema.'],
 ['Zinc','oxidative','Cink doprinosi zaštiti ćelija od oksidativnog stresa.'],
 ['Selenium','spermatogenesis','Selen doprinosi normalnoj spermatogenezi.'],
 ['Selenium','immune','Selen doprinosi normalnom funkcionisanju imunološkog sistema.'],
 ['Selenium','thyroid','Selen doprinosi normalnoj funkciji štitne žlijezde.'],
 ['Selenium','oxidative','Selen doprinosi zaštiti ćelija od oksidativnog stresa.'],
 ['Vitamin B6','hormonal','Vitamin B6 doprinosi regulaciji hormonske aktivnosti.'],
 ['Vitamin B6','tiredness','Vitamin B6 doprinosi smanjenju umora i malaksalosti.'],
 ['Vitamin B6','energy-yielding','Vitamin B6 doprinosi normalnom energetskom metabolizmu.'],
 ['Vitamin B12','tiredness','Vitamin B12 doprinosi smanjenju umora i malaksalosti.'],
 ['Vitamin B12','energy-yielding','Vitamin B12 doprinosi normalnom energetskom metabolizmu.'],
 ['Vitamin D','muscle','Vitamin D doprinosi održavanju normalne funkcije mišića.'],
 ['Vitamin D','immune','Vitamin D doprinosi normalnom funkcionisanju imunološkog sistema.'],
 ['Vitamin D','bones','Vitamin D doprinosi održavanju normalnih kostiju.'],
 ['Magnesium','tiredness','Magnezij doprinosi smanjenju umora i malaksalosti.'],
 ['Magnesium','nervous','Magnezij doprinosi normalnom funkcionisanju nervnog sistema.'],
 ['Magnesium','psychological','Magnezij doprinosi normalnoj psihološkoj funkciji.'],
 ['Magnesium','muscle','Magnezij doprinosi normalnoj funkciji mišića.'],
 ['Vitamin C','tiredness','Vitamin C doprinosi smanjenju umora i malaksalosti.'],
 ['Folate','tiredness','Folat doprinosi smanjenju umora i malaksalosti.'],
 ['Creatine','successive','Kreatin povećava fizičku učinkovitost pri uzastopnim kratkim naporima visokog intenziteta (3 g/dan; odrasli s treningom visokog intenziteta).']];

C.RULES=`PRAVILA (obavezna za sav tekst koji pišeš):
1) Proizvod je dodatak prehrani, ne lijek. Nikad ne obećavaj liječenje, prevenciju ni ublažavanje bolesti ili poremećaja.
2) Zdravstvene tvrdnje samo iz popisa odobrenih tvrdnji (EU Uredba 432/2012) ispod, bez promjene značenja i samo uz uslov da proizvod ispunjava uslov (npr. mora biti izvor tog nutrijenta).
3) ZABRANJENO: impotencija, erekcija, potencija, libido, povećanje/veličina, „booster“ testosterona, viagra/cialis/sildenafil/tadalafil, liječenje, garancije, vremenska obećanja („za 7 dana“), „prije/poslije“, imena bolesti.
4) Ne pretpostavljaj da čitalac ima zdravstveni problem (pravila Meta reklama): piši o rutini, informaciji i sastavu, ne „Imaš li problem sa…?“.
5) Ništa izmišljeno: bez lažnih recenzija, certifikata, ljekara, studija i brojki. Šta ne znaš, označi [PROVJERITI].
6) Jezik: bosanski (ijekavica), jasno i konkretno; cijene u KM.`;

/* PLAYBOOKI: in = polja forme; p(v) = tekst zadatka; tier = default | complex */
C.PB=[
 {id:'names',n:'Imena branda',d:'10 imena s tagline-om i rizikom zabune.',in:[{k:'stil',l:'Stil (opcionalno)',ph:'npr. snažno, jednostavno, nordijski'}],
  p:v=>`Zadatak: predloži 10 imena branda za muški wellness/vitalnost (hero proizvod prema odlukama) za BiH i region. Kriteriji: kratko (do 10 slova), lako za izgovor na bosanskom/hrvatskom/srpskom, bez medicinskih ili seksualnih asocijacija, ne smije ličiti na postojeće brendove (izbjegni imena iz liste konkurenata). ${v.stil?'Stil: '+v.stil+'.':''} Za svako ime: značenje, tagline bez zdravstvenih tvrdnji i rizik od zabune (nisko/srednje/visoko). Na kraju top 3 i zašto. Ne tvrdi da je domen slobodan, napiši da treba provjeriti.`},
 {id:'angles',n:'Angleovi + skripte reklama',d:'10 angleova, 6 video skripti, 3 statične reklame.',in:[{k:'fokus',l:'Fokus (opcionalno)',ph:'npr. zimski imunitet'}],
  p:v=>`Zadatak: 1) tabela od 10 marketing angleova za naš hero (angle, avatar, želja, hook u jednoj rečenici, koja odobrena tvrdnja ga podržava). 2) 6 skripti za video reklame (20–30 s, UGC stil) za 3 najbolja angle: hook u prvih 3 sekunde, scena, govor (bez zdravstvenih tvrdnji u govoru), CTA „Naruči, plaćanje pri dostavi“. 3) 3 statične reklame (naslov do 40 znakova, tekst do 125 znakova, CTA). ${v.fokus?'Fokus: '+v.fokus+'.':''} Svaku tvrdnju prepiši doslovno iz popisa odobrenih.`},
 {id:'product_page',n:'Stranica proizvoda + advertorial',d:'Kompletan tekst stranice i kratki advertorial.',in:[],tier:'complex',
  p:()=>`Zadatak: napiši 1) stranicu proizvoda za hero: naslov, podnaslov, 3 koristi (svaka uz doslovnu odobrenu tvrdnju), tabela sastava s dozama [DOZA: PROVJERITI sa dobavljačem], kako se koristi, 6 pitanja i odgovora, garancija povrata, informacija „plaćanje pri dostavi“, obavezna napomena (dodatak prehrani, ne zamjenjuje raznovrsnu prehranu). 2) advertorial od oko 350 riječi: edukativan članak o dnevnoj rutini i mikronutrijentima koji vodi na proizvod, bez bolesti i bez „prije/poslije“.`},
 {id:'legal_pages',n:'Pravne stranice (nacrt)',d:'Uslovi, povrat, privatnost.',in:[],
  p:()=>`Zadatak: nacrt tri stranice za online prodavnicu u BiH: uslovi prodaje (plaćanje pri dostavi, dostava, rokovi), povrat i reklamacije (kupovina na daljinu; rok za odustanak označi [PROVJERITI sa pravnikom]), politika privatnosti (koje podatke prikupljamo: ime, adresa, telefon; svrha; čuvanje). Označi sva mjesta koja pravnik mora potvrditi. Ne izmišljaj podatke o firmi: koristi [NAZIV FIRME], [ADRESA], [JIB/PDV].`},
 {id:'cod_flow',n:'Proces potvrde i retention',d:'Šabloni za poziv i Viber poruke.',in:[],
  p:()=>`Zadatak: napiši proces za narudžbe s plaćanjem pri dostavi: 1) skripta telefonskog poziva potvrde (do 60 s) i poruka za Viber ako se kupac ne javi; 2) poruke: potvrda narudžbe, kurir je krenuo, dan 7 „kako ide“, dan 14 savjeti o rutini (bez tvrdnji o bolestima), dan 25 podsjetnik za dopunu s ponudom paketa, povratak neaktivnih (dan 45), reakcija na odbijenu pošiljku. Svaka poruka do 300 znakova.`},
 {id:'ads_pack',n:'Paket reklama + UTM + pravila gašenja',d:'6 reklama, nazivi, UTM, targeting, pragovi.',in:[{k:'url',l:'Adresa stranice (za UTM)',ph:'https://…'}],tier:'complex',
  p:v=>`Zadatak: pripremi paket za plaćeni test u BiH (budžet prema odlukama). 1) 6 reklama = 3 angle × 2 kreative, svaka s nazivom po konvenciji [angle]_[kreativa]_[datum], primarnim tekstom (do 125 znakova), naslovom i CTA. 2) UTM parametri za svaku (${v.url||'[URL]'}). 3) targeting: BiH, muškarci 30–55, bez interesa vezanih za zdravstvena stanja. 4) dnevni budžet po oglasu u KM. 5) pravila gašenja i skaliranja s brojkama iz stanja (break-even CPA, ciljni CPA). Svaka tvrdnja doslovno iz popisa odobrenih.`},
 {id:'test_review',n:'Analiza testa',d:'Šta ugasiti, šta skalirati, šta testirati dalje.',in:[],tier:'complex',
  p:()=>`Zadatak: analiziraj tabelu testova iz stanja. Za svaki oglas: verdikt (UGASI/DRŽI/SKALIRAJ/ČEKAJ) s brojkama (CPA naspram break-eva i cilja). Zatim: preraspodjela preostalog budžeta, 3 hipoteze za sljedeći krug i da li je uzorak dovoljan za zaključak (najmanje 20 narudžbi ukupno). Budi strog: ako podaci ne dozvoljavaju zaključak, reci to.`},
 {id:'go_nogo',n:'Go / No-Go odluka',d:'Odluka na kraju 30 dana.',in:[],tier:'complex',
  p:()=>`Zadatak: pripremi Go/No-Go odluku iz stanja (Finansije, testovi, budžet). Format: odluka (GO / ITERIRAJ / NO-GO) u prvoj liniji; 5 brojki koje je odredile (CPA, potvrda, preuzimanje, marža, potrošeno naspram limita); scenarij za sljedećih 30 dana ako je GO (budžet, cilj); šta tačno ugasiti ako je NO-GO; najveći rizici. Ako je uzorak premalen, reci da nema dovoljno podataka.`},
 {id:'weekly',n:'Sedmični izvještaj',d:'Jedna strana: šta je rađeno, šta kasni, plan sedmice.',in:[],
  p:()=>`Zadatak: sedmični izvještaj iz stanja: 1) gdje smo (dan od 30, faza); 2) urađeno; 3) kasni (zadaci iza roka); 4) novac (potrošeno naspram limita, CPA naspram cilja); 5) čeka tvoju odluku/odobrenje; 6) plan sljedeće sedmice kao linije „ZADATAK: [Stub] opis“. Kratko, bez općih savjeta.`},
 {id:'rfq',n:'Upit dobavljaču (EN email)',d:'Email za private label ili dropship partnera.',in:[{k:'tip',l:'Tip partnera',ph:'private label / dropship distributer'},{k:'zemlja',l:'Zemlja dobavljača',ph:'npr. Poland'}],
  p:v=>`Zadatak: napiši kratak profesionalan email NA ENGLESKOM dobavljaču (${v.tip||'private label / dropship'}, ${v.zemlja||'EU'}). Traži: pojedinačne doze sastojaka (bez proprietary blendova), CoA po seriji, pisanu potvrdu da proizvod ne sadrži PDE-5 inhibitore i druge farmaceutske tvari, minimalnu količinu i cijenu po komadu, opciju dropshippinga (naknada po narudžbi, dostava u BiH, rok, COD), da li je proizvod prijavljen/notificiran za BiH, certifikate (GMP/HACCP/ISO 22000), uzorak, uslove plaćanja. Potpis [Ime], [Firma]. Do 200 riječi.`},
 {id:'supplier_score',n:'Ocjena dobavljača',d:'Zalijepi ponudu: dobiješ scorecard i pitanja.',in:[{k:'ponuda',l:'Tekst ponude',ph:'Zalijepi odgovor dobavljača',rows:6}],tier:'complex',
  p:v=>`Zadatak: ocijeni ponudu dobavljača po scorecardu: CoA po seriji, izjava o odsustvu farmaceutskih tvari, prijava za BiH, COD/dostava, minimalna količina, cijena, rok, deklaracija na jeziku. Za svaku stavku DA/NE/NEJASNO uz citat iz ponude. Zatim crveni alarmi, 5 pitanja koja treba postaviti i preporuka (nastaviti/odustati). Ponuda:\n"""${v.ponuda||'(nije zalijepljeno)'}"""`},
 {id:'competitor',n:'Analiza konkurenta',d:'Šta kopiramo kao obrazac, šta nikako.',in:[{k:'brend',l:'Brend iz liste',ph:'npr. Noverly'}],
  p:v=>`Zadatak: analiziraj konkurenta „${v.brend||'(upiši brend)'}“ iz liste konkurenata (koristi podatke iz priloga). Odgovori u 3 dijela: KOPIRAMO OBRAZAC (struktura ponude, format, tok stranice, kanal, tip kreative), NE KOPIRAMO (medicinske tvrdnje, imena, tekstovi, slike), KAKO SE RAZLIKUJEMO (iskreno, uz naš hero i odobrene tvrdnje). Navedi koje njihove tvrdnje bi kod nas bile nedozvoljene.`},
 {id:'compliance_fix',n:'Ispravi tvrdnje',d:'Zalijepi tekst: dobiješ usklađenu verziju.',in:[{k:'tekst',l:'Tekst',ph:'Zalijepi tekst reklame ili stranice',rows:6}],
  p:v=>`Zadatak: prepravi tekst tako da bude u potpunosti usklađen s pravilima i popisom odobrenih tvrdnji. Zadrži namjeru i ton. Ispod teksta nabroji šta si promijenio i zašto. Tekst:\n"""${v.tekst||'(nije zalijepljeno)'}"""`},
 {id:'country_deep',n:'Dubinska analiza zemlje',d:'Pravni put, plaćanje, logistika, test.',in:[{k:'zemlja',l:'Zemlja',ph:'npr. Poljska'}],tier:'complex',
  p:v=>`Zadatak: dubinska analiza zemlje „${v.zemlja||'(upiši)'}“ za naš biznis: pravni put za prodavca iz BiH (EU operator, notifikacija, deklaracija), plaćanje (COD ili lokalne metode), logistika i kuriri, očekivani trošak oglasa, regulatorni i reklamni rizici, šta tačno testirati za 300 €. Koristi podatke iz taba Zemlje. Ono što nije potvrđeno označi [PROVJERITI]. Završi preporukom: ulazimo / čekamo / ne ulazimo i zašto.`},
 {id:'hero_brief',n:'Specifikacija hero proizvoda',d:'Okvir za razgovor s dobavljačem i stručnjakom.',in:[],tier:'complex',
  p:()=>`Zadatak: pripremi okvir specifikacije za hero proizvod (cink + selen + vitamin D3 + B6, kapsule, 60 komada): oblik svakog sastojka (npr. koji oblik cinka), predloženi opseg doza izražen u % NRV i napomena o EFSA gornjim granicama koje treba provjeriti, uslov „izvor“ za svaku tvrdnju, popis upozorenja za etiketu, lista pitanja za dobavljača i za kvalifikovanog nutricionistu. Ne daj konačne doze kao savjet: označi da konačnu specifikaciju potvrđuje stručnjak i dobavljač.`},
 {id:'bih_market',n:'Provjera domaćeg tržišta',d:'Potražnja, konkurencija i cijene u BiH (PDF: provjeri posebno).',in:[{k:'ponude',l:'Dodatne domaće ponude (opcionalno)',ph:'Zalijepi oglase ili cijene koje si našao',rows:5,opt:1}],tier:'complex',
  p:v=>`Zadatak: provjera domaćeg tržišta BiH za naš hero, u tri dijela. 1) KONKURENCIJA: iz tabele ponuda ispod i zalijepljenog teksta izvuci ko prodaje, u kojem formatu, po kojoj cijeni (1, 2 i 3 pakovanja), s kakvim tvrdnjama i kako isporučuje (pouzeće, rok). 2) PRAZNINE: šta niko ne nudi (format, avatar, transparentnost, paketi, podsjetnik za dopunu). 3) POZICIJA: preporučena cijena za 1, 2 i 3 pakovanja u KM u odnosu na domaću ponudu, uz obrazloženje; rizik da usklađena poruka (bez obećanja o potenciji) konvertuje slabije od konkurenata koji obećavaju više, i kako to ublažiti. Ne izmišljaj cijene: šta nije u podacima, označi [PROVJERITI].\n\nPONUDE IZ APLIKACIJE:\n${bmText()}\n\nZALIJEPLJENO:\n\"\"\"${v.ponude||'(ništa)'}\"\"\"`},
 {id:'mechanism',n:'Unique Mechanism: provjera',d:'Tri pitanja iz PDF-a i test vjerodostojnosti.',in:[],tier:'complex',
  p:()=>`Zadatak: ocijeni Unique Mechanism našeg proizvoda. Definicija: razlog zbog kojeg kupac vjeruje da će proizvod djelovati drugačije ili bolje od onoga što je ranije koristio; iza imena mora postojati vjerodostojna logika. Odgovori vlasnika:\n${umText()}\n\nZa svako od tri pitanja: ocjena 1–5, šta je vjerodostojno, čemu kupac neće povjerovati i jača verzija napisana samo uz odobrene tvrdnje (doslovno). Zatim: 3 prijedloga imena mehanizma (bez medicinskih i seksualnih asocijacija), jedna rečenica koju kupac može ponoviti prijatelju i jedan dokaz koji možemo pokazati (dokument, doza, certifikat). Budi strog: ako je mehanizam samo marketinško ime, reci to.`},
 {id:'combine',n:'Kombinator koncepata',d:'Format iz jednog brenda + problem iz drugog + avatar (PDF).',in:[{k:'format',l:'Format (odakle)',ph:'npr. Gummies (Suprememale)'},{k:'problem',l:'Problem ili želja (odakle)',ph:'npr. San, stres i energija (Cata-Kor)'},{k:'avatar',l:'Avatar',ph:'npr. muškarci 35–45 u BiH'}],tier:'complex',
  p:v=>`Zadatak: napravi 3 koncepta spajanjem dva postojeća: format = ${v.format||'(upiši)'}, problem ili želja = ${v.problem||'(upiši)'}, avatar = ${v.avatar||'(upiši)'}. Za svaki koncept: ideja u jednoj rečenici, šta kupac zapravo želi, stvarna osnova (koja odobrena tvrdnja ili dokument), po čemu se razlikuje od konkurenata iz tabele (navedi brendove), razlog za ponovnu kupovinu, izvodljivost u BiH (dobavljač, pouzeće, cijena) i regulatorni rizik (nizak, srednji, visok). Primjer iz PDF-a: format body buttera brenda Penrose + problem brenda Kakiyu (tjelesni miris kod starijih) = luksuzni body butter protiv tjelesnog mirisa. Na kraju rangiraj koncepte i preporuči jedan. Koristi samo odobrene tvrdnje.`},
 {id:'retention_review',n:'Retention analiza',d:'Da li kupci ostaju: LTV, razlozi, šta popraviti.',in:[],tier:'complex',
  p:()=>`Zadatak: analiziraj retention iz stanja (Finansije: izmjerena i modelirana ponovna kupovina, LTV). Odgovori: 1) da li je uzorak dovoljan (najmanje 20 kupaca u kohorti); 2) izmjereni i modelirani postotak ponovne kupovine i šta znači za LTV i dozvoljeni trošak privlačenja; 3) tri najvjerovatnija razloga zašto kupci odustaju ili ostaju kod dodatka koji se ne osjeti odmah; 4) tri poteza za sljedećih 30 dana (podsjetnik dan 25, paket od 3 mjeseca, poziv poslije 2 sedmice) s mjerljivim ciljem; 5) preporuka: skaliraj, popravi retention ili zaustavi. Ako nema podataka, reci to i predloži kako ih prikupiti.`}];

C.CHK={
 bih:[
  ['b1','Registrovan subjekt (s.p./d.o.o.) i poslovni račun','ti','Bez toga nema legalne prodaje, računa ni ugovora s kurirom.'],
  ['b2','Pisani upit Agenciji za sigurnost hrane BiH (i nadležnom entitetskom ministarstvu zdravlja/inspektoratu) o proceduri za dodatke prehrani','ti','Nacrt novog pravilnika bio je u javnim konsultacijama; starija pravila traže prijavu proizvoda. Potvrdi šta je na snazi danas.'],
  ['b3','Proizvod je prijavljen/notificiran za BiH (prijavu radi uvoznik/proizvođač/distributer)','ti','Ne prodaj proizvod koji nije prijavljen.'],
  ['b4','Deklaracija na jeziku u upotrebi: naziv, sastojci, doze, upozorenja, rok trajanja, serija, proizvođač/uvoznik','zajedno',''],
  ['b5','CoA po seriji + izjava da NEMA sildenafila, tadalafila, vardenafila i analoga','ti','Nulta tolerancija. Vidi sigurnosno upozorenje ispod.'],
  ['b6','Sve tvrdnje samo iz EU registra (Uredba 432/2012), provjereno alatom iznad','claude',''],
  ['b7','Uslovi prodaje, povrat (kupovina na daljinu; provjeri rok), kontakt prodavca na stranici','claude','Pravnik mora pregledati.'],
  ['b8','Politika privatnosti i zaštita ličnih podataka kupaca','claude',''],
  ['b9','Knjigovodstvo i porezi: PDV obaveza (prag provjeri s knjigovođom), račun/otpremnica za pouzeće','ti',''],
  ['b10','Ugovor s kurirom: otkupnina (COD), rok isplate, povrat','ti','']],
 eu:[
  ['e1','EU operator (odgovorno lice) u zemlji prodaje','ti','Kao prodavac izvan EU obično trebaš partnera koji je operator i radi notifikaciju (provjeri s lokalnim konsultantom).'],
  ['e2','Notifikacija dodatka prehrani nadležnom organu zemlje (npr. PL: GIS; IT: Ministero della Salute; ES: AESAN; AT: nadležno ministarstvo; HR: ministarstvo zdravstva)','ti','Opšte poznato, nije potvrđeno u ovoj sesiji: potvrdi u svakoj zemlji.'],
  ['e3','Etiketa na jeziku zemlje (Uredba 1169/2011) i tvrdnje samo iz registra (1924/2006, 432/2012)','zajedno',''],
  ['e4','GDPR (politika privatnosti, saglasnosti) i PDV za prodaju potrošačima u EU','ti','Savjet knjigovođe/poreznog savjetnika.'],
  ['e5','Plaćanje: lokalne metode (PL: BLIK/prijenos; IT: kartice, PayPal; ES/AT: kartice, lokalni načini)','zajedno','COD-only prodavnica u EU gubi dio kupaca.']],
 meta:[
  'Meta dozvoljava proizvode za seksualno i reproduktivno zdravlje samo ako je fokus na zdravlju, a ne na seksualnom zadovoljstvu ili poboljšanju, i samo za 18+.',
  'Proizvodi usmjereni na seksualno zadovoljstvo ili poboljšanje (enhancement) nisu dozvoljeni u reklamama.',
  'Lijekovi na recept idu pod posebna pravila (Drugs and Pharmaceuticals). „Nesigurni suplementi“ su zabranjeni.',
  'U praksi odlučuju riječi i okvir: isti proizvod prolazi ili pada zavisno od formulacije.',
  'Opšte poznato (nije potvrđeno u ovoj sesiji): reklama ne smije tvrditi ni nagovještavati da čitalac ima zdravstveno stanje, a prikazi „prije/poslije“ za zdravlje su restriktivni.'],
 safe:[
  'FDA je više puta objavila da proizvodi za „mušku potenciju“ sadrže skrivene lijekove (npr. sildenafil, tadalafil) koji nisu navedeni na etiketi.',
  'Pravilo: nijedan proizvod bez CoA po seriji i bez pisane izjave dobavljača o odsustvu farmaceutskih tvari. Nema izuzetaka i nema „provjerenih“ prodavača.',
  'Prvi test: nezavisna laboratorijska analiza uzorka prije prve prodaje (nacrt upita je u Gmailu).']};

C.SRC=[
 ['FSA BiH: Prijedlog Pravilnika o dodacima ishrani (tekst prijedloga, nije usvojen)','https://fsa.gov.ba/wp-content/uploads/2026/09/Prednacrt-Pravilnika-o-dodacima-prehrani.pdf'],
 ['Statista: tržište vitamina i minerala u BiH (procjena)','https://statista.com/outlook/hmo/otc-pharmaceuticals/vitamins-minerals/bosnia-and-herzegovina'],
 ['OLX.ba: primjer domaće ponude s pouzećem (biljne kapsule za muškarce)','https://olx.ba/artikal/79445274'],
 ['OLX.ba: primjer domaće ponude (TREC vitamini i minerali)','https://olx.ba/artikal/61323577'],
 ['Unilever: najava preuzimanja Grüns (9. 4. 2026., uslovi nisu objavljeni)','https://www.unilever.com/news/press-and-media/press-releases/2026/unilever-to-acquire-us-greens-supplement-company-gruns/'],
 ['Stock Titan: sažetak Unilever 6-K (80% za 767 mil. €, 1. 6. 2026.; sekundarni izvor)','https://www.stocktitan.net/sec-filings/UL/6-k-unilever-plc-current-report-foreign-issuer-a046912a3ff0.html'],
 ['NutraIngredients: Create Wellness, serija B od 20 mil. $ (30. 3. 2026.)','https://www.nutraingredients.com/Article/2026/03/30/create-raises-20m-in-series-b-to-expand-creatine-access-and-innovation'],
 ['Shopify: države u kojima radi Shopify Payments (provjeri BiH)','https://help.shopify.com/en/manual/payments/shopify-payments/supported-countries'],
 ['EU registar tvrdnji: Uredba 432/2012 (tekst)','https://www.legislation.gov.uk/eur/2012/432/data.html'],
 ['EUR-Lex: Uredba 432/2012, konsolidovana verzija 2025-08-20','https://eur-lex.europa.eu/eli/reg/2012/432/2025-08-20/eng/pdf'],
 ['Agencija za sigurnost hrane BiH: javne konsultacije o prednacrtu pravilnika o dodacima prehrani','https://fsa.gov.ba/bs/javne-konsultacije-o-prednacrtu-pravilnika-o-dodacima-prehrani/'],
 ['USDA FAS: uvozni propisi za hranu u BiH','https://www.fas.usda.gov/data/bosnia-and-herzegovina-food-and-agricultural-import-regulations-and-standards-export'],
 ['UIO BiH: carinski postupak u poštanskom prometu','https://www.uino.gov.ba/portal/wp-content/uploads/PROPISI/3_Carina/3_Uputstva/4_Carinski_postupci/B/B-11-Uputstvo-o-carinskom-postupku-u-postanskom-prometu-Sluzbeni-glasnik-BiH-broj-5709.pdf'],
 ['Meta: pravila za zdravlje i wellness u reklamama','https://transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness'],
 ['Meta: adult products or services','https://transparency.meta.com/policies/ad-standards/content-specific-restrictions/adult-products-or-services'],
 ['FDA: javno upozorenje o skrivenim lijekovima u proizvodima za mušku potenciju','https://www.fda.gov/drugs/medication-health-fraud/public-notification-hard-af-contains-hidden-drug-ingredients'],
 ['Poljska studija o ED u općoj populaciji (Scientific Reports, 2023)','https://www.nature.com/articles/s41598-023-39968-9'],
 ['Epidemiologija ED u 8 zemalja (2019)','https://pubmed.ncbi.nlm.nih.gov/31416758/'],
 ['Muška neplodnost: globalni pregled (2015)','https://pubmed.ncbi.nlm.nih.gov/25928197/'],
 ['Eurostat: demografija Evrope','https://ec.europa.eu/eurostat/web/interactive-publications/demography-2026'],
 ['E-trgovina u BiH: COD 46,4% (2024), kartice 43,1%','https://ecommercenews.eu/card-payments-getting-more-popular-in-bosnia-and-herzegovina/'],
 ['Plaćanje u Poljskoj: stariji izvor, 48% online kupaca gotovina','https://www.mind.eu.com/retail/en/article/48-of-online-shoppers-still-pay-in-cash-in-poland'],
 ['Načini plaćanja u Evropi (Worldpay/Payments CMI)','https://paymentscmi.com/insights/most-common-europe-payment-methods/'],
 ['CPM po zemljama (Lebesgue, 2026)','https://lebesgue.io/facebook-ads/facebook-cpm-by-country']];

/* Domaće ponude: javni oglasi na OLX.ba, stranice pročitane 6. 12. 2026. (p1/p2/p3 = cijena za 1/2/3 pakovanja u KM, pv = broj pregleda oglasa). Oglasi se mijenjaju i mogu biti nepouzdani. */
C.BM0=[
 {n:'Erek-X (biljne kapsule za muškarce)',u:'https://olx.ba/artikal/79445274',f:'kapsule',p1:55,p2:85,p3:100,cl:'prirodna podrška muškim performansama; biljna formula (L-citrulin, maca, ginkgo, cordyceps); recenzije su navedene na samom oglasu',d:'pouzeće, besplatna dostava, 2 radna dana ako je na stanju',st:'ima',pv:117,v:'da'},
 {n:'Pro Drops (biljne kapi za muško zdravlje)',u:'https://olx.ba/artikal/79445327',f:'kapi',p1:55,p2:85,p3:100,cl:'podrška muškom urinarnom sistemu; biljni ekstrakti (sadrže alkohol); recenzije su navedene na samom oglasu',d:'pouzeće, besplatna dostava, 2 radna dana ako je na stanju',st:'ima',pv:93,v:'da'},
 {n:'Vigrovital BluePowr',u:'https://olx.ba/artikal/71277889',f:'kapsule',p1:90,cl:'obećava jače i dugotrajnije erekcije i potenciju, „bez recepta“',d:'nije provjereno',st:'ima',pv:883,v:'da'},
 {n:'Men’s Power (maca, L-karnitin, cink)',u:'https://olx.ba/artikal/65628795',f:'nije navedeno',p1:70.48,cl:'poboljšava seksualni potencijal i libido; podržava erektilnu funkciju i plodnost',d:'nije provjereno',st:'ima',pv:451,v:'da'},
 {n:'Potencija Shop (veleprodaja: gel, šumeće, kapsule)',u:'https://olx.ba/artikal/75397231',f:'gel, šumeće, kapsule',p1:18,cl:'proizvodi za potenciju; 10 KM po kutiji pri 15 i više kutija',d:'plaćanje isključivo pri preuzimanju, 24 h (X-Express)',st:'ima',pv:1573,v:'da'},
 {n:'Tongkat Ali 200:1 + Tribulus, 120 kapsula',u:'https://olx.ba/artikal/64495405',f:'kapsule',p1:52,cl:'biljni ekstrakt „za energiju“, tradicionalna upotreba',d:'Mostar: besplatna dostava; ostalo nije provjereno',st:'nema',pv:1226,v:'da'},
 {n:'Optimum Nutrition Opti-Men (Elit Nutrition)',u:'https://olx.ba/artikal/64242587',f:'kapsule (multivitamin)',p1:55,cl:'multivitamin za aktivne muškarce, 75+ sastojaka',d:'dostava 7 KM, besplatna iznad 100 KM, Sarajevo besplatno',st:'nema',pv:259,v:'da'},
 {n:'TREC 100% Vitamins & Minerals (SuppleMAN)',u:'https://olx.ba/artikal/61323577',f:'kapsule (dnevna i noćna)',p1:25,cl:'multivitamin i multimineral za sportiste; poslovnice u 5 gradova',d:'dostava 7 KM, besplatna iznad 100 KM, 24 h',st:'nema',pv:454,v:'da'},
 {n:'Cink 90 kapsula (privatni prodavac)',u:'https://olx.ba/artikal/72017268',f:'kapsule',p1:23,cl:'opće tvrdnje o cinku: imunitet, koža, kosa, reproduktivni organi',d:'Sarajevo: preuzimanje po dogovoru',st:'ima',pv:185,v:'da'},
 {n:'GymBeam ZMB6 (cink, magnezij, B6), 60 kapsula',u:'https://olx.ba/artikal/61348692',f:'kapsule',p1:19,cl:'tvrdi da povećava razinu testosterona i poboljšava san',d:'nije provjereno',st:'nema',pv:407,v:'da'}];

/* Dodatni playbooki: dnevni prioriteti i slobodno pitanje */
C.PB.unshift({id:'today',n:'Šta danas?',d:'Prioriteti za danas iz stanja sistema.',in:[],
 p:()=>`Zadatak: iz stanja sistema odredi šta je danas najvažnije. Format: 1) tri stvari koje vlasnik mora uraditi danas, svaka s jednom rečenicom zašto i koliko minuta traje; 2) šta Claude može uraditi odmah (konkretno, navedi koji playbook); 3) jedna odluka koja blokira najviše posla; 4) jedan rizik koji se vidi u podacima. Najviše 200 riječi. Ne izmišljaj podatke kojih nema u stanju.`});
C.PB.push({id:'ask',n:'Pitaj menadžera',d:'Slobodno pitanje uz kontekst sistema.',in:[{k:'q',l:'Pitanje',ph:'Šta te zanima?',rows:4}],
 p:v=>`Pitanje vlasnika: """${v.q||''}"""\nOdgovori konkretno i kratko. Ako treba odluka, ponudi 2 opcije i preporuku. Ako ne znaš ili podatak nije u stanju, reci to.`});

/* ===================== Hitno: krizne situacije, šabloni, rutina ===================== */
/* Svaka situacija: odmah (now), danas i sutra (day), ne radi (no). Koraci se mogu pratiti kao otvoren problem. */
C.HZ=[
 {k:'shop',g:'Novac i oglasi',i:'bag',t:'Narudžbe ne stižu ili shop ne radi',sy:'Reklame troše, a narudžbi nema satima; stranica se ne otvara ili narudžba ne prolazi.',kw:'shopify stranica korpa checkout ne radi pao nema narudzbi',
  now:['Napravi probnu narudžbu s mobitela, kao kupac, s plaćanjem pri dostavi.','Ako ne prolazi: pauziraj sve oglase. Klik na pokvarenu stranicu je bačen novac.','Provjeri status Shopifyja (status.shopify.com), pretplatu i karticu na nalogu.'],
  day:['Kad probna narudžba prođe, uključi oglase na isti budžet kao prije.','Otkaži probnu narudžbu da ne ode kuriru.','U bilješku dana upiši koliko dugo shop nije radio.'],
  no:['Ne povećavaj budžet da nadoknadiš izgubljene sate.','Ne mijenjaj više stvari odjednom (temu, aplikacije, cijenu) dok tražiš grešku.'],tab:'shop'},
 {k:'ads',g:'Novac i oglasi',i:'mega',t:'Oglas odbijen ili nalog za oglase ograničen',sy:'Meta je odbila oglas, ograničila nalog ili odbila karticu.',kw:'meta facebook instagram ads manager blokiran zabranjen odbijen nalog kartica',
  now:['Otvori razlog u Ads Manageru (Kvalitet naloga) i prepiši ga tačno u bilješku dana.','Provjeri tekst i kreativu alatom u tabu Usklađenost: zdravstvene tvrdnje, slike „prije i poslije“, seksualni fokus.','Provjeri da se oglas ne obraća čitaocu kroz lično stanje („Imaš li problem s…?“). Meta to ne dozvoljava.','Ispravi i ostale oglase sa sličnim tekstom prije nego ih Meta sama odbije.'],
  day:['Ako misliš da je odbijanje greška, zatraži ponovni pregled jednom, kratko i tačno.','Ako je nalog ograničen, slijedi korake u Kvalitetu naloga (npr. potvrda identiteta) i čekaj odgovor.','Claude: playbook „Ispravi tvrdnje“ za novu verziju teksta.'],
  no:['Ne otvaraj novi nalog, stranicu ili karticu da zaobiđeš ograničenje: to vodi do trajne blokade svih naloga.','Ne kupuj tuđe naloge i ne objavljuj isti oglas pod drugim imenom.','Ne dodaji jače tvrdnje da podigneš prodaju.'],tab:'uskladjenost'},
 {k:'cpa',g:'Novac i oglasi',i:'calc',t:'CPA iznad break-evena ili nema narudžbi',sy:'Narudžba košta više nego što zaradiš, ili ima potrošnje bez narudžbi.',kw:'skupo gubitak cpa oglasi ne prodaju konverzija',
  now:['Ugasi oglase s verdiktom UGASI u tabu Marketing. Pravila su određena unaprijed; ne mijenjaj ih u stresu.','Nađi gdje puca: CTR ispod 1% znači slab hook ili kreativu; klikovi bez narudžbi znače stranicu, ponudu ili cijenu; narudžbe bez preuzimanja znače potvrdu.','Oglase koji su ispod break-evena ne diraj.'],
  day:['Claude: playbook „Analiza testa“ za preraspodjelu budžeta.','Testiraj jednu promjenu (novi hook ili kreativu) na istom budžetu.','Zaključke izvodi tek poslije 20 narudžbi.'],
  no:['Ne povećavaj budžet „da se algoritam nauči“.','Ne mijenjaj kampanje svaki dan: mjerenje svaki put kreće ispočetka.','Ne dodaji zabranjene tvrdnje da podigneš konverziju.'],tab:'marketing'},
 {k:'limit',g:'Novac i oglasi',i:'lock',t:'Blizu limita gubitka',sy:'Potrošeno je 75% ili više od 978 KM (500 €).',kw:'limit budzet novac gubitak potroseno stop',
  now:['Na 90% limita: ugasi sve oglase koji nisu ispod break-evena.','Na 100% limita: pauziraj sve oglase. Limit se ne pomjera usred testa.','Pošalji i naplati narudžbe koje već imaš: to je novac koji se vraća.'],
  day:['Claude: playbook „Go / No-Go odluka“.','Ako želiš nastaviti, to je nova, pisana odluka u tabu Odluke, s novim limitom.'],
  no:['Ne „vraćaj“ gubitak većim budžetom.','Ne troši preko limita „samo još danas“.'],tab:'finansije'},
 {k:'refuse',g:'Kupci i dostava',i:'back',t:'Mnogo odbijenih pošiljki',sy:'Kupci ne preuzimaju pakete; odbijeno je više nego što kalkulator pretpostavlja.',kw:'pouzece odbijeno vraceno nije preuzeo povrat paket',
  now:['Provjeri jesu li odbijene narudžbe bile potvrđene pozivom i koliko su dana čekale dostavu.','Ne šalji nijednu narudžbu bez potvrde pozivom ili Viberom.','Dan prije dostave pošalji podsjetnik s tačnim iznosom za plaćanje (šablon ispod).'],
  day:['Pozovi dvoje ili troje koji su odbili i ljubazno pitaj zašto. Zapiši razloge.','Ako je razlog cijena ili iznenađenje: na stranici i u potvrdi napiši ukupan iznos s dostavom.','Ako su narudžbe lažne (nepostojeći broj, isto ime više puta), uvedi obaveznu potvrdu prije slanja.','Ako se odbijanja vežu za jedan oglas, pauziraj ga.'],
  no:['Ne prijeti kupcima i ne objavljuj njihove podatke („lista neplatiša“).','Ne šalji ponovo kupcu koji je odbio bez novog razgovora.'],tpl:'remind'},
 {k:'cash',g:'Kupci i dostava',i:'clock',t:'Kurir kasni s isplatom pouzeća',sy:'Paketi su isporučeni, a novac nije stigao na račun u dogovorenom roku.',kw:'kurir isplata uplata novac pouzece kasni racun',
  now:['Uporedi izvještaj kurira o isporučenim pošiljkama s uplatama na računu.','Pošalji kuriru pisani upit sa spiskom pošiljki (broj, datum, iznos) i traži datum uplate (šablon ispod).','Ako je gotovina tijesna, ne povećavaj budžet za oglase dok novac ne stigne.'],
  day:['Ako nema odgovora 2 radna dana: pozovi komercijalistu i provjeri rok isplate u ugovoru.','Svaku uplatu upiši u dnevni unos (Uplata kurira), da aplikacija računa koliko je još kod kurira.'],
  no:['Ne zaustavljaj slanje već potvrđenih narudžbi bez poruke kupcima.'],tpl:'courier'},
 {k:'lost',g:'Kupci i dostava',i:'search',t:'Izgubljena ili oštećena pošiljka',sy:'Kupac javlja da paket nije stigao ili je stigao oštećen.',kw:'paket izgubljen ostecen nije stigao reklamacija kurir',
  now:['Uzmi broj pošiljke i traži od kurira status i pisanu reklamaciju. Rokovi za reklamaciju su kratki: provjeri ugovor.','Zamoli kupca za fotografije oštećenja i sačuvaj ih.','Javi kupcu šta se dešava i kada dobija zamjenu ili povrat novca.'],
  day:['Pošalji zamjenu čim kurir potvrdi gubitak ili oštećenje.','Upiši broj pošiljke u bilješku dana.'],
  no:['Ne traži od kupca da drugi put plati isti paket.','Ne obećavaj rok koji kurir nije potvrdio.']},
 {k:'neg',g:'Kupci i dostava',i:'users',t:'Negativni komentari ili javna kritika',sy:'Ljuti komentari ispod oglasa ili objave, loša recenzija.',kw:'komentar kritika recenzija prevara ljut kupac',
  now:['Ne briši kritiku i ne svađaj se. Sakrij samo uvrede, spam i tuđe lične podatke.','Odgovori kratko, javno i ljubazno, pa razgovor prebaci u privatne poruke (šablon ispod).','Ako komentar spominje zdravstveni problem, slijedi „Kupac prijavi neželjenu reakciju“.'],
  day:['Ako komentari tvrde da je oglas lažan, provjeri tekst alatom u tabu Usklađenost.','Zapiši šta se ponavlja: to je informacija za stranicu proizvoda ili ponudu.'],
  no:['Ne obećavaj učinak u odgovoru.','Ne objavljuj javno podatke o narudžbi kupca.'],tpl:'neg'},
 {k:'health',g:'Sigurnost i propisi',i:'alert',sev:'r',t:'Kupac prijavi neželjenu reakciju',sy:'Kupac javi tegobe, alergiju ili drugi zdravstveni problem poslije upotrebe.',kw:'nuspojava alergija reakcija zdravlje ljekar doktor bolnica',
  now:['Savjetuj kupcu da prestane uzimati proizvod i javi se ljekaru ili farmaceutu. Kod ozbiljnih simptoma (otežano disanje, oticanje lica ili grla, bol u grudima): hitna pomoć, 124.','Ne postavljaj dijagnozu i ne tvrdi da proizvod to ne može izazvati.','U internu evidenciju zapiši: datum narudžbe, seriju (lot) i rok s pakovanja, koliko je uzimao, simptome i kada su počeli.','Ponudi povrat novca, bez rasprave.'],
  day:['Pisano obavijesti dobavljača (serija i opis) i traži njihov postupak i certifikat analize (CoA) za tu seriju.','Ako je reakcija ozbiljna ili se javi više kupaca s iste serije: zaustavi prodaju te serije, obavijesti nadležni organ (Agencija za sigurnost hrane BiH ili inspekcija) i postupi po njihovim uputama.','Ako ima više slučajeva, pauziraj oglase dok se ne razjasni.'],
  no:['Ne briši poruke ni komentare o reakciji.','Ne nudi drugi proizvod kao „rješenje“ i ne daj zdravstvene savjete.','Ne traži od kupca da povuče prijavu ili recenziju.'],tpl:'health'},
 {k:'insp',g:'Sigurnost i propisi',i:'shield',sev:'r',t:'Inspekcija ili upit nadležnog organa',sy:'Poziv, dopis ili posjeta inspekcije, Agencije ili drugog organa.',kw:'inspekcija agencija dopis kazna organ zabrana',
  now:['Budi kooperativan i miran. Zapiši ime, organ, broj predmeta i rok; traži da zahtjev stigne pisano.','Ne potpisuj izjavu koju ne razumiješ. Smiješ tražiti rok za dostavu dokumenata.','Skupi dokumente: registracija subjekta, prijava proizvoda, deklaracija, CoA po seriji, izjava dobavljača bez PDE-5, fakture nabavke, tekstovi oglasa i stranice.'],
  day:['Konsultuj pravnika ili knjigovođu prije odgovora.','Ako se traži uklanjanje oglasa ili proizvoda: uradi to odmah, sačuvaj kopije i zabilježi datum.','Odgovori u roku, uz listu tvrdnji i izvor za svaku (EU registar).'],
  no:['Ne briši dokumentaciju, poruke ni stare verzije oglasa.','Ne nastavljaj prodaju proizvoda za koji je izrečena zabrana.'],tab:'uskladjenost'},
 {k:'sup',g:'Sigurnost i propisi',i:'pill',t:'Dobavljač kasni ili je problem sa serijom',sy:'Roba kasni, stigla je pogrešna ili oštećena, ili nema certifikata analize za seriju.',kw:'dobavljac roba zalihe serija lot coa kasni pogresno',
  now:['Ne šalji kupcima robu koja ne odgovara deklaraciji, nema CoA za seriju ili je oštećena.','Fotografiši (serija, rok, količina) i pošalji dobavljaču pisanu reklamaciju (šablon ispod).','Izračunaj za koliko dana ima robe. Ako za manje od 7: smanji budžet oglasa da ne skupljaš narudžbe koje ne možeš poslati.'],
  day:['Kupcima čije narudžbe kasne javi novi rok prije nego pitaju.','Traži od dobavljača novi rok pisano; provjeri rezervnog dobavljača u tabu Proizvod.'],
  no:['Ne obećavaj kupcima rok koji ne znaš.','Ne prodaj robu bez certifikata analize za tu seriju.'],tpl:'supplier',tab:'proizvod'}];

/* Šabloni poruka: [zagrade] se mijenjaju prije slanja; [Brend] se popuni iz odluke o nazivu. */
C.TPL=[
 {id:'call',t:'Potvrda narudžbe: telefonski poziv',w:'U roku 2 sata od narudžbe, do 60 sekundi. Ako kupac odustane, zahvali se i otkaži, bez nagovaranja.',
  x:'Dobar dan, [ime kupca]? Ovdje [vaše ime] iz [Brend]. Zovem zbog Vaše narudžbe: [proizvod], [količina], ukupno [iznos] KM s dostavom, plaćanje pri preuzimanju. Da li je adresa [ulica i broj, grad] tačna? Paket stiže za [1–3] radna dana i kurir Vas zove prije dostave. Hvala Vam, ugodan dan!'},
 {id:'viber',t:'Potvrda: Viber ili SMS ako se kupac ne javi',w:'Pošalji odmah poslije neuspjelog poziva.',
  x:'Poštovani [ime], hvala na narudžbi u [Brend]: [proizvod] × [količina], ukupno [iznos] KM s dostavom, plaćanje pri preuzimanju. Molimo potvrdite odgovorom „DA“ i provjerite adresu: [adresa]. Bez potvrde ne šaljemo paket.'},
 {id:'remind',t:'Dan prije dostave: podsjetnik',w:'Smanjuje broj odbijenih pošiljki.',
  x:'Poštovani [ime], sutra Vam kurir donosi paket iz [Brend]. Za plaćanje pripremite [iznos] KM. Ako Vam termin ne odgovara, javite nam se danas na ovaj broj. Hvala!'},
 {id:'refused',t:'Odbijena pošiljka: poruka kupcu',w:'Ljubazno, bez pritiska. Jedna poruka.',
  x:'Poštovani [ime], kurir nam je javio da paket iz [Brend] nije preuzet. Ako je u pitanju termin, rado ćemo ga poslati ponovo kad Vama odgovara. Ako ste se predomislili, samo nam javite. Hvala!'},
 {id:'neg',t:'Odgovor na negativan komentar (javno)',w:'Kratko, pa razgovor u privatne poruke.',
  x:'Žao nam je što ste nezadovoljni i želimo to riješiti. Poslali smo Vam privatnu poruku, a možete nas dobiti i na [telefon ili e-mail].'},
 {id:'health',t:'Kupac prijavi reakciju: prva poruka',w:'Bez dijagnoze i bez rasprave. Sve zapiši.',
  x:'Poštovani [ime], hvala što ste nam javili. Molimo Vas da odmah prestanete uzimati proizvod i obratite se ljekaru ili farmaceutu. Ako su simptomi ozbiljni, pozovite hitnu pomoć (124). Da bismo provjerili seriju, pošaljite nam broj serije (lot) i rok trajanja s pakovanja. Novac Vam vraćamo u cijelosti. Javite nam kako ste.'},
 {id:'courier',t:'Kuriru: upit o isplati pouzeća (e-mail)',w:'Pisano, sa spiskom pošiljki.',
  x:'Poštovani, za pošiljke isporučene u periodu [od–do] nije nam stigla uplata pouzeća. Spisak: [broj pošiljke, datum, iznos]. Molimo Vas da potvrdite datum uplate na naš račun. Hvala, [ime], [firma].'},
 {id:'supplier',t:'Dobavljaču: reklamacija serije (engleski)',w:'Za dobavljača iz inostranstva. Fotografije u prilogu.',
  x:'Hello [name], we received batch [lot number] (expiry [date]) on [date]. Issue: [wrong product / damaged / missing CoA / delay]. Photos are attached. Please confirm by [date] how you will resolve it (replacement, credit or the CoA for this batch). We are holding this batch and not selling it until this is resolved. Best regards, [name], [company]'}];

/* Važni kontakti (upisuje vlasnik) */
C.KON=[['kurir','Kurir (komercijalista)','Ime i broj telefona'],['dob','Dobavljač','Ime, e-mail, telefon'],['knj','Knjigovođa','Ime i broj telefona'],['prav','Pravnik','Ime i broj telefona'],['ag','Agencija ili inspekcija','Kontakt iz njihovog odgovora']];

/* Dnevna rutina: priprema (prije oglasa) i test uživo */
C.RUT={
 prep:[['Jutro',[['p1','Pogledaj upozorenja i sljedeći korak'],['p2','Završi bar jedan zadatak iz „Tvoj red“']]],['Tokom dana',[['p3','Donesi ili odobri jednu otvorenu odluku'],['p4','Provjeri mail: dobavljač, kurir, Agencija']]],['Uveče',[['p5','Označi urađeno i kopiraj stanje Claudeu ako je bilo promjena']]]],
 live:[['Jutro',[['l1','Pogledaj upozorenja i otvorene probleme'],['l2','Ads Manager: jučerašnja potrošnja, odbijeni oglasi, stanje naloga'],['l3','Nove narudžbe: potvrdi pozivom ili Viberom u roku 2 sata'],['l4','Predaj potvrđene narudžbe kuriru']]],['Tokom dana',[['l5','Odgovori na poruke i komentare (šabloni u Hitno)']]],['Uveče',[['l6','Unesi dnevne brojke'],['l7','Ugasi oglase s verdiktom UGASI'],['l8','Provjeri pošiljke i uplate kurira']]]]};

/* Playbook za krizu: plan iz stanja sistema */
C.PB.push({id:'crisis',n:'Kriza: plan iz stanja',d:'Opiši šta se desilo: dobiješ korake za danas, šablon poruke i šta ne raditi.',in:[{k:'sit',l:'Situacija',ph:'npr. Mnogo odbijenih pošiljki'},{k:'opis',l:'Šta se tačno desilo',ph:'Činjenice: šta, kada, koliko, ko je javio',rows:5}],tier:'complex',
 p:v=>`Zadatak: vlasnik je u stresnoj situaciji: ${v.sit||'(nije navedeno)'}. Opis: """${v.opis||'(nije opisano)'}"""\nNa osnovu stanja sistema i pravila odgovori mirno i konkretno: 1) šta odmah zaustaviti da se ne gubi novac ili ne poveća rizik (ili napiši da ništa ne treba zaustaviti); 2) koraci za sljedeća 2 sata, pa za danas i sutra, svaki s jednom rečenicom zašto; 3) šablon poruke za onoga kome treba pisati (kupac, kurir, dobavljač, Meta podrška ili nadležni organ), bez zdravstvenih tvrdnji i bez obećanja koja ne možemo ispuniti; 4) šta nikako ne raditi; 5) koje informacije nedostaju. Ako je u pitanju zdravlje kupca: savjetuj prestanak upotrebe i obraćanje ljekaru, a kod ozbiljnih simptoma hitnu pomoć (124); ne postavljaj dijagnozu. Ako je u pitanju Meta nalog: nikad ne predlaži nove naloge ni zaobilaženje pravila. Najviše 300 riječi.`});
