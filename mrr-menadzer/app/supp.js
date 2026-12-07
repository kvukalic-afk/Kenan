'use strict';
/* Dobavljači, poruke i kratki hitni vodiči. Podaci su tvrdnje samih firmi i direktorija: ništa nije provjereno. */
const SUPST=[['nova','Nije kontaktiran'],['upit','Upit poslan'],['odg','Odgovorili'],['uzorak','Uzorak naručen'],['ok','Uzorak prošao test'],['biran','Odabran'],['ne','Odbačen']];
const SUP=[
 {id:'faveda',g:'bih',top:1,msg:'rfqba',n:'Faveda d.o.o. (Sarajevo, BiH)',d:'Domaći proizvođač biljnih preparata i dodataka prehrani od 1989. Ne znam da li radi za tuđe brendove: pitaj. Domaći proizvođač je najjednostavniji put za BiH.',w:'https://olx.ba/shops/FAVEDA/onama',wl:'Njihov profil na OLX-u'},
 {id:'galex',g:'bih',top:1,msg:'rfqba',n:'Galex (Slovenija)',d:'Privatna i bijela marka od 1991: prahovi, kapsule, tablete. Direktorij kaže da bijela marka nema minimuma i da su moguće male prve serije. Provjeri da li to važi i za tvoju etiketu.',w:'https://wonnda.com/suppliers/galex/',wl:'Direktorij'},
 {id:'phytonet',g:'bih',top:1,msg:'rfqba',n:'Phytonet (Srbija)',d:'Razvija i proizvodi vlastite dodatke prehrani, a radi i proizvodnju za druge brendove. Nema podataka o minimumu.'},
 {id:'pharmanova',g:'bih',msg:'rfqba',n:'Pharmanova (Obrenovac, Srbija)',d:'Dodaci prehrani i OTC proizvodi. Srpski izvor kaže da proizvodi i za partnere iz Evrope. Nije potvrđeno da radi za male brendove.'},
 {id:'biopak',g:'bih',msg:'rfqba',n:'BIOPAK (Kranj, Slovenija)',d:'Privatna marka: kapsule, tečne kapsule, prahovi. Direktorij navodi minimum od 2.000 komada i rok 8 do 12 sedmica. Vjerovatno preko tvog limita.',w:'https://wonnda.com/suppliers/biopak/',wl:'Direktorij'},
 {id:'biostile',g:'bih',msg:'rfqba',n:'Biostile Global (Komen, Slovenija)',d:'Razvoj formule i privatna marka. Direktorij navodi minimum od 3.000 komada i rok 12 sedmica. Vjerovatno preko tvog limita.',w:'https://wonnda.com/suppliers/biostile-global/',wl:'Direktorij'},
 {id:'yasenka',g:'bih',msg:'rfqba',n:'Yasenka White Label (Vukovar, Hrvatska)',d:'Dodaci prehrani, lijekovi i kozmetika, privatna marka. Minimum nepoznat.',w:'https://wonnda.com/suppliers/yasenka-white-label/',wl:'Direktorij'},
 {id:'cj',g:'cn',top:1,st0:'upit',n:'CJdropshipping',w:'https://cjdropshipping.com/blogs/dropshipping-niches/Private-Label-Dropshipping-Supplements',d:'Dropshipping iz Kine s brendiranjem (POD od jednog komada). Nije potvrđeno da važi za suplemente.',msg:'cj'},
 {id:'redk',g:'cn',top:1,n:'Red Kangaroo International Biotechnology (Guangzhou)',d:'Gumi, OEM/ODM, uzorci, izvoz. Navodno je na NSF GMP listi: provjeri.',w:'https://info.nsf.org/Certified/455gmp/Listings.asp',wl:'NSF lista (provjera)'},
 {id:'yichao',g:'cn',top:1,n:'Guangdong Yichao Biological',d:'OEM, uglavnom gumi, na tržištu od 2005. Ima i gumi s tongkat ali: tu formulu ne naručuj.'},
 {id:'xsc',g:'cn',top:1,n:'Anhui Xinshancun Health Industry',d:'Gumi, meke i tvrde kapsule, OEM i privatna marka.'},
 {id:'songhe',g:'cn',n:'Hebei Songhekang Biotechnology',d:'Gumi, kapsule, softgel, OEM/ODM.'},
 {id:'yuanzhi',g:'cn',n:'Guangzhou Yuanzhi',d:'Gumi, kapsule, kapi, prahovi. Navodi Zapadnu Evropu među tržištima.',w:'https://gzyuanzhi.en.alibaba.com/en_US/company_profile.html',wl:'Alibaba profil'},
 {id:'dazzles',g:'cn',n:'Guangzhou Dazzles',d:'Privatna marka kapsula, navodno od 3 $ za 500 komada (primjer cijene iz vodiča, nije ponuda).'},
 {id:'jiabei',g:'cn',n:'Jiabei Health Technology (Guangzhou)',d:'Spominje se u pregledima proizvođača gumija. Malo detalja.'},
 {id:'huaguang',g:'cn',n:'Zhengzhou Huaguang Biotechnology',d:'Navodno GMP i ISO 22000. Tvrdnja iz trećeg izvora.'},
 {id:'nutriav',g:'cn',n:'Nutri Avenue',d:'Navodi GMP, FDA, BRC, NSF i izvoz u Evropu. Lokaciju nisam potvrdio.',w:'https://www.nutriavenue.com/ru/?p=42902',wl:'Njihova stranica'},
 {id:'suplify',g:'eu',n:'Suplify',d:'Dropshipping bez minimuma, otprema iz Njemačke. Za BiH provjeriti.',w:'https://apps.shopify.com/suplify',wl:'Shopify aplikacija'},
 {id:'bigarena',g:'eu',n:'BigArena',d:'Bez minimuma, skladišta u Bugarskoj i Slovačkoj, pouzeće u 16 zemalja. BiH nije potvrđena.',w:'https://bigarena.net/en/print-on-demand-supplements-dropshipping-in-europe-cod',wl:'Njihova stranica'}
];
const MSG={
 rfq:`Subject: Private label dietary supplement – inquiry

Hello,

I am planning a small men's wellness supplement line under my own brand for Bosnia and Herzegovina (non-EU). Before any order I need the following:

1. Which products can be private-labelled (my logo/label/box)? Can you make a custom formula (zinc, selenium, vitamin D3, vitamin B6; capsules or gummies)?
2. Minimum order per product with my own label, setup/design fee, lead time. Can I order one sample with my own label first?
3. Full ingredient list with the dose of each ingredient per serving, and the name of the actual manufacturer.
4. Copies of the factory's ISO 22000 / GMP certificates (certifying body and scope), a Certificate of Analysis for the current batch, and a written statement that the product contains no pharmaceutical substances (no sildenafil, tadalafil or analogues).
5. Unit price at 50 / 100 / 300 units including label, shipping cost per parcel to Bosnia and Herzegovina, delivery time, and whether you can dropship single orders to my customers.
6. Do you allow an independent laboratory to test a sample before a bulk order?

Thank you,
[Ime i prezime]
[Brend]`,
 rfqba:`Poštovani,

planiram malu liniju dodataka prehrani (muška vitalnost: cink, selen, vitamin D3, vitamin B6; kapsule ili gumi) pod vlastitim brendom za tržište Bosne i Hercegovine. Prije bilo kakve narudžbe trebaju mi odgovori:

1. Radite li proizvodnju pod tuđim brendom (moja etiketa i pakovanje)? Možete li napraviti i moju formulu, ili samo gotove formule?
2. Minimalna količina po proizvodu s mojom etiketom, cijena etikete/pakovanja, rok isporuke. Može li se naručiti jedan uzorak s mojom etiketom?
3. Puni sastav s dozom svakog sastojka po kapsuli i naziv stvarnog proizvođača.
4. Certifikat analize za seriju, certifikat sistema (ISO 22000, HACCP ili GMP) i pisana izjava da proizvod ne sadrži farmaceutske tvari (sildenafil, tadalafil i slično).
5. Cijena po komadu za 100, 300 i 1.000 komada, dostava u Bosnu i Hercegovinu (rok, carina, ko je uvoznik).
6. Za prodaju u BiH potreban je nosilac odobrenja za stavljanje proizvoda na tržište: možete li dostaviti dokumentaciju koju traži registracija (sastav, specifikacija, deklaracija)?

Hvala,
[Ime i prezime]
[Brend]`,
 cj:`Hello, I use CJ as a dropshipper for customers outside the EU (Bosnia and Herzegovina). I want to sell dietary supplements under MY OWN brand. Please tell me:

1. Is there any dietary supplement product in POD or private label at CJ? Please send the link or SKU of 2-3 examples.
2. What exactly can be customized: only the bottle label/box, or also the formula?
3. Who is the manufacturer, and can you send the ingredient list with doses, GMP/ISO certificates and a Certificate of Analysis, including a written statement that the product has no pharmaceutical substances?
4. After the first branded batch: do you store the stock and ship single dropshipping orders to my customers, with no extra minimum per order?
5. Do you ship these supplements to Bosnia and Herzegovina, and how many days does delivery take?`
};
/* Hitno: kratko. tpl = šablon iz C.TPL */
const HZ2=[
 {k:'cpa',t:'Reklame troše, a narudžbi nema ili su preskupe',now:['Pauziraj oglase koji su potrošili više od 20 KM bez narudžbe.','Napravi probnu narudžbu s mobitela, kao kupac: prolazi li shop?','Ne povećavaj budžet da „nadoknadiš“.'],no:['Ne povećavaj budžet.','Ne mijenjaj više stvari odjednom.']},
 {k:'ads',t:'Oglas odbijen ili nalog ograničen',now:['Prepiši tačan razlog iz Ads Managera.','Provjeri da tekst nema zdravstvenu tvrdnju, „prije i poslije“ ni seksualni fokus.','Zatraži ponovni pregled samo jednom, kratko.'],no:['Ne otvaraj novi nalog da zaobiđeš ograničenje.','Ne dodaji jače tvrdnje da podigneš prodaju.']},
 {k:'limit',t:'Blizu limita gubitka (978 KM)',now:['Na 90%: ugasi sve oglase koji nisu isplativi.','Na 100%: pauziraj sve oglase.','Pošalji i naplati narudžbe koje već imaš.'],no:['Ne vraćaj gubitak većim budžetom.','Ne troši preko limita „samo još danas“.']},
 {k:'refuse',t:'Mnogo odbijenih paketa',now:['Ne šalji nijednu narudžbu bez potvrde pozivom ili Viberom.','Dan prije dostave pošalji podsjetnik s tačnim iznosom.','Pozovi dvoje ili troje koji su odbili i pitaj zašto.'],no:['Ne prijeti kupcima.','Ne objavljuj njihove podatke.'],tpl:'remind'},
 {k:'cash',t:'Kurir kasni s isplatom',now:['Uporedi izvještaj kurira s uplatama na računu.','Pošalji kuriru spisak pošiljki i traži datum uplate.','Ne povećavaj budžet dok novac ne stigne.'],no:['Ne zaustavljaj slanje već potvrđenih narudžbi bez poruke kupcima.'],tpl:'courier'},
 {k:'health',sev:'r',t:'Kupac prijavi zdravstvenu reakciju',now:['Savjetuj kupcu da prestane uzimati proizvod i javi se ljekaru. Kod otežanog disanja, oticanja lica ili bola u grudima: hitna pomoć, 124.','Ne postavljaj dijagnozu i ne tvrdi da proizvod to ne može izazvati.','Zapiši datum, seriju i opis. Pisano obavijesti dobavljača i traži certifikat analize za tu seriju.'],no:['Ne briši poruke i komentare.','Ne nudi drugi proizvod kao „rješenje“.'],tpl:'health'},
 {k:'insp',sev:'r',t:'Inspekcija ili upit nadležnog organa',now:['Budi miran i kooperativan. Zapiši organ, broj predmeta i rok; traži pisani zahtjev.','Ne potpisuj ono što ne razumiješ. Traži rok za dokumente.','Prije odgovora pozovi pravnika ili knjigovođu.'],no:['Ne briši dokumentaciju ni stare oglase.','Ne nastavljaj prodaju proizvoda za koji je izrečena zabrana.']},
 {k:'sup',t:'Problem s dobavljačem ili serijom',now:['Ne šalji kupcima robu bez certifikata analize za tu seriju.','Fotografiši seriju i oštećenje, pošalji pisanu reklamaciju.','Ako robe ima za manje od 7 dana, smanji budžet oglasa.'],no:['Ne obećavaj kupcima rok koji ne znaš.'],tpl:'supplier'}
];
