# Tekenlijst

Plaatjes op de site die niet door jou getekend zijn, maar door Claude. Vervang je er een, zet dan een `x` tussen de haakjes.
Claude werkt deze lijst bij als er een tekening bij komt of vervangen is.

**Het makkelijkst:** in `Documenten\Mielesgames tekeningen` staat van bijna alles op deze lijst een PNG. Teken daaroverheen, met dezelfde naam, en zeg "kijk naar mijn tekeningen". Claude ziet met `.claude/tekeningen/kijk.ps1` wat er vervangen is (welk plaatje waar hoort staat in `lijst.json` ernaast) en zet het op de site.

**Een plaatje vervangen zonder die map**

- **Los bestand:** teken een PNG met dezelfde naam en dezelfde verhouding, en zet hem over het oude bestand. Een groter plaatje mag ook, maar zeg het dan tegen Claude: bij pixelart hoort soms een maat in de code.
- **Tekening in de code:** zet je PNG ergens neer en vertel wat het voorstelt. Claude zet hem op de goede plek.
- **Herhaalt zich:** de linker- en rechterrand moeten op elkaar aansluiten.

## Hier beginnen

Zes dingen die je vaak ziet en die klein genoeg zijn voor één middag:

1. **Hoeden** uit de winkel (deel 3). Er zijn er al 20 klaar.
2. **Auto** en **trekker** (deel 1): voorbijgangers toeteren er nu ook mee.
3. **Boom** (deel 1): er staan er vier op straat, dus één tekening telt vier keer.
4. **Het krijtpoppetje** (deel 3, "In de krijttekening"): het loopt nu ook de straat op.
5. **Vuurtoren** en **schip** (deel 1).
6. **Fiets en skateboard** (deel 3, "Op wielen").

**Een hoed tekenen:** een doorzichtige PNG van 450×450, recht van voren. De onderrand van de hoed komt op ongeveer 255 pixels van boven, en de hoed is ongeveer 240 breed (een brede rand mag tot de zijkant). Een hoed van precies 300×300 (onderrand op 180) werkt ook. Teken alleen de hoed, geen hoofd: de site zet hem op elk hoofd. Lijnen van ongeveer 12 pixels passen bij de rest. Zet de PNG in `docs/assets/Hats/` en zeg het tegen Claude, dan sluit die hem aan.

## 1. Losse bestanden

