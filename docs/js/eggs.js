// Easter eggs for the whole site: achievements, the Konami code, a greeting in the browser console, and holidays.
//
// Achievements are saved in the browser (localStorage, key 'prestaties') and /prestaties shows them.
// A page gets one with Eggs.unlock('id'), or with <body data-prestatie="id"> when it is opened.
// On a holiday (see DAYS) this file loads js/feest.js and css/feest.css, which do the rest.
// Try a holiday on any day, in the console of the browser: mieles.feest('kerst'). See README.md.

(function () {
  const KEY = 'prestaties';
  const NEW = 'prestaties-nieuw'; // got in a game, where this file is not loaded: shown on the next page
  const PREVIEW = 'mieles-feest'; // a holiday tried with mieles.feest(), for this tab only

  const language = () => (typeof getLanguage === 'function' ? getLanguage() : 'en');
  const t = (pair) => (language() === 'nl' ? pair[0] : pair[1]);
  const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Both languages in the page, like the rest of the site: style.css hides the one that is not chosen
  const both = (pair) => `<span lang="nl">${escape(pair[0])}</span><span lang="en">${escape(pair[1])}</span>`;

  // [Dutch, English]. hint is shown on /prestaties while it is still locked.
  const ACHIEVEMENTS = [
    { id: 'welkom', icon: '👋', name: ['Welkom!', 'Welcome!'], text: ['Je bent er. Dat was de makkelijkste, en je kreeg er startgeld voor.', 'You are here. That was the easiest one, and you got some money to start with.'], hint: ['Kom binnen.', 'Come in.'], toast: ['Hier is 100 Miebux startgeld. Genoeg om zelf iets voor je avatar te tekenen.', 'Here are 100 Miebux to start with. Enough to draw something for your avatar yourself.'] },
    { id: 'verdwaald', icon: '🧭', name: ['Verdwaald', 'Lost'], text: ['Je vond een pagina die niet bestaat.', 'You found a page that does not exist.'], hint: ['Ga eens ergens heen waar niks is.', 'Go somewhere where there is nothing.'] },
    { id: 'kip', icon: '🐔', name: ['Kippenvanger', 'Chicken catcher'], text: ['Je ving de ontsnapte kip.', 'You caught the escaped chicken.'], hint: ['Er is iets ontsnapt. Het kakelt.', 'Something escaped. It clucks.'] },
    { id: 'konami', icon: '🎮', name: ['Oude gewoonte', 'Old habits'], text: ['Je deed de Konami-code. Natuurlijk deed je dat.', 'You did the Konami code. Of course you did.'], hint: ['Sommige codes ken je als gamer uit je hoofd.', 'Some codes every gamer knows by heart.'] },
    { id: 'tweetalig', icon: '🗣️', name: ['Tweetalig', 'Bilingual'], text: ['Je koos allebei de talen.', 'You chose both languages.'], hint: ['Spreek je ook de andere taal?', 'Do you speak the other language too?'] },
    { id: 'eigenwijs', icon: '🙅', name: ['Eigenwijs', 'Stubborn'], text: ['Je klikte op de knop waar je niet op mocht klikken.', 'You clicked the button you were not supposed to click.'], hint: ['Ergens staat een knop waar je niet op mag klikken.', 'Somewhere there is a button you must not click.'] },
    { id: 'pong', icon: '🏓', name: ['Even wachten', 'Just a moment'], text: ['Je scoorde tegen een laadbalk.', 'You scored against a loading bar.'], hint: ['Wachten hoeft niet saai te zijn.', 'Waiting does not have to be boring.'] },
    { id: 'theepot', icon: '🫖', name: ['Theepot', 'Teapot'], text: ['Je vond de theepot. Hij zet geen koffie.', 'You found the teapot. It does not make coffee.'], hint: ['In de broncode van de homepage staat een raadsel.', 'The source code of the homepage has a riddle.'] },
    { id: 'console', icon: '🛠️', name: ['Onder de motorkap', 'Under the hood'], text: ['Je gebruikte de console. Developer gespot.', 'You used the console. Developer spotted.'], hint: ['Developers kijken altijd even in de console.', 'Developers always take a peek at the console.'] },
    { id: 'avontuur', icon: '🗺️', name: ['Avonturier', 'Adventurer'], text: ['Je speelde het avontuur in de console uit.', 'You finished the adventure in the console.'], hint: ['Het avontuur begint in de console.', 'The adventure starts in the console.'] },
    { id: 'gezocht', icon: '📜', name: ['Gezocht', 'Wanted'], text: ['Er staat een beloning op je hoofd. In koekjes.', 'There is a price on your head. In cookies.'], hint: ['Hoeveel zou je avatar waard zijn?', 'What would your avatar be worth?'] },
    { id: 'focus', icon: '🍖', name: ['Pauze verdiend', 'Earned a break'], text: ['Je maakte een heel blok op de focusklok af.', 'You finished a whole block on the focus clock.'], hint: ['Werk eens door tot de fluit gaat.', 'Keep working until the whistle blows.'] },
    { id: 'badeend', icon: '🦆', name: ['Kwak', 'Quack'], text: ['Je loste een probleem op met een badeend.', 'You solved a problem with a rubber duck.'], hint: ['In de gereedschapskist zit iemand die goed kan luisteren.', 'Somebody in the toolbox is a good listener.'] },
    { id: 'glimmend', icon: '✨', name: ['Glimmend', 'Shiny'], text: ['Je vond een glimmende UUID. Eén op de duizend.', 'You found a shiny UUID. One in a thousand.'], hint: ['Elke UUID is uniek, maar sommige zijn unieker.', 'Every UUID is unique, but some are more unique.'] },
    { id: 'nachtuil', icon: '🦉', name: ['Nachtuil', 'Night owl'], text: ['Je was hier tussen middernacht en vijf uur.', 'You were here between midnight and five.'], hint: ['Sommige dingen zie je alleen als je eigenlijk zou moeten slapen.', 'Some things you only see when you should be asleep.'] },
    { id: 'rondleiding', icon: '🕹️', name: ['Rondleiding', 'Grand tour'], text: ['Je bekeek elke kast in de arcade.', 'You looked at every machine in the arcade.'], hint: ['Loop de hele arcade eens door.', 'Walk through the whole arcade.'] },
    { id: 'feestdag', icon: '🎉', name: ['Feestneus', 'Party animal'], text: ['Je kwam langs op een feestdag.', 'You came by on a holiday.'], hint: ['Kom eens langs op een feestdag.', 'Come by on a holiday.'] },
    { id: 'kerst', icon: '🎅', name: ['Warm hoofd', 'Warm head'], text: ['Je kwam langs met kerst. In het pashokje ligt nu een kerstmuts.', 'You came by at Christmas. There is a Christmas hat in the fitting room now.'], hint: ['Eind december ligt er iets warms klaar.', 'At the end of December there is something warm waiting for you.'] },
    { id: 'gear', icon: '⚙️', name: ['Tandje erbij', 'Next gear'], text: ['Je was hier op een dag dat de site een tandje bijzet.', 'You were here on a day the site shifts up a gear.'], hint: ['Op vier dagen per jaar zet de site een tandje bij.', 'On four days a year the site shifts up a gear.'] },
    { id: 'eieren', icon: '🥚', name: ['Eierzoeker', 'Egg hunter'], text: ['Je vond alle zeven paaseieren.', 'You found all seven Easter eggs.'], hint: ['Met Pasen liggen er eieren verstopt.', 'At Easter there are eggs hidden.'] },
    { id: 'luffy', icon: '🥁', name: ['Shishishi', 'Shishishi'], text: ['Je maakte iemand aan het lachen die voor de maan danste.', 'You made somebody laugh who was dancing in front of the moon.'], hint: ['Houd op de homepage de maan in de gaten.', 'Keep an eye on the moon on the homepage.'] },
    { id: 'wakker', icon: '👁️', name: ['Goedemorgen', 'Good morning'], text: ['Je maakte de baas van het dak wakker.', 'You woke up the boss of the roof.'], hint: ['Er slaapt iemand op de homepage.', 'Somebody is asleep on the homepage.'] },
    { id: 'sloper', icon: '🔨', name: ['Sloper', 'Demolition expert'], text: ['Je zag iemand de homepage slopen. Met liefde.', 'You saw somebody break the homepage. With love.'], hint: ['Geef een avatar de naam van deze site, en kijk wat hij op de homepage doet.', 'Give an avatar the name of this site, and see what it does on the homepage.'] },
    { id: 'koekje', icon: '🍪', name: ['Koekjesdief', 'Biscuit thief'], text: ['Je stal een koekje van Super Gerit. Hij weet waar je woont: in je browser.', 'You stole a biscuit from Super Gerit. He knows where you live: in your browser.'], hint: ['Iemand op de homepage balanceert soms iets op zijn hoofd. Blijf er vooral af.', 'Somebody on the homepage sometimes balances something on his head. Do not touch it.'] },
    { id: 'flurps', icon: '🗯️', name: ['Blub blop', 'Blub blop'], text: ['Je koos een taal die niet bestaat.', 'You chose a language that does not exist.'], hint: ['Drie vrienden vinden twee talen te weinig: de baas van deze site, Pejoe en Bartjebro. Hebben ze al een avatar?', 'Three friends think two languages is not enough: the boss of this site, Pejoe and Bartjebro. Do they have an avatar yet?'] },
    { id: 'wereldreis', icon: '⛵', name: ['Wereldreis', 'World trip'], text: ['Je zag allebei de uiteinden van de homepage.', 'You saw both ends of the homepage.'], hint: ['De homepage is breder dan je denkt.', 'The homepage is wider than you think.'] },
    { id: 'speler', icon: '▶️', name: ['Speler 1', 'Player 1'], text: ['Je drukte op play, en liep zelf over straat.', 'You pressed play, and walked down the street yourself.'], hint: ['Soms valt er op de homepage een knop die daar niet hoort.', 'Sometimes a button drops on the homepage that does not belong there.'] },
    { id: 'muntjes', icon: '🪙', name: ['Geen gleuf', 'No slot'], text: ['Je vond alle muntjes. Er is nog steeds geen gleuf.', 'You found all the coins. There is still no slot.'], hint: ['Speler 1 kan iets oprapen. Tien keer.', 'Player 1 can pick something up. Ten times.'] },
    { id: 'zwartgat', icon: '🕳️', name: ['Ongedaan gemaakt', 'Undone'], text: ['Je redde de homepage met Ctrl+Z.', 'You saved the homepage with Ctrl+Z.'], hint: ['Pejoe deelt weleens door nul. Wat doe je als er iets misgaat?', 'Pejoe divides by zero sometimes. What do you do when something goes wrong?'] },
    { id: 'lagmijnliefste', icon: '👑', name: ['Precies zoals gepland', 'Just as planned'], text: ['Je pakte de kroon terwijl er aan je standbeeld gezeten was.', 'You took the crown although somebody had tampered with your statue.'], hint: ['Lag, Mijn Liefste: laat ze maar draaien, die kroon is voor jou.', 'Lag, My Love: let them turn you, that crown is yours.'] },
    { id: 'wiensbenen', icon: '🐟', name: ['De Gouden Graat', 'The Golden Fishbone'], text: ['Je loog tegen een meeuw, en die geloofde je.', 'You lied to a seagull, and it believed you.'], hint: ['Wijs op het strand eens de verkeerde aan.', 'Point at the wrong one on the beach.'] },
    { id: 'voordringen', icon: '🥈', name: ['Plaatsvervangend hoofd', 'Deputy Head'], text: ['Je werd tweede in een spel over tweede worden.', 'You came second in a game about being second.'], hint: ['Winnen is voor mensen vooraan in de rij.', 'Winning is for people in front of the queue.'] },
    { id: 'tantetouw', icon: '🧶', name: ['Tante staat', 'Auntie is parked'], text: ['Je hebt Tante Toos op haar kleedje geparkeerd.', 'You parked Auntie Toos on her rug.'], hint: ['De zwaarste slaper van het plein moet ook ergens heen.', 'The heaviest sleeper of the square has to go somewhere too.'] },
    { id: 'destekker', icon: '🔌', name: ['Ding!', 'Ding!'], text: ['Je ving drie vallende vrienden in één ronde De Stekker Ben Jij.', 'You caught three falling friends in one round of You Are the Plug.'], hint: ['In de keuken valt er weleens iemand uit het stopcontact.', 'In the kitchen, somebody falls out of the socket now and then.'] },
    { id: 'lichtkomtlater', icon: '🗼', name: ['Op tijd te laat', 'Late, on Time'], text: ['Je bracht in één nacht vijf bootjes thuis met jouw licht.', 'You brought five boats home with your light in one night.'], hint: ['Schijn niet waar iemand is, maar waar hij straks zal zijn.', 'Do not shine where somebody is, but where they will be.'] },
    { id: 'nogeenwormpje', icon: '🌱', name: ['Nog eentje dan', 'Just one more'], text: ['Je had honderdduizend wormpjes in je tuin.', 'You had a hundred thousand worms in your garden.'], hint: ['Eén wormpje is geen wormpje.', 'One worm is no worm.'] },
    { id: 'liftliedje', icon: '🛗', name: ['Het hele liedje', 'The whole tune'], text: ['Je hoorde het einde. Wim had iets in zijn oog.', 'You heard the end. Wim had something in his eye.'], hint: ['Liftmuziek heeft ook een einde. Zeggen ze.', 'Lift music has an ending too. They say.'] },
    { id: 'vouwdezee', icon: '🧦', name: ['Strak in de la', 'Neatly in the drawer'], text: ['Je vouwde drie dingen tegelijk op elkaar. Moeder is trots.', 'You folded three things together at once. Mother is proud.'], hint: ['De zee past in een la. Als je de spiegel ziet.', 'The sea fits in a drawer. If you see the mirror.'] },
    { id: 'vijfuur', icon: '🕔', name: ['Viel best mee', 'Not that bad'], text: ['Een hele maandag zonder één zucht. Het bord moest worden aangepast.', 'A whole Monday without a single sigh. They had to change the whiteboard.'], hint: ['Een maandag zonder zuchten bestaat. Eentje.', 'A Monday without sighs exists. Just one.'] },
    { id: 'wrokduif', icon: '💌', name: ['Post voor Gerda', 'Post for Gerda'], text: ['Je bezorgde alle verhalen. De laatste brief was voor haar.', 'You delivered all the stories. The last letter was for her.'], hint: ['Zij leest alle post. Wie schrijft haar eens?', 'She reads all the post. Who ever writes to her?'] },
    { id: 'aardbeving', icon: '🌋', name: ['Natuurramp', 'Natural disaster'], text: ['Je schudde het venster tot alles omviel.', 'You shook the window until everything fell over.'], hint: ['Het venster kan breder en smaller. Ook heel snel, heen en weer.', 'The window can be wider and narrower. Also very fast, back and forth.'] },
    { id: 'introvert', icon: '📦', name: ['Gevonden', 'Found you'], text: ['Je klikte op iemand die zich net had verstopt.', 'You clicked on somebody who was hiding.'], hint: ['Die doos stond hier net nog niet.', 'That box was not here a moment ago.'] },
    { id: 'lancering', icon: '🚀', name: ['Lancering', 'Lift-off'], text: ['Je lanceerde iemand tot boven het scherm uit.', 'You launched somebody right off the top of the screen.'], hint: ['Pak het venster aan de onderkant. En dan heel snel omhoog.', 'Grab the window at the bottom. And then up, very fast.'] },
    { id: 'ontsnapt', icon: '💨', name: ['Weg is weg', 'Gone is gone'], text: ['Er ontsnapte een dief, en jij keek toe. Zijn kleren hangen nu in het pashokje.', 'A thief got away, and you watched. The clothes are in the fitting room now.'], hint: ['Zie je een dief op de homepage? Doe eens niks.', 'Do you see a thief on the homepage? Try doing nothing.'] },
    { id: 'boomjarig', icon: '🌳', name: ['Hoera, een boom', 'Hooray, a tree'], text: ['Je feliciteerde een boom op de echte dag.', 'You congratulated a tree on the actual day.'], hint: ['De bomen naast de homepage vertellen zelf wanneer ze jarig zijn.', 'The trees next to the homepage will tell you when their birthday is.'] },
    { id: 'arena', icon: '🥊', name: ['Vijf op een rij', 'Five in a row'], text: ['Vijf golven in de Arena, en nog overeind.', 'Five waves in the Arena, and still standing.'], hint: ['In de garage waait het achter een poster.', 'In the garage there is a draught behind a poster.'] },
    { id: 'arena10', icon: '🏟️', name: ['Het publiek kent je naam', 'The crowd knows your name'], text: ['Tien golven in de Arena. Ze riepen "Jij! Jij! Jij!"', 'Ten waves in the Arena. They shouted "You! You! You!"'], hint: ['Vijf golven is een begin.', 'Five waves is a start.'] },
    { id: 'vuurtoren', icon: '⚓', name: ['Licht uit, schip kwijt', 'Lights out, ship lost'], text: ['Je voer in het donker naar huis. Dat was niet naar huis.', 'You sailed home in the dark. That was not home.'], hint: ['Een vuurtoren staat daar niet voor de sier. Zet hem eens uit, en vaar in het donker terug.', 'A lighthouse is not there for show. Try switching it off, and sail back in the dark.'] },
    { id: 'krijt', icon: '🚪', name: ['Net echt', 'Almost real'], text: ['Je ging door een deur die iemand getekend had.', 'You went through a door that somebody drew.'], hint: ['Bart tekent wel eens iets op de muur. Speler 1 neemt dat letterlijk.', 'Bart draws on the wall sometimes. Player 1 takes that literally.'] },
    { id: 'dak', icon: '🪜', name: ['Op het dak', 'On the roof'], text: ['Over een ladder van krijt.', 'Up a ladder made of chalk.'], hint: ['Hoe kom je op het dak? Bart kan het tekenen.', 'How do you get on the roof? Bart can draw it.'] },
    { id: 'standbeeld', icon: '🗿', name: ['Annemaria Koekoek', 'Red light, green light'], text: ['Iemand sloop achter je aan, en jij keek precies op tijd om.', 'Somebody sneaked after you, and you turned around just in time.'], hint: ['Loopt er iemand achter speler 1? Draai je eens om. En nog eens.', 'Is somebody following player 1? Turn around. And again.'] },
    { id: 'lava', icon: '🌋', name: ['De vloer was lava', 'The floor was lava'], text: ['Je bleef springen, en je leeft nog.', 'You kept jumping, and you are still alive.'], hint: ['Iemand met een cowboyhoed heeft te veel knoppen. Speler 1 moet dan springen.', 'Somebody with a cowboy hat has too many buttons. Player 1 has to jump then.'] },
    { id: 'deur99', icon: '🗝️', name: ['Deur 99', 'Door 99'], text: ['De sleutel zat in een koekje.', 'The key was in a biscuit.'], hint: ['Speler 1 heeft tien muntjes en trek in iets lekkers.', 'Player 1 has ten coins and is hungry.'] },
    { id: 'deur100', icon: '🙈', name: ['Honderd!', 'A hundred!'], text: ['Je vond iemand die zich zeven jaar geleden had verstopt.', 'You found somebody who hid seven years ago.'], hint: ['Achter deur 100 giechelt iemand. Maar eerst moet je langs 99.', 'Somebody is giggling behind door 100. But first you have to get past 99.'] },
    { id: 'kuiken', icon: '🐣', name: ['Uitgebroed', 'Hatched'], text: ['Er zat een kuiken in het ei.', 'There was a chick in the egg.'], hint: ['De kip op de homepage laat soms iets liggen.', 'The chicken on the homepage sometimes leaves something behind.'] },
    { id: 'schat', icon: '🏴‍☠️', name: ['Schatgraver', 'Treasure hunter'], text: ['Je vond de schat. Hij bestaat echt.', 'You found the treasure. It is real.'], hint: ['Onderaan deze pagina ligt een stuk van een kaart.', 'There is a piece of a map at the bottom of this page.'] },
    { id: 'zelfgetekend', icon: '🎨', name: ['Eigen hand', 'By hand'], text: ['Je tekende zelf een onderdeel van je avatar.', 'You drew a part of your avatar yourself.'], hint: ['In het pashokje ligt een potlood.', 'There is a pencil in the fitting room.'] },
    { id: 'klant', icon: '🛍️', name: ['Klant is koning', 'The customer is always right'], text: ['Je kocht iets in de winkel. Het bonnetje is kwijt.', 'You bought something in the shop. The receipt is lost.'], hint: ['Geld moet rollen. Er is een winkel.', 'Money is there to be spent. There is a shop.'] },
    { id: 'burgerarrest', icon: '🚨', name: ['Burgerarrest', 'Citizen\'s arrest'], text: ['Je hield een dief tegen met één klik. In het pashokje ligt nu een politiepet.', 'You stopped a thief with one click. There is a police cap in the fitting room now.'], hint: ['Houd de dief! Iemand op de homepage rent weg met iets dat niet van hem is.', 'Stop thief! Somebody on the homepage is running off with something that is not his.'] },
    { id: 'naald', icon: '🪡', name: ['Gevonden!', 'Found it!'], text: ['Je vond de naald in de hooiberg. Hij lag boven.', 'You found the needle in the haystack. It was upstairs.'], hint: ['Boer Harm is iets kwijt in het hooi. Kijk ook eens hoger.', 'Farmer Harm lost something in the hay. Look higher up too.'] },
    { id: 'vechtersbaas', icon: '🥖', name: ['Om de beurt', 'Taking turns'], text: ['Je versloeg een dief. Met stokbrood, waarschijnlijk.', 'You beat a thief. With a baguette, probably.'], hint: ['Speler 1 kan een dief ook zelf tegenhouden.', 'Player 1 can stop a thief too.'] },
    { id: 'schaduwbaas', icon: '🌑', name: ['Donderdag dan maar', 'Thursday it is'], text: ['Je versloeg Shadow Toaf. Zijn cape is naar de stomerij.', 'You beat Shadow Toaf. His cape is at the dry cleaner.'], hint: ['Iemand met een cape houdt van donkere schuren.', 'Somebody with a cape likes dark barns.'] },
    { id: 'voortvluchtig', icon: '🏃', name: ['Voortvluchtig', 'On the run'], text: ['Je was sneller dan de politie. Nu hangt je poster op straat.', 'You were faster than the police. Now your poster is on the street.'], hint: ['Lange vingers zijn één ding. Snelle benen zijn wat anders.', 'Sticky fingers are one thing. Fast legs are another.'] },
    { id: 'bezet', icon: '🚽', name: ['Bezet!', 'Occupied!'], text: ['Er stonden tien mensen op je te wachten. Of meer.', 'Ten people were waiting for you. Or more.'], hint: ['Ergens staat een hokje met een hartje. Neem rustig de tijd.', 'Somewhere there is a cubicle with a heart. Take your time.'] },
    { id: 'betrapt', icon: '👮', name: ['Lange vingers', 'Sticky fingers'], text: ['Je pikte iets, en iemand zag het.', 'You took something, and somebody saw it.'], hint: ['Speler 1 kan nergens van afblijven.', 'Player 1 cannot keep his hands off things.'] },
    { id: 'teruggebracht', icon: '🫴', name: ['Toch maar terug', 'On second thought'], text: ['Je legde iets terug. Uit jezelf.', 'You put something back. By yourself.'], hint: ['Wat je pakt, kun je ook weer neerleggen.', 'What you take, you can also put back.'] },
    { id: 'lot', icon: '🛏️', name: ['Je lot aanvaard', 'Fate accepted'], text: ['Je hebt je straf uitgeslapen. Letterlijk.', 'You slept through your punishment.'], hint: ['Er is meer dan één manier om uit de cel te komen. Eentje is heel rustig.', 'There is more than one way out of the cell. One of them is very calm.'] },
    { id: 'lepel', icon: '🥄', name: ['Ontlepeld', 'Spooned out'], text: ['Uit de cel, met een lepel. Bij de kippen.', 'Out of the cell, with a spoon. At the chickens.'], hint: ['Wie veel meeneemt, krijgt een eigen kamer. Kijk eens onder het bed.', 'Whoever takes a lot gets a room of his own. Have a look under the bed.'] },
    { id: 'zeebenen', icon: '🧭', name: ['Zeebenen', 'Sea legs'], text: ['Je groef een schatkist op. Er zat een schatkist in.', 'You dug up a treasure chest. There was a treasure chest in it.'], hint: ['Speler 1 kan niet zwemmen. Wel varen.', 'Player 1 cannot swim. Sailing works, though.'] },
    { id: 'spelmaker', icon: '🏗️', name: ['Spelmaker', 'Game maker'], text: ['Je maakte je eerste eigen game, en je speelde hem ook nog.', 'You made your first game, and you even played it.'], hint: ['In de arcade staat een kast waar nog geen game in zit. Die maak je zelf.', 'The arcade has a machine without a game in it. You make that one yourself.'] },
    { id: 'uitgever', icon: '📬', name: ['Uitgever', 'Publisher'], text: ['Je stuurde een eigen game naar een vriend.', 'You sent a game of your own to a friend.'], hint: ['Een eigen game is leuker als een vriend hem ook speelt.', 'A game of your own is more fun when a friend plays it too.'] },
    { id: 'samenspel', icon: '🤝', name: ['Samen erin', 'In it together'], text: ['Jij en een vriend liepen in dezelfde eigen game.', 'You and a friend walked around in the same game.'], hint: ['Twee vrienden, één game, hetzelfde moment.', 'Two friends, one game, the same moment.'] },
    { id: 'alles', icon: '🏆', name: ['Alles gehaald', 'Completionist'], text: ['Je hebt alles. Je mag nu weer aan het werk.', 'You got everything. You may now go back to work.'], hint: ['Haal ze allemaal.', 'Get them all.'] },
  ];

  // ---------- storage ----------
  function read(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback; // no storage in private mode, or a broken value
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Not saved: it only counts for this page
    }
  }

  function session(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch {
      return null;
    }
    return null;
  }

  const preview = session(PREVIEW);
  const unlocked = () => read(KEY, {});
  const has = (id) => Boolean(unlocked()[id]);

  // Returns true when it is new. A holiday that is only tried out (mieles.feest) gives nothing.
  function unlock(id) {
    const achievement = ACHIEVEMENTS.find((a) => a.id === id);
    if (!achievement || preview || has(id)) return false;
    write(KEY, { ...unlocked(), [id]: new Date().toISOString() });
    announce(achievement);
    dispatchEvent(new Event('prestatie')); // /prestaties shows it right away
    const rest = ACHIEVEMENTS.filter((a) => a.id !== 'alles');
    if (rest.every((a) => has(a.id))) unlock('alles');
    return true;
  }

  function reset() {
    write(KEY, {});
    write('prestaties-wis', new Date().toISOString()); // js/profiel.js: your other devices start over too
    write('talen', []);
    write('kasten', []);
    write('flurps', false); // and the tape off the language menu
    write('flurps-gevonden', false);
    write('memes', false); // and the real name back on the sign
    write('memes-gevonden', false);
    write('verf', 'paars'); // and the old paint on the building
    write('verf-gevonden', false);
    write('zee', []); // and the treasure back in the ground
    write('plekken', []); // and an empty map
    dispatchEvent(new Event('prestatie'));
  }

  // ---------- pop-ups ----------
  let box;
  function toast(icon, title, text, href) {
    if (!box) {
      box = document.createElement('div');
      box.className = 'eggs-toasts';
      box.setAttribute('role', 'status');
      document.body.append(box);
    }
    const item = document.createElement(href ? 'a' : 'div');
    item.className = 'eggs-toast';
    if (href) item.href = href;
    item.innerHTML = `<span class="eggs-toast-icon" aria-hidden="true">${icon}</span><span><b>${title}</b>${text}</span>`;
    box.append(item);
    setTimeout(() => item.classList.add('eggs-gone'), 6000);
    setTimeout(() => item.remove(), 6600);
    return item;
  }

  function announce(achievement) {
    if (achievement.toast) toast(achievement.icon, both(achievement.name), both(achievement.toast), '/prestaties');
    else toast(achievement.icon, both(['Prestatie gehaald!', 'Achievement unlocked!']), both(achievement.name), '/prestaties');
  }

  // ---------- the eggs ----------
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let typed = [];
  document.addEventListener('keydown', (event) => {
    if (event.target.closest?.('input, textarea, [contenteditable]')) return;
    typed = [...typed, event.key.length === 1 ? event.key.toLowerCase() : event.key].slice(-KONAMI.length);
    if (typed.join() !== KONAMI.join()) return;
    typed = [];
    document.documentElement.classList.add('eggs-konami');
    setTimeout(() => document.documentElement.classList.remove('eggs-konami'), 1300);
    toast('🎮', both(['Cheatcode geaccepteerd', 'Cheat code accepted']), both(['+30 levens. Deze site heeft geen levens.', '+30 lives. This site has no lives.']));
    unlock('konami');
  });

  // Both languages chosen in the menu
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-language]');
    if (button) {
      const chosen = new Set([...read('talen', []), button.dataset.language]);
      write('talen', [...chosen]);
      if (chosen.has('nl') && chosen.has('en')) unlock('tweetalig');
    }

    // Count the games people start, for the year overview at New Year
    const link = event.target.closest('a[href]');
    const game = link && (link.closest('.machine')?.id || (link.matches('.now-playing') && link.pathname.slice(1)));
    if (game) {
      const year = new Date().getFullYear();
      const played = read('gespeeld', {});
      const name = link.closest('.machine')?.querySelector('h2')?.innerText.trim() || link.querySelector(`img[lang="${language()}"]`)?.alt || game;
      played[year] = played[year] || {};
      played[year][game] = { name, times: (played[year][game]?.times || 0) + 1 };
      write('gespeeld', played);
    }
  });

  // Every machine in the arcade looked at: games.js marks the one in the middle with aria-current
  function watchArcade() {
    const machines = [...document.querySelectorAll('.machine[id]')];
    if (!machines.length) return;
    const seen = () => {
      const all = new Set([...read('kasten', []), ...machines.filter((m) => m.hasAttribute('aria-current')).map((m) => m.id)]);
      write('kasten', [...all]);
      if (machines.every((m) => all.has(m.id))) unlock('rondleiding');
    };
    new MutationObserver(seen).observe(document.querySelector('.machines'), { subtree: true, attributeFilter: ['aria-current'] });
    seen();
  }

  // ---------- the console ----------
  const STYLE = 'font: 600 15px monospace; color: #c4cd26; background: #372759; padding: 6px 10px;';
  function greet() {
    console.log(
      `%c Mielesgames %c\n${t(['Hé, developer. Wat doe jij hier?', 'Hey, developer. What are you doing here?'])}\n${t(['Je zoekt vast easter eggs. Typ:', 'Looking for Easter eggs, I bet. Type:'])} mieles.help()`,
      STYLE, 'font: 13px monospace; color: inherit;',
    );
  }

  function load(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  // For mieles.help(): name, example, [Dutch, English]. Only those that exist on this page are shown
  const COMMANDS = [
    ['start', '', 'een avontuur, hier in de console', 'an adventure, right here in the console'],
    ['prestaties', '', 'wat je al gehaald hebt', 'what you have unlocked'],
    ['feesten', '', 'de feestdagen van de site', 'the holidays of the site'],
    ['feest', "'kerst'", 'kijk hoe de site er dan uitziet, mieles.feest() zet hem terug', 'see the site on that day, mieles.feest() turns it back'],
    ['stunt', "'flurps'", 'vrienden doen iets met de site zelf', 'friends do something to the site itself'],
    ['samen', "'bart', 'max'", 'twee vrienden komen elkaar tegen', 'two friends meet'],
    ['sloop', "'muur'", 'Mielesgames maakt iets stuk', 'Mielesgames breaks something'],
    ['bart', "'deur'", 'Bart bouwt of tekent', 'Bart builds or draws'],
    ['max', "'ur'", 'Max heeft een idee', 'Max has an idea'],
    ['pejoe', "'doolhof'", 'Pejoe programmeert iets', 'Pejoe programs something'],
    ['tomsom', "'deuren'", 'Tomsom vindt een deur', 'Tomsom finds a door'],
    ['gerit', "'koekje'", 'Super Gerit heeft trek', 'Super Gerit is hungry'],
    ['sans', "'deken'", 'iemand gaat bij Sans langs', 'somebody visits Sans'],
    ['voorbij', "'rij'", 'gewone voorbijgangers', 'ordinary people'],
    ['boef', "'knop', 'verstopt'", 'een dief: wat hij steelt, en hoe het afloopt', 'a thief: what he takes, and how it ends'],
    ['politie', '', 'een agent op straat', 'an officer on the street'],
    ['opsporing', "'steelt'", 'een poster van een dief', 'a poster of a thief'],
    ['verloren', "'kwijt'", 'iemand verliest iets, of er ligt iets in een bosje (\'bosje\')', 'somebody loses something, or something is in a bush (\'bosje\')'],
    ['miebux', '', 'hoeveel Miebux je hebt', 'how many Miebux you have'],
    ['dak', "'dorst'", 'wat de baas op het dak soms doet', 'what the boss on the roof sometimes does'],
    ['introvert', "'doos'", 'iemand die liever niet praat', 'somebody who would rather not talk'],
    ['jarig', "'Els'", 'geef een boom een verjaardag', 'give a tree a birthday'],
    ['hooikoorts', "'boom'", 'iemand met hooikoorts', 'somebody with hay fever'],
    ['trekje', "'vogel'", 'iemand die denkt dat hij een vogel is', 'somebody who thinks he is a bird'],
    ['loopje', "'ninja'", 'een bijzonder loopje', 'a special way to walk'],
    ['krijt', "'deur'", 'een krijttekening op de muur', 'a chalk drawing on the wall'],
    ['opkijken', "'deur-101'", 'iemand die iets merkt of iets probeert', 'somebody who notices or tries something'],
    ['flimflam', "'lava'", 'MrFlimFlam krijgt admin', 'MrFlimFlam gets admin'],
    ['karakter', "'gekkie'", 'iemand met een karakter', 'somebody with a nature'],
    ['vlogger', "'ploeg'", 'iemand maakt een filmpje (of \'mobiel\')', 'somebody makes a video (or \'mobiel\')'],
    ['uitglijden', '', 'iemand rent door een plas', 'somebody runs through a puddle'],
    ['wc', '', 'iemand moet heel nodig', 'somebody really has to go'],
    ['ufo', "'mee'", 'een hoed die opstijgt', 'a hat that takes off'],
    ['wielen', "'fiets'", 'iemand die niet loopt', 'somebody who does not walk'],
    ['luffy', '', 'kijk naar de maan', 'look at the moon'],
    ['speel', '', 'zelf over straat lopen', 'walk down the street yourself'],
    ['aardbeving', '7', 'houd je vast', 'hold on'],
    ['lanceer', '2000', 'iedereen omhoog', 'everybody up'],
    ['wormpjes', '1000', 'wormpjes uit het niets', 'worms out of nowhere'],
    ['speelhal', "'dans'", 'de bezoekers van de arcade', 'the visitors of the arcade'],
  ];

  const mieles = {
    help() {
      unlock('console');
      const rows = COMMANDS.filter(([name]) => mieles[name]).map(([name, example, ...what]) => [`mieles.${name}(${example})`, t(what)]);
      const wide = Math.max(...rows.map(([command]) => command.length)) + 2;
      console.log(rows.map(([command, what]) => command.padEnd(wide) + what).join('\n'));
      if (mieles.stunt) console.log(t(['Zonder iets tussen de haakjes geven de meeste je een lijst.', 'With nothing between the brackets most of them give you a list.']));
      else console.log(t(['Op de homepage zijn er veel meer.', 'There are many more on the homepage.']));
      return '🥚';
    },
    start() {
      unlock('console');
      load('/js/avontuur.js').then(() => window.Avontuur.start(unlock, t));
      return t(['Even laden...', 'Loading...']);
    },
    prestaties() {
      unlock('console');
      const got = unlocked();
      console.table(ACHIEVEMENTS.map((a) => ({ [t(['prestatie', 'achievement'])]: got[a.id] ? `${a.icon} ${t(a.name)}` : '???', [t(['gehaald', 'unlocked'])]: got[a.id] ? new Date(got[a.id]).toLocaleDateString() : '' })));
      return `${Object.keys(got).length} / ${ACHIEVEMENTS.length}`;
    },
    feesten() {
      unlock('console');
      console.table(DAYS.map((d) => ({ id: d.id, [t(['wanneer', 'when'])]: t(d.when) })));
      return t(['Probeer er een: mieles.feest(\'gear5\')', 'Try one: mieles.feest(\'gear5\')']);
    },
    feest(id) {
      if (id && !DAYS.some((d) => d.id === id)) return t(['Die feestdag ken ik niet. Zie mieles.feesten()', 'I do not know that holiday. See mieles.feesten()']);
      session(PREVIEW, id || null);
      location.reload();
      return '🎉';
    },
    cheat() {
      return t(['Nee.', 'No.']);
    },
  };

  // ---------- holidays ----------
  function easter(year) { // Easter Sunday, with the Gregorian rule
    const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  const on = (date, month, day) => date.getMonth() === month - 1 && date.getDate() === day;
  const dayOfYear = (date) => Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(date.getFullYear(), 0, 0)) / 86400000);

  // when: [Dutch, English] for mieles.feesten(). The effects are in js/feest.js, under the same id.
  // The Gear days are the days these forms first aired in the One Piece anime.
  const DAYS = [
    { id: 'kerst', when: ['24 tot en met 26 december', '24 to 26 December'], test: (d) => d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26 },
    { id: 'oudennieuw', when: ['31 december en 1 januari', '31 December and 1 January'], test: (d) => on(d, 12, 31) || on(d, 1, 1) },
    { id: 'aprilfools', when: ['1 april', '1 April'], test: (d) => on(d, 4, 1) },
    { id: 'pasen', when: ['Eerste en Tweede Paasdag', 'Easter Sunday and Monday'], test: (d) => { const e = easter(d.getFullYear()); return on(d, e.getMonth() + 1, e.getDate()) || on(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1), e.getMonth() + 1, e.getDate()); } },
    { id: 'koningsdag', when: ['27 april (26 april als dat een zondag is)', '27 April (26 April when that is a Sunday)'], test: (d) => { const sunday = new Date(d.getFullYear(), 3, 27).getDay() === 0; return on(d, 4, sunday ? 26 : 27); } },
    { id: 'sinterklaas', when: ['5 december', '5 December'], test: (d) => on(d, 12, 5) },
    { id: 'programmeur', when: ['de 256e dag van het jaar (13 september, of 12 in een schrikkeljaar)', 'the 256th day of the year (13 September, or 12 in a leap year)'], test: (d) => dayOfYear(d) === 256 },
    { id: 'piraat', when: ['19 september (Praat als een piraat-dag)', '19 September (Talk Like a Pirate Day)'], test: (d) => on(d, 9, 19) },
    { id: 'gear2', when: ['23 juli (Gear Second, 2006)', '23 July (Gear Second, 2006)'], test: (d) => on(d, 7, 23) },
    { id: 'gear3', when: ['8 april (Gear Third, 2007)', '8 April (Gear Third, 2007)'], test: (d) => on(d, 4, 8) },
    { id: 'gear4', when: ['17 januari (Gear Fourth, 2016)', '17 January (Gear Fourth, 2016)'], test: (d) => on(d, 1, 17) },
    { id: 'gear5', when: ['6 augustus (Gear Fifth, 2023)', '6 August (Gear Fifth, 2023)'], test: (d) => on(d, 8, 6) },
  ];

  const today = new Date();
  const holidays = preview ? [preview] : DAYS.filter((d) => d.test(today)).map((d) => d.id);

  function celebrate() {
    if (!holidays.length) return;
    for (const id of holidays) document.documentElement.classList.add(`feest-${id}`);
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/css/feest.css';
    document.head.append(style);
    load('/js/feest.js').catch(() => {});
    unlock('feestdag');
    if (holidays.includes('kerst')) unlock('kerst'); // the hat of js/avatar-editor.js
    if (holidays.some((id) => id.startsWith('gear'))) unlock('gear');
  }

  // ---------- start ----------
  window.Eggs = { ACHIEVEMENTS, DAYS, holidays, preview, unlock, has, unlocked, reset, toast, both, t, read, write, easter, load };
  window.mieles = mieles;

  function start() {
    greet();
    if (!document.querySelector('script[src$="miebux.js"]')) load('/js/miebux.js').catch(() => {}); // a game has it in the page
    // Achievements from a game, where this file was not there to show them
    for (const id of read(NEW, [])) {
      const achievement = ACHIEVEMENTS.find((a) => a.id === id);
      if (achievement) announce(achievement);
    }
    write(NEW, []);
    if (ACHIEVEMENTS.every(({ id }) => id === 'alles' || has(id))) unlock('alles'); // the last one came from a game
    unlock('welkom'); // the money: PRIZE in js/miebux.js
    if (document.body.dataset.prestatie) unlock(document.body.dataset.prestatie);
    if (today.getHours() < 5) unlock('nachtuil');
    watchArcade();
    if (read('flurps-gevonden', false)) load('/js/flurps.js').catch(() => {}); // the language that friends taped on the menu
    if (read('memes-gevonden', false)) load('/js/memes.js').catch(() => {}); // the new name on the sign
    if (read('verf-gevonden', false)) load('/js/verf.js').catch(() => {}); // the paint of Bartjebro
    celebrate();
    if (preview) toast('🧪', both(['Voorproefje', 'Preview']), both([`Zo ziet de site eruit op ${preview}. mieles.feest() zet hem terug.`, `This is the site on ${preview}. mieles.feest() turns it back.`]));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
