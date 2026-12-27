// The texts on the wanted poster (js/gezocht.js). They follow from the avatar: its parts, colours, skin, name and moves.
//
//   GezochtTeksten.write(avatar)   // {alias, condition, crime, warning}, each [Dutch, English]
//
// How it works: look() finds out what is special about the avatar. Every rule in CRIMES and WARNINGS says when it fits,
// how heavy it counts, and what it can say. A rule that is more special is heavier, so it wins more often. Which one it
// becomes follows from the avatar itself, so the same avatar always gets the same poster.
// Add a text: put a line [Dutch, English] in a rule, or add a rule {when, weight, texts}. texts can be a function too.

(function () {
  // ---------- what do we see? ----------
  const COLORS = {
    zwart: ['zwarte', 'black'], grijs: ['grijze', 'grey'], wit: ['witte', 'white'], rood: ['rode', 'red'],
    oranje: ['oranje', 'orange'], geel: ['gele', 'yellow'], groen: ['groene', 'green'], blauw: ['blauwe', 'blue'],
    paars: ['paarse', 'purple'], roze: ['roze', 'pink'], bruin: ['bruine', 'brown'],
  };

  // The name of any colour
  function colorName(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min;
    const light = (max + min) / 2;
    if (max < 0.25) return 'zwart';
    if (range < 0.12) return light > 0.8 ? 'wit' : 'grijs';
    const hue = (max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4) * 60;
    if (hue < 50 && hue > 8 && (max < 0.55 || range / max < 0.45)) return light > 0.75 ? 'wit' : 'bruin';
    if (hue < 14 || hue >= 345) return 'rood';
    if (hue < 42) return 'oranje';
    if (hue < 68) return 'geel';
    if (hue < 175) return 'groen';
    if (hue < 250) return 'blauw';
    if (hue < 292) return 'paars';
    return 'roze';
  }

  const PARTS = ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
  const SKINS = { '#f5e663': 'geel', '#9be07a': 'groen', '#b9c6ff': 'blauw' };

  function look(avatar) {
    const items = Object.fromEntries(PARTS.map((part) => [part, avatar.parts[part].item]));
    // The colour of a part, only for parts that can have one
    const colors = {};
    for (const part of PARTS) {
      const color = avatar.parts[part].color || Avatar.find(part, items[part]).color;
      if (color) colors[part] = colorName(color);
    }
    const painted = Object.values(colors);
    const count = (item) => PARTS.filter((part) => items[part] === item).length;
    const kinds = new Set(PARTS.map((part) => items[part]));
    const same = (a, b) => items[a] === items[b] && colors[a] === colors[b];
    return {
      ...items, colors, count, kinds: kinds.size,
      name: avatar.name, word: avatar.name.toLowerCase(),
      full: kinds.size === 1 ? items.head : null, // a whole set
      isPlain: kinds.size === 1 && items.head === 'Template' && painted.every((color) => color === 'zwart'),
      paint: new Set(painted).size, // the number of different colours
      one: painted.length >= 4 && new Set(painted).size === 1 ? painted[0] : null, // everything in one colour
      has: (color) => painted.includes(color),
      skin: SKINS[avatar.skin] || (['groen', 'blauw', 'paars', 'roze', 'geel'].includes(colorName(avatar.skin)) ? colorName(avatar.skin) : null),
      isSkinVisible: PARTS.some((part) => Avatar.find(part, items[part]).skin),
      arms: same('rightArm', 'leftArm'), legs: same('rightLeg', 'leftLeg'),
      wings: ['rightArm', 'leftArm'].filter((part) => items[part] === 'Kip').length,
      claws: ['rightLeg', 'leftLeg'].filter((part) => items[part] === 'Kip').length,
      bones: PARTS.slice(1).filter((part) => items[part] === 'Sans').length,
      muscles: ['rightArm', 'leftArm'].filter((part) => items[part] === 'Toaf').length,
      moves: avatar.moves,
    };
  }

  // ---------- parts that belong to somebody else ----------
  const OWNER = { Template: ['een paspop', 'a dummy'], Sans: ['Sans', 'Sans'], Kip: ['de kip', 'the chicken'], 'Super Gerit': ['Super Gerit', 'Super Gerit'], 'Boer Harm': ['boer Harm', 'farmer Harm'], Crimineel: ['een echte crimineel', 'a real criminal'], Toaf: ['Toaf', 'Toaf'] };
  // [Dutch, Dutch for "it", English]
  const LOOT = {
    torso: ['de romp', 'hem', 'the body'], rightArm: ['de rechterarm', 'hem', 'the right arm'], leftArm: ['de linkerarm', 'hem', 'the left arm'],
    rightLeg: ['het rechterbeen', 'het', 'the right leg'], leftLeg: ['het linkerbeen', 'het', 'the left leg'],
  };
  const capital = (text) => text[0].toUpperCase() + text.slice(1);

  function stolen(f) {
    const texts = [];
    for (const part in LOOT) {
      const owner = OWNER[f[part]];
      if (!owner || f[part] === f.head || f[part] === 'Template') continue;
      const [nl, it, en] = LOOT[part];
      texts.push(
        [`Stal ${nl} van ${owner[0]}. Op klaarlichte dag`, `Stole ${en} of ${owner[1]}. In broad daylight`],
        [`Leende ${nl} van ${owner[0]}. In 2019`, `Borrowed ${en} of ${owner[1]}. In 2019`],
        [`Loopt rond met ${nl} van ${owner[0]}`, `Walks around with ${en} of ${owner[1]}`],
        [`Won ${nl} van ${owner[0]} met kaarten`, `Won ${en} of ${owner[1]} in a card game`],
        [`Ruilde een broodje voor ${nl} van ${owner[0]}`, `Traded a sandwich for ${en} of ${owner[1]}`],
        [`${capital(owner[0])} wil ${nl} terug. Nu`, `${capital(owner[1])} wants ${en} back. Now`],
        [`Vond ${nl} van ${owner[0]} en hield ${it}`, `Found ${en} of ${owner[1]} and kept it`],
      );
    }
    return texts;
  }

  // ---------- the crimes ----------
  const CRIMES = [
    // Whole sets
    { when: (f) => f.isPlain, weight: 30, texts: [
      ['Ging de deur uit als standaardinstelling', 'Left the house as the default setting'],
      ['Liep weg uit de etalage. In een net pak', 'Walked out of the shop window. In a neat suit'],
      ['Klikte op "Volgende" zonder iets te kiezen', 'Clicked "Next" without choosing anything'],
      ['Is een paspop. Doet alsof er niks aan de hand is', 'Is a dummy. Acts as if nothing is wrong'],
      ['Gebruikte Lorem ipsum als persoonlijkheid', 'Used Lorem ipsum as a personality'] ] },
    { when: (f) => f.full === 'Template' && !f.isPlain, weight: 12, texts: [
      ['Verfde een paspop en noemde het mode', 'Painted a dummy and called it fashion'],
      ['Paste alles in de winkel. Kocht niks', 'Tried on everything in the shop. Bought nothing'],
      ['Nam het pashokje mee naar huis', 'Took the fitting room home'] ] },
    { when: (f) => f.full === 'Sans', weight: 40, texts: [
      ['Zat op een bankje. Te lang. Veel te lang', 'Sat on a bench. Too long. Way too long'],
      ['Maakte een grap over botten. Niemand lachte', 'Made a joke about bones. Nobody laughed'],
      ['Heeft een alibi zonder vlees op de botten', 'Has an alibi without any meat on its bones'],
      ['Verkocht hotdogs zonder vergunning', 'Sold hot dogs without a permit'],
      ['Sliep op het werk. Had ook geen werk', 'Slept at work. Did not have a job either'],
      ['Knipperde nog nooit. Nog nooit', 'Never blinked. Not once'] ] },
    { when: (f) => f.full === 'Kip', weight: 40, texts: [
      ['Ontsnapt uit de schuur. Kakelt verdacht', 'Escaped from the barn. Clucks suspiciously'],
      ['Stak over. Weigert te zeggen waarom', 'Crossed the road. Refuses to say why'],
      ['Legde een ei op het toetsenbord. Het compileerde', 'Laid an egg on the keyboard. It compiled'],
      ['Was er eerder dan het ei. Kan het niet bewijzen', 'Was here before the egg. Cannot prove it'],
      ['Maakte om vijf uur \'s ochtends iedereen wakker', 'Woke everybody up at five in the morning'],
      ['Staat op alle 1-aprilgrappen van deze site', 'Is behind every April Fools\' joke on this site'] ] },
    { when: (f) => f.full === 'Super Gerit', weight: 40, texts: [
      ['Was super zonder vergunning', 'Was super without a permit'],
      ['Haalde de handen niet uit de zakken. Ook niet bij de arrestatie', 'Would not take the hands out of the pockets. Not even when arrested'],
      ['Redde een kat uit een boom. Zonder handen', 'Saved a cat from a tree. Without hands'],
      ['Redde de wereld, maar vergat de afwas', 'Saved the world, but forgot the dishes'],
      ['Kwam door het raam. De deur was open', 'Came in through the window. The door was open'],
      ['Droeg een tuinbroek op een bruiloft', 'Wore dungarees to a wedding'] ] },
    { when: (f) => f.full === 'Boer Harm', weight: 40, texts: [
      ['Reed met de trekker door de drive-in', 'Took the tractor through the drive-in'],
      ['Deed zich jarenlang voor als Super Gerit', 'Pretended to be Super Gerit for years'],
      ['Verkocht dezelfde kip drie keer', 'Sold the same chicken three times'],
      ['Liet een spoor van modder achter. Daarom weten we het', 'Left a trail of mud. That is how we know'] ] },
    { when: (f) => f.full === 'Toaf', weight: 40, texts: [
      ['Tilde een auto op. Er zat nog iemand in', 'Lifted a car. Somebody was still in it'],
      ['Sloeg nooit de beendag over. Behalve gisteren', 'Never skipped leg day. Except yesterday'],
      ['Groeide \'s nachts in andermans tuin', 'Grew in somebody else\'s garden overnight'],
      ['Deed zich voor als champignon. In de supermarkt', 'Pretended to be a mushroom. In the supermarket'] ] },

    // Special combinations
    { when: (f) => f.kinds >= 5, weight: 26, texts: [
      ['Is met spoed in elkaar gezet. Er lagen onderdelen over', 'Was built in a hurry. There were parts left over'],
      ['Bestaat uit vijf personen. Betaalt voor één', 'Is made of five people. Pays for one'],
      ['Heeft de handleiding niet gelezen, en dat zie je', 'Did not read the manual, and it shows'],
      ['Klikte 40 keer op "Willekeurig" en was tevreden', 'Clicked "Random" 40 times and was happy with it'],
      ['Is een merge conflict dat kan lopen', 'Is a merge conflict that can walk'],
      ['Werd gebouwd op vrijdagmiddag', 'Was built on a Friday afternoon'] ] },
    { when: (f) => f.head === 'Kip' && f.count('Kip') === 1, weight: 26, texts: [
      ['Kip in vermomming. Bijna niemand zag het', 'Chicken in disguise. Hardly anybody noticed'],
      ['Zette een kippenkop op en liep de schuur uit', 'Put on a chicken head and walked out of the barn'],
      ['Zegt een mens te zijn. Tokt tijdens het verhoor', 'Claims to be human. Clucked during questioning'] ] },
    { when: (f) => f.head !== 'Kip' && f.count('Kip') >= 3, weight: 26, texts: [
      ['Is voor meer dan de helft kip. Ontkent alles', 'Is more than half chicken. Denies everything'],
      ['Eet nooit kip. Zegt niet waarom', 'Never eats chicken. Will not say why'],
      ['Werd halverwege een kip en ging gewoon door', 'Turned into a chicken halfway, and just kept going'] ] },
    { when: (f) => f.wings === 2 && f.head !== 'Kip', weight: 20, texts: [
      ['Sprong van het dak. De vleugels zijn voor de sier', 'Jumped off the roof. The wings are just for show'],
      ['Vloog door rood. Letterlijk', 'Flew through a red light. Literally'],
      ['Bestelde kipvleugels en trok ze aan', 'Ordered chicken wings and put them on'] ] },
    { when: (f) => f.wings === 1, weight: 16, texts: [
      ['Vliegt al jaren rondjes. Heeft één vleugel', 'Has flown in circles for years. Has one wing'],
      ['Gaf iemand een hand. Het was een vleugel', 'Shook hands with somebody. It was a wing'] ] },
    { when: (f) => f.claws === 2 && f.head !== 'Kip', weight: 18, texts: [
      ['Liep over nat cement. De sporen zijn duidelijk', 'Walked over wet cement. The prints are clear'],
      ['Krabde de hele parketvloer open', 'Scratched up the whole wooden floor'],
      ['Won de marathon op kippenpoten', 'Won the marathon on chicken legs'] ] },
    { when: (f) => f.claws === 1, weight: 14, texts: [
      ['Kocht één schoen en vroeg de helft terug', 'Bought one shoe and asked for half the money back'],
      ['Hinkelt weg van elke plaats delict', 'Hops away from every crime scene'] ] },
    { when: (f) => f.head === 'Sans' && f.bones === 0, weight: 24, texts: [
      ['Skelet in een geleend lichaam. Brengt het niet terug', 'Skeleton in a borrowed body. Will not return it'],
      ['Kwam eindelijk uit de kast', 'Finally came out of the closet'],
      ['Heeft een lichaam gekocht. Het bonnetje is weg', 'Bought a body. Lost the receipt'] ] },
    { when: (f) => f.head !== 'Sans' && f.bones >= 1, weight: 14, texts: [
      ['Gooide een bot weg. De hond bracht het terug', 'Threw away a bone. The dog brought it back'],
      ['Heeft een lijk in de kast. En er een deel van aan', 'Has a skeleton in the closet. Is wearing part of it'],
      ['Speelde xylofoon op eigen ribben', 'Played the xylophone on their own ribs'] ] },
    { when: (f) => f.head === 'Gehaktbal', weight: 22, texts: [
      ['Rolde van tafel en rolde door', 'Rolled off the table and kept rolling'],
      ['Ontsnapt uit de jus', 'Escaped from the gravy'],
      ['Weigerde het recept van oma te delen', 'Refused to share grandma\'s recipe'],
      ['Verstopte zich drie dagen in de spaghetti', 'Hid in the spaghetti for three days'],
      ['Was woensdag nergens te vinden. Gehaktdag', 'Was nowhere to be found on Wednesday. Meatball day'] ] },
    { when: (f) => f.head === 'Gehaktbal' && f.count('Kip') >= 1, weight: 26, texts: [
      ['Half gehakt, half kip. De slager is in paniek', 'Half meatball, half chicken. The butcher is panicking'],
      ['Staat twee keer op dezelfde menukaart', 'Is on the same menu twice'] ] },
    { when: (f) => f.head === 'Doos', weight: 22, texts: [
      ['Zat al weken bij de buren. Niemand belde aan', 'Was at the neighbours\' for weeks. Nobody rang'],
      ['Sloop een basis binnen in een doos. Het werkte', 'Sneaked into a base in a box. It worked'],
      ['Werd bezorgd tussen 8:00 en 22:00', 'Was delivered between 8 am and 10 pm'],
      ['Weigert uit de doos te komen. Denkt er wel buiten', 'Refuses to come out of the box. Thinks outside it'],
      ['Hoort bij het oud papier. Weigert', 'Belongs in the paper recycling. Refuses'] ] },
    { when: (f) => f.head === 'Doos' && f.kinds >= 4, weight: 24, texts: [
      ['Zelfbouwpakket. Verkeerd in elkaar gezet', 'Flat-pack furniture. Put together wrong'],
      ['Verpakking klopt. Inhoud niet', 'The packaging is right. The contents are not'] ] },
    { when: (f) => f.head === 'Toaf' && f.count('Toaf') < 6, weight: 16, texts: [
      ['Schoot uit de grond na één regenbui', 'Shot up after a single rain shower'],
      ['Werd gegeten door een loodgieter. Die werd groter', 'Got eaten by a plumber. Who then got bigger'],
      ['Woont onder een hoed. Betaalt geen huur', 'Lives under a hat. Pays no rent'] ] },
    { when: (f) => f.muscles === 2 && f.head !== 'Toaf', weight: 18, texts: [
      ['Kreeg een potje open. En het aanrecht', 'Opened a jar. And the kitchen counter'],
      ['Gaf een high five. Er is iemand zoek', 'Gave a high five. Somebody is missing'],
      ['Leende gewichten. Bracht de sportschool niet terug', 'Borrowed weights. Never returned the gym'] ] },
    { when: (f) => f.muscles === 1, weight: 16, texts: [
      ['Trainde één arm. De andere had geen zin', 'Trained one arm. The other did not feel like it'],
      ['Wint elk potje armpje drukken. Met één van de twee', 'Wins every arm wrestling match. With one of the arms'] ] },
    { when: (f) => f.head === 'Super Gerit' && f.count('Super Gerit') < 6, weight: 16, texts: [
      ['Is alleen nog van boven super', 'Is only super from the neck up'],
      ['Verloor de tuinbroek bij het gokken', 'Lost the dungarees while gambling'] ] },
    { when: (f) => !f.arms && !f.legs, weight: 8, texts: [
      ['Kleedde zich aan in het donker', 'Got dressed in the dark'],
      ['Heeft van alles één. Behalve sokken', 'Has one of everything. Except socks'],
      ['Is links iemand anders dan rechts', 'Is a different person on the left than on the right'] ] },
    { when: (f) => stolen(f).length > 0, weight: 24, texts: stolen },

    // Colours
    { when: (f) => f.one && f.one !== 'zwart' && f.one !== 'wit', weight: 24, texts: (f) => {
      const [nl, en] = [f.one, COLORS[f.one][1]];
      return [
        [`Viel in een pot verf. Koos zelf ${nl}`, `Fell into a bucket of paint. Picked ${en}`],
        [`Verfde alles ${nl}. Ook de hond van de buren`, `Painted everything ${en}. The neighbours' dog too`],
        [`Droeg ${nl} op ${nl}. In het openbaar`, `Wore ${en} on ${en}. In public`],
        [`Verstopte zich voor een muur in het ${nl}`, `Hid in front of a wall that was ${en} too`],
      ];
    } },
    { when: (f) => f.one === 'wit' && f.full !== 'Kip', weight: 20, texts: [
      ['Waste alles op 90 graden', 'Washed everything at 90 degrees'],
      ['At spaghetti in het wit. Zonder servet', 'Ate spaghetti in white. Without a napkin'] ] },
    { when: (f) => f.paint >= 4, weight: 20, texts: [
      ['Deed de bonte was bij de witte', 'Washed the colours with the whites'],
      ['Droeg de hele kleurenkiezer tegelijk', 'Wore the entire colour picker at once'],
      ['Werd aangezien voor een pakje stiften', 'Was mistaken for a box of markers'],
      ['Verblindde drie getuigen', 'Blinded three witnesses'] ] },
    { when: (f) => f.has('oranje'), weight: 7, texts: [
      ['Vierde Koningsdag. In november', 'Celebrated King\'s Day. In November'],
      ['Werd aangezien voor een pylon. Al het verkeer stond stil', 'Was mistaken for a traffic cone. All traffic stopped'] ] },
    { when: (f) => f.has('rood'), weight: 7, texts: [
      ['Negeerde een rood kruisje in de CI', 'Ignored a red cross in the CI'],
      ['Zei "ik word de piratenkoning" in de trein', 'Said "I will be king of the pirates" on the train'] ] },
    { when: (f) => f.has('groen'), weight: 7, texts: [
      ['Verdwaalde op een rechte weg. Met drie zwaarden', 'Got lost on a straight road. With three swords'],
      ['Zette alle tests op groen. Door ze te verwijderen', 'Turned all tests green. By deleting them'] ] },
    { when: (f) => f.has('blauw'), weight: 7, texts: [
      ['Veroorzaakte een blauw scherm. Persoonlijk', 'Caused a blue screen. Personally'],
      ['Klikte op elke blauwe link', 'Clicked every blue link'] ] },
    { when: (f) => f.has('geel'), weight: 7, texts: [
      ['Negeerde 4.812 gele waarschuwingen', 'Ignored 4,812 yellow warnings'],
      ['At de laatste banaan van kantoor', 'Ate the last banana in the office'] ] },
    { when: (f) => f.has('paars'), weight: 7, texts: [
      ['Zit al veertien uur op Twitch', 'Has been on Twitch for fourteen hours'],
      ['Mengde rood en blauw zonder toestemming', 'Mixed red and blue without permission'] ] },
    { when: (f) => f.has('roze'), weight: 7, texts: [
      ['Waste een rode sok mee. Vindt het wel mooi', 'Washed a red sock with it. Quite likes the result'],
      ['Stal alle roze koeken van de afdeling', 'Stole all the pink cakes of the department'] ] },
    { when: (f) => f.has('bruin'), weight: 7, texts: [
      ['Dronk de koffie van een ander. De hele kan', 'Drank somebody else\'s coffee. The whole pot'],
      ['Groef een tunnel. Kwam uit in de vergaderzaal', 'Dug a tunnel. Ended up in the meeting room'] ] },

    // Skin
    { when: (f) => f.skin === 'groen' && f.isSkinVisible, weight: 16, texts: [
      ['Landde op een parkeerplaats voor vergunninghouders', 'Landed in a permit holders\' parking space'],
      ['Zegt van de aarde te komen. Weet niet welke', 'Claims to be from Earth. Does not know which one'],
      ['At de kantine-salade. Alles ervan', 'Ate the salad of the canteen. All of it'] ] },
    { when: (f) => f.skin === 'geel' && f.isSkinVisible, weight: 16, texts: [
      ['Ontsnapt uit een tekenfilm. Of uit een blokkendoos', 'Escaped from a cartoon. Or from a box of bricks'],
      ['Was acht seizoenen lang verdacht', 'Has been a suspect for eight seasons'] ] },
    { when: (f) => f.skin === 'blauw' && f.isSkinVisible, weight: 16, texts: [
      ['Hield te lang de adem in', 'Held their breath for too long'],
      ['Werkte in de serverruimte. Zonder trui', 'Worked in the server room. Without a jumper'] ] },
    { when: (f) => (f.skin === 'paars' || f.skin === 'roze') && f.isSkinVisible, weight: 16, texts: [
      ['At een vrucht waar "niet eten" op stond', 'Ate a fruit that said "do not eat"'],
      ['Koos een huidskleur die nog niet bestond', 'Picked a skin colour that did not exist yet'] ] },

    // Names
    { when: (f) => !f.name, weight: 12, texts: [
      ['Vulde het formulier niet helemaal in', 'Did not fill in the whole form'],
      ['Gaf als naam "undefined" op', 'Gave "undefined" as a name'],
      ['Vergat de eigen naam. Of doet alsof', 'Forgot their own name. Or pretends to'] ] },
    { when: (f) => /luffy|loffy|strohoed|straw ?hat|nika/.test(f.word), weight: 90, texts: [
      ['At het hele schip leeg. Twee keer', 'Ate all the food on the ship. Twice'],
      ['Verklaarde de oorlog aan een vlag', 'Declared war on a flag'],
      ['Sloeg een edelman. Zou het zo weer doen', 'Punched a noble. Would do it again'],
      ['Nodigde de politie uit op het feest', 'Invited the police to the party'] ] },
    { when: (f) => /zoro/.test(f.word), weight: 90, texts: [
      ['Liep de trap af en kwam boven uit', 'Walked down the stairs and ended up upstairs'],
      ['Verdwaalde in een lift', 'Got lost in a lift'] ] },
    { when: (f) => /\bnami\b/.test(f.word), weight: 90, texts: [['Rekende rente over een kopje thee', 'Charged interest on a cup of tea'], ['Stal deze beloning. Vooraf', 'Stole this reward. In advance']] },
    { when: (f) => /sanji/.test(f.word), weight: 90, texts: [['Weigerde ananas op pizza. Met een trap', 'Refused pineapple on pizza. With a kick'], ['Zette de keuken in brand. Met opzet', 'Set the kitchen on fire. On purpose']] },
    { when: (f) => /usopp|lysop/.test(f.word), weight: 90, texts: [['Heeft achtduizend volgelingen. Naar eigen zeggen', 'Has eight thousand followers. Allegedly'], ['Loog op het politieformulier. In elk vakje', 'Lied on the police form. In every box']] },
    { when: (f) => /chopper/.test(f.word), weight: 90, texts: [['Werd boos om een compliment. Danste daarna', 'Got angry about a compliment. Then danced'], ['Staat per ongeluk in het dossier als huisdier', 'Was filed as a pet by accident']] },
    { when: (f) => /miele|emiel|^miel$/.test(f.word), weight: 90, texts: [
      ['Bouwde deze hele website. Bekent alles', 'Built this whole website. Confesses to everything'],
      ['Maakte een commit met de tekst "yes"', 'Made a commit with the message "yes"'],
      ['Liet een kip los op het internet', 'Released a chicken onto the internet'] ] },
    { when: (f) => /test|asdf|qwer|foo|bar\b/.test(f.word), weight: 80, texts: [
      ['Testte in productie', 'Tested in production'],
      ['Sloeg met de vuist op het toetsenbord. Dat werd de naam', 'Punched the keyboard. That became the name'] ] },
    { when: (f) => /admin|root|sudo/.test(f.word), weight: 80, texts: [
      ['Gaf zichzelf alle rechten. En nam er een paar', 'Granted themselves every permission. And took some more'],
      ['Gebruikte "admin" ook als wachtwoord', 'Used "admin" as the password too'] ] },
    { when: (f) => /steve|creeper|herobrine|minecraft/.test(f.word), weight: 80, texts: [
      ['Groef recht naar beneden', 'Dug straight down'],
      ['Sloeg een boom om met de blote hand', 'Knocked down a tree with bare hands'] ] },
    { when: (f) => /goku|naruto|sasuke|ichigo|vegeta/.test(f.word), weight: 80, texts: [
      ['Schreeuwde drie afleveringen lang', 'Screamed for three episodes'],
      ['Legde de aanval eerst rustig uit', 'Calmly explained the attack first'] ] },
    { when: (f) => /gerit/.test(f.word) && f.head !== 'Super Gerit', weight: 60, texts: [['Doet zich voor als Gerit. Is niet super', 'Pretends to be Gerit. Is not super']] },
    { when: (f) => /kip|chicken|tok/.test(f.word) && f.head !== 'Kip', weight: 60, texts: [['Heet kip, maar heeft geen ei gelegd', 'Is called chicken, but never laid an egg']] },
    { when: (f) => /sans/.test(f.word) && f.head !== 'Sans', weight: 60, texts: [['Zegt Sans te zijn. Heeft te veel huid', 'Claims to be Sans. Has too much skin']] },
    { when: (f) => f.word.length > 2 && f.word === [...f.word].reverse().join(''), weight: 40, texts: [['Vlucht achteruit en heet dan nog steeds zo', 'Escapes backwards and still has the same name']] },
    { when: (f) => f.name.length > 3 && f.name === f.name.toUpperCase() && f.name !== f.word, weight: 24, texts: [['Schreeuwde de naam in het formulier', 'Shouted the name into the form'], ['Liet caps lock aan staan. Al sinds 2009', 'Left caps lock on. Since 2009']] },
    { when: (f) => /\d/.test(f.name), weight: 20, texts: [['De naam was al bezet, dus er moest een getal achter', 'The name was taken, so it needed a number'], ['Is niet de eerste met deze naam', 'Is not the first one with this name']] },
    { when: (f) => f.name.length === 1, weight: 40, texts: [['Noemde een variabele naar zichzelf', 'Named a variable after themselves'], ['Was te lui voor een tweede letter', 'Was too lazy for a second letter']] },
    { when: (f) => f.name.length >= 17, weight: 20, texts: [['Heeft een naam die niet op de poster past. Bijna', 'Has a name that does not fit the poster. Almost']] },

    // Moves
    ...moveRules({
      walk: {
        ninja: [['Rende met de armen naar achteren door de gang', 'Ran through the hallway with arms stretched back'], ['Was te snel voor de flitspaal', 'Was too fast for the speed camera']],
        stoer: [['Liep in slow motion weg van een explosie. In de magnetron', 'Walked away from an explosion in slow motion. It was the microwave']],
        huppel: [['Huppelde door een heel serieuze vergadering', 'Skipped through a very serious meeting'], ['Huppelde een beveiligde zone in', 'Skipped into a restricted area']],
        zombie: [['Verscheen voor de eerste koffie op het werk', 'Showed up at work before the first coffee'], ['Zei "hersenen" tijdens een sollicitatie', 'Said "brains" during a job interview']],
        moonwalk: [['Vluchtte achteruit. De politie liep voorop', 'Fled backwards. The police were in front'], ['Gleed ongemerkt een museum in. En uit', 'Slid into a museum unnoticed. And out']],
        rubber: [['Kaatste door drie ramen', 'Bounced through three windows']],
      },
      jump: {
        salto: [['Maakte een salto in de wachtrij', 'Did a somersault in the queue']],
        ster: [['Deed een sterrensprong in de porseleinwinkel', 'Did a star jump in the china shop']],
        held: [['Sprong van een stoel en riep "ik kan vliegen"', 'Jumped off a chair and shouted "I can fly"']],
        fladder: [['Fladderde over het hek van de dierentuin', 'Flapped over the fence of the zoo']],
        bommetje: [['Maakte een bommetje in het kinderbad', 'Did a cannonball in the paddling pool']],
      },
      idle: {
        ongeduldig: [['Drukte twintig keer op de knop van het stoplicht', 'Pressed the crossing button twenty times']],
        dansen: [['Danste tijdens de stand-up', 'Danced during the stand-up meeting']],
        telefoon: [['Liep al kijkend op de telefoon een vijver in', 'Walked into a pond while looking at a phone']],
        dutje: [['Viel in slaap tijdens het verhoor', 'Fell asleep during questioning']],
        rondkijken: [['Keek zo verdacht dat het vanzelf een misdaad werd', 'Looked so suspicious that it became a crime']],
        zweven: [['Betaalde geen wegenbelasting. Raakt de weg niet', 'Paid no road tax. Does not touch the road']],
      },
      win: {
        dab: [['Deed een dab. In dit jaar nog', 'Dabbed. This year']],
        floss: [['Floste. Niet de tanden', 'Flossed. Not the teeth']],
        gitaar: [['Speelde luchtgitaar. Te hard, zeggen de buren', 'Played air guitar. Too loud, say the neighbours']],
        radslag: [['Deed een radslag door de supermarkt. Gangpad 4', 'Cartwheeled through the supermarket. Aisle 4']],
      },
    }, 6),

    // For everybody
    { when: () => true, weight: 9, texts: [
      ['Pushte op vrijdagmiddag naar main', 'Pushed to main on a Friday afternoon'],
      ['Zei "bij mij werkt het" en liep weg', 'Said "works on my machine" and walked away'],
      ['Accepteerde alle cookies, en at ze op', 'Accepted all cookies, and ate them'],
      ['Liep een arcade in zonder muntjes', 'Walked into an arcade without any coins'],
      ['Klikte op de knop "Niet klikken"', 'Clicked the button "Do not click"'],
      ['Sloot vim af. Niemand weet hoe', 'Closed vim. Nobody knows how'],
      ['Keek nog één aflevering. Het werden er twaalf', 'Watched one more episode. It became twelve'],
      ['Sloeg de tutorial over, en vroeg toen hoe het moest', 'Skipped the tutorial, then asked how it works'],
      ['Vergat een puntkomma. De hele stad viel uit', 'Forgot a semicolon. The whole city went dark'],
      ['Klikte op "allen beantwoorden". Om bedankt te zeggen', 'Clicked "reply all". To say thanks'],
      ['Plande de vergadering die een mail had kunnen zijn', 'Planned the meeting that could have been an email'],
      ['Maakte Sans wakker. Met een vraag over knieën', 'Woke Sans up. With a question about knees'],
    ] },
  ];

  // Rules for the moves somebody chose: {walk: {ninja: [texts]}}
  function moveRules(kinds, weight) {
    return Object.entries(kinds).flatMap(([kind, moves]) => Object.entries(moves).map(([id, texts]) => ({ when: (f) => f.moves[kind] === id, weight, texts })));
  }

  // ---------- the warning at the bottom: "Beware: ..." ----------
  const WARNINGS = [
    ...moveRules({
      attack: {
        trap: [['schopt', 'kicks'], ['schopt eerst, vraagt later', 'kicks first, asks later']],
        rubber: [['kan je ook van hier raken', 'can reach you from here'], ['tien meter afstand is niet genoeg', 'ten metres away is not enough'], ['de armen zijn van rubber', 'the arms are made of rubber']],
        tol: [['draait door', 'may spin out of control'], ['wordt zelf ook duizelig', 'gets dizzy too']],
        kopstoot: [['gebruikt het hoofd, maar niet om te denken', 'uses the head, but not for thinking']],
        uppercut: [['niet overheen buigen', 'do not lean over']],
        stoot: [['slaat door', 'packs a punch']],
      },
    }, 10),
    ...moveRules({
      fly: {
        held: [['kan vliegen', 'can fly']], fladderen: [['fladdert bij gevaar', 'flaps when in danger']], raket: [['niet roken in de buurt', 'keep away from open fire']],
        helikopter: [['pas op je kapsel', 'mind your hair']], parachute: [['komt van boven', 'comes from above']], vliegtuig: [['maakt zelf het geluid erbij', 'makes the plane noises too']],
      },
      swim: {
        dolfijn: [['ontsnapt over water', 'escapes by water']], hondje: [['zwemt langzaam, maar vol vertrouwen', 'swims slowly, but with confidence']], rugslag: [['ziet niet waar het heen gaat', 'cannot see where it is going']],
      },
      death: {
        drama: [['doet alsof bij elke blessure', 'fakes every injury']], 'losse-delen': [['valt uit elkaar bij aanraking', 'falls apart when touched']], pannenkoek: [['past onder de deur door', 'fits under the door']],
        leegloper: [['niet prikken', 'do not poke']], 'uit-beeld': [['verdwijnt onder in beeld', 'leaves through the bottom of the screen']],
      },
      idle: { dutje: [['niet wakker maken', 'do not wake']], telefoon: [['hoort je toch niet', 'will not hear you anyway']], dansen: [['aanstekelijk', 'contagious']], ongeduldig: [['heeft hier geen tijd voor', 'has no time for this']] },
    }, 4),
    { when: (f) => f.head === 'Kip', weight: 12, texts: [['pikt', 'pecks'], ['niet lokken met mais, dat weet de kip ook', 'corn does not work, the chicken knows'], ['verstaat alleen "tok"', 'only understands "bawk"']] },
    { when: (f) => f.head === 'Sans', weight: 12, texts: [['maakt woordgrappen', 'makes puns'], ['heeft geen knieën om op te gaan', 'has no knees to go down on'], ['kijkt altijd zo', 'always looks like that']] },
    { when: (f) => f.head === 'Gehaktbal', weight: 12, texts: [['heet', 'hot'], ['rolt weg op hellingen', 'rolls away on slopes'], ['niet benaderen met een vork', 'do not approach with a fork']] },
    { when: (f) => f.head === 'Doos', weight: 12, texts: [['breekbaar', 'fragile'], ['niet kantelen', 'this side up'], ['katten gaan erin zitten', 'cats will sit in it'], ['kan niet tegen regen', 'does not like rain']] },
    { when: (f) => f.head === 'Toaf', weight: 12, texts: [['niet eten', 'do not eat'], ['groeit in het donker', 'grows in the dark'], ['één hap en je bent weer klein', 'one bite and you are small again']] },
    { when: (f) => f.head === 'Super Gerit', weight: 12, texts: [['is super', 'is super'], ['lacht altijd, ook nu', 'always smiles, even now']] },
    { when: (f) => f.head === 'Template', weight: 7, texts: [['lipstick is waarschijnlijk echt', 'the lipstick is probably real'], ['kijkt je aan. Ook als je wegloopt', 'looks at you. Even when you walk away'], ['lijkt op iedereen', 'looks like everybody']] },
    { when: (f) => f.muscles > 0, weight: 9, texts: [['geef geen hand', 'do not shake hands'], ['tilt je op zonder te vragen', 'will lift you without asking']] },
    { when: (f) => f.wings > 0 && f.head !== 'Kip', weight: 9, texts: [['kan een beetje vliegen', 'can fly a little'], ['verliest veren', 'loses feathers']] },
    { when: (f) => f.claws > 0 && f.head !== 'Kip', weight: 9, texts: [['krabt', 'scratches'], ['let op de vloer', 'mind the floor']] },
    { when: (f) => f.kinds >= 4, weight: 9, texts: [['bestaat uit losse delen', 'contains small parts'], ['geen garantie', 'no warranty'], ['onderdelen niet los te koop', 'parts not sold separately']] },
    { when: (f) => f.skin && f.isSkinVisible, weight: 7, texts: [['kleurt af', 'the colour comes off'], ['is altijd zo van kleur, geen dokter bellen', 'always has this colour, no need for a doctor']] },
    { when: () => true, weight: 5, texts: [['reageert op snacks', 'responds to snacks'], ['weet waar je console zit', 'knows where your console is'], ['heeft nog 43 tabbladen open', 'still has 43 tabs open'], ['drinkt je koffie op', 'will drink your coffee'], ['spoilert series', 'spoils series'], ['leest geen documentatie', 'does not read the docs']] },
  ];

  // ---------- alive, and ... ----------
  const CONDITIONS = [
    { when: (f) => f.head === 'Kip', weight: 12, texts: [['LEVEND, EN NIET GEBRADEN', 'ALIVE, AND NOT ROASTED'], ['LEVEND, MET ALLE VEREN', 'ALIVE, WITH ALL FEATHERS']] },
    { when: (f) => f.head === 'Sans', weight: 12, texts: [['LEVEND? MOEILIJK TE ZEGGEN', 'ALIVE? HARD TO TELL'], ['COMPLEET, ALLE 206 BOTTEN', 'COMPLETE, ALL 206 BONES']] },
    { when: (f) => f.head === 'Gehaktbal', weight: 12, texts: [['WARM, EN NIET IN DE JUS', 'WARM, AND WITHOUT GRAVY'], ['LEVEND, EN NIET AANGESNEDEN', 'ALIVE, AND NOT SLICED']] },
    { when: (f) => f.head === 'Doos', weight: 12, texts: [['ONGEOPEND, DEZE KANT BOVEN', 'UNOPENED, THIS SIDE UP'], ['LEVEND, IN ORIGINELE VERPAKKING', 'ALIVE, IN ORIGINAL PACKAGING']] },
    { when: (f) => f.head === 'Toaf', weight: 12, texts: [['LEVEND, EN NIET IN DE SOEP', 'ALIVE, AND NOT IN THE SOUP'], ['LEVEND, MET WORTEL EN AL', 'ALIVE, ROOTS AND ALL']] },
    { when: (f) => f.head === 'Super Gerit', weight: 12, texts: [['LEVEND, EN NOG STEEDS SUPER', 'ALIVE, AND STILL SUPER']] },
    { when: (f) => f.kinds >= 4, weight: 10, texts: [['LEVEND, GRAAG ALLE ONDERDELEN', 'ALIVE, ALL PARTS PLEASE'], ['HEEL, OF IN LOSSE DELEN', 'IN ONE PIECE, OR IN SEVERAL']] },
    { when: () => true, weight: 8, texts: [['LEVEND, EN GRAAG ONGEDEERD', 'ALIVE, AND UNHARMED PLEASE'], ['LEVEND, EN EEN BEETJE SNEL', 'ALIVE, AND RATHER SOON'], ['LEVEND, EN IN EEN GOED HUMEUR', 'ALIVE, AND IN A GOOD MOOD']] },
  ];

  // ---------- the nickname: somebody + something you notice ----------
  const TITLES = {
    Template: [['De Onbekende', 'The Stranger'], ['Het Gezicht', 'The Face'], ['De Paspop', 'The Dummy'], ['De Schoonmoeder', 'The Mother-in-law']],
    Sans: [['Het Skelet', 'The Skeleton'], ['De Grijns', 'The Grin'], ['De Bottenbaas', 'The Bone Boss']],
    Kip: [['De Kip', 'The Chicken'], ['De Kakelaar', 'The Clucker'], ['De Snavel', 'The Beak']],
    Gehaktbal: [['De Gehaktbal', 'The Meatball'], ['De Bal', 'The Ball'], ['Het Hapje', 'The Snack']],
    Doos: [['De Doos', 'The Box'], ['Het Pakketje', 'The Parcel'], ['De Verhuisdoos', 'The Moving Box']],
    'Super Gerit': [['De Grijnzer', 'The Smiler'], ['De Tuinbroek', 'The Dungarees'], ['De Held', 'The Hero']],
    'Boer Harm': [['De Boer', 'The Farmer'], ['De Trekker', 'The Tractor'], ['De Modderlaars', 'The Muddy Boot']],
    Crimineel: [['De Zak', 'The Bag'], ['De Grijns', 'The Grin'], ['Lange Vingers', 'Sticky Fingers']],
    Toaf: [['De Paddenstoel', 'The Mushroom'], ['De Stip', 'The Dot'], ['De Hoed', 'The Hat']],
  };

  function features(f) {
    const list = [];
    const add = (nl, en) => list.push([nl, en]);
    const { colors } = f;
    const color = (part) => colors[part] && COLORS[colors[part]];
    if (f.legs && color('rightLeg')) add(`met de ${color('rightLeg')[0]} benen`, `with the ${color('rightLeg')[1]} legs`);
    if (f.arms && color('rightArm') && !f.wings) add(`met de ${color('rightArm')[0]} mouwen`, `with the ${color('rightArm')[1]} sleeves`);
    if (color('torso')) add(`met de ${color('torso')[0]} buik`, `with the ${color('torso')[1]} belly`);
    if (!f.legs && color('rightLeg') && color('leftLeg') && colors.rightLeg !== colors.leftLeg) add(`met één ${color('rightLeg')[0]} en één ${color('leftLeg')[0]} poot`, `with one ${color('rightLeg')[1]} and one ${color('leftLeg')[1]} leg`);
    if (f.wings === 2) add('met de vleugels', 'with the wings');
    if (f.wings === 1) add('met de ene vleugel', 'with the single wing');
    if (f.claws === 2) add('op kippenpoten', 'on chicken legs');
    if (f.claws === 1) add('met de kippenpoot', 'with the chicken leg');
    if (f.muscles === 2) add('met de spierballen', 'with the muscles');
    if (f.muscles === 1) add('met de sterke arm', 'with the strong arm');
    if (f.bones > 0 && f.head !== 'Sans') add('met de losse botten', 'with the loose bones');
    if (f.head !== 'Super Gerit' && f.torso === 'Super Gerit') add('in de tuinbroek', 'in the dungarees');
    if (f.kinds >= 5) add('van overal', 'from everywhere');
    if (f.skin && f.isSkinVisible) add(`met de ${COLORS[f.skin][0]} huid`, `with the ${COLORS[f.skin][1]} skin`);
    const known = {
      ninja: ['die te hard rent', 'who runs too fast'], zombie: ['voor de koffie', 'before coffee'], moonwalk: ['die achteruit loopt', 'who walks backwards'], huppel: ['die huppelt', 'who skips'], rubber: ['van rubber', 'made of rubber'], stoer: ['met de zonnebril (kwijt)', 'with the sunglasses (lost)'],
    }[f.moves.walk];
    if (known) list.push(known);
    if (!list.length) add('van hiernaast', 'from next door');
    return list;
  }

  // ---------- choosing ----------
  // A row of numbers from 0 to 1 that is always the same for the same text
  function dice(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9;
      h ^= h >>> 13;
      return ((Math.imul(h, 3266489917) ^ (h >>> 16)) >>> 0) / 4294967296;
    };
  }

  const pick = (list, roll) => list[Math.floor(roll() * list.length)];

  function choose(rules, f, roll) {
    const fits = rules.filter((rule) => rule.when(f));
    let at = roll() * fits.reduce((sum, rule) => sum + rule.weight, 0);
    const rule = fits.find((r) => (at -= r.weight) < 0) || fits[fits.length - 1];
    return pick(typeof rule.texts === 'function' ? rule.texts(f) : rule.texts, roll);
  }

  function write(input) {
    const avatar = Avatar.clean(input);
    const f = look(avatar);
    const { crouch, slide, ...moves } = avatar.moves; // came later: a poster stays the same
    const roll = dice(JSON.stringify([avatar.name, avatar.skin, avatar.parts, moves]));
    const title = pick(TITLES[f.head] || TITLES.Template, roll);
    const feature = pick(features(f), roll);
    return {
      alias: [`"${title[0]} ${feature[0]}"`, `"${title[1]} ${feature[1]}"`],
      condition: choose(CONDITIONS, f, roll),
      crime: choose(CRIMES, f, roll),
      warning: choose(WARNINGS, f, roll),
    };
  }

  window.GezochtTeksten = { write, look, colorName, CRIMES, WARNINGS, CONDITIONS };
})();