| Klaar | Plaatje | Wat | Bestand in `docs/assets/` | Maat | Waar je het ziet |
| --- | --- | --- | --- | --- | --- |
| [ ] | <img src="docs/assets/Home/tree.png" height="64" alt=""> | Boom | `Home/tree.png` | 40×58 | Homepage, buiten |
| [ ] | <img src="docs/assets/Home/barn.png" height="64" alt=""> | Boerderij | `Home/barn.png` | 96×84 | Homepage, links |
| [ ] | <img src="docs/assets/Home/tractor.png" height="64" alt=""> | Trekker | `Home/tractor.png` | 50×38 | Homepage, links |
| [ ] | <img src="docs/assets/Home/fence.png" height="64" alt=""> | Hek (herhaalt zich) | `Home/fence.png` | 24×14 | Homepage, links |
| [ ] | <img src="docs/assets/Home/wc.png" height="64" alt=""> | Wc-hokje, vrij | `Home/wc.png` | 36×64 | Homepage, links |
| [ ] | <img src="docs/assets/Home/wc-bezet.png" height="64" alt=""> | Wc-hokje, bezet | `Home/wc-bezet.png` | 36×64 | Homepage, links |
| [ ] | <img src="docs/assets/Home/wc-open.png" height="64" alt=""> | Wc-hokje, deur open | `Home/wc-open.png` | 36×64 | Homepage, links |
| [ ] | <img src="docs/assets/Home/lighthouse.png" height="64" alt=""> | Vuurtoren | `Home/lighthouse.png` | 34×100 | Homepage, links |
| [ ] | <img src="docs/assets/Home/ship.png" height="64" alt=""> | Schip | `Home/ship.png` | 104×100 | Homepage, links |
| [ ] | <img src="docs/assets/Home/sea.png" height="64" alt=""> | Zee (herhaalt zich) | `Home/sea.png` | 48×22 | Homepage, links |
| [ ] | <img src="docs/assets/Home/bakery.png" height="64" alt=""> | Bakkerij, Nederlands | `Home/bakery.png` | 92×86 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/bakery-en.png" height="64" alt=""> | Bakkerij, Engels | `Home/bakery-en.png` | 92×86 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/garage.png" height="64" alt=""> | Garage | `Home/garage.png` | 104×70 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/car.png" height="64" alt=""> | Auto | `Home/car.png` | 82×44 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/car-open.png" height="64" alt=""> | Auto met open motorkap | `Home/car-open.png` | 82×44 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/door-99.png" height="64" alt=""> | Deur 99 | `Home/door-99.png` | 28×54 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/door-100.png" height="64" alt=""> | Deur 100 | `Home/door-100.png` | 28×54 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/door-101.png" height="64" alt=""> | Deur 101 | `Home/door-101.png` | 28×54 | Homepage, rechts |
| [ ] | <img src="docs/assets/Home/end.png" height="64" alt=""> | Einde van de wereld | `Home/end.png` | 46×44 | Homepage, uiteinden |
| [ ] | <img src="docs/assets/Home/coin.png" height="64" alt=""> | Muntje | `Home/coin.png` | 8×8 | Als speler op straat |
| [ ] | <img src="docs/assets/Home/bench.png" height="64" alt=""> | Bankje van Sans | `Home/bench.png` | 64×32 | Homepage |
| [ ] | <img src="docs/assets/Home/machine.png" height="64" alt=""> | Arcadekast | `Home/machine.png` | 30×42 | Homepage |
| [ ] | <img src="docs/assets/Home/lamp.png" height="64" alt=""> | Lamp | `Home/lamp.png` | 18×10 | Homepage |
| [ ] | <img src="docs/assets/Home/bricks.png" height="64" alt=""> | Bakstenen (herhaalt zich) | `Home/bricks.png` | 32×16 | Homepage |
| [ ] | <img src="docs/assets/Home/pavement.png" height="64" alt=""> | Stoep (herhaalt zich) | `Home/pavement.png` | 48×18 | Homepage |
| [ ] | <img src="docs/assets/Home/skyline.png" height="64" alt=""> | Stad in de verte | `Home/skyline.png` | 160×36 | Homepage |
| [ ] | <img src="docs/assets/Home/moon.png" height="64" alt=""> | Maan | `Home/moon.png` | 14×14 | Homepage |
| [ ] | <img src="docs/assets/Home/stars.png" height="64" alt=""> | Sterren (herhaalt zich) | `Home/stars.png` | 120×60 | Homepage |
| [ ] | <img src="docs/assets/Home/sun.png" height="64" alt=""> | Zon | `Home/sun.png` | 24×24 | Homepage, overdag |
| [ ] | <img src="docs/assets/Home/clouds.png" height="64" alt=""> | Wolken (herhaalt zich) | `Home/clouds.png` | 240×60 | Homepage, overdag |
| [ ] | <img src="docs/assets/Home/skyline-dag.png" height="64" alt=""> | Stad in de verte, overdag | `Home/skyline-dag.png` | 160×36 | Homepage, overdag |
| [ ] | <img src="docs/assets/Home/skyline-schemer.png" height="64" alt=""> | Stad in de verte, zonsondergang | `Home/skyline-schemer.png` | 160×36 | Homepage, 17 tot 19 uur |
| [ ] | <img src="docs/assets/Home/bricks-dag.png" height="64" alt=""> | Bakstenen, overdag (herhaalt zich) | `Home/bricks-dag.png` | 32×16 | Homepage, overdag |
| [ ] | <img src="docs/assets/Home/pavement-dag.png" height="64" alt=""> | Stoep, overdag (herhaalt zich) | `Home/pavement-dag.png` | 48×18 | Homepage, overdag |
| [ ] | <img src="docs/assets/Home/key.svg" height="64" alt=""> | Sleutel | `Home/key.svg` | svg | Als speler op straat |
| [ ] | <img src="docs/assets/Home/bulbs-1.svg" height="64" alt=""> | Lampjes van het bord, stand 1 | `Home/bulbs-1.svg` | svg | Homepage |
| [ ] | <img src="docs/assets/Home/bulbs-2.svg" height="64" alt=""> | Lampjes van het bord, stand 2 | `Home/bulbs-2.svg` | svg | Homepage |
| [ ] | <img src="docs/assets/Arcade/carpet.png" height="64" alt=""> | Tapijt (herhaalt zich) | `Arcade/carpet.png` | 48×48 | /games |
| [ ] | <img src="docs/assets/Arcade/covered.png" height="64" alt=""> | Kast onder een doek | `Arcade/covered.png` | 52×90 | /games |
| [ ] | <img src="docs/assets/Arcade/joystick.svg" height="64" alt=""> | Joystick | `Arcade/joystick.svg` | svg | /games |
| [ ] | <img src="docs/assets/Arcade/joystick-blueprint.svg" height="64" alt=""> | Joystick, bouwtekening | `Arcade/joystick-blueprint.svg` | svg | /games, eerste kast |
| [ ] | <img src="docs/assets/Featured/spel.jpg" height="64" alt=""> | Bouwtekening van een game, Nederlands | `Featured/spel.jpg` | 960×540 | /games, eerste kast, en de homepage |
| [ ] | <img src="docs/assets/Featured/spel-en.jpg" height="64" alt=""> | Bouwtekening van een game, Engels | `Featured/spel-en.jpg` | 960×540 | /games, eerste kast, en de homepage |
| [ ] | <img src="docs/assets/Icons/miebux.png" height="64" alt=""> | Miebux-munt | `Icons/miebux.png` | 16×16 | Kopbalk, bij verdienen, op de eilanden |
| [ ] | <img src="docs/assets/Icons/friends.svg" height="64" alt=""> | Vrienden | `Icons/friends.svg` | svg | Menu |
| [ ] | <img src="docs/assets/Icons/menu.svg" height="64" alt=""> | Menuknop | `Icons/menu.svg` | svg | Menu, telefoon |
| [ ] | <img src="docs/assets/Icons/menu-close.svg" height="64" alt=""> | Menu sluiten | `Icons/menu-close.svg` | svg | Menu, telefoon |
| [ ] | <img src="docs/assets/Icons/menu-pointer.svg" height="64" alt=""> | Aanwijzer | `Icons/menu-pointer.svg` | svg | Menu |
| [ ] | <img src="docs/assets/Icons/arrow-left.svg" height="64" alt=""> | Pijl links | `Icons/arrow-left.svg` | svg | /games |
| [ ] | <img src="docs/assets/Icons/arrow-right.svg" height="64" alt=""> | Pijl rechts | `Icons/arrow-right.svg` | svg | /games |
| [ ] | <img src="docs/assets/Icons/arrow-down.svg" height="64" alt=""> | Pijl omlaag | `Icons/arrow-down.svg` | svg | /games |

