# Mielesgames.com

The website [mielesgames.nl](https://mielesgames.nl). Plain HTML, CSS and a little JavaScript: no framework, nothing to install or build.

| File | Page |
| --- | --- |
| `docs/index.html` | Homepage (`/`) |
| `docs/home.html` | Sends `/home` to the homepage |
| `docs/games.html` | `/games`, the arcade where you pick a game |
| `docs/spel.html` | `/spel`, make your own game and play it |
| `docs/kippenschuur.html` | `/kippenschuur`, the game De Kippenschuur |
| `docs/komeetlus.html` | `/komeetlus`, the game Komeetlus (Comet Loop) |
| `docs/bungelbrigade.html` | `/bungelbrigade`, the game De Bungelbrigade (The Dangle Brigade) |
| `docs/gerepareerd.html` | `/gerepareerd`, the game Gerepareerd! (Fixed It!) |
| `docs/tantekijktniet.html` | `/tantekijktniet`, the game Tante Kijkt Niet (Auntie's Not Looking) |
| `docs/wormpjesjournaal.html` | `/wormpjesjournaal`, the game Het Wormpjesjournaal (The Little Worm News) |
| `docs/puntkomma.html` | `/puntkomma`, the game Puntkomma! (Semicolon!) |
| `docs/lagmijnliefste.html` | `/lagmijnliefste`, the game Lag, Mijn Liefste (Lag, My Love), multiplayer |
| `docs/wiensbenen.html` | `/wiensbenen`, the game Wiens Benen Heb Ik Aan? (Whose Legs Are These?), multiplayer |
| `docs/voordringen.html` | `/voordringen`, the game Voordringen met Vergunning (Jumping the Queue), multiplayer |
| `docs/tantetouw.html` | `/tantetouw`, the game Tante Aan Een Touwtje (Auntie on a String), multiplayer |
| `docs/destekker.html` | `/destekker`, the game De Stekker Ben Jij (You Are the Plug), multiplayer |
| `docs/lichtkomtlater.html` | `/lichtkomtlater`, the game Het Licht Komt Later (The Light Comes Later), multiplayer |
| `docs/nogeenwormpje.html` | `/nogeenwormpje`, the game Nog Een Wormpje (One More Worm). What you can buy is at the top of `docs/js/nogeenwormpje.js` |
| `docs/liftliedje.html` | `/liftliedje`, the game Einde van het Liedje (Hold That Tune). Passengers are at the top of `docs/js/liftliedje.js` |
| `docs/vouwdezee.html` | `/vouwdezee`, the game Vouw de Zee Op (Fold Up the Sea). Wash programmes are at the top of `docs/js/vouwdezee.js` |
| `docs/vijfuur.html` | `/vijfuur`, the game Is het al vijf uur? (Is It Five Yet?). People, presents and events are at the top of `docs/js/vijfuur.js` |
| `docs/wrokduif.html` | `/wrokduif`, the game Wrokduif (Grudge Pigeon). What she has a grudge against and the letters are at the top of `docs/js/wrokduif.js` |
| `docs/about.html` | `/about` |
| `docs/avatar.html` | `/avatar`, the fitting room where you build your avatar |
| `docs/winkel.html` | `/winkel`, the shop with hats and moves for your avatar. Not in the menu: the coins in the header and the fitting room link to it |
| `docs/gereedschap.html` | `/gereedschap`, the toolbox for developers |
| `docs/status.html` | `/status`, a status page. The list of pages is real, the rest is not |
| `docs/patchnotes.html` | `/patchnotes`, the commits of this site from GitHub, with a score |
| `docs/404.html` | Shown for every unknown URL, with a chicken to catch |
| `docs/prestaties.html` | `/prestaties`, the achievements |
| `docs/vrienden.html` | `/vrienden`, an account and your friends. The server is in `server/` |
| `docs/schat.html` | `/schat`, the treasure hunt. Not in the menu |
| `docs/418.html` | `/418`, a teapot. Not in the menu |
| `docs/cv.html` | `/cv`, a CV that still has to be filled in. Not in the menu |

Styling is in `docs/css/`, scripts are in `docs/js/`, images are in `docs/assets/`. `docs/CNAME` holds the domain name for GitHub Pages.

## Add a page

Make `docs/something.html` (copy an existing page) and it is available at `/something`. Keep the file name lowercase: `404.html` sends visitors of `/Something` to `/something`. The menu (`<header class="header">`) is in every page, so add the link there too. It is one menu for desktop and phone: `style.css` turns it into a full-screen menu on small screens.

## Two addresses

A page with a Dutch name has an English address too: `/winkel` is `/shop`. The page is `docs/winkel.html`. `docs/shop.html` only sends you there and has the English preview for Discord, and `docs/js/adres.js` puts the address of the chosen language in the bar. Both links work for everybody, also with a room code behind it. A new page: a line in `PAGES` in `adres.js`, that script in the `<head>` of the page, and a copy of `docs/shop.html` with the English name. In scripts use `Adres.path()` and not `location.pathname`. Links in the site itself keep the Dutch name.

## Languages

The site is in Dutch and English. Every text is in the HTML twice, and `style.css` hides the language that is not chosen:

```html
<h1><span lang="en">About</span><span lang="nl">Over mij</span></h1>
```

This also works for images. The title of the browser tab goes in `<title data-en="…" data-nl="…">`.

On a first visit the site follows the language of the browser. A choice in the menu is saved in the browser (`localStorage`, key `language`), so it is not in the URL. `docs/js/site.js` does this, and the games use the same key.

## Add a game

1. Put the game in `docs/` as one HTML file, for example `docs/mygame.html`. To use the language of the site, read `localStorage.getItem('language')`, which is `nl`, `en` or empty.
2. Put an image of 16:9 in `docs/assets/Featured/`, and a few screenshots of 16:9 in `docs/assets/Screenshots/`. Is there text in them? Then make one for each language, and use `<img lang="nl">` and `<img lang="en">`.
3. Copy these three parts in `docs/games.html`, and change the texts, the images and the links. The name `mygame` has to be the same everywhere:

| Part | Change |
| --- | --- |
| `<li><a href="#kippenschuur">` in the list | `#mygame`. Put it in the place of a `???`, in the same order as the machines |
| `<article class="machine" id="kippenschuur">` | `id="mygame"`, its categories in `data-kind` (`alleen` or `samen`, and `actie`, `spannend` or `raar`), and `popovertarget="mygame-info"` on the gold button |
| `<div class="window game-info" id="kippenschuur-info">` | `id="mygame-info"`, also in `aria-labelledby`, the title and the close button |

The window can have any number of screenshots: copy or remove a `<figure class="slide">`. With `/games#mygame` you link straight to a game.

The machines stand in a row that you scroll through (`docs/js/games.js`). The buttons in `game-kinds` show one category (`data-kind`). While a category has no game, the machine `inaanbouw` stands there: the first game with `samen` takes its place by itself. The covered machines with a `?` before the first and after the last game fill the rest of the screen by themselves.

## Multiplayer games

Friends play together in a room with a code of five letters, or alone with computer players. A room is a Durable Object at Cloudflare that only lives in the memory: when everybody is gone, nothing is left. The names of the avatars go to the others in that room, and to nobody else.

| Part | Does |
| --- | --- |
| `docs/js/kamer.js`, `docs/css/kamer.css` | The lobby, the connection, the avatars of the others and the end screen. The same for every game, see the top of the file |
| `server/src/spelkamer.js` | The room: people, bots, dropping out and coming back. The top of the file explains the rules of a game |
| `server/src/spellen/mygame.js` | The rules of one game. The server is the referee. New: also a line in `server/src/spellen/index.js` |

After a change in `server/`: `npx wrangler deploy` in that folder. To try it on your own pc: `npx wrangler dev` there, and open `localhost:8765/mygame?server=ws://localhost:8787`.

## The homepage

The homepage is the arcade from the outside, and `/games` is the inside. A few things are different on every visit:

- **The game behind the glass** next to the door. Is there a new game? Add it to the list `games` in `docs/index.html`. It uses the images `mygame.jpg` and `mygame-en.jpg` in `docs/assets/Featured/`.
- **The text on the sign.** The first visit has the normal text, after that it is sometimes one from the list `texts` in `docs/index.html`.
- **The world** (`docs/js/wereld.js`): the homepage is the middle of a wider world. Scroll sideways (swipe, drag, the arrows, shift and the wheel, or only the wheel when the page itself has nothing to scroll). Left is the farm and the harbour, right the bakery, the garage and the doors. To add something: a line in `LANDS` and a PNG in `docs/assets/Home/`. Somebody out of sight stands still, walks on when you are back within two seconds, and is gone after that.
- **Together** (`docs/js/samen.js` and `server/`): everybody who is player 1 sees the others who are. The server runs on Cloudflare (a Worker with a Durable Object, free plan), and `docs/` stays on GitHub Pages. It keeps nothing, and passes on a name only between friends of `/vrienden` who are both logged in (the others are "Speler 2" and so on). There is no chat, only the `LINES` in `samen.js` (a new line there: also change `LINES` in `server/src/index.js`). Accounts and friends (`/vrienden`, `docs/js/vriendenlijst.js`) are in `server/src/leden.js`: with Discord, or with a nickname and a recovery code. Your profile picture is the avatar of the fitting room, and all your avatars are the same on every device where you are logged in (both in `docs/js/profiel.js`; the server keeps them in the table `wardrobes`). So are your achievements (table `prizes`, `server/src/prijzen.js`) and your garden of Nog Een Wormpje (table `gardens`, `server/src/tuin.js`). The secret of Discord is only at Cloudflare, as `DISCORD_SECRET`. To try it on your own pc: `npx wrangler dev` in `server/`, and open the site on `localhost:8765` with `/?server=ws://localhost:8787`. To put it online: `npx wrangler deploy` in `server/`.
- **People and Sans** (`docs/js/sans.js`): whoever walks past his bench sometimes stops. `ACTS` is for anybody, `FRIENDS` has a talk for each friend. In the console: `mieles.sans('deken')`, `mieles.sans('bart')`.
- **Everybody without the name of a friend** (`docs/js/voorbijgangers.js`) does things too: `ALONE` and `TOGETHER`. In the console: `mieles.voorbij('rij')`. More of them are in `docs/js/ontmoetingen.js`.
- **The theatre** (`docs/js/toneel.js`): short scenes written as a script, in `docs/js/toneel-*.js`. The top of `toneel.js` explains every step. Scenes you have not seen yet go first. In the console: `mieles.voorbij('graffiti-snor')`.
- **On the dot** (`docs/js/klokslag.js`): every five minutes everybody on the homepage sees the same act by the same two people, at the same moment. There is no server for it: every browser works it out from the clock, so nothing in it may depend on the visitor. In the console: `mieles.klokslag()` for the next one, `mieles.klokslag('nu')` to see one.
- **What stays behind** (`docs/js/sporen.js`): a thing on the street or a drawing on the wall stays for a while, and somebody who comes by later reacts to it (scenes with `sees`). Some things are still there at your next visit.
- **The thief and the police** (`docs/js/boef.js`): the burglar takes something (`LOOT`), an alarm goes off or somebody shouts, and an officer who happens to be there runs after him. Nobody there? Then a police car comes later. Most thieves who get away keep it (`KEEPS`, or `mieles.boef('knop', 'houdt')`): then there comes a new one, so the links keep working. In the console: `mieles.boef('knop', 'verstopt')` and `mieles.politie()`. A visitor whose avatar wears the police cap is a cosplayer, not police: people ask for help, and it is only a civilian with a cap (`mieles.cosplayer()`).
  Something does not work? Then he tries something else: the one is more stubborn (`tries`) than the other. In the console: `mieles.boef('winkel', 'koppig')`, and `mieles.boef('logo')` for who is on the roof.
- **Inside** (`docs/js/binnen.js`): player 1 can walk into the biscuit shop, the garage and the barn. Add things to a room in `ROOMS`. What hangs on the walls is in `docs/js/inrichting.js` (`WALLS`); a room grows with a high screen, and the window shows the time of day. The barn has a ladder to the hay loft (`loft` in `ROOMS`): up and down, or E.
- **Visitors inside** (`docs/js/bezoek.js`): people walk around in the rooms, and E talks to them. They see it when you steal, and then an officer comes in, also up the ladder. With the light off in the barn Shadow Toaf turns up.
- **A fight in turns** (`docs/js/gevecht.js`): press E next to a thief on the street or next to Shadow Toaf, or land on his head. It is about timing: `MOVES` are yours, `ATTACKS` are of the other one, `FOES` says who can fight, and `TUNES` is the music (the button with the speaker turns it off too). Your level is in `localStorage` (`gevecht`). With a higher level the others get stronger too (`extra`, `calls`: a burglar who shouts for his helper). In the Arena (`docs/js/arena.js`, through the poster in the garage, or on the map after your first fight, or `mieles.arena()`) they come in `WAVES`, with a present after every wave (`PRESENTS`). An enemy in a `.mggame` can fight like this too: the choice "A fight in turns" at "When it touches you". The maker chooses if you can run away and what that or losing costs, and the block "After a fight" (`fight`) gives power when you won, lost or ran away.
- **Who sees a thief** (`docs/js/boef.js`, `gasps()`): everybody he passes with his loot jumps, points or shouts, once per robbery. A vlogger drops everything and films him (`scoop()` in `docs/js/vlogger.js`), and how it ends decides what he says. To see it: `mieles.vlogger('ploeg')` and then `mieles.boef('persoon', 'ontkomt')`.
- **The sea** (`docs/js/zee.js`): player 1 can go on board of the ship, all the way on the left, and sail past three islands. The wheel goes to the next one, and on the sea chart next to it you choose another course (`courses()`), or from the harbour a trip around the bay and right back. There is a treasure (achievement `zeebenen`). A new island is a line in `ORDER`, `PLACES`, `FAR` and `ISLANDS`, and a sky in `css/straat.css`. The lighthouse goes on by itself in the evening. Switch it off and sail home in the dark, and you never end up in the harbour (`ENDS`): back at the same island, or with the ship on a roof, in the barn, on the toilet or in the field. The ends you have not seen yet come first. Switch it on again and the ship finds the sea. In the console: `mieles.schip('dak')`.
- **Taking things** (`docs/js/vingers.js`): with Q player 1 steals something in a room (`LOOT`). It pays nothing. Seen? Then an officer runs after him, and he ends in the police station, or with four things in his pockets in the cell. Both are secret on the map. Putting it back with E is an achievement. Got away? Then your own poster hangs on the street, and officers keep looking for you until you tear that poster off (Q; an officer nearby runs after you for it), you put everything back or get caught (`voortvluchtig` in `localStorage`).
- **Ducking and sliding** (`docs/js/bukken.js`): player 1 ducks with down or S, and slides when he is walking. The same on the street, in the rooms and in `/games`. E is for using things. How it looks is `crouch` and `slide` of the avatar.
- **The map** (`docs/js/kaart.js`): who has been player 1 once gets a button at the top of the homepage, and can go right away to every place he found. A new room: also a line in `PLACES`.
- **Wanted**: a thief who got away gets a poster on what is close (the wall, a tree, the barn: `BOARDS` in `boef.js`), by the poster maker of `/avatar`. After 3 to 6 minutes it blows away, or he comes to get it. An officer who sees that goes after him, without an alarm, and hangs it up again: `mieles.opsporing('betrapt')`. He can also just walk past again, and then somebody recognizes him: `docs/js/herkend.js`. In the console: `mieles.opsporing('steelt')` or `mieles.opsporing('gezien', 'bellen')`.
- **Miebux** (`docs/js/miebux.js`): the money of the site, never real money. You earn them with achievements (once each, and the first one, for coming in, gives 100),
  a stamp card (one stamp a day, a missed day costs nothing), games, clicking things on the homepage, walking down the street
  and bringing back lost property. All amounts and the maximum per day are at the top of that file. `js/eggs.js` loads it on
  every normal page. A new game needs `<script src="js/miebux.js" data-game defer></script>`: then it pays while somebody
  really plays. With an account they are the same on every device (table `purses`, `server/src/miebux.js`). You
  spend them on drawing parts for your avatar, see [Avatars](#avatars). The prices are in `PRICES` in the same file.
  The other way is **the shop** (`docs/js/winkel.js`). What is for sale, with the prices and texts, is `LIST` in `docs/js/koopwaar.js`:
  a new hat is an entry in `HATS` in `docs/js/avatar.js` and a line there (`file: 'badeend.png'` in that entry uses a PNG of 450×450 from `docs/assets/Hats/` instead of `draw`), a new move the same with `MOVES`. Something
  without a line there is free. The people on the street, in the buildings and in the arcade use what the visitor bought
  too: `Koopwaar.lend()`, and `LEND` is how often. What you get with an achievement (`NEEDS` in `docs/js/avatar-editor.js`) is never for sale.
- **Lost property** (`docs/js/verloren.js`): somebody drops something, a finder takes it to the box, and the owner comes back for it later, or at your next visit. In the console: `mieles.verloren('kwijt')` and `mieles.verloren('terug')`. The visitor can find something too, in one of two bushes: `mieles.verloren('bosje')`.
- **The roof** (`docs/js/dak.js`): very seldom the sleeping boss does something: `mieles.dak('dorst')`, `'vraag'`, `'schrik'` or `'speel'`. How seldom: `CHANCE` and `PAUSE`.
- **Talking to things** (`docs/js/toneel-grond.js`): scenes that fit everything that lies on the street (`sees: '*'`).
- **Things get old** (`docs/js/toneel-straat.js`): a sandwich that nobody takes gets mouldy after a minute (`rots` in `things`). The blanket of Sans falls off or blows away (`mieles.sans('val')`, `'waai'`), or a thief who happens to be near takes it (`'steel'`).
- **The criminal** is also a set in the fitting room (`Crimineel`). What people say to somebody with that head is in `docs/js/toneel-crimineel.js`. He is rare: `rarity` in `ITEMS` of `docs/js/avatar.js`, 1 is normal and 0.12 is about eight times as rare.
- **Graffiti** (`docs/js/graffiti.js`): `mieles.voorbij('graffiti')`.
- **The preview of a link** in Discord and WhatsApp, and what Google reads: the `og:` lines and the `ld+json` in the `<head>` of every page, `docs/sitemap.xml` and `docs/robots.txt`. The pictures are in `docs/assets/Kaartjes/`, 1200 by 630.
- **Pranks** (`docs/js/streken.js`): more stunts, such as a remote control, your mouse and the letters of the sign. In the console: `mieles.stunt('letters')`. Use `later()` for everything that has to be put back.
- **Paint** (`docs/js/verf.js`): after the stunt `verf` the colour of the site is a setting in the language menu. A new colour is a line in `COLOURS`.
- **Languages that do not exist** (`docs/js/flurps.js`): every time the stunt `flurps` happens the friends tape the next one of `LANGUAGES` on the language menu: Flurps, Flurps 2, Ur, UwU and Tok. What they say about it is in `NEWS` in `docs/js/stunts.js`.
- **Memesgames** (`docs/js/memes.js`): after the stunt `memes` the name stays on the sign and in the header of every page. A switch in the language menu turns it on and off.
- A new command in the console? Add it to `COMMANDS` in `docs/js/eggs.js`, then `mieles.help()` shows it.
- **The introvert** (`docs/js/introvert.js`): now and then somebody without a name of a friend is shy. He hides when people come close (`HIDE`), and talking does not go well (`TALKS`). Click on him while he hides for an achievement. In the console: `mieles.introvert('doos')`.
- **Somebody who believes something** (`docs/js/trekjes.js`): that he is a bird (some chickens too), a car, somebody in a game, or that the pavement is lava. He keeps trying (`QUIRKS`). In the console: `mieles.trekje('vogel')`.
- **Hay fever** (`docs/js/hooikoorts.js`): very rarely somebody has it, and sneezes at a geranium on the street or at a tree next to the homepage. In the console: `mieles.hooikoorts('geranium')` or `'boom'`.
- **Birthdays of the trees** (`docs/js/bomen.js`): all four trees have a name and a real date (`TREES`): Linde 4 January, Berk-Jan 21 March, Els 24 June and Eikelien 5 October. In the console: `mieles.jarig('Els')`.
- **Somebody ate beans** (`docs/js/scheet.js`): a silent one, and the others or a bird find out, or one of `LOUD`. You only hear it after a click on the page. In the console: `mieles.scheet('stil')` or `mieles.scheet('raket')`.
- **MrFlimFlam** (`docs/js/flimflam.js`): an avatar with that name (or Flamingo, AlbertsStuff, Cleetus) opens the Ultimate Trolling GUI, and everybody on the street notices. A wink at his videos; the panel is our own. In the console: `mieles.flimflam('lava')`.
- **Slipping** (`docs/js/uitglijden.js`): who runs through a puddle (`isWet` in the things of `docs/js/toneel.js`) can slip, and gets angry at the one who emptied his bucket there. A thief who slips is caught. In the console: `mieles.uitglijden()`.
- **Somebody who makes a video** (`docs/js/vlogger.js`): a vlogger with a cameraman and a microphone on a pole behind him, or a small streamer with his phone. In the console: `mieles.vlogger('ploeg', 'interview')` or `mieles.vlogger('mobiel')`.
- **Somebody who does not walk** (`docs/js/wielen.js`): a bicycle, skates, a skateboard, a unicycle, a space hopper or a trolley (`RIDES`). In the console: `mieles.wielen('fiets')`.
- **The toilet cubicle** (`docs/js/hokje.js`): next to the farm. People who walk past go in sometimes, and come out as soon as somebody knocks. Player 1 can stay as long as he likes: more and more people knock (`SHOUTS`, by the number of seconds), and the queue outside grows. They push notes under the door (`POST`): tick a box and push it back, and the queue answers. After forty seconds some of them put up a tent (`camps`). What they shouted and what he ticked is really there when he comes out (`docs/js/hokje-echt.js`): numbers, a beard that grows, a mayor, a garden next to the door. Sometimes it smells so bad afterwards that the cubicle is declared unfit (`condemn`): the door stays open for a while and nobody can go in. When he comes out there is a short scene with that queue (E or space skips it), and then they all go in, one by one. What he stole stands around him in there (`HokjeBuit`). With stolen things in his pockets an officer is first in the queue (`COP`), who has to go himself before he can arrest anybody. Ten people is an achievement. It is a secret place on the map. In the console: `mieles.wc()` and `mieles.wc('stank')`.
- **The time of day** (`docs/js/dagdeel.js`): the homepage has the time of the visitor. From 7 it is morning, from 9 day, from 17 sunset, from 19 evening and from 23 night. The biscuit shop is closed from 22 until 7 (`SHUT`), and at night people fall asleep (`docs/js/slaap.js`). In the console: `mieles.tijd(12)`, `mieles.tijd()` for the real time, and `mieles.slaap('vallen')`. Or `/?uur=12`.
- **What a walk does** (`docs/js/loopjes.js`): everybody who walks past with a special walk from the fitting room has a perk (`PERKS`): the ninja sprints, rubber bounces, skipping and yawning are contagious. In the console: `mieles.loopje('ninja')`.
- **Not the same again** (`docs/js/afwisseling.js`): it remembers in the browser (`mieles-scenes`) which scenes were there, so one comes back after ten minutes or more. The console commands do not look at it.
- **Special heads** (`docs/js/setjes.js`): the chicken, Farmer Harm, Toaf, the meatball and the box have their own acts (`ALONE`), things they do together (`PAIRS`), and something with every friend of Mielesgames (`MIXED`: only lines and a name from `ENDS`). In the console: `mieles.voorbij('ei')` or `mieles.voorbij('pejoe doos')`.
- **Into the arcade**: player 1 who uses the door (E twice, so not by accident) walks on inside on `/games` (`docs/js/speelhalspeler.js`). The page is a hall then, with machines as big as the people (`.is-hal` in `speelhal.css`): the board on the wall says which game it is, E plays it, Q tells more, and a click on a machine makes him walk there. Whoever opens `/games` in the normal way sees the big machines. The door on the left goes outside.
- **Quit**: `docs/js/stoppen.js` puts a ✕ in every game that has no pause screen with a way out. It shows when no `class="back"` link is visible, and the first press asks if you are sure. A new game only needs that script.
- **Board game**: Pejoe and Tomsom999 are best friends, and sometimes a table with a board game appears between them (`mieles.samen('pejoe', 'tomsom', 'bordspel')`).
- **The real friends** (`docs/js/figuren.js`): the owner chooses on `/vrienden` which friend is which figure, that friend says yes, and then everybody sees that avatar on the homepage. The owner is the account whose friend code is in the Cloudflare secret `EIGENAAR`.
- **The little ham** (`docs/js/hammetje.js`): Max says he is putting a little ham in the oven, and Bartjebro cannot stand it (`mieles.samen('bart', 'max', 'hammetje')`).
- **The earthquake** (`docs/js/aardbeving.js`): the street of the homepage reacts to how you change the size of the window: slowly, fast, back and forth, maximised, zoomed, with the developer tools, or a phone that turns (`mieles.aardbeving(7)`). The bottom edge up, very fast, launches everybody (`mieles.lanceer(2000)`).
- **The key**: with all ten coins, player 1 can buy a biscuit at the bakery (E). There is a key in it, kept in `localStorage` as `mieles-sleutel`. It opens door 99, and he comes out of door 101. After that he can knock on door 100 (three times): somebody in there is still playing hide-and-seek (`docs/js/honderd.js`, achievement `deur100`, a secret place on the map). The coins he picked up are kept in `muntjes` until he buys the biscuit.
- **Chalk that is real** (`docs/js/krijt-echt.js`): sometimes the others can use what Bart draws too. Somebody goes in through the door and comes out white, tiny, thrown out, or after the stick figure (`OUT`); the ladder, the astronaut and the cat have scenes as well (`SCENES`, scenes for the theatre with an `act` instead of a script). The visitor can click on a drawing. In the console: `mieles.krijt('deur')`, `mieles.voorbij('krijt-deur-echt')`.
- **What a hat does** (`docs/js/hoedjes.js`): every hat has its own `LINES`, and some of them their own acts, alone (`ALONE`) or with somebody else (`PAIRS`). `LANDS` is for every time somebody lands on his feet: the duck quacks, the fish bowl spills. In the console: `mieles.voorbij('hoed-vogel')`. Player 1 jumps a bit higher and falls more slowly with the propeller cap.
- **The UFO hat** (`docs/js/ufo.js`): on the street it takes off from the head of who wears it, and tries to take somebody along (`KINDS`). Player 1 floats with it: keep jump down. In the console: `mieles.ufo('mee')`. A hat with `frames` in `HATS` moves everywhere, `now` says which of them to use at this moment: the lighthouse is on from 17:00 until 7:00, and the bird is not always on its nest. `sparks` lets little stars come out of it, like the crown.
- **People look up** (`docs/js/opkijken.js`): `SEES` is what they react to (a fall, a fight of player 1, the lighthouse, the moon, another part of the day, a visitor who keeps clicking): call `Opkijken.now?.see('val', w)` where it happens. `THINGS` is what they do with the doors, the car, the ship and so on, `GAMES` is what they do with player 1 (hop along, duck along, sneak up on him). In the console: `mieles.opkijken('deur-101')`.
- **Chalk** (`docs/js/krijt.js`): what Bart draws on the wall is real for player 1. The door opens after a bump (a room made of chalk), the ladder goes to the roof. Both are secret places on the map. In the console: `mieles.bart('ladder')`. The same file has `Lava`: when MrFlimFlam turns the floor into lava, player 1 loses hearts unless he keeps jumping (`mieles.flimflam('lava')`).
- **The visitors of the arcade** on `/games` (`docs/js/speelhal.js`): their texts are in `LINES`, and in `ABOUT` per game (the id of the machine). In the console: `mieles.speelhal('dans')`.
- **What somebody is like** (`docs/js/karakter.js`): cheerful, grumpy, shy, sleepy, cool, naughty or silly. A visitor chooses it on `/avatar` (`NATURES` in `docs/js/avatar.js`), or it follows from how the avatar looks. It changes what he says, how he walks and which scenes he gets: `nature` in `docs/js/toneel-karakter.js`. In the console: `mieles.karakter('gekkie')`.
- **The people who walk past** (`docs/js/home.js`): first the avatars of the visitor, then the whole sets from the fitting room and random ones. Click on one and it says something. They go in and out of the buildings in `DOORS`: the arcade, the bakery, the garage and the barn. On a wide screen there are more of them (`most`). Their texts are in `LINES`, `OWN_LINES` and `SET_LINES`. Somebody who turned off animations in their system sees one person who stands still.

The pixel art is in `docs/assets/Home/` and the style is in `docs/css/home.css`. Sans sits on the bench and stands up when you click him (`docs/js/home.js`), his images are in `docs/assets/Sans/`. Which pictures are not drawn by hand yet is in `TEKENLIJST.md` (Dutch).

## Games made of blocks: `.mggame`

`/spel` (`docs/spel.html`) is where visitors make and play a `.mggame`: a game made of blocks with wires between them, without any code. It is the first machine on `/games`, the one that looks like a blueprint (`is-blueprint` in `docs/css/games.css`). It always stays the first.

| File | What it does |
| --- | --- |
| `docs/js/spel-blokken.js` | All blocks with their settings and inputs (a new idea is better as a setting that many blocks get, like `seen`, `use`, `look`, and the inputs `weg` and `komt`, than as a new block), the settings of a game, and `Blokken.clean()` that makes a file from anybody safe |
| `docs/js/spel-bestand.js` | The file itself, made like `.mgavatar` |
| `docs/js/spel-herstel.js` | Gets what is left out of a damaged `.mggame`, and the visitor sees a warning. Test it with `node scripts/oude-spellen/kapot.mjs`, also when the content of the file changes |
| `docs/js/spel-botsen.js` | Falling, tumbling and bumping, for the blocks `ball` (you drag it and let go) and `loose` (it falls and breaks). Plain bodies and contacts, it knows nothing about blocks |
| `docs/js/spel-motor.js` | What every block does. It knows nothing about the screen, so a test can play without a browser |
| `docs/js/spel-beeld.js` | What every block looks like |
| `docs/js/spel-teken.js` | Drawing while you play, in the block `draw`: the game waits (`g.draws`), and after Done the lines become a floor, a loose thing, ice, a trampoline, a ladder or lava (`drawn()` in `spel-motor.js`). The maker chooses what, how much ink and how often |
| `docs/js/spel.js`, `docs/css/spel.css` | The page: menu, keys, fingers, sound, towers and the end screen |
| `docs/js/spel-maker.js`, `docs/css/spel-maker.css` | The editor: blocks, wires, settings, undo, a list of things to check, and trying the game right away. Easy first: `EASY` are the blocks a new visitor sees, `FIRST` the settings that are not under "More settings", `ALSO` other words to find a block with, and `THEN` is what you can choose at "When this happens, then…" |
| `scripts/oude-spellen/` | Games made by older versions of the site, and `controleer.mjs`, which checks that they still open with everything in them. Run it when the format of a .mggame changes (`VERSION` in `spel-blokken.js`) |
| `docs/js/passend.js` | The homepage on a phone: makes everything fit on the screen, with zoom buttons |
| `docs/js/muziek.js` | Music and sounds that a visitor makes for a game: only numbers in the file, the browser makes the sound. Also `compose()`, which makes a new song itself |
| `docs/js/spel-muziek.js` | The window in the editor to make them: a grid of notes, and sliders for a sound effect |
| `docs/js/spel-post.js` | Sending a game to a friend of `/vrienden`, and the games you got. The server keeps one until the friend removes it (table `gifts` in `server/src/leden.js`) |
| `docs/js/spel-samen.js` | Friends of `/vrienden` who play the same game at the same moment see each other in it, without a code: the checksum of the game is the room (`server/src/speeltuin.js`). Everybody plays his own game, only the places are shared. A friend can hold a button or a door for you |
| `docs/js/melden.js` | Reporting a game you got, or a friend with a nasty name or avatar (also used on `/vrienden`). Only the owner sees the reports, on `/vrienden`, and can block somebody: `report()`, `judge()` in `server/src/leden.js`. Reports go away after 90 days |
| `docs/js/spel-plaatjes.js` | Pictures that a visitor draws for a block: what they look like in the file (`game.pics`, letters for pixels, never a real image) and the window to draw them. You can download a picture as a `.gif` (made by `avatar-gif.js`). A wide one is a background: `scene` of the game (behind the world, `ownScene()` in `spel-beeld.js`), or `arena` of the game or of one enemy (in `gevecht.js`, with the ground at two thirds) |
| `docs/js/spel-cursus.js` | The lessons inside the editor, in three levels (Beginner, Builder, Inventor). A 10-year-old should be able to follow them, so keep the texts short. A new block has to be in one of them: `node scripts/oude-spellen/cursus.mjs` checks that |
| `docs/js/spel-handje.js` | The hand in a lesson that circles what you need and shows the tap or the drag, so you can follow it without reading |
| `docs/js/spel-eerste.js` | The coach that takes you through a lesson: it looks at what you made and goes on by itself |
| `docs/js/spel-bewaar.js` | The games of a visitor, in this browser (IndexedDB), and their things (`SpelBewaar.things`) |
| `docs/js/spel-spullen.js` | `.mgasset`: blocks to use again in another game, with their wires, pictures, sounds and route. Inside it is a very small game, so `VERSION` and `UPGRADES` count for it too. In the editor: "Keep for other games", and the group "My things". You open one with the tile in that group, by dropping it on the editor, or with the button in the menu |
| `docs/js/spel-lessen.js` | The start of a new game for every kind (`fresh`), the world of the first game (`first`), tiny lessons (`lessons`) and ready-made pieces for the editor (`kits`) |
| `docs/js/spel-voorbeelden.js` | Seven example games of seven kinds: a platformer, a maze, a race, a puzzle, tower defence, a slingshot, and an adventure with a story and fights |
| `docs/js/spel-importeren.js` | The window in the editor that opens your own pictures: one picture, several, a GIF, or a sheet with all the frames of an animation. They become normal pictures of the game, so nothing in the file is a real image |

- **Wires**: a block that is on sends power through its wires. In a game T shows them. Power takes one moment (1/60 of a second) per block, so a circle of wires cannot hang.
- **Text button** (`note`): tap it or walk into it, and the game waits until you have read it. An empty line in the text is a new page. Good for a tutorial.
- **A short film** (block `film`): a list of steps, in every kind of game. A new kind of step: a line in `STEPS` in `spel-blokken.js`, and what it does in `FILM` in `spel-motor.js`. It is in the editor by itself. What is in it can point at a block (`who`), so use `Blokken.mapKind()` and `Blokken.shift()` when you change numbers or places.
- **An adventure with fights in turns**: an enemy with `hits: 'fight'`, or a wire to its input `vecht`. Its settings are in `FIGHT` (name, lines, attacks, how many, pictures for every moment), a block `buddy` fights along, `snack` is food, and `grow` of the game gives levels. The fight itself is `docs/js/gevecht.js`, kind `eigen`.
- **A new block**: a line in `BLOCKS` and in `HELP`, a `case` in `runThing()` and a function in `DRAW` (or in `SIGNS` when you only see it in the editor). It is in the editor by itself. Does it get bigger when you drag? Then also in `WIDE` in `spel-maker.js`. The names are in the files of visitors: never change or reuse one.
- **The kind of game** is a setting: `control` (jump, walk, step, car or mouse), `camera`, `gravity`, `dark`, `lives` and `money`.
- Texts of a game are always shown as text and never as HTML, because the maker can be anybody. These games earn no Miebux.

## Avatars

On `/avatar` visitors build an avatar from 6 parts: head, torso, right arm, left arm, right leg and left leg. It is saved in the browser and can be exported and imported as a `.mgavatar` file: a small format of our own, described at the top of `docs/js/avatar-bestand.js`. The old `.json` files can still be imported.

A visitor can have 12 avatars (`localStorage`, key `avatars`). The one they are wearing is also under the key `avatar`, and that is the only one a game needs: `Avatar.load()` gives it. `Avatar.loadAll()` gives them all, as `{active, list}`.

**Drawing your own parts.** `docs/js/tekenen.js` and `docs/css/tekenen.css` are the drawing tool: `Tekenen.open()` on top of one of the body types in `BODIES` in `docs/js/avatar.js`.

- With a `part` you draw one part. Without it you get a sheet with a box for every part, to draw a whole avatar at once (`SHEET`). An empty box costs nothing and leaves that part as it is, and the tool asks first if that is what you want.
- A drawing of an arm or a leg fits on both sides, so a whole avatar is 4 drawings. The sheet has six boxes in the shape of an avatar: left and right show the same drawing, or mirrored, until you turn that off. A mirrored one is saved as a drawing of its own, for free.
- Every drawing has a name (Hoofd 1, Hoofd 2...) that you can change. In the list they are together under Custom avatars.
- Drawings are in `localStorage` as `tekening-<id>`, at most 60. `Avatar.drawings` reads and writes them. A part that is drawn has `drawing: '<id>'` and keeps the item `Template`.
- **Fingers**: `fingers` in `ITEMS` says how many you see on the hand of an arm. For a drawn arm the visitor fills it in, below its name. `Avatar.fingersOf(avatar, 'rightArm')` gives it, or `null` when nobody knows. Ask it before somebody on the street says something about his fingers.
- **Joining up**: with the guides on, every box shows faintly what is drawn in the other boxes, at its real place on the avatar (`paint()` in `tekenen.js`).
- **A new avatar** always begins on an empty sheet and gets its own place in My avatars (`openNew()` in `avatar-editor.js`). The button under My avatars changes the drawings of the one you are wearing. A new avatar you did not finish becomes a sketch by itself.
- **Sketches** are for later: `tekenschets-<id>` in `localStorage`, at most 10, free, and only in this browser. Done turns one into a drawing. Download makes a `.mgschets` file of it (`docs/js/schets-bestand.js`), and Import puts that back.
- While you draw you can choose the moves too. They go along with the drawing.
- A drawing has to be seen: `LEAST` in `docs/js/avatar.js` says how many dots it needs, so nobody gets an invisible avatar. A file with an empty drawing gives the ordinary part.
- With an account they are the same on every device (`/api/tekening`, table `drawings`).
- **Only you and your friends see a drawing** (`docs/js/tekeningen.js`, `drawingFor()` in `server/src/leden.js`): everybody else gets the ordinary part, also when a friend is a figure on the homepage. Somebody can turn it off on `/vrienden`. Whoever is reported: the drawings go along to the owner.
- A `.mgavatar` file has the drawings in it. Whoever imports it pays for each drawing, or takes the avatar without them. Your own drawings are free, and a bought one cannot be changed.
- A part or hat that is still locked is replaced when you import it: an achievement cannot be bought or skipped.

`docs/js/avatar.js` knows all parts and draws an avatar. `docs/js/bewegen.js` knows how long every move takes, and `docs/js/avatar-gif.js` saves an avatar or a sketch as a gif that moves. `docs/js/testbaan.js` is a small level to try every move in, also with a drawing that is not finished. The page itself is `docs/avatar.html`, `docs/js/avatar-editor.js`, `docs/js/avatar-bestand.js` and `docs/css/avatar.css`.

**Use it in a game.** Load the script and draw the saved avatar on a canvas:

```html
<script src="js/avatar.js"></script>
<script>
  Avatar.draw(Avatar.load(), {scale: 2, pose: {rightArm: 150}}).then((canvas) => { /* use the canvas */ });
</script>
```

`pose` turns body parts around their joints, in degrees (`head`, `rightArm`, `leftArm`, `rightLeg`, `leftLeg`, and `body` for the whole avatar). Give `margin` when arms go up, otherwise they fall off the canvas. `Avatar.saved()` tells if the visitor made an avatar, `Avatar.load().name` is their name. In three.js the canvas becomes a texture with `new THREE.CanvasTexture(canvas)`. Other websites can load the same script from `https://mielesgames.nl/js/avatar.js`.

A game that moves the avatar every frame loads the parts once and paints them itself, in a box of 130 by 260:

```js
const parts = await Avatar.layers(Avatar.load());
Avatar.paint(ctx, parts, {leftLeg: 20, rightLeg: -20});
```

**Moves.** Visitors choose on `/avatar` how their avatar stands still (`idle`), walks (`walk`), jumps (`jump`), ducks (`crouch`), slides (`slide`), flies (`fly`), swims (`swim`), attacks (`attack`), wins (`win`) and is game over (`death`). That is saved in the avatar, under `moves`. A game asks for the pose of one moment:

```js
Avatar.paint(ctx, parts, Avatar.move(avatar, 'walk', steps));   // 1 is a left and a right step
Avatar.paint(ctx, parts, Avatar.move(avatar, 'fly', time));     // idle, fly, swim and win go on forever too
Avatar.paint(ctx, parts, Avatar.move(avatar, 'jump', part));    // from 0 to 1, the game does the height itself
Avatar.paint(ctx, parts, Avatar.move(avatar, 'attack', part));  // from 0 to 1, it hits at about 0.5
Avatar.paint(ctx, parts, Avatar.move(avatar, 'death', part));   // from 0 to 1
```

The people on the homepage use `idle`, `walk` and `jump`. No game uses the others yet. A new move is one entry in `MOVES` in `docs/js/avatar.js`: a function that gives the pose at moment `t`. `Avatar.walkSpeed(avatar)` tells how fast a walk is: a ninja is faster than a zombie. Leave some room around the avatar: somebody who falls over is 260 wide.

`Avatar.outline(parts, '#ffffff', 6)` gives the parts an edge, so a small avatar stands out from the background.

Every game uses the avatar in its own way:

| Game | Your avatar is |
| --- | --- |
| De Kippenschuur | On wanted posters, the scarecrow in the grass field, and on the chicken's menu when it catches you |
| Komeetlus | The pilot of the UFO: circle it, and your avatar flies along for a boost. Also a constellation on the end screen |
| De Bungelbrigade | A VIP on a roof, worth three times the points |
| Gerepareerd! | The hero. When it crashes, *your name*.exe has stopped working |
| Tante Kijkt Niet | The photo on the wall. You can draw a moustache on it, and Auntie turns it around when she catches you |
| Het Wormpjesjournaal | The reporter, who says your name in the news. Without an avatar the game has a reporter of its own |
| Puntkomma! | The developer behind the laptop, with the bug coming closer |
| Lag, Mijn Liefste | Your avatar is a knight frozen into a statue by the lag: your friends push it, turn it and bend its legs, and then it has to walk your route like that. |
| Wiens Benen Heb Ik Aan? | Your avatar sunbathes on the beach next to its bag, while thieving seagulls walk around dressed up as it. |
| Voordringen met Vergunning | Your avatar waits in the queue, falls over in its own way when somebody stands firm, works behind the counter with a moustache after it was helped, and turns into cardboard when you drop out. |
| Tante Aan Een Touwtje | Your avatar sleeps in a heavy armchair on wheels while the others drag it around, and stomps home in its own way when a bump wakes it up. |
| De Stekker Ben Jij | Your avatar is the cord of a kitchen appliance: it hangs from the socket on the screen of a friend, with arms that stretch when the grip gets worse. |
| Het Licht Komt Later | Your avatar is twice in the game: as a giant lighthouse with a lamp in its hand, and as the little captain who has to wait for the light of the others. |
| Is het al vijf uur? | Your avatar is a colleague in the office who keeps looking at the clock. |
| Nog Een Wormpje | The gardener with the watering can, who jumps when you buy something. |
| The chicken on the 404 page | The one who holds up the chicken |

**Add a part.**

1. Draw a PNG in the same frame as the Template part: heads are 200 by 200 pixels with the neck at the bottom, the rest is 300 by 300. Open the Template PNG of that body part to see where the arm or leg starts. Arms and legs have their own folder for left and right, so a part can look different on each side.
2. Put it in the folder of that body part in `docs/assets/AvatarItems/`.
3. Add a line to `ITEMS` in `docs/js/avatar.js`. `set` puts it in a set, for example `Sans` or `Kip`: a set with all 6 parts gets a "Whole set" button. With `color: '#rrggbb'` visitors can change that colour in your PNG, with `skin: '#rrggbb'` that colour follows the skin colour. Does an arm or leg turn around the wrong point? `pivot: [x, y]` gives that part its own joint, in the box of 130 by 260. Super Gerit has three more: `frame` for a PNG that does not fit the Template frame, `pockets` for arms that stay in the pockets, `short` for short legs, and `whole` for parts that only go together (body with arms, or both legs).

## The toolbox

`/gereedschap` has small tools for during work: JSON, Base64 and URL, JWT, UUID, Unix time, regex, colours with a contrast check, cron, a focus clock, "May I deploy?" and a rubber duck. Everything happens in the browser, nothing is sent. With `/gereedschap#cron` you link straight to a tool.

To add a tool, make a link in `<nav class="tool-list">` and a `<section class="tool" id="…">` with the same name in `docs/gereedschap.html`, and put the code in `docs/js/gereedschap.js`. `started.id` runs every time that tool is opened.

The focus clock is in `docs/js/focus.js`. It saves the running block (`localStorage`, key `focus`) and the punch card (`focus-kaart`, the last 500 blocks), so it is still right after a reload or in a second tab.

## Easter eggs

`docs/js/eggs.js` is on every page except the games. It does the achievements, the Konami code, the greeting in the console of the browser and the holidays.

| Egg | Where | File in `docs/js/` |
| --- | --- | --- |
| Achievements | `/prestaties` | `prestaties.js`, the list is in `eggs.js` |
| A chicken to catch | Every page that does not exist | `kip404.js` |
| A loading bar that plays Pong when you click it 3 times | The 404 page and De Kippenschuur | `laadbalk.js` |
| The head on the roof falls asleep. Click on him and he wakes up. It is the Minecraft skin `docs/assets/Home/skin.png`, and on the day of Gear Fifth `skin-gear5.png` (`skin-gear5-blij.png` when he is awake) | Homepage | `wakker.js` |
| The moon grows and somebody in Gear Fifth dances in front of it. Click on him | Homepage, now and then. Or `mieles.luffy()` in the console | `luffy.js` |
| An avatar with the name Mielesgames tries to break the building, and one with the name Bartjebro or Mcgibble is not surprised | Homepage, now and then. Or `mieles.sloop()` in the console, with `'dak'`, `'muur'`, `'vloer'`, `'tpose'`, `'achteruit'`, `'binnen'`, `'tool'`, `'plat'`, `'zitten'`, `'bank'` (the bench next to the building, it stays where it ends up) or `'lag'` | `sloper.js` |
| More friends: an avatar with the name Melvin, MineMax176, Max or Sir Maxalot does memes and horror games, Pejoe programs things, Tomsom999 opens doors, and Super Gerit loves biscuits (click on the one on his head: achievement). When two friends meet they talk | Homepage, now and then. Or `mieles.bart()` with `'bouwen'`, `'tekenen'` (he designed Super Gerit), or with chalk on the wall: `'amogus'`, `'deur'`, `'ladder'`, `'koekje'` or `'kat'`, `mieles.max()` with `'jumpscare'`, `'ur'`, `'buit'` or `'filmpje'`, `mieles.pejoe()` with `'kaart'`, `'doolhof'`, `'ei'`, `'code'`, `'amogus'`, `'uwu'`, `'zwartgat'` (Ctrl+Z: achievement), `'later'`, `'knopje'`, `'kloon'` or `'poes'` (these five: `pejoe.js`), `mieles.tomsom()` with `'kast'`, `'deuren'`, `'psst'`, `'zeszeven'` or `'amogus'`, `mieles.gerit()` with `'koekje'` or `'dief'`, and `mieles.samen('max', 'pejoe')` | `vrienden.js` |
| Friends who do something to the site together. Mielesgames, Pejoe and Bartjebro tape a language that does not exist (Flurps) on the language menu, and it stays there: achievement | Homepage, once per visit at most, when two of them are there. Or `mieles.stunt()` with `'flurps'`, `'memes'`, `'koekjes'`, `'zwaartekracht'`, `'verf'`, `'muis'`, `'letters'`, `'kantel'`, `'afstand'`, `'ramen'`, `'tabblad'` or `'sneeuw'` | `stunts.js`, `flurps.js` |
| A play button that does not belong there. Press it, and you walk down the street yourself: ten coins, two achievements | Homepage, now and then. Pejoe or Mielesgames drops it, or somebody trips over it. Or `mieles.speel()` in the console. With the achievement there is a button on `/prestaties`, and then the head on the roof throws it down (`/#speel`, in `dak.js`) | `speler.js` |
| Bart and Max repair a car | Homepage, sometimes when they meet. Or `mieles.samen('bart', 'max', 'auto')` | `vrienden.js` |
| The homepage has two ends: achievement | Scroll all the way to the left and to the right | `wereld.js` |
| A treasure map in five pieces | `/schat`, from the bottom of `/prestaties` | `schat.js` |
| A teapot | `/418`, from a riddle in the source of the homepage | `theepot.js` |
| A button that does not want to be clicked | Bottom of `/about` | `nietklikken.js` |
| A duck that throws a party when you type "it works", and a shiny UUID (1 in 1000) | `/gereedschap` | `gereedschap.js` |
| A wanted poster of your avatar, with a reward in cookies. The nickname, the crime and the warning fit the parts, colours, name and moves of the avatar | The button on `/avatar` | `gezocht.js`, the texts are in `gezocht-teksten.js` |
| A text adventure | The console: `mieles.start()` | `avontuur.js` |

**Add an achievement.** Add a line to `ACHIEVEMENTS` in `eggs.js`, and call `Eggs.unlock('id')` in the place where you earn it. To give it for opening a page, write `<body data-prestatie="id">`. In the game box, where `eggs.js` is not loaded: `Spellendoos.prize`.

**Use the loading bar in a game.** It needs no other files. `bar.finish()` waits while somebody is playing Pong:

```js
const bar = Laadbalk(element, ['Laden…', 'Loading…']); // Dutch, English
bar.progress(0.4);
bar.finish(() => start());
```

### Holidays

On these days the site looks different. Try one on any day: open the console of the browser and type `mieles.feest('kerst')`. `mieles.feest()` turns it back, and `mieles.feesten()` shows the list. A preview gives no achievements.

| Name | Day | What happens |
| --- | --- | --- |
| `kerst` | 24 to 26 December | Snow, lights, a hat for Sans, and one for your avatar (achievement `kerst`) |
| `oudennieuw` | 31 December and 1 January | Fireworks, and an overview of the games you played that year |
| `aprilfools` | 1 April | The whole site is in chicken language |
| `pasen` | Easter Sunday and Monday | Seven eggs on seven pages |
| `koningsdag` | 27 April | Orange, with bunting |
| `sinterklaas` | 5 December | A poem with the name of your avatar |
| `programmeur` | Day 256 of the year | `<Mielesgames />` |
| `piraat` | 19 September | The site talks like a pirate |
| `gear2` | 23 July | Steam, and everything turns pink |
| `gear3` | 8 April | What you click gets huge |
| `gear4` | 17 January | Everything bounces |
| `gear5` | 6 August | The site is made of rubber, and a click plays drums |

The Gear days are the days these forms first aired in the One Piece anime (2006, 2007, 2016 and 2023).

To add a day, add a line to `DAYS` in `eggs.js`, a function with the same name in `docs/js/feest.js`, and the looks in `docs/css/feest.css` under `.feest-name`. Those two files are only loaded on a holiday.

## The CV

`docs/cv.html` is an empty form: everything in a dashed box (`<mark>`) still has to be filled in. The comment at the top of `<main>` tells how. The button "Saaie versie" shows a plain version, and that one is also used for printing. Until it is done the page is hidden from search engines and nothing links to it, but anyone who types `/cv` can open it.

## De Kippenschuur

The whole game is in `docs/kippenschuur.html`. It loads three.js and two fonts from the internet. These can be added to the URL:

| URL | What it does |
| --- | --- |
| `/kippenschuur?seed=GEHAKT` | Fills in a seed. The same seed gives the same run: maze, items, mutators and events. |
| `/kippenschuur?debug` | Turns on the debug menu (🐞 button or F3) |
| `/kippenschuur#en` or `#nl` | Opens the game in this language, for example for a link in a video |

Every run hangs up one poster of each kind. To add a text to a poster, find `const POSTERS` in the file and add a line to the list `t` of that kind, as `['Nederlands','English']`. Long texts shrink by themselves.

A change to the maze, items, mutators or number of posters also changes the runs of seeds that people already shared.

## View it locally

```
npx serve docs
```

## Put it online

Push to `main`. GitHub Pages serves the `docs/` folder of that branch, so every push to `main` is live within a few minutes. Use another branch for work that is not finished.

This needs one setting on GitHub: Settings > Pages > Deploy from a branch > `main`, folder `/docs`. The folder has to be called `docs`, GitHub Pages does not accept another name.

## Wishlist

- [x] **Avatar creator** on `/avatar`: build your own avatar, a bit like a Mii, and export and import it as JSON. See [Avatars](#avatars).
- [x] **Avatar renderer for other websites**: `docs/js/avatar.js`.
