// Wrokduif (Grudge Pigeon): Gerda delivers the post, and you cannot steer her. You can only offend her.
//
// The one rule: tap something in the town and Gerda flies straight away from it. She also remembers it. Around everything she
// has a grudge against is a ring, and she bounces off that ring for the rest of the round. A second and a third tap work too,
// but make the ring bigger. So every time you steer, the town gets smaller. Bread makes her forget her biggest grudge. A grudge against everything
// at the same time (forgive) is a secret: then she calls it even.
//
// The round ends when the day is over (every letter gives some time back) or when no address is left that she still wants to
// visit. Points are stamps: 3 for a letter without offending anybody, 2 with one offence, 1 with more.
//
// Gerda reads all the post. The letters are stories in parts (STORIES), one part of each story per round, and what you have
// read is kept in localStorage under 'wrokduif'.
//
// The town is `town`: a world of W by H units, always the same surface, in the shape of the screen. Everything on it is a
// `thing` (can be offended), a house or bread. A thing is one line in THINGS and one function in DRAW.

(function () {
  const $ = (id) => document.getElementById(id);
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const say = ([nl, en]) => (document.documentElement.lang === 'en' ? en : nl);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const shuffle = (list) => {
    const all = [...list];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  };

  // ---------- settings ----------
  const KEY = 'wrokduif';
  const SURFACE = 960 * 560; // of the town, in units
  const RINGS = [0, 64, 98, 136]; // how far she stays away from something after 1, 2 and 3 offences
  const REACH = 42; // this close to a house is delivered
  const EDGE = 24;
  const SPEED = { start: 150, more: 4.5, most: 265 }; // units per second, and more per letter
  const DAY = { start: 48, most: 48, gain: 8, less: 0.3, least: 1.4 }; // seconds. A letter gives `gain`, every letter a bit less
  const EVEN = 5; // the most stamps for a grudge against everything at the same time: one per letter since the last time
  const REFUSED = 3; // seconds that a letter costs when a grudge covers the address
  const BREAD = { every: 9, stays: 9, reach: 40, croissant: 0.14 };
  const HAIL = { from: 7, every: 20, lasts: 5, speed: 1.4 }; // from: after this many letters
  const MOON = 12; // after this many letters the moon comes up
  const NIGHT = 15; // after this many letters it is night
  const TAP = 64; // you may miss something by this much

  const INK = '#33203f';
  const PLUM = '#8c2350';
  const PINK = '#ff4f93'; // the circle around everything that you can tap
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // What Gerda has against it, worse every time. moves: it walks around, and so does the ring
  const THINGS = {
    statue: [['Hij begon.', 'He started it.'], ['Elf jaar. Nooit gedag gezegd.', 'Eleven years. Never a hello.'], ['Zelfs zijn paard schaamt zich.', 'Even his horse is ashamed.']],
    crow: [['Wijst altijd de verkeerde weg.', 'Always gives wrong directions.'], ['En hij lacht erbij.', 'And laughs about it.'], ['Zijn moeder lachte ook al.', 'So did his mother.']],
    van: [['“Keer om,” zei hij. Tegen MIJ.', '“Make a U-turn,” it said. To ME.'], ['Een kaart met een stem. Bah.', 'A map with a voice. Yuck.'], ['Vriendschap: bestemming bereikt.', 'Friendship: destination reached.']],
    gnome: [['Vist al jaren. Deelt nooit.', 'Fishes for years. Never shares.'], ['Die hengel is niet eens echt.', 'That rod is not even real.'], ['Hij knippert niet. Let maar op.', 'He never blinks. Watch him.']],
    cock: [['Noemt zich een vogel.', 'Calls himself a bird.'], ['Draait met iedereen mee.', 'Agrees with every wind.'], ['Nul brieven bezorgd. NUL.', 'Letters delivered: zero. ZERO.']],
    trombone: [['Eén liedje. Altijd dat ene.', 'One song. Always that one.'], ['Nu speelt hij het harder.', 'Now he plays it louder.'], ['Drie weken in mijn kop gezeten.', 'It was in my head for three weeks.']],
    cat: [['Doet alsof ze slaapt.', 'Pretends to be asleep.'], ['Ze deed één oog open. Eén!', 'She opened one eye. One!'], ['Ik weet waar haar mandje staat.', 'I know where her basket is.']],
    scarecrow: [['Zwaaide niet terug.', 'Did not wave back.'], ['Draagt de jas van mijn oom.', 'Is wearing my uncle’s coat.'], ['Alleen maar stro vanbinnen.', 'Nothing but straw inside.']],
    antenna: [['E-mail. Pfff.', 'E-mail. Pfff.'], ['Geen papier. Geen geur. Niks.', 'No paper. No smell. Nothing.'], ['Ik zat erop. Hij zoemde.', 'I sat on it. It hummed.']],
    windmill: [['Wijst vier kanten op. Kies er één.', 'Points four ways. Pick one.'], ['Zwaait naar iedereen. Niet naar mij.', 'Waves at everyone. Not at me.'], ['Maakt wind. MIJN wind.', 'Makes wind. MY wind.']],
    fountain: [['Spetterde. Met opzet.', 'Splashed me. On purpose.'], ['Ik was net droog.', 'I had only just dried off.'], ['Muntjes, ja. Nooit een broodje.', 'Coins, sure. Never a bun.']],
    icecream: [['Hoorntjes op. Op dinsdag!', 'Out of cones. On a Tuesday!'], ['Bood me een servetje aan.', 'Offered me a napkin.'], ['Pistache telt niet als brood.', 'Pistachio does not count as bread.']],
    moon: [['En jij. Altijd maar kijken.', 'And you. Always watching.'], ['Niet eens vol vandaag. Lui.', 'Not even full today. Lazy.'], ['Morgen ben je weer weg. Typisch.', 'Gone by morning. Typical.']],
  };
  const MOVES = { crow: 'hop', van: 'drive', moon: 'drift' };

  const PEOPLE = {
    truus: { name: ['Truus', 'Truus'], roof: '#c8553d', wall: '#f3c98b', gable: 'step', quip: ['Truus. Breit alles wat stilzit.', 'Truus. Knits anything that sits still.'] },
    pluim: { name: ['Meneer Pluim', 'Mr Pluim'], roof: '#4f6d8f', wall: '#dfe5e8', gable: 'point', quip: ['Pluim. Warm hoofd.', 'Pluim. Warm head.'] },
    bram: { name: ['Bakker Bram', 'Baker Bram'], roof: '#8a5a3b', wall: '#ffe0a3', gable: 'bell', quip: ['Bram. De beste man van de stad.', 'Bram. The best man in town.'] },
    sanne: { name: ['Juf Sanne', 'Miss Sanne'], roof: '#3f8a7a', wall: '#f2b5a7', gable: 'step', quip: ['Sanne. Rode pen. Respect.', 'Sanne. Red pen. Respect.'] },
    kees: { name: ['Kapitein Kees', 'Captain Kees'], roof: '#365a9c', wall: '#cfe6ee', gable: 'bell', quip: ['Kees. Gebruikt kaarten. Zielig.', 'Kees. Uses maps. Sad.'] },
    zuilen: { name: ['Mevrouw van Zuilen', 'Mrs van Zuilen'], roof: '#8d4f86', wall: '#f4e3c2', gable: 'point', quip: ['Brievenbus te laag. Met opzet.', 'Letterbox too low. On purpose.'] },
  };

  // Stories in letters: [from, to, the letter, what Gerda thinks of it]
  const STORIES = [
    { name: ['De geit', 'The goat'], letters: [
      ['pluim', 'truus', ['Beste Truus, uw geit staat in mijn gang. Hij kijkt alsof ík op bezoek ben.', 'Dear Truus, your goat is in my hallway. He looks at me as if I am the visitor.'], ['Ik ken die geit. Hij heeft gelijk.', 'I know that goat. He has a point.']],
      ['truus', 'pluim', ['Beste meneer Pluim, ik heb geen geit. Ik mis wel een hond die erg mekkert.', 'Dear Mr Pluim, I have no goat. I am missing a dog that bleats a lot.'], ['Mensen. Zoveel dierentuinen, en nog niks geleerd.', 'Humans. All those zoos, and they learned nothing.']],
      ['pluim', 'truus', ['Hij heeft mijn deurmat op. En daarna de brief waarin ik daarover klaagde.', 'He ate my doormat. And then the letter in which I complained about it.'], ['Klopt. Dit is brief twee. De eerste was lekkerder.', 'True. This is letter two. The first one was tastier.']],
      ['truus', 'pluim', ['Zet hem maar buiten. Hij weet de weg. Anders neemt hij bus 4.', 'Just put him outside. He knows the way. Otherwise he takes bus 4.'], ['Een geit in de bus. En ik maar vliegen.', 'A goat on the bus. And here I am, flying.']],
      ['pluim', 'truus', ['Hij is weg. Het is nu zo stil in de gang. Heeft u misschien nog een geit?', 'He is gone. The hallway is so quiet now. Do you happen to have another goat?'], ['Ik huilde niet. Het regende. Alleen bij mij.', 'I was not crying. It was raining. Only on me.']],
    ] },
    { name: ['De sleutel', 'The key'], letters: [
      ['sanne', 'bram', ['Beste Bram, het brood was heerlijk. Er zat wel een sleutel in.', 'Dear Bram, the bread was delicious. There was a key in it, though.'], ['Goed brood. Ik heb onderweg gecontroleerd.', 'Good bread. I checked it on the way.']],
      ['bram', 'sanne', ['Die zocht ik! Wilt u de bakkerij openmaken? Ik sta sinds dinsdag buiten.', 'I was looking for that! Could you open the bakery? I have been outside since Tuesday.'], ['Klopt. Ik stond ernaast. Voor de kruimels.', 'True. I stood next to him. For the crumbs.']],
      ['sanne', 'bram', ['De bakkerij is open. De hele klas ging mee. Sorry van de soesjes.', 'The bakery is open. The whole class came along. Sorry about the cream puffs.'], ['Achttien kinderen, nul soesjes. Ik heb geteld.', 'Eighteen children, zero cream puffs. I counted.']],
      ['bram', 'sanne', ['Geeft niks! Er ligt nog wel een kind in de etalage. Hij zegt dat hij een krentenbol is.', 'No problem! There is still a child in the shop window. He says he is a currant bun.'], ['Even nagekeken. Geen krentenbol. Helaas.', 'I had a look. Not a currant bun. Sadly.']],
      ['sanne', 'bram', ['Dat is Joost. Hij wil bakker worden. Mag hij blijven tot de zomer?', 'That is Joost. He wants to be a baker. Can he stay until summer?'], ['Joost knoeit met kruimels. Joost mag blijven.', 'Joost spills crumbs. Joost may stay.']],
    ] },
    { name: ['Het schip', 'The ship'], letters: [
      ['kees', 'zuilen', ['Mevrouw, mijn schip ligt voor uw deur. Er is daar geen water. Ik snap het ook niet.', 'Madam, my ship is at your front door. There is no water there. I do not get it either.'], ['Hij voer op een kaart. Ik zeg niks.', 'He used a map. I say nothing.']],
      ['zuilen', 'kees', ['Kapitein, uw anker ligt in mijn vijver. De karpers houden een vergadering.', 'Captain, your anchor is in my pond. The carp are holding a meeting.'], ['Ik was erbij. Punt drie duurde lang.', 'I was there. Item three took ages.']],
      ['kees', 'zuilen', ['Ik wil best weg, maar de eenden hebben het dek gehuurd tot september.', 'I would gladly leave, but the ducks have rented the deck until September.'], ['Eenden. Altijd een contract bij zich.', 'Ducks. Always with the paperwork.']],
      ['zuilen', 'kees', ['Ik heb de tuinslang aangezet. Over een jaar of elf kunt u varen.', 'I have turned on the garden hose. You can sail in about eleven years.'], ['Elf jaar. Zo lang zit ik al bij de post.', 'Eleven years. That is my whole career.']],
      ['kees', 'zuilen', ['Geen haast, mevrouw. Mooi uitzicht hier. Komt u zondag aan boord voor soep?', 'No hurry, madam. The view is lovely. Soup on board this Sunday?'], ['Ze zei ja. Ik vloog het antwoord door de hagel.', 'She said yes. I flew the answer through hail.']],
    ] },
    { name: ['De trui', 'The jumper'], letters: [
      ['truus', 'kees', ['Kapitein, ik brei een trui voor u. Hoeveel armen had u ook alweer?', 'Captain, I am knitting you a jumper. How many arms did you have again?'], ['Goede vraag. Nooit op gelet.', 'Good question. Never noticed.']],
      ['kees', 'truus', ['Twee, toen ik net keek. Waarom vraagt u dat nu pas?', 'Two, when I last looked. Why do you only ask now?'], ['Ik zag de wol. Het was al te laat.', 'I saw the wool. It was already too late.']],
      ['truus', 'kees', ['De derde mouw is voor de gezelligheid.', 'The third sleeve is for company.'], ['Daar pas ik in. Ik zeg het maar.', 'I would fit in there. Just saying.']],
      ['kees', 'truus', ['Hij past! In mouw drie woont nu een eekhoorn. Hij betaalt huur in noten.', 'It fits! A squirrel lives in sleeve three now. He pays his rent in nuts.'], ['En ik? Niemand vraagt ooit waar ík woon.', 'And me? Nobody ever asks where I live.']],
      ['truus', 'kees', ['Wat fijn! Dan brei ik een trui voor de eekhoorn. Hoeveel armen heeft hij?', 'How lovely! I will knit one for the squirrel. How many arms does he have?'], ['We beginnen weer van voren af aan.', 'And here we go again.']],
    ] },
    { name: ['Het standbeeld', 'The statue'], letters: [
      ['zuilen', 'pluim', ['Meneer Pluim, het nieuwe standbeeld lijkt precies op u. Met een duif op het hoofd.', 'Mr Pluim, the new statue looks exactly like you. With a pigeon on its head.'], ['Geen commentaar.', 'No comment.']],
      ['pluim', 'zuilen', ['Dat was geen standbeeld. Dat was ik. Ik durfde niet te bewegen door die duif.', 'That was no statue. That was me. I did not dare move because of that pigeon.'], ['Warm hoofd. Mooi uitzicht. Vier sterren.', 'Warm head. Nice view. Four stars.']],
      ['zuilen', 'pluim', ['U stond er drie dagen! U staat nu op de ansichtkaart van de stad.', 'You stood there for three days! You are on the town’s postcard now.'], ['Ik ook. Van mijn slechte kant.', 'So am I. From my bad side.']],
      ['pluim', 'zuilen', ['Ik heb er twaalf gekocht. Mijn moeder is zo trots.', 'I bought twelve of them. My mother is so proud.'], ['Ze vroeg wie die knappe duif was.', 'She asked who the handsome pigeon was.']],
      ['zuilen', 'pluim', ['De gemeente wil u graag terug. Dinsdag en donderdag, met duif.', 'The council would like you back. Tuesdays and Thursdays, with pigeon.'], ['Ik heb al getekend.', 'I have already signed.']],
    ] },
    { name: ['De navigatie', 'The satnav'], letters: [
      ['satnav', 'bram', ['Beste Bram, ga over 200 meter rechtsaf. Je zegt niks meer terug. Is er iets?', 'Dear Bram, turn right in 200 metres. You have stopped answering. Is something wrong?'], ['Een navigatie die post stuurt. Met MIJ. Ha.', 'A satnav that sends post. With ME. Ha.']],
      ['bram', 'sanne', ['Juf, mijn navigatie is verdrietig. Mag hij een weekje bij u logeren?', 'Miss, my satnav is sad. Can he stay with you for a week?'], ['Ik ben ook weleens verdrietig. Maar dan goed.', 'I am sad sometimes too. But I do it properly.']],
      ['sanne', 'bram', ['Hij doet mee in de klas. Bij topo riep hij: keer om, indien mogelijk.', 'He joins in with the class. During geography he shouted: turn around when possible.'], ['Zijn enige goede advies.', 'His only good advice.']],
      ['bram', 'sanne', ['Fijn om te horen. Heeft hij het nog weleens over mij?', 'Good to hear. Does he ever talk about me?'], ['Er zat bloem op de brief. En een traan.', 'There was flour on this letter. And a tear.']],
      ['sanne', 'bram', ['Elke avond. Hij zegt: bestemming bereikt. En dan wijst hij naar uw winkel.', 'Every evening. He says: you have arrived. And then he points at your shop.'], ['Vooruit. Eén navigatie vind ik aardig. Eén.', 'Fine. I like one satnav. One.']],
    ] },
  ];
  const SENDERS = { satnav: ['De navigatie', 'The satnav'] };
  const nameOf = (id) => PEOPLE[id]?.name || SENDERS[id];

  // The rest of the bag, without a story: [the letter, what Gerda thinks of it]
  const POST = [
    [['Een rekening van het waterbedrijf.', 'A bill from the water company.'], ['Hij is nat. Vond ik passend.', 'It is wet. That seemed fitting.']],
    [['Ansichtkaart: “Mooi weer, raar eten, groetjes.”', 'Postcard: “Nice weather, odd food, bye.”'], ['Dat stond er vorig jaar ook.', 'It said that last year too.']],
    [['“U bent uitgenodigd voor gisteren.”', '“You are invited to yesterday.”'], ['Dat ligt niet aan mij. Dat ligt aan gisteren.', 'Not my fault. Blame yesterday.']],
    [['Een folder: 2 matrassen voor de prijs van 3.', 'A leaflet: 2 mattresses for the price of 3.'], ['Ik slaap op een richel. Gratis.', 'I sleep on a ledge. Free.']],
    [['Een liefdesbrief, zonder naam.', 'A love letter, without a name.'], ['Ik weet wie. Ik zeg het niet. Het is de slager.', 'I know who. I will not tell. It is the butcher.']],
    [['Kaartje van oma: “Wanneer kom je eens?”', 'Card from grandma: “When are you coming over?”'], ['Ga. Ze heeft cake. Ik heb gekeken.', 'Go. She has cake. I looked.']],
    [['Een lege envelop.', 'An empty envelope.'], ['Eindelijk iemand met niks te zeggen die niks zegt.', 'Finally, somebody with nothing to say says nothing.']],
    [['Een puzzel van 1000 stukjes, los.', 'A jigsaw of 1000 pieces, loose.'], ['999. Eentje leek op een koekje.', '999. One of them looked like a biscuit.']],
    [['“Wilt u de trap weer teruggeven? Ik zit nog boven.”', '“Could you return my ladder? I am still up here.”'], ['Lekker rustig daar. Ik zou blijven.', 'Nice and quiet up there. I would stay.']],
    [['Nieuwsbrief van de postzegelclub.', 'Newsletter of the stamp club.'], ['Ze likken. De hele avond.', 'They lick. All evening.']],
    [['Een plattegrond van de stad.', 'A map of the town.'], ['Oeps. In de vijver gevallen.', 'Oops. Fell in the pond.']],
    [['Een handleiding, alleen in het Fins.', 'A manual, only in Finnish.'], ['Spannend. Ik gok dat de schroef het deed.', 'Gripping. I think the screw did it.']],
    [['“Dit is de laatste herinnering.” Nummer zeven.', '“This is the final reminder.” Number seven.'], ['Ik herinner me alles. Gratis.', 'I remember everything. Free of charge.']],
    [['Een bedankbriefje voor een bedankbriefje.', 'A thank-you note for a thank-you note.'], ['Zo kom ik nooit met pensioen.', 'At this rate I will never retire.']],
  ];

  // Comes at the end, when all the stories are read
  const THANKS = {
    text: ['Lieve Gerda, wij weten al jaren dat jij alles leest. Daarom is deze voor jou. Dank je wel. Er ligt brood op alle zes de vensterbanken. Groetjes van de hele stad.', 'Dear Gerda, we have known for years that you read everything. So this one is for you. Thank you. There is bread on all six windowsills. Love from the whole town.'],
    note: ['...Er zat iets in mijn oog. Waarschijnlijk een kraai.', '...I had something in my eye. Probably a crow.'],
  };

  const TEXT = {
    hint: ['Breng de brief naar het huis met de <b>pijl</b>. Tik iets in een <b class="pink">roze cirkel</b> aan, dan vliegt Gerda er recht vandaan.', 'Take the letter to the house with the <b>arrow</b>. Tap something in a <b class="pink">pink circle</b>, and Gerda flies straight away from it.'],
    miss: ['Dat boeit me niet. Tik iets in een roze cirkel aan.', 'I do not care about that. Tap something in a pink circle.'],
    first: ['Zo stuur je: tik een roze cirkel <b>achter</b> haar aan, aan de andere kant dan het huis met de pijl.', 'This is how you steer: tap a pink circle <b>behind</b> her, opposite the house with the arrow.'],
    keys: ['Toetsen: ← → kiest iets, spatie beledigt.', 'Keys: ← → picks something, space offends.'],
    full: ['Bozer kan niet.', 'I cannot get any angrier.'],
    refuse: ['Daar? Naast HEM? Nee.', 'There? Next to HIM? No.'],
    me: ['Ik? IK?!', 'Me? ME?!'],
    hail: ['Hagel! Eindelijk lekker weer.', 'Hail! Nice weather at last.'],
    moon: ['Daar heb je HEM weer.', 'Oh great. HIM again.'],
    even: ['Boos op iedereen! Dan staan we nu quitte.', 'Angry with everybody! Then we are even now.'],
    hasty: ['Iedereen? Nu al? Ik begin opnieuw.', 'Everybody? Already? I will start over.'],
    crumb: ['Waar was ik ook alweer boos om?', 'What was I angry about again?'],
    croissant: ['Croissant! Iedereen is lief!', 'Croissant! Everybody is lovely!'],
  };
  const NO = [['Nee.', 'No.'], ['Hmpf.', 'Hmpf.'], ['Nooit.', 'Never.'], ['Echt niet.', 'No way.'], ['Pfff.', 'Pfff.']];
  const EDGES = [['Daar woont mijn zus. Nee.', 'My sister lives over there. No.'], ['Daar gebruiken ze kaarten.', 'They use maps over there.'], ['Te ver van de bakker.', 'Too far from the baker.'], ['Daar ben ik ooit gefotografeerd.', 'I was photographed there once.']];
  const TIPS = [
    ['Een brief zonder iemand te beledigen: drie postzegels. Eén belediging: twee.', 'A letter without offending anybody: three stamps. One offence: two.'],
    ['Brood helpt tegen wrok. Een croissant helpt tegen alles.', 'Bread cures a grudge. A croissant cures everything.'],
    ['Stuiteren kost niks. De stippen verklappen waar ze heen gaat.', 'Bouncing is free. The dots give away where she is going.'],
    ['Wat gebeurt er eigenlijk als ze op IEDEREEN boos is?', 'What would happen if she was angry with EVERYBODY?'],
    ['Twee keer boos op hetzelfde maakt de kring groter. Verdeel de wrok eerlijk.', 'Angry twice at the same thing makes the ring bigger. Share the grudges fairly.'],
    ['Na twaalf brieven komt er iemand kijken.', 'After twelve letters, somebody comes to watch.'],
  ];
  const VERDICTS = [
    [0, 'Gerda noemt dit een pauze.', 'Gerda calls this a break.'],
    [6, 'De meeste post is op dezelfde dag gekomen. Welke dag, dat zeggen we niet.', 'Most of the post arrived on the same day. We are not saying which day.'],
    [15, 'Netjes. Gerda heeft bijna geknikt.', 'Not bad. Gerda almost nodded.'],
    [28, 'De kraaien praten over je. Vooral jaloers.', 'The crows are talking about you. Mostly jealous.'],
    [42, 'Je krijgt een eigen richel. Met uitzicht.', 'You get your own ledge. With a view.'],
    [60, 'Er komt een standbeeld. Gerda is er nu al boos op.', 'You are getting a statue. Gerda already has a grudge against it.'],
  ];

  // ---------- what is kept ----------
  const saved = { record: 0, read: STORIES.map(() => 0), hasThanks: false, isMuted: false, rounds: 0 };
  try {
    const old = JSON.parse(localStorage.getItem(KEY)) || {};
    const whole = (n, most) => (Number.isFinite(n) ? clamp(Math.floor(n), 0, most) : 0);
    saved.record = whole(old.record, 9999);
    saved.rounds = whole(old.rounds, 1e6);
    saved.read = STORIES.map((story, i) => whole(old.read?.[i], story.letters.length));
    saved.hasThanks = old.hasThanks === true;
    saved.isMuted = old.isMuted === true;
  } catch { /* broken or no storage: start again */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* only on this page */ }
  }
  const ALL = STORIES.reduce((sum, story) => sum + story.letters.length, 1); // 1: the last letter
  const isAllRead = () => STORIES.every((story, i) => saved.read[i] === story.letters.length);

  // ---------- sound ----------
  let audio = null;
  function tone(from, to, seconds, { type = 'triangle', volume = 0.12, wait = 0, wobble = 0 } = {}) {
    if (!audio || saved.isMuted || demo) return;
    const at = audio.currentTime + wait;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
    if (wobble) {
      const lfo = audio.createOscillator();
      const depth = audio.createGain();
      lfo.frequency.value = 24;
      depth.gain.value = wobble;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(at);
      lfo.stop(at + seconds);
    }
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }
  const SOUNDS = {
    coo: () => { tone(330, 430, 0.18, { wobble: 26 }); tone(430, 290, 0.34, { wait: 0.17, wobble: 26 }); },
    offend: (level) => { tone(520 - level * 60, 170, 0.22, { type: 'square', volume: 0.05, wobble: 40 }); tone(170, 80, 0.14, { wait: 0.05 }); },
    trombone: () => { tone(233, 220, 0.2, { type: 'sawtooth', volume: 0.05, wait: 0.2 }); tone(208, 165, 0.5, { type: 'sawtooth', volume: 0.05, wait: 0.42, wobble: 6 }); },
    bounce: () => tone(210, 130, 0.09, { volume: 0.1 }),
    full: () => tone(110, 90, 0.16, { type: 'square', volume: 0.04 }),
    deliver: (stamps) => { for (let i = 0; i <= stamps; i++) tone([523, 659, 784, 1047][i], [523, 659, 784, 1047][i], 0.16, { wait: i * 0.075 }); },
    bread: () => { for (let i = 0; i < 4; i++) tone(700 + i * 90, 500, 0.05, { wait: i * 0.07 }); },
    even: () => [523, 659, 784, 1047, 1319].forEach((note, i) => tone(note, note, 0.22, { wait: 0.15 + i * 0.09 })),
    refuse: () => { tone(260, 240, 0.12, { type: 'square', volume: 0.05 }); tone(190, 150, 0.25, { type: 'square', volume: 0.05, wait: 0.13 }); },
    tick: () => tone(880, 860, 0.04, { volume: 0.06 }),
    over: () => { tone(392, 392, 0.2); tone(330, 330, 0.2, { wait: 0.2 }); tone(262, 196, 0.6, { wait: 0.4, wobble: 16 }); },
  };
  const play = (name, value) => SOUNDS[name](value);
  function wakeAudio() {
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
    } catch { /* no sound then */ }
  }
  addEventListener('pointerdown', wakeAudio);
  addEventListener('keydown', wakeAudio);

  // ---------- the town ----------
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const ground = document.createElement('canvas');
  const portrait = $('portrait').getContext('2d');
  let W = 960;
  let H = 560;
  let scale = 1; // canvas pixels per unit
  let town = null;
  let demo = null; // on the title screen a small robot plays: {wait}
  let clock = 0; // for everything that just moves nicely
  let screen = 'title';

  // The town in the shape of the screen. A round that is going on moves along, also when a phone is turned
  function fit() {
    const box = $('town').getBoundingClientRect();
    if (box.width < 20 || box.height < 20) return;
    const density = Math.min(2, devicePixelRatio || 1);
    const [oldW, oldH] = [W, H];
    W = Math.sqrt(SURFACE * (box.width / box.height));
    H = SURFACE / W;
    scale = (box.width * density) / W;
    canvas.width = Math.round(box.width * density);
    canvas.height = Math.round(box.height * density);
    if (town) {
      const isTurned = (oldW > oldH) !== (W > H);
      const turn = (one) => {
        const [x, y] = [one.x / oldW, one.y / oldH];
        one.x = (isTurned ? y : x) * W;
        one.y = (isTurned ? x : y) * H;
      };
      [...town.things, ...town.houses, town.gerda, ...(town.bread ? [town.bread] : [])].forEach(turn);
      for (const thing of town.things) {
        thing.goal = null;
        settle(thing);
      }
      town.houses.forEach(settle);
      town.pops = [];
      town.captions = [];
      drawGround();
    }
  }
  function settle(one) {
    one.x = clamp(one.x, 44, W - 44);
    one.y = clamp(one.y, 62, H - 40);
  }

  function newTown() {
    const ratio = W / H;
    const [columns, rows] = ratio > 1.25 ? [5, 3] : ratio < 0.8 ? [3, 5] : [4, 4];
    const cells = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        cells.push({
          x: ((column + 0.5 + (Math.random() - 0.5) * 0.26) * W) / columns,
          y: 14 + ((row + 0.5 + (Math.random() - 0.5) * 0.26) * (H - 14)) / rows,
        });
      }
    }
    const places = shuffle(cells);
    const houses = shuffle(Object.keys(PEOPLE)).map((id) => ({ id, ...places.pop(), glad: 0 }));
    const kinds = shuffle(Object.keys(THINGS).filter((kind) => kind !== 'moon')).slice(0, 9);
    const things = kinds.map((kind) => newThing(kind, places.pop()));
    [...houses, ...things].forEach(settle);
    // Gerda starts near the middle, on the emptiest spot
    const roomAt = (spot) => Math.min(...[...houses, ...things].map((one) => far(one, spot)));
    const spots = Array.from({ length: 50 }, () => ({ x: W * (0.36 + Math.random() * 0.28), y: H * (0.36 + Math.random() * 0.28) }));
    const spot = spots.reduce((best, one) => (roomAt(one) > roomAt(best) ? one : best));
    town = {
      houses, things, bread: null, letter: null, goal: null,
      gerda: { ...spot, angle: -0.4, tilt: 0, side: 1, puff: 0, isFree: 0 },
      day: DAY.start, isWaiting: true, letters: 0, stamps: 0, offences: 0, taps: 0, told: [], news: [], evens: 0, evenAt: 0, show: 0,
      nextBread: BREAD.every, nextHail: 6, hail: 0, edgeSaid: 0, tick: 0, stop: 0, shake: 0,
      captions: [], pops: [], bits: [],
    };
    drawGround();
    // The first address is one that a single good tap can reach, because the hint shows that tap
    for (let i = 0; i < 25; i++) {
      nextLetter();
      if (robotChoice(0.2)) break;
    }
  }
  const newThing = (kind, place) => ({ kind, ...place, level: 0, ring: 0, hop: 0, bump: 0, side: Math.random() < 0.5 ? 1 : -1, wait: 3 + Math.random() * 4, goal: null });

  const isCovered = (house) => town.things.some((thing) => thing.level && far(thing, house) + REACH - 10 < RINGS[thing.level]);

  // Chooses the next address, and which letter goes there
  function nextLetter() {
    const open = town.houses.filter((house) => !isCovered(house) && house !== town.goal);
    if (!open.length && (!town.goal || isCovered(town.goal))) {
      town.goal = null;
      return finish('everybody');
    }
    const away = open.filter((house) => far(house, town.gerda) > 190);
    const houses = away.length ? away : open.length ? open : [town.goal];
    const news = STORIES.map((story, i) => ({ story: i, part: saved.read[i], letter: story.letters[saved.read[i]] }))
      .filter((one) => one.letter && !town.told.includes(one.story) && houses.some((house) => house.id === one.letter[1]));
    if (news.length && (town.letters < 2 || Math.random() < 0.6)) {
      town.letter = pick(news);
      town.goal = town.houses.find((house) => house.id === town.letter.letter[1]);
    } else {
      town.post = shuffle(POST).find((post) => post !== town.post);
      town.letter = { post: town.post };
      town.goal = pick(houses);
    }
    town.taps = 0;
    return undefined;
  }

  function letterHtml({ letter, post }) {
    if (post) return `<p>${both(post[0])}</p><p class="note">${both(post[1])}</p>`;
    const [from, to, text, note] = letter;
    return `<p class="route">${both(nameOf(from))} &rarr; ${both(nameOf(to))}</p><p>${both(text)}</p><p class="note">${both(note)}</p>`;
  }

  // ---------- what happens ----------
  const caption = (text, at) => {
    town.captions = [...town.captions.filter((old) => old.at !== at), { text, at, life: 2.1 }].slice(-2);
  };
  const pop = (text, x, y, color = 'white') => { town.pops = [...town.pops.filter((old) => old.color !== color), { text, x, y, color, life: 1 }]; };
  function bits(x, y, amount, colors, speed = 120) {
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      town.bits.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 40, spin: Math.random() * 6, color: pick(colors), life: 0.6 + Math.random() * 0.5 });
    }
  }
  const FEATHERS = ['#8f8ba6', '#b8b4c9', '#6f6a88'];

  const awayFrom = (thing) => Math.atan2(town.gerda.y - thing.y, town.gerda.x - thing.x);

  function offend(thing) {
    const { gerda } = town;
    if (thing.level >= RINGS.length - 1) {
      caption(TEXT.full, thing);
      thing.bump = 1;
      play('full');
      return;
    }
    thing.level++;
    thing.hop = 1;
    town.offences++;
    town.taps++;
    if (town.isWaiting) {
      town.isWaiting = false;
      if (!demo) $('letter').innerHTML = `<p>${both(TEXT.first)}</p>`;
    }
    gerda.angle = awayFrom(thing);
    gerda.puff = 1;
    gerda.isFree = 0;
    town.stop = isCalm ? 0 : 0.05;
    town.shake = isCalm ? 0 : 0.2;
    caption(THINGS[thing.kind][thing.level - 1], thing);
    bits(gerda.x, gerda.y, 7, FEATHERS);
    play('offend', thing.level);
    if (thing.kind === 'trombone') play('trombone');
    if (town.things.every((one) => one.level)) forgive();
  }

  // Angry with everybody: then they are even, and she starts with a clean sheet. Nobody tells you this, you find out
  function forgive() {
    const { gerda } = town;
    for (const thing of town.things) {
      thing.level = 0;
      thing.hop = 1;
    }
    const stamps = Math.min(EVEN, town.letters - town.evenAt);
    town.stamps += stamps;
    town.evens++;
    town.evenAt = town.letters;
    town.captions = [];
    caption(stamps ? TEXT.even : TEXT.hasty, gerda);
    if (stamps) pop(`+${stamps}`, gerda.x, gerda.y + 84, '#ffd766');
    bits(gerda.x, gerda.y, 26, ['#ffd766', '#ff8f70', '#9ad1c0', '#fff3d6'], 230);
    play('even');
  }

  function deliver() {
    const { goal, letter } = town;
    const stamps = town.taps === 0 ? 3 : town.taps === 1 ? 2 : 1;
    town.letters++;
    town.stamps += stamps;
    town.day = Math.min(DAY.most, town.day + Math.max(DAY.least, DAY.gain - town.letters * DAY.less));
    goal.glad = 1;
    pop(`+${stamps}`, goal.x, goal.y - 46, stamps === 3 ? '#ffd766' : 'white');
    if (stamps === 3) caption(['Zie je? Op gevoel.', 'See? Pure instinct.'], goal);
    bits(goal.x, goal.y, 6 + stamps * 5, ['#fff3d6', '#ffd766', '#ff8f70', '#9ad1c0'], 170);
    if (demo) {
      nextLetter();
      return;
    }
    play('deliver', stamps);
    $('letter').innerHTML = letterHtml(letter);
    if (letter.letter) {
      saved.read[letter.story] = letter.part + 1;
      town.told.push(letter.story);
      town.news.push(letter);
      save();
    }
    if (town.letters === MOON) {
      const moon = newThing('moon', { x: 60, y: 66 });
      town.things.push(moon);
      caption(TEXT.moon, moon);
    }
    nextLetter();
  }

  function eat() {
    const { bread, gerda } = town;
    const angry = town.things.filter((thing) => thing.level);
    const biggest = Math.max(...angry.map((thing) => thing.level));
    if (bread.isCroissant) for (const thing of angry) thing.level = 0;
    else if (angry.length) pick(angry.filter((thing) => thing.level === biggest)).level = 0;
    caption(bread.isCroissant ? TEXT.croissant : TEXT.crumb, gerda);
    bits(bread.x, bread.y, 10, ['#e0a050', '#f6d08a', '#b9742f'], 110);
    town.bread = null;
    town.nextBread = BREAD.every;
    play('bread');
    if (!demo) setTimeout(() => screen === 'play' && play('coo'), 300);
  }

  // Bounces off the edges and the rings. `one` is {x, y, angle}: Gerda herself, or the dots in front of her
  function bounce(one, isGerda) {
    let [vx, vy] = [Math.cos(one.angle), Math.sin(one.angle)];
    let hit = null;
    if ((one.x < EDGE && vx < 0) || (one.x > W - EDGE && vx > 0)) { vx = -vx; hit = 'edge'; }
    if ((one.y < EDGE + 14 && vy < 0) || (one.y > H - EDGE && vy > 0)) { vy = -vy; hit = 'edge'; }
    if (!(one.isFree > 0)) {
      const walls = [];
      for (const thing of town.things) {
        if (!thing.level) continue;
        const [nx, ny, distance] = [one.x - thing.x, one.y - thing.y, far(one, thing) || 1];
        if (distance < thing.ring) walls.push([nx / distance, ny / distance, thing]);
      }
      const into = walls.filter(([nx, ny]) => vx * nx + vy * ny < -0.001);
      if (into.length) {
        const [nx, ny, thing] = into[0];
        const dot = 2 * (vx * nx + vy * ny);
        vx -= dot * nx;
        vy -= dot * ny;
        hit = thing;
        // Between two rings: out by the shortest way, and she does not look at them for a moment
        if (walls.some(([x, y]) => vx * x + vy * y < -0.001)) {
          vx = walls.reduce((sum, wall) => sum + wall[0], 0) || 0.01;
          vy = walls.reduce((sum, wall) => sum + wall[1], 0) || 1;
          if (isGerda) one.isFree = 0.35;
        }
      }
    }
    if (hit) one.angle = Math.atan2(vy, vx);
    return hit;
  }

  function moveThings(dt) {
    for (const thing of town.things) {
      const ring = RINGS[thing.level];
      thing.ring += (ring - thing.ring) * Math.min(1, dt * 14);
      if (Math.abs(ring - thing.ring) < 0.5) thing.ring = ring;
      thing.hop = Math.max(0, thing.hop - dt * 2.2);
      thing.bump = Math.max(0, thing.bump - dt * 4);
      const moves = MOVES[thing.kind];
      if (!moves || town.isWaiting) continue;
      if (moves === 'drift') {
        thing.x += dt * 14;
        if (thing.x > W - 50) thing.x = W - 50;
        continue;
      }
      thing.wait -= dt;
      if (thing.goal) {
        const distance = far(thing, thing.goal);
        const step = dt * (moves === 'hop' ? 210 : 42);
        thing.side = thing.goal.x < thing.x ? -1 : 1;
        if (distance <= step) {
          Object.assign(thing, { x: thing.goal.x, y: thing.goal.y, goal: null, wait: moves === 'hop' ? 7 + Math.random() * 5 : 2 });
        } else {
          thing.x += ((thing.goal.x - thing.x) / distance) * step;
          thing.y += ((thing.goal.y - thing.y) / distance) * step;
        }
      } else if (thing.wait <= 0) {
        const others = [...town.things, ...town.houses].filter((other) => other !== thing);
        for (let i = 0; i < 20 && !thing.goal; i++) {
          const place = moves === 'hop'
            ? { x: 50 + Math.random() * (W - 100), y: 66 + Math.random() * (H - 110) }
            : { x: clamp(thing.x + (Math.random() - 0.5) * 320, 50, W - 50), y: thing.y };
          if (others.every((other) => far(other, place) > 92)) thing.goal = place;
        }
        thing.wait = 2;
      }
    }
  }

  function step(dt) {
    const { gerda } = town;
    for (const list of ['captions', 'pops', 'bits']) {
      for (const one of town[list]) one.life -= dt;
      town[list] = town[list].filter((one) => one.life > 0);
    }
    for (const bit of town.bits) {
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += 160 * dt;
      bit.vx *= 1 - dt * 2;
    }
    for (const house of town.houses) house.glad = Math.max(0, house.glad - dt);
    town.shake = Math.max(0, town.shake - dt);
    town.show = Math.max(0, town.show - dt);
    gerda.puff = Math.max(0, gerda.puff - dt * 1.6);
    gerda.isFree = Math.max(0, gerda.isFree - dt);
    moveThings(dt);
    if (town.isWaiting) {
      gerda.y += Math.cos(clock * 3) * dt * 15; // up and down on the spot
      return;
    }
    if (town.stop > 0) {
      town.stop -= dt;
      return;
    }

    town.day -= dt;
    if (!demo && town.day < 8 && Math.ceil(town.day) !== town.tick) {
      town.tick = Math.ceil(town.day);
      if (town.day > 0) play('tick');
    }
    if (town.day <= 0) {
      if (!demo) return finish('late');
      return newTown();
    }

    if (town.letters >= HAIL.from) {
      town.nextHail -= dt;
      town.hail = Math.max(0, town.hail - dt);
      if (town.nextHail <= 0) {
        town.nextHail = HAIL.every;
        town.hail = HAIL.lasts;
        caption(TEXT.hail, gerda);
      }
    }

    // In small steps, so she never flies through a ring
    const speed = Math.min(SPEED.most, SPEED.start + SPEED.more * town.letters) * (town.hail > 0 ? HAIL.speed : 1);
    const steps = Math.ceil((speed * dt) / 6);
    for (let i = 0; i < steps; i++) {
      gerda.x = clamp(gerda.x + (Math.cos(gerda.angle) * speed * dt) / steps, 10, W - 10);
      gerda.y = clamp(gerda.y + (Math.sin(gerda.angle) * speed * dt) / steps, 20, H - 10);
      const hit = bounce(gerda, true);
      if (!hit) continue;
      play('bounce');
      if (hit === 'edge') {
        if (clock - town.edgeSaid > 14) {
          town.edgeSaid = clock;
          caption(pick(EDGES), gerda);
        }
      } else {
        hit.bump = 1;
        pop(say(pick(NO)), gerda.x, gerda.y - 34, '#ffd3e2');
      }
    }
    const flat = Math.cos(gerda.angle);
    if (Math.abs(flat) > 0.12) gerda.side = Math.sign(flat);
    const tilt = Math.asin(clamp(Math.sin(gerda.angle), -1, 1)) * 0.62;
    gerda.tilt += (tilt - gerda.tilt) * Math.min(1, dt * 12);

    town.nextBread -= dt;
    if (town.bread) {
      town.bread.life -= dt;
      if (far(town.bread, gerda) < BREAD.reach) eat();
      else if (town.bread.life <= 0) town.bread = null;
    } else if (town.nextBread <= 0 && town.things.some((thing) => thing.level)) {
      for (let i = 0; i < 30 && !town.bread; i++) {
        const place = { x: 50 + Math.random() * (W - 100), y: 60 + Math.random() * (H - 110) };
        const isFree = [...town.houses, ...town.things].every((one) => far(one, place) > Math.max(62, RINGS[one.level || 0] + 8));
        if (isFree && far(place, gerda) > 120) town.bread = { ...place, life: BREAD.stays, isCroissant: Math.random() < BREAD.croissant };
      }
      town.nextBread = town.bread ? BREAD.every : 1;
    }

    if (town.goal && far(town.goal, gerda) < REACH) return deliver();
    if (town.goal && isCovered(town.goal)) {
      caption(TEXT.refuse, town.goal);
      play('refuse');
      if (!demo) town.day -= REFUSED;
      nextLetter();
    }
    return undefined;
  }

  // ---------- playing ----------
  let aim = null; // the thing you point at
  let isKeyAim = false;

  function thingAt(point) {
    let best = null;
    for (const thing of town.things) {
      const distance = far(thing, point);
      if (distance < TAP && (!best || distance < far(best, point))) best = thing;
    }
    return best;
  }
  const pointOf = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
  };
  let isDown = false;
  function look(event) {
    if (screen !== 'play') return;
    if (event.pointerType !== 'mouse' && !isDown) return;
    aim = thingAt(pointOf(event));
    isKeyAim = false;
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (screen !== 'play' || !event.isPrimary || event.button) return;
    isDown = true;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* the finger is already gone */ }
    look(event);
  });
  canvas.addEventListener('pointermove', (event) => event.isPrimary && look(event));
  canvas.addEventListener('pointerup', (event) => {
    if (screen !== 'play' || !isDown || !event.isPrimary) return;
    look(event);
    isDown = false;
    const point = pointOf(event);
    const house = town.houses.find((one) => far(one, point) < 46);
    if (far(town.gerda, point) < 24 && !(aim && far(aim, point) < 44)) {
      caption(TEXT.me, town.gerda);
      town.gerda.puff = 1;
      bits(town.gerda.x, town.gerda.y, 5, FEATHERS);
      play('coo');
    } else if (house && !(aim && far(aim, point) < far(house, point))) {
      caption(PEOPLE[house.id].quip, house);
      town.show = 1.5; // a house does nothing: these do
    } else if (aim) offend(aim);
    else {
      caption(TEXT.miss, point);
      town.show = 1.5;
      play('full');
    }
    aim = null; // a mouse points at it again when it moves
  });
  canvas.addEventListener('pointercancel', () => { isDown = false; aim = null; });
  canvas.addEventListener('pointerleave', () => { if (!isDown && !isKeyAim) aim = null; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // The keys walk around Gerda: left and right turn the direction in which she would fly
  function turnAim(way) {
    const turn = (angle) => ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const start = aim && isKeyAim ? awayFrom(aim) : town.gerda.angle;
    const others = town.things.filter((thing) => thing !== aim);
    others.sort((a, b) => turn(way * (awayFrom(a) - start)) - turn(way * (awayFrom(b) - start)));
    aim = others[0];
    isKeyAim = true;
  }
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'm') return toggleSound();
    if (key === 'escape' || key === 'p') {
      if (event.repeat) return undefined;
      if (screen === 'play') pause();
      else if (screen === 'paused') resume();
      else if (screen === 'archive') go('title');
      return undefined;
    }
    if (screen !== 'play') return undefined;
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
    if (key === 'arrowleft' || key === 'a') turnAim(-1);
    if (key === 'arrowright' || key === 'd') turnAim(1);
    const isOnButton = event.target.closest?.('button, a');
    if ((key === ' ' || key === 'enter') && !isOnButton && !event.repeat && aim) offend(aim);
    return undefined;
  });

  function go(next) {
    screen = next;
    $('game').dataset.screen = next;
    aim = null;
    isDown = false;
    if (next === 'title') {
      demo = { wait: 1 };
      showTitle();
      fit();
      newTown();
      town.isWaiting = false;
    }
  }
  function showTitle() {
    $('record').innerHTML = saved.record ? both([`Record: ${saved.record} postzegels`, `Record: ${saved.record} stamps`]) : '';
    const read = saved.read.reduce((sum, n) => sum + n, saved.hasThanks ? 1 : 0);
    $('read').innerHTML = both([`Gelezen post ${read}/${ALL}`, `Post read ${read}/${ALL}`]);
  }
  function start() {
    demo = null;
    go('play');
    document.activeElement?.blur();
    fit();
    newTown();
    const hasKeys = matchMedia('(hover: hover)').matches;
    $('letter').innerHTML = `<p>${both(TEXT.hint)}</p>${hasKeys ? `<p class="route">${both(TEXT.keys)}</p>` : ''}`;
    play('coo');
  }
  function pause() {
    if (screen !== 'play') return;
    go('paused');
    $('continue').focus({ preventScroll: true });
  }
  function resume() {
    go('play');
    document.activeElement?.blur();
  }
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('blur', pause);

  function finish(ending) {
    if (demo) {
      newTown();
      town.isWaiting = false;
      return;
    }
    const isRecord = town.stamps > saved.record;
    if (isRecord) saved.record = town.stamps;
    let html = town.news.map((one) => `<article>${letterHtml(one)}</article>`).join('');
    if (isAllRead() && !saved.hasThanks) {
      saved.hasThanks = true;
      window.Eggs?.unlock('wrokduif');
      html = thanksHtml() + html;
    }
    $('tip').innerHTML = both(TIPS[saved.rounds++ % TIPS.length]);
    save();
    $('ending').innerHTML = both(ending === 'everybody' ? ['Gerda is boos op de hele stad.', 'Gerda is angry with the whole town.'] : ['De dag is om. De tas nog niet leeg.', 'The day is done. The bag is not.']);
    $('score').textContent = town.stamps;
    const [n, angry, all] = [town.letters, town.things.filter((thing) => thing.level).length, town.things.length];
    $('score-text').innerHTML = both([
      `${town.stamps === 1 ? 'postzegel' : 'postzegels'}${isRecord ? ', een record!' : ` (record: ${saved.record})`}`,
      `${town.stamps === 1 ? 'stamp' : 'stamps'}${isRecord ? ', a record!' : ` (record: ${saved.record})`}`,
    ]);
    const verdict = VERDICTS.findLast(([stamps]) => town.stamps >= stamps).slice(1);
    $('verdict').innerHTML = `${both([`${n} ${n === 1 ? 'brief' : 'brieven'} bezorgd. Boos op ${angry} van de ${all}.`, `${n} ${n === 1 ? 'letter' : 'letters'} delivered. Angry with ${angry} of ${all}.`])} ${both(verdict)}`;
    $('new-letters').innerHTML = html;
    play('over');
    go('over');
    $('over').scrollTop = 0;
    // Not right away, because you are probably still tapping
    setTimeout(() => screen === 'over' && $('again').focus({ preventScroll: true }), 700);
  }
  const thanksHtml = () => `<article><p class="route">${both(['De hele stad', 'The whole town'])} &rarr; Gerda</p><p>${both(THANKS.text)}</p><p class="note">${both(THANKS.note)}</p></article>`;

  function showArchive() {
    $('all-letters').innerHTML = (saved.hasThanks ? thanksHtml() : '') + STORIES.map((story, i) => {
      const read = story.letters.slice(0, saved.read[i]).map((letter) => `<article>${letterHtml({ letter })}</article>`).join('');
      const closed = story.letters.length - saved.read[i];
      return `<h3>${both(story.name)}</h3>${read}${closed ? `<article class="closed"><p>${both([`Nog ${closed} dicht. Voorlopig.`, `${closed} still sealed. For now.`])}</p></article>` : ''}`;
    }).join('');
    go('archive');
    $('archive').scrollTop = 0;
    $('close').focus({ preventScroll: true });
  }

  function showSound() {
    // A speaker with waves, or with a cross
    $('sound').innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="${saved.isMuted ? 'M16 9l6 6M22 9l-6 6' : 'M16 9q2 3 0 6M19 6q4 6 0 12'}"/></svg>`;
    $('sound').setAttribute('aria-pressed', !saved.isMuted);
    $('sound').setAttribute('aria-label', 'Geluid / Sound');
  }
  function toggleSound() {
    saved.isMuted = !saved.isMuted;
    save();
    showSound();
    play('coo');
    if (screen === 'play') document.activeElement?.blur(); // the space bar is for Gerda again
  }

  $('start').addEventListener('click', start);
  $('again').addEventListener('click', () => { if (screen === 'over') start(); });
  $('continue').addEventListener('click', resume);
  $('quit').addEventListener('click', () => go('title'));
  $('back').addEventListener('click', () => go('title'));
  $('read').addEventListener('click', showArchive);
  $('close').addEventListener('click', () => go('title'));
  $('pause').addEventListener('click', pause);
  $('sound').addEventListener('click', toggleSound);

  // ---------- the robot of the title screen ----------
  // Offends whatever sends Gerda closest to the address. `error`: how many radians it may be wrong
  function robotChoice(error) {
    const { gerda, goal } = town;
    if (!goal) return null;
    const off = (angle, to) => {
      const wanted = Math.atan2(to.y - gerda.y, to.x - gerda.x);
      return Math.abs(Math.atan2(Math.sin(angle - wanted), Math.cos(angle - wanted)));
    };
    const good = Math.max(0.12, Math.atan2(REACH * 0.8, far(gerda, goal)));
    if (off(gerda.angle, goal) < good) return null;
    const choices = town.things.filter((thing) => thing.level < RINGS.length - 1)
      .map((thing) => ({ thing, cost: off(awayFrom(thing), goal) + thing.level * 0.12 }))
      .sort((a, b) => a.cost - b.cost);
    return choices[0]?.cost < Math.max(good, error) ? choices[0].thing : null;
  }
  function robot(dt) {
    demo.wait -= dt;
    if (demo.aim && demo.wait <= 0) {
      offend(demo.aim);
      demo.aim = null;
      demo.wait = 1.2;
    } else if (demo.wait <= 0) {
      const thing = robotChoice(0.3);
      if (thing) Object.assign(demo, { aim: thing, wait: 0.35 });
      else demo.wait = 0.1;
    }
  }

  // ---------- drawing ----------
  // Small helpers: every shape has the same thick outline. c is the canvas that is drawn on
  let c = ctx;
  function shape(fill, path, width = 2.6) {
    c.beginPath();
    path();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = INK;
      c.stroke();
    }
  }
  const box = (x, y, w, h, fill, width) => shape(fill, () => c.rect(x, y, w, h), width);
  const ball = (x, y, rx, fill, ry = rx, width = undefined) => shape(fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), width);
  const poly = (points, fill, width) => shape(fill, () => { points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, width);
  function line(points, width = 2.6, color = INK) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  // Two eyes. Whoever has been offended looks worried
  function face(x, y, level, gap = 4.5) {
    for (const side of [-1, 1]) {
      ball(x + side * gap, y, level ? 2.4 : 1.8, level ? 'white' : INK, undefined, level ? 1 : 0);
      if (level) {
        ball(x + side * gap, y + 0.3, 1.1, INK, undefined, 0);
        line([[x + side * (gap - 2), y - 5.4], [x + side * (gap + 2.6), y - 3.6]], 1.6);
      }
    }
  }

  // Everything stands with its feet at 0, 0 and is about 60 high
  const DRAW = {
    statue(level) {
      box(-23, -14, 46, 14, '#a9a4b5');
      box(-17, -20, 34, 7, '#c3bfcc');
      for (const x of [-12, -6, 7, 12]) line([[x, -20], [x, -32]], 4.5, '#6f8f86');
      ball(0, -35, 17, '#86a89d', 8);
      poly([[12, -38], [20, -54], [28, -50], [27, -45], [21, -44], [16, -31]], '#86a89d');
      box(-7, -53, 12, 16, '#86a89d');
      ball(-1, -59, 7, '#86a89d');
      poly([[-10, -62], [-1, -71], [9, -62]], '#6f8f86');
      face(0, -58, level, 3);
      line([[4, -48], [13, -58]], 4, '#6f8f86');
    },
    crow(level, thing) {
      const flap = thing.goal ? Math.sin(clock * 22) * 10 : 0;
      if (!thing.goal) {
        line([[0, 0], [0, -26]], 6, '#7a5233');
        box(-13, -29, 26, 5, '#9c6c46');
      }
      const up = thing.goal ? -18 : 0;
      poly([[-10, -36 + up], [-26, -30 + up], [-22, -39 + up]], '#2b2438');
      ball(0, -41 + up, 13, '#3a324b', 11);
      ball(10, -53 + up, 9, '#3a324b');
      poly([[17, -56 + up], [30, -51 + up], [17, -49 + up]], '#f2b233');
      ball(12, -54 + up, 3, 'white', undefined, 1);
      ball(13, -54 + up, 1.3, INK, undefined, 0);
      if (level) line([[7, -61 + up], [16, -58 + up]], 2.2, '#f2b233');
      poly([[-8, -46 + up], [6, -43 + up], [-14, -30 + up - flap]], '#2b2438');
    },
    van(level) {
      box(-28, -34, 38, 27, '#fffaf0');
      poly([[10, -29], [21, -29], [29, -18], [29, -7], [10, -7]], '#e8604c');
      poly([[14, -26], [20, -26], [25, -18], [14, -18]], '#bfe3ee', 1.6);
      box(-28, -15, 38, 8, '#e8604c');
      for (const x of [-17, 18]) {
        ball(x, -6, 7, '#4a3d59');
        ball(x, -6, 2.6, '#cfc9d8', undefined, 0);
      }
      // The satnav on the roof, with its opinion
      shape('#4fb3a2', () => { c.moveTo(-9, -36); c.quadraticCurveTo(-24, -50, -9, -62); c.quadraticCurveTo(6, -50, -9, -36); });
      ball(-9, -52, 5.4, 'white', undefined, 1.4);
      face(-9, -52, level, 2.2);
    },
    gnome(level) {
      line([[13, -22], [27, -52]], 2.6, '#7a5233');
      line([[27, -52], [30, -18]], 1);
      ball(0, -15, 15, '#4a78b5', 14);
      box(-15, -13, 30, 5, '#5b3b28', 1.6);
      ball(-7, -1, 7, '#5b3b28', 4);
      ball(7, -1, 7, '#5b3b28', 4);
      ball(0, -33, 10, '#f2c09a');
      poly([[-10, -31], [10, -31], [4, -16], [0, -12], [-4, -16]], 'white');
      poly([[-13, -38], [13, -38], [3, -66]], '#d9433f');
      face(0, -34, level, 4);
      ball(0, -29, 2.8, '#e58f77', undefined, 1);
    },
    cock(level, thing) {
      poly([[-20, 0], [-20, -16], [0, -34], [20, -16], [20, 0]], '#e6c38e');
      poly([[-25, -13], [0, -37], [25, -13], [19, -9], [0, -27], [-19, -9]], '#a8503c');
      ball(0, -9, 5, '#fff3d6');
      line([[0, -35], [0, -47]], 3);
      c.save();
      c.scale(level ? Math.cos(clock * (isCalm ? 0 : 5) * level) || 0.05 : thing.side, 1);
      poly([[-16, -62], [-7, -55], [6, -56], [8, -66], [14, -66], [17, -60], [10, -46], [-8, -45], [-18, -51]], '#f0b92f');
      poly([[8, -67], [10, -72], [12, -68], [15, -71], [15, -66]], '#d9433f', 1.6);
      ball(12.5, -62, 1.4, INK, undefined, 0);
      c.restore();
    },
    trombone(level) {
      const slide = Math.sin(clock * (level ? 7 : 2.5)) * 6;
      line([[-5, 0], [-5, -14]], 6);
      line([[5, 0], [5, -14]], 6);
      box(-11, -36, 22, 24, '#b5473f');
      line([[0, -35], [0, -14]], 2, '#ffd766');
      ball(0, -45, 10, '#d99a6c');
      box(-9, -61, 18, 9, '#4a3d74');
      line([[-13, -53], [13, -53]], 4);
      face(-1, -46, level, 3.6);
      line([[2, -39], [24 + slide, -36], [24 + slide, -31], [6, -33]], 3, '#d8991f');
      poly([[6, -36], [-15, -42], [-22, -50], [-24, -30], [-15, -35]], '#ffcf4a', 2);
    },
    cat(level) {
      const breath = Math.sin(clock * 2) * 0.8;
      ball(0, -7, 30, '#6d86c4', 9);
      ball(0, -9, 24, '#91a7dc', 6, 1.4);
      ball(2, -20, 21, '#ee9443', 13 + breath);
      for (const x of [0, 7, 14]) line([[x, -32], [x + 2, -24]], 3, '#c46a22');
      line([[21, -17], [27, -10], [14, -7], [2, -8]], 6, '#c46a22');
      poly([[-24, -27], [-22, -42], [-13, -33]], '#ee9443');
      poly([[-9, -33], [-1, -41], [0, -26]], '#ee9443');
      ball(-12, -24, 12, '#ee9443', 10);
      ball(-12, -21, 1.8, '#d9433f', 1.3, 0);
      line([[-20, -25], [-15, -25]], 2);
      if (level) {
        ball(-7, -26, 3.6, '#c4e06a', undefined, 1.4);
        line([[-7, -29], [-7, -23]], 1.6);
      } else line([[-9, -25], [-4, -25]], 2);
      if (!level) {
        c.fillStyle = INK;
        c.font = '600 14px "Pixelify Sans", monospace';
        c.textAlign = 'center';
        c.fillText('z', 4 + Math.sin(clock) * 2, -42 - ((clock * 6) % 10));
      }
    },
    scarecrow(level) {
      const wave = level ? Math.sin(clock * 6) * 4 : 0;
      line([[0, 0], [0, -40]], 5, '#7a5233');
      line([[-27, -36 + wave], [27, -36 - wave]], 5, '#7a5233');
      poly([[-22, -42 + wave], [22, -42 - wave], [23, -31 - wave], [11, -30], [14, -9], [-14, -9], [-11, -30], [-23, -31 + wave]], '#5d7a48');
      box(-8, -24, 8, 8, '#d9a441', 1.4);
      for (const side of [-1, 1]) for (const n of [-3, 0, 3]) line([[side * 22, -36 - side * wave], [side * 30, -36 - side * wave + n * 1.6]], 2, '#e6c14f');
      ball(0, -50, 10, '#f0d28a');
      poly([[-9, -57], [-6, -70], [7, -69], [9, -57]], '#8a5a3b');
      line([[-16, -57], [16, -57]], 4);
      face(0, -51, level, 4);
      line([[-4, -45], [-1, -44], [2, -45], [5, -44]], 1.4);
    },
    antenna(level) {
      poly([[-15, 0], [15, 0], [3, -52], [-3, -52]], '#d5d2de');
      line([[-13, -8], [9, -26], [-6, -36], [4, -46]], 2.2);
      line([[13, -8], [-9, -26], [6, -36], [-4, -46]], 2.2);
      ball(0, -56, 5, '#e8604c');
      const waves = Math.floor(clock * (isCalm ? 0 : 2 + level * 2)) % 3;
      for (let i = 0; i <= (isCalm ? 1 : waves); i++) {
        for (const side of [0, Math.PI]) {
          c.beginPath();
          c.arc(0, -56, 11 + i * 6, side - 0.6, side + 0.6);
          c.strokeStyle = '#4f6db0';
          c.lineWidth = 2.6;
          c.stroke();
        }
      }
      box(-12, -14, 24, 15, 'white');
      line([[-12, -14], [0, -5], [12, -14]], 2);
    },
    windmill(level) {
      poly([[-17, 0], [17, 0], [10, -38], [-10, -38]], '#f0dcb4');
      box(-5, -12, 10, 12, '#6b4a34');
      shape('#8a5a3b', () => { c.moveTo(-13, -37); c.quadraticCurveTo(0, -60, 13, -37); c.closePath(); });
      face(0, -26, level, 4.5);
      c.save();
      c.translate(0, -43);
      c.rotate(clock * (isCalm ? 0.2 : 0.7 + level * 0.9));
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        box(0, -2, 9, 28, i % 2 ? '#fffaf0' : '#e8604c', 1.8);
        line([[0, 0], [0, 29]], 3);
      }
      c.restore();
      ball(0, -43, 3.4, '#ffd766', undefined, 1.8);
    },
    fountain(level) {
      ball(0, -8, 29, '#c3bfcc', 10);
      ball(0, -11, 23, '#6fc3d8', 6.5, 1.8);
      box(-4, -33, 8, 22, '#c3bfcc');
      ball(0, -34, 14, '#c3bfcc', 5);
      const high = 14 + level * 6;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const part = ((isCalm ? 0 : clock * 1.3) + i / 5) % 1;
          ball(side * part * 20, -38 - Math.sin(part * Math.PI) * high + part * 25, 2.7, '#8fdcf0', undefined, 1);
        }
      }
      face(0, -24, level, 2);
    },
    icecream(level) {
      box(-22, -29, 44, 22, '#ffb9cf');
      for (const x of [-22, -8, 6]) box(x, -29, 8, 22, '#fffaf0', 0);
      box(-22, -29, 44, 22, null);
      for (const x of [-13, 13]) ball(x, -5, 6, '#4a3d59');
      line([[15, -29], [15, -52]], 3);
      shape('#4fb3a2', () => { c.moveTo(-10, -48); c.quadraticCurveTo(15, -76, 40, -48); c.closePath(); });
      poly([[5, -48], [15, -62], [25, -48]], '#fffaf0', 1.6);
      poly([[-14, -36], [-2, -36], [-8, -22]], '#e0a050');
      ball(-8, -41, 8, '#a6d77c');
      ball(-8, -51, 6, '#fff3d6');
      face(-8, -41, level, 3);
    },
    moon(level) {
      c.save();
      c.translate(0, -22);
      ball(0, 0, 33, '#fff1b533', 33, 0);
      shape('#ffe9a0', () => { c.arc(0, 0, 25, 0.6, 5.7); c.quadraticCurveTo(6, 0, 20.6, 14.1); });
      ball(-13, 9, 4, '#efcf73', undefined, 0);
      ball(-11, -13, 3, '#efcf73', undefined, 0);
      face(-7, -2, level, 5);
      line([[-10, 6], [-5, level ? 5 : 8], [-1, 6]], 2);
      c.restore();
    },
  };

  function drawThing(thing) {
    c.save();
    c.translate(thing.x, thing.y + 24);
    if (thing.kind !== 'moon') ball(0, 0, 25, '#33203f2e', 7, 0);
    const hop = isCalm ? 0 : Math.sin(thing.hop * Math.PI) * 13;
    const squash = isCalm ? 0 : Math.sin(thing.bump * Math.PI) * 0.1;
    c.translate(0, -hop);
    c.scale((thing.kind === 'van' || thing.kind === 'crow' ? thing.side : 1) * (1 + squash), 1 - squash);
    DRAW[thing.kind](thing.level, thing);
    c.restore();
    if (thing.level < 3) return;
    // Says sorry. It does not help
    c.save();
    c.translate(thing.x + 14, thing.y + 27);
    c.rotate(Math.sin(clock * 3) * 0.08);
    line([[0, 0], [0, -24]], 3, '#7a5233');
    box(-20, -38, 40, 16, 'white', 2);
    c.fillStyle = INK;
    c.font = '600 12px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('SORRY', 0, -26);
    c.restore();
  }

  function drawHouse(house, dark) {
    const { roof, wall, gable } = PEOPLE[house.id];
    const isGoal = house === town.goal;
    c.save();
    c.translate(house.x, house.y + 28);
    ball(0, 0, 30, '#33203f2e', 7, 0);
    const jump = isCalm ? 0 : Math.sin(house.glad * Math.PI * 3) * house.glad * 0.09;
    c.scale(1 - jump, 1 + jump);
    box(-23, -42, 46, 42, wall);
    if (gable === 'step') poly([[-23, -42], [-23, -50], [-15, -50], [-15, -58], [-7, -58], [-7, -66], [7, -66], [7, -58], [15, -58], [15, -50], [23, -50], [23, -42]], roof);
    if (gable === 'point') poly([[-28, -40], [0, -70], [28, -40]], roof);
    if (gable === 'bell') shape(roof, () => { c.moveTo(-23, -42); c.quadraticCurveTo(-20, -56, -9, -57); c.quadraticCurveTo(-9, -69, 0, -69); c.quadraticCurveTo(9, -69, 9, -57); c.quadraticCurveTo(20, -56, 23, -42); c.closePath(); });
    const glass = dark > 0.45 || house.glad ? '#ffdf70' : '#bfe3ee';
    ball(0, -51, 5, glass, undefined, 2);
    box(-17, -35, 12, 13, glass, 2);
    line([[-11, -35], [-11, -22]], 1.6);
    box(3, -30, 14, 30, roof, 2);
    box(6, -17, 8, 3.5, '#ffd766', 1.2);
    if (house.id === 'bram') {
      ball(-11, -10, 8, '#e0a050', 4.5, 2);
      line([[-14, -12], [-12, -9]], 1.6);
      line([[-9, -12], [-7, -9]], 1.6);
    } else {
      box(-18, -14, 14, 4, '#7a5233', 1.4);
      for (const x of [-15, -11, -7]) ball(x, -16, 2.6, pick2(house.id, x), undefined, 1);
    }
    c.restore();
    if (!isGoal) return;
    // The arrow is an envelope that points down
    const y = house.y - 62 - (isCalm ? 0 : Math.abs(Math.sin(clock * 4)) * 9);
    const top = Math.max(y, 28);
    c.save();
    c.translate(house.x, top);
    poly([[-8, 6], [8, 6], [0, 17]], '#e8433f');
    box(-17, -16, 34, 23, 'white');
    line([[-17, -16], [0, -2], [17, -16]], 2.2);
    ball(0, -3, 4, '#e8433f', undefined, 1.4);
    c.restore();
    label(say(PEOPLE[house.id].name), house.x, Math.min(house.y + 42, H - 12));
  }
  const pick2 = (id, x) => ['#e8604c', '#ffd766', '#fffaf0'][(id.length + x + 20) % 3];

  function label(text, x, y) {
    c.font = 'bold 18px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const width = c.measureText(text).width + 14;
    const at = clamp(x, width / 2 + 4, W - width / 2 - 4);
    box(at - width / 2, y - 11, width, 22, '#fff3d6', 2);
    c.fillStyle = INK;
    c.fillText(text, at, y + 1);
    c.textBaseline = 'alphabetic';
  }

  // Gerda from the side, looking to the right, in the middle of 0, 0
  function drawGerda({ flap, puff, hasLetter }) {
    const fat = 1 + (isCalm ? 0 : puff * 0.16);
    c.save();
    c.scale(fat, fat);
    c.lineJoin = 'round';
    // tail and the wing behind
    poly([[-17, -1], [-42, -5], [-44, 3], [-38, 8], [-16, 8]], '#6f6a88');
    poly([[0, -6], [-12, -9], [-20, -8 - 26 * flap], [-4, -8 - 22 * flap]], '#7d7896');
    ball(-2, 2, 23, '#a5a1b8', 14.5);
    // the neck shines green and purple
    poly([[6, -8], [13, -24], [25, -20], [22, 4], [12, 10]], '#3f9c86');
    poly([[8, -3], [22, -6], [22, 4], [13, 10]], '#9a5aa8', 1.4);
    ball(20, -23, 11, '#8f8ba6');
    // the cap of the post
    poly([[8, -28], [10, -39], [27, -40], [31, -29]], '#2f58a6');
    line([[9, -30.5], [31, -30.5]], 4, '#ffd766');
    poly([[27, -31], [39, -28], [30, -27]], INK, 1.6);
    // an orange eye, and an eyebrow for all occasions
    ball(24, -22, 4.2, '#ff9d3c', undefined, 1.8);
    ball(25, -21.6, 1.9, INK, undefined, 0);
    line([[17.5, -25.5 - puff], [29, -23.5 + puff * 2]], 3.2);
    poly([[29, -21], [40, -16], [29, -14]], '#6b5a55', 2);
    ball(30, -20, 3, 'white', 2.3, 1.4);
    if (hasLetter) {
      c.save();
      c.translate(40, -12);
      c.rotate(0.2);
      box(-7, -3, 21, 14, 'white', 2);
      line([[-7, -3], [3.5, 5], [14, -3]], 1.6);
      ball(3.5, 4, 2, '#e8433f', undefined, 0);
      c.restore();
    }
    // the bag, and the wing in front
    line([[13, -13], [-9, 13]], 3.4, '#8a3b28');
    box(-15, 7, 19, 13, '#c8553d');
    poly([[-15, 7], [4, 7], [-5.5, 14]], '#e27a5c', 1.8);
    poly([[7, -4], [-16, -5], [-29, 3 - 32 * flap], [-20, 6 - 34 * flap], [-9, 5 - 25 * flap], [2, 5 - 8 * flap]], '#bab6cb');
    line([[-24, 2 - 26 * flap], [-9, 0 - 8 * flap]], 2.4, '#6f6a88');
    c.restore();
  }

  // Everything that you can tap stands in a pink circle, a house or a tree never does. Grey: she cannot get any angrier.
  // They grow and shrink before the first tap, and after a tap that hit nothing
  function drawSpot(thing, isLine = false) {
    const isFull = thing.level >= RINGS.length - 1;
    const isShown = town.show > 0 || (town.isWaiting && !demo);
    const r = 39 + (isShown && !isFull ? (isCalm ? 4 : 3 + Math.sin(clock * 7) * 4) : 0);
    if (!isLine) ball(thing.x, thing.y, r, isFull ? '#d9d5de99' : '#ffe3eecc', r, 0);
    for (const [width, color] of [[8, 'white'], [4.5, isFull ? '#8a8494' : PINK]]) {
      c.beginPath();
      c.arc(thing.x, thing.y, r, 0, Math.PI * 2);
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
  }

  // One scribble around everything she is angry with
  function drawRing(thing) {
    if (thing.ring < 6) return;
    const r = thing.ring + (isCalm ? 0 : thing.bump * 5);
    c.beginPath();
    c.arc(thing.x, thing.y, r, 0, Math.PI * 2);
    c.fillStyle = `rgba(140, 35, 80, ${0.13 + thing.level * 0.045 + thing.bump * 0.12})`;
    c.fill();
    for (const [turn, width] of [[0, 3.4], [2.1, 1.8]]) {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const angle = (i / 48) * Math.PI * 2;
        const wobble = Math.sin(angle * 9 + turn + thing.x) * 2 + Math.sin(angle * 5 - turn * 2) * 1.8;
        const [x, y] = [thing.x + Math.cos(angle) * (r + wobble), thing.y + Math.sin(angle) * (r + wobble)];
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.lineWidth = width + thing.bump * 2;
      c.strokeStyle = PLUM;
      c.stroke();
    }
  }

  // The dots show where she goes when you do nothing
  function drawPath() {
    const { gerda } = town;
    const dot = { x: gerda.x, y: gerda.y, angle: gerda.angle, isFree: 0 };
    for (let i = 1; i <= 60; i++) {
      dot.x += Math.cos(dot.angle) * 6;
      dot.y += Math.sin(dot.angle) * 6;
      bounce(dot, false);
      if (i % 4 || i < 8) continue;
      c.beginPath();
      c.arc(dot.x, dot.y, 3.6 - i * 0.025, 0, Math.PI * 2);
      c.fillStyle = `rgba(255, 255, 255, ${1 - i / 75})`;
      c.fill();
      c.lineWidth = 1.2;
      c.strokeStyle = `rgba(51, 32, 63, ${0.7 - i / 100})`;
      c.stroke();
    }
  }
  function drawAim(thing) {
    const { gerda } = town;
    const angle = awayFrom(thing);
    const isFull = thing.level >= RINGS.length - 1;
    c.save();
    c.beginPath();
    c.arc(thing.x, thing.y, isFull ? 40 : RINGS[thing.level + 1], 0, Math.PI * 2);
    c.setLineDash([10, 8]);
    c.lineWidth = 4;
    c.strokeStyle = isFull ? '#8a8494' : '#d3245f';
    c.stroke();
    c.beginPath();
    c.arc(thing.x, thing.y, 38, 0, Math.PI * 2);
    c.setLineDash([]);
    c.stroke();
    if (!isFull) {
      const length = Math.max(W, H) * 0.42;
      const [x, y] = [gerda.x + Math.cos(angle) * length, gerda.y + Math.sin(angle) * length];
      c.setLineDash([14, 9]);
      c.lineWidth = 5;
      line([[gerda.x + Math.cos(angle) * 34, gerda.y + Math.sin(angle) * 34], [x, y]], 5, '#d3245f');
      c.setLineDash([]);
      c.translate(x, y);
      c.rotate(angle);
      poly([[18, 0], [-6, -13], [-6, 13]], '#d3245f');
    }
    c.restore();
  }

  function drawBread({ x, y, life, isCroissant }) {
    const size = Math.min(1, life * 2, (BREAD.stays - life) * 5) * (1.15 + (isCalm ? 0 : Math.sin(clock * 5) * 0.07));
    c.save();
    c.translate(x, y);
    ball(0, 0, 32, '#fff3b066', 32, 0);
    c.scale(Math.max(0.01, size), Math.max(0.01, size));
    if (isCroissant) {
      shape('#f0b04a', () => { c.moveTo(-24, 10); c.quadraticCurveTo(-18, -17, 0, -17); c.quadraticCurveTo(18, -17, 24, 10); c.quadraticCurveTo(12, 0, 0, 0); c.quadraticCurveTo(-12, 0, -24, 10); });
      for (const side of [-1, 1]) for (const at of [5, 13]) line([[side * at, -15 + at * 0.4], [side * at * 0.8, -1 + at * 0.12]], 2);
    } else {
      shape('#c98540', () => { c.moveTo(-15, 13); c.lineTo(-15, -2); c.quadraticCurveTo(-24, -15, -8, -15); c.lineTo(8, -15); c.quadraticCurveTo(24, -15, 15, -2); c.lineTo(15, 13); c.closePath(); });
      shape('#f9dfa8', () => { c.moveTo(-10, 9); c.lineTo(-10, -3); c.quadraticCurveTo(-15, -10, -6, -10); c.lineTo(6, -10); c.quadraticCurveTo(15, -10, 10, -3); c.lineTo(10, 9); c.closePath(); }, 0);
    }
    c.restore();
  }

  function drawCaption({ text, at, life }) {
    const words = say(text).split(' ');
    c.font = '600 21px "Pixelify Sans", monospace';
    const lines = [''];
    for (const word of words) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (c.measureText(longer).width > 235) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    const width = Math.max(...lines.map((one) => c.measureText(one).width)) + 22;
    const height = lines.length * 23 + 13;
    const x = clamp(at.x, width / 2 + 6, W - width / 2 - 6);
    // Above it when that fits, and when Gerda or the address is not behind it
    const covers = (top) => [town.gerda, town.goal].filter((one) => one && one !== at && Math.abs(one.x - x) < width / 2 + 24 && one.y > top - 26 && one.y < top + height + 30).length;
    const isAbove = at.y - 52 - height > 4 && covers(at.y - 52 - height) <= covers(at.y + 46);
    const y = isAbove ? at.y - 52 - height : at.y + 46;
    c.save();
    c.globalAlpha = Math.min(1, life * 3);
    const tip = clamp(at.x, x - width / 2 + 14, x + width / 2 - 14);
    const [from, to] = isAbove ? [y + height - 1, y + height + 11] : [y + 1, y - 11];
    box(x - width / 2, y, width, height, '#fff3d6');
    poly([[tip - 8, from], [tip, to], [tip + 8, from]], '#fff3d6');
    box(tip - 8, isAbove ? from - 4 : from, 16, 4, '#fff3d6', 0);
    c.fillStyle = INK;
    c.textAlign = 'center';
    lines.forEach((one, i) => c.fillText(one, x, y + 24 + i * 23));
    c.restore();
  }

  // Grass, sandy streets, a canal and trees. Drawn once per town
  function drawGround() {
    ground.width = canvas.width;
    ground.height = canvas.height;
    c = ground.getContext('2d');
    c.scale(scale, scale);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.fillStyle = '#a8c978';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) ball(Math.random() * W, Math.random() * H, 30 + Math.random() * 50, i % 2 ? '#b4d384' : '#9dc070', 16 + Math.random() * 22, 0);
    const wide = W > H;
    const place = (along, across) => (wide ? [along * W, across * H] : [across * W, along * H]);
    const curve = (across, bend, width, color) => {
      c.beginPath();
      c.moveTo(...place(-0.05, across));
      c.bezierCurveTo(...place(0.3, across + bend), ...place(0.65, across - bend), ...place(1.05, across + bend / 2));
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    };
    const water = 0.3 + Math.random() * 0.4;
    curve(water, 0.2, 62, '#8a7a5c');
    curve(water, 0.2, 54, '#6bb7c9');
    c.setLineDash([18, 46]);
    curve(water, 0.2, 3, '#a5dbe4');
    c.setLineDash([]);
    // The streets go over the water, from everything to its neighbour
    const all = [...town.houses, ...town.things];
    const streets = [];
    for (const one of all) {
      const near = all.filter((other) => other !== one).sort((a, b) => far(a, one) - far(b, one)).slice(0, 2);
      for (const other of near) streets.push([[one.x, one.y + 26], [other.x, other.y + 26]]);
    }
    for (const street of streets) line(street, 32, '#c9a56c');
    for (const street of streets) line(street, 26, '#ecd39c');
    for (const one of all) ball(one.x, one.y + 26, 36, '#ecd39c', 17, 0);
    for (const [[x1, y1], [x2, y2]] of streets) {
      for (let i = 1; i < 6; i++) ball(x1 + ((x2 - x1) * i) / 6 + (Math.random() - 0.5) * 14, y1 + ((y2 - y1) * i) / 6 + (Math.random() - 0.5) * 12, 3.4, '#dcbd80', 2.2, 0);
    }
    const isStreet = (x, y) => streets.some(([[x1, y1], [x2, y2]]) => {
      const part = clamp(((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1), 0, 1);
      return Math.hypot(x - x1 - part * (x2 - x1), y - y1 - part * (y2 - y1)) < 30;
    });
    const trees = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H })).filter(({ x, y }) => !isStreet(x, y) && all.every((one) => Math.hypot(one.x - x, one.y - y) > 62)).sort((a, b) => a.y - b.y);
    trees.forEach(({ x, y }, i) => {
      if (i % 3 === 0) {
        for (let n = 0; n < 5; n++) ball(x + (n - 2) * 7, y + ((n * 7) % 11), 2.8, ['#ff8f70', '#fffaf0', '#ffd766'][n % 3], undefined, 0);
        return;
      }
      ball(x, y + 13, 15, '#33203f2e', 5, 0);
      line([[x, y + 12], [x, y]], 6, '#7a5233');
      ball(x, y - 8, 15, i % 2 ? '#5c9950' : '#6fab55', 17);
      ball(x - 4, y - 13, 5, '#8cc46b', 6, 0);
    });
    c = ctx;
  }

  function draw() {
    const { gerda, letters } = town;
    const dark = demo ? 0 : Math.min(1, letters / NIGHT);
    c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(ground, 0, 0);
    const shake = town.shake * 22;
    c.setTransform(scale, 0, 0, scale, Math.sin(clock * 70) * shake, Math.cos(clock * 55) * shake);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (const thing of town.things) drawRing(thing);
    for (const thing of town.things) drawSpot(thing);
    if (town.goal) {
      const wave = isCalm ? 0.5 : (clock * 0.8) % 1;
      c.beginPath();
      c.arc(town.goal.x, town.goal.y, REACH + wave * 16, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255, 243, 176, .35)';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = `rgba(255, 255, 255, ${1 - wave * 0.8})`;
      c.stroke();
    }
    const standing = [...town.houses, ...town.things.filter((thing) => thing.kind !== 'moon')].sort((a, b) => a.y - b.y);
    for (const one of standing) if (one.kind) drawThing(one); else if (one !== town.goal) drawHouse(one, dark);

    // Orange in the afternoon, blue at night
    if (dark > 0) {
      const evening = Math.sin(dark * Math.PI);
      const night = Math.max(0, dark - 0.35) / 0.65;
      const mix = (channel) => 255 - Math.round(evening * [0, 34, 66][channel] + night * [128, 104, 14][channel]);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
      c.fillRect(-20, -20, W + 40, H + 40);
      c.globalCompositeOperation = 'source-over';
      // The pink stays pink at night, because that is what the text says
      c.globalAlpha = Math.min(1, dark * 1.5) * 0.85;
      for (const thing of town.things) if (thing.level < RINGS.length - 1) drawSpot(thing, true);
      c.globalAlpha = 1;
      if (dark > 0.45) for (const house of town.houses) ball(house.x - 11, house.y, 26, 'rgba(255, 223, 112, .16)', 26, 0);
    }
    if (town.goal) drawHouse(town.goal, dark);
    for (const thing of town.things) if (thing.kind === 'moon') drawThing(thing);
    if (town.bread) drawBread(town.bread);

    if (!town.isWaiting) drawPath();
    const pointed = demo ? demo.aim : aim;
    if (pointed) drawAim(pointed);
    else if (town.isWaiting && !demo) {
      // Before the first tap: a finger says that these can be tapped
      const thing = robotChoice(9) || town.things[0];
      drawAim(thing);
    }
    const isAngry = gerda.puff > 0;
    const flap = isCalm ? 0.4 : Math.sin(clock * (isAngry ? 30 : 15));
    ball(gerda.x, gerda.y + 44, 19, '#33203f40', 6, 0);
    c.save();
    c.translate(gerda.x, gerda.y);
    c.scale(gerda.side, 1);
    c.rotate(gerda.tilt);
    drawGerda({ flap, puff: gerda.puff, hasLetter: true });
    c.restore();

    for (const bit of town.bits) {
      c.save();
      c.globalAlpha = Math.min(1, bit.life * 2);
      c.translate(bit.x, bit.y);
      c.rotate(bit.spin + clock * 3);
      ball(0, 0, 6.5, bit.color, 3, 1.2);
      c.restore();
    }
    if (town.hail > 0) {
      c.fillStyle = '#f4fbff';
      for (let i = 0; i < 70; i++) {
        const x = (i * 137.5 + clock * 90) % (W + 20);
        const y = (i * 71.3 + clock * (420 + (i % 5) * 50)) % (H + 20);
        c.fillRect(x - 10, y - 10, 4.5, 4.5);
      }
    }
    for (const one of town.captions) drawCaption(one);
    for (const { text, x, y, color, life } of town.pops) {
      c.globalAlpha = Math.min(1, life * 2.5);
      c.font = text.startsWith('+') ? 'bold 38px Georgia, serif' : '600 24px "Pixelify Sans", monospace';
      c.textAlign = 'center';
      c.lineWidth = 6;
      c.strokeStyle = INK;
      const [atX, atY] = [clamp(x, 44, W - 44), Math.max(30, y - (1 - life) * 34)];
      c.strokeText(text, atX, atY);
      c.fillStyle = color;
      c.fillText(text, atX, atY);
      c.globalAlpha = 1;
    }
  }

  function drawPortrait() {
    c = portrait;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 180, 150);
    c.translate(91, 90);
    c.scale(1.72, 1.72);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // On the ledge, with her wing down
    box(-44, 21, 90, 8, '#c8553d');
    line([[-4, 14], [-4, 21]], 3, '#e8604c');
    line([[4, 14], [4, 21]], 3, '#e8604c');
    drawGerda({ flap: town.gerda.puff && !isCalm ? Math.sin(clock * 24) * 0.5 : -0.14, puff: town.gerda.puff, hasLetter: false });
    c = ctx;
  }

  let shown = '';
  function showHud() {
    const now = `${town.stamps} ${Math.round(town.day * 10)}`;
    if (now === shown) return;
    shown = now;
    $('stamps').textContent = town.stamps;
    $('day').style.transform = `scaleX(${clamp(town.day / DAY.most, 0, 1)})`;
    $('day').parentElement.classList.toggle('late', town.day < 8);
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (screen === 'play' || screen === 'title') {
      clock += dt;
      if (demo) robot(dt);
      step(dt);
      draw();
      if (screen === 'play') {
        drawPortrait();
        showHud();
      }
    }
    requestAnimationFrame(frame);
  }

  showSound();
  go('title');
  new ResizeObserver(() => { fit(); draw(); }).observe($('town'));
  requestAnimationFrame(frame);

  // Only for the tests, never online
  if (location.hostname === 'localhost') {
    window.wrokduifTest = {
      get town() { return town; },
      get size() { return { W, H }; },
      get aim() { return aim; },
      saved, step, robotChoice, offend, deliver, finish, draw,
      // Gerda on another canvas, for the pictures on the site
      drawOn(other, look) {
        c = other;
        drawGerda(look);
        c = ctx;
      },
    };
  }
})();