## 2. Weet jij dit nog?

Van deze weet ik niet zeker wie ze getekend heeft. Is het van jou, haal de regel dan weg.

| Klaar | Plaatje | Wat | Bestand in `docs/assets/` | Maat | Waar je het ziet |
| --- | --- | --- | --- | --- | --- |
| [ ] | <img src="docs/assets/AvatarItems/Heads/KipHead.png" height="64" alt=""> | Kip, hoofd | `AvatarItems/Heads/KipHead.png` | 200×200 | Pashokje |
| [ ] | <img src="docs/assets/AvatarItems/Torsos/KipTorso.png" height="64" alt=""> | Kip, romp | `AvatarItems/Torsos/KipTorso.png` | 300×300 | Pashokje |
| [ ] | <img src="docs/assets/AvatarItems/Left_Arms/KipWing.png" height="64" alt=""> | Kip, vleugel (ook in Right_Arms) | `AvatarItems/Left_Arms/KipWing.png` | 300×300 | Pashokje |
| [ ] | <img src="docs/assets/AvatarItems/Left_Legs/KipLeg.png" height="64" alt=""> | Kip, poot (ook in Right_Legs) | `AvatarItems/Left_Legs/KipLeg.png` | 300×300 | Pashokje |
| [ ] | <img src="docs/assets/AvatarItems/Heads/DoosHead.png" height="64" alt=""> | Doos | `AvatarItems/Heads/DoosHead.png` | 200×200 | Pashokje |
| [ ] | <img src="docs/assets/AvatarItems/Heads/GehaktbalHead.png" height="64" alt=""> | Gehaktbal | `AvatarItems/Heads/GehaktbalHead.png` | 200×200 | Pashokje |
| [ ] | <img src="docs/assets/Home/luffy.png" height="64" alt=""> | Danser voor de maan | `Home/luffy.png` | 63×50 | Homepage |

## 3. Tekeningen in de code

| Klaar | Groep | Wat | Bestand in `docs/js/` | Waar je het ziet |
| --- | --- | --- | --- | --- |
| [x] | Hoeden in de winkel, getekend | koksmuts, hoed van krant, helm met hoorns, ufo (twee plaatjes), vergiet, propellerpet (twee plaatjes), cowboyhoed, baret, cactus in een pot, vissenkom, kerstmuts, vuurtorentje (een plaatje uit, vier aan), strohoed, appel met wormpje, kroon, bouwhelm, reuzenkoekje, badeend, politiepet (ook van de agenten), vogelnest (met vogel, leeg en met eieren) | `docs/assets/Hats/` | Winkel en pashokje, op elk hoofd |
| [ ] | Hoeden in de winkel | feesthoedje, hoge hoed, piratenhoed, muts met pompon, pannenkoek, lampenkap, pylon, voelsprieten | `avatar.js` | Winkel en pashokje, op elk hoofd |
| [ ] | Verloren voorwerpen | horloge, paraplu, want, kunstgebit, knuffelbeer, bak, bosje | `verloren.js` | Homepage |
| [ ] | Dief | kast, koekjes, band, ei, broodje, telefoon, knuffelbeer, portemonnee, struik, doos | `boef.js` | Homepage |
| [ ] | Zweetdruppel | van iemand die de dief herkent | `herkend.js, straat.css` | Homepage |
| [ ] | Scheet | vogeltje, groen wolkje | `scheet.js, straat.css` | Homepage |
| [ ] | Slaap | deken | `slaap.js` | Homepage, 's nachts |
| [ ] | Politiebureau en cel | balie, bak, donuts, krukje, celdeur, bed, poster van een strand, gat, lepel, emmer, streepjes op de muur | `vingers.js` | Als speler, na het pikken |
| [ ] | In de krijttekening | krijtdeur, poppetje, huis, boom, zon, bordenwisser, krijtje | `krijt.js` | Als speler door de getekende deur van Bart |
| [ ] | Straal van de ufo | lange groene straal, als de ufo iemand optilt | `ufo.js, straat.css` | Homepage |
| [ ] | Van de krijtladder af | roze paraplu | `krijt-echt.js` | Homepage, soms bij een ladder van Bart |
| [ ] | Op het dak | ladder, toren met de slapende baas, verrekijker, antenne, kist, duif op nest | `krijt.js` | Als speler over de krijtladder van Bart |
| [ ] | Achter deur 100 | kledingkast, plant, speelkist, doos, bordje "nog een keer", streepjes op de muur | `honderd.js` | Als speler, na deur 99 drie keer aankloppen |
| [ ] | Arcade van binnen, als je rondloopt | deur naar buiten, bord met lampjes, kleine arcadekast | `speelhalspeler.js, speelhal.css` | Als speler door de deur van de arcade |
| [ ] | Kat van Pejoe | kat in vier kleuren, telefoon, foto | `pejoe.js` | Homepage |
| [ ] | Vlogger | camera, microfoon aan een hengel, mobiel | `vlogger.js` | Homepage |
| [ ] | Op wielen | fiets, skeeler, skateboard, eenwieler, skippybal, winkelwagen | `wielen.js` | Homepage |
| [ ] | Bakkerij, garage en schuur van binnen | deur, oven, toonbank, kruimels, schap, banden, radio, gereedschap, hooi, nest, knop, hooivork, ladder, naald in de hooiberg | `binnen.js` | Als speler naar binnen |
| [ ] | Aan de muur in de bakkerij, garage en schuur | raam, gordijn, slinger, planken met potten, krijtbord, klok, lijst met koekje, hanglamp, kachelpijp, tl-lamp, roldeur, neonbord, blikken, affiche, buis, bakstenen, lantaarn, spinnenweb, hooizolder, hoefijzer, touw | `inrichting.js` en `straat.css` | Als speler naar binnen |
| [ ] | De Arena | gat achter een poster, gong, uitdaagbord, scorebord, tribune met publiek, boemerang, ei, zaal als achtergrond | `arena.js`, `gevecht.js` | Garage, de poster naast de auto. Of `mieles.arena()` |
| [ ] | Gevecht om de beurt | stokbrood, koekje, blik verf, sok, golf van schaduw, schaduw op de grond, straat en schuur als achtergrond | `gevecht.js` | Als speler: E bij de inbreker |
| [ ] | Wc-hokje van binnen, en de rij | wc, deur met hartje, lamp, papier, tijdschriftje aan de muur, voeten onder de deur, tent, vlaggetjes | `hokje.js` | Als speler in het wc-hokje |
| [ ] | Wat er echt gebeurd is in de wc-rij | dienblad met broodjes, taart, ambtsketen, muzieknoten, hart, vraagteken, kampvuur, briefje, klok, brievenbus, kaas, krant, tuintje, hark, bouwhek, bordjes, baard; en de buit in het hokje: hooivork, poster, taart, radio, band, hamer, ei, koekje, donut | `hokje-echt.js` | Als je uit het wc-hokje komt |
| [ ] | Stankwolk en bord "Onbewoonbaar verklaard" | groene slierten met vliegjes | `hokje.js` | Wc-hokje, soms |
| [ ] | Aan boord van het schip | loopplank, stuurwiel, zeekaart op een standaard, mast met zeil, kanon, kapitein in een ton, vliegende vis, en de vier eilanden in de verte | `zee.js` | Als speler op het schip |
| [ ] | Kokoseiland | palmboom, krab, fles met brief, zandkasteel | `zee.js` | Als speler op zee |
| [ ] | Glijeiland | pinguïn, iglo, sneeuwpop, schep | `zee.js` | Als speler op zee |
| [ ] | Springeiland | rode en blauwe paddenstoel, slak, rood kruis, schatkist | `zee.js` | Als speler op zee |
| [ ] | Verjaardag van een boom | feesthoed, ballonnen, cadeau | `bomen.js` | Homepage |
| [ ] | Hooikoorts | blaadje, bloemblaadje | `hooikoorts.js` | Homepage |
| [ ] | Straat | stoel, beschimmelde boterham (ook met ogen), deken, vlag, paraplu, hoedje, camera, dekentje, munt | `toneel.js, toneel-straat.js, toneel-grond.js` | Homepage |
| [ ] | Scènes van Truus | pan, wol, mouwen, geranium, boodschappentrolley, tas, pepermunt, kussen, mutsen, koekjes, potten augurk, jam en knopen | `toneel-truus.js` | Homepage |
| [ ] | Scènes van Nul | pixel, lijst, muispijl, laadbalk, kever, potje, muts, appel, boterham, badeend, kaart, kruk, cadeau, pasje, kussen, knop, sleutel, medaille | `toneel-nul.js` | Homepage |
| [ ] | Scènes van Kaito | schoenen, kei met zweetband, fles, finishvlag, boterham, munt, melk, sleutels, tas, meloen, plant, cadeau, wafel | `toneel-kaito.js` | Homepage |
| [ ] | Scènes van Kobus | pion, ijsje, bord, sok, rozet, loket, formulieren, stempel, koekje, bloem, appel, lint, waterpas, loep | `toneel-kobus.js` | Homepage |
| [ ] | Scènes per karakter | banaan, plas (ook met pleister), liniaal, steen (ook met hoed), paraplu, koffiebeker, bloem, halter, muntje | `toneel-karakter.js` | Homepage |
| [ ] | Scènes van Pip | steen met gezicht, raket van een stok, emmer, plas met bootje, bordjes, sok, vis, schoen, blaadje, kaart, koekje, appel, boterham | `toneel-pip.js` | Homepage |
| [ ] | Crimineel | appel, klokhuis, was, taart, kussen | `toneel-crimineel.js` | Homepage |
| [ ] | Eigen set-grapjes | ei, kuiken, biet, paddenstoel, jus, doos | `setjes.js` | Homepage |
| [ ] | Vrienden | krijttekeningen, geweer, tafel, pion, dobbelsteen, raket, knopjesmachine, wolk, paraplu, ballon | `vrienden.js, pejoe.js, ontmoetingen.js` | Homepage |
| [ ] | Streken | muispijl, afstandsbediening, verfroller, verfvlek | `streken.js` | Homepage |
| [ ] | Overig op straat | spuitbus, spons, deken en fles van Sans, oven, hammetje, doos, veer, glas | `graffiti.js, sans.js, hammetje.js, introvert.js, trekjes.js, dak.js` | Homepage |

## 4. Games

Een hele game overtekenen is veel werk. Begin met één figuur, zoals het grote wormpje.

| Klaar | Game | Wat | Bestand |
| --- | --- | --- | --- |
| [ ] | Einde van het Liedje | alles | `liftliedje.js` |
| [ ] | Vouw de Zee Op | alles | `vouwdezee.js` |
| [ ] | Is het al vijf uur? | alles behalve jouw avatar | `vijfuur.js` |
| [ ] | Wrokduif | alles | `wrokduif.js` |
| [ ] | Nog Een Wormpje | wormpjes, wolk, compostbak, appelboom, spaghettifabriek, metro, disco, wormgat, zusje, raket, boekenkast, tijdmachine, planeet, tuinkabouter, merel, gieter | `nogeenwormpje.js` |
| [ ] | Het Wormpjesjournaal | alles | `wormpjesjournaal.html` |
| [ ] | Tante Aan Een Touwtje | alles behalve de avatars | `tantetouw.js` |
| [ ] | Het Licht Komt Later | alles behalve de avatars | lichtkomtlater.js en .html |
| [ ] | Wiens Benen Heb Ik Aan? | alles behalve de avatars | `wiensbenen.js` |
| [ ] | Voordringen met Vergunning | alles behalve de avatars | `voordringen.js` |
| [ ] | De Stekker Ben Jij | alles behalve de avatars | `destekker.js` |
| [ ] | Lag, Mijn Liefste | alles behalve de avatars | `lagmijnliefste.js` |
| [ ] | Puntkomma! | de bug, het bureau, de laptop | `puntkomma.js` |
| [ ] | De andere games | komeetlus, bungelbrigade, gerepareerd, tantekijktniet en kippenschuur zijn in code getekend. Hier weet ik niet zeker wat van jou is | de pagina van de game zelf |

## Wel van jou

Deze blijven zoals ze zijn: de sets Toaf, Super Gerit, Boer Harm, Crimineel, Sans en Template, de inbreker, de speld, de marogus, Shadow Toaf, je Minecraft-skins en het logo.
