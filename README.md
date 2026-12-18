# Mielesgames.com

The website [mielesgames.nl](https://mielesgames.nl). Plain HTML, CSS and a little JavaScript: no framework, nothing to install or build.

| File | Page |
| --- | --- |
| `docs/index.html` | Homepage (`/`) |
| `docs/home.html` | Sends `/home` to the homepage |
| `docs/games.html` | `/games`, the arcade where you pick a game |
| `docs/kippenschuur.html` | `/kippenschuur`, the game De Kippenschuur |
| `docs/komeetlus.html` | `/komeetlus`, the game Komeetlus (Comet Loop) |
| `docs/bungelbrigade.html` | `/bungelbrigade`, the game De Bungelbrigade (The Dangle Brigade) |
| `docs/gerepareerd.html` | `/gerepareerd`, the game Gerepareerd! (Fixed It!) |
| `docs/tantekijktniet.html` | `/tantekijktniet`, the game Tante Kijkt Niet (Auntie's Not Looking) |
| `docs/about.html` | `/about` |
| `docs/avatar.html` | `/avatar`, the fitting room where you build your avatar |
| `docs/404.html` | Shown for every unknown URL |

Styling is in `docs/css/`, scripts are in `docs/js/`, images are in `docs/assets/`. `docs/CNAME` holds the domain name for GitHub Pages.

## Add a page

Make `docs/something.html` (copy an existing page) and it is available at `/something`. Keep the file name lowercase: `404.html` sends visitors of `/Something` to `/something`. The menu (`<header class="header">`) is in every page, so add the link there too. It is one menu for desktop and phone: `style.css` turns it into a full-screen menu on small screens.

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
| `<article class="machine" id="kippenschuur">` | `id="mygame"`, and `popovertarget="mygame-info"` on the gold button |
| `<div class="window game-info" id="kippenschuur-info">` | `id="mygame-info"`, also in `aria-labelledby`, the title and the close button |

The window can have any number of screenshots: copy or remove a `<figure class="slide">`. With `/games#mygame` you link straight to a game.

The machines stand in a row that you scroll through (`docs/js/games.js`). The covered machines with a `?` before the first and after the last game fill the rest of the screen by themselves.

## The homepage

The homepage is the arcade from the outside, and `/games` is the inside. To show another game behind the glass next to the door, change the link and the images of `<a class="case now-playing">` in `docs/index.html`.

The pixel art is in `docs/assets/Home/` and the style is in `docs/css/home.css`. Sans sits on the bench and stands up when you click him (`docs/js/home.js`), his images are in `docs/assets/Sans/`.

## Avatars

On `/avatar` visitors build an avatar from 6 parts: head, torso, right arm, left arm, right leg and left leg. It is saved in the browser (`localStorage`, key `avatar`) and can be exported and imported as a `.json` file.

`docs/js/avatar.js` knows all parts and draws an avatar. The page itself is `docs/avatar.html`, `docs/js/avatar-editor.js` and `docs/css/avatar.css`.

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

`Avatar.outline(parts, '#ffffff', 6)` gives the parts an edge, so a small avatar stands out from the background.

Every game uses the avatar in its own way:

| Game | Your avatar is |
| --- | --- |
| De Kippenschuur | On wanted posters, the scarecrow in the grass field, and on the chicken's menu when it catches you |
| Komeetlus | A constellation on the end screen |
| De Bungelbrigade | A VIP on a roof, worth three times the points |
| Gerepareerd! | The hero. When it crashes, *your name*.exe has stopped working |
| Tante Kijkt Niet | The photo on the wall, which Auntie turns around when she catches you |

**Add a part.**

1. Draw a PNG in the same frame as the Template part: heads are 200 by 200 pixels with the neck at the bottom, the rest is 300 by 300. Open the Template PNG of that body part to see where the arm or leg starts. Arms and legs have their own folder for left and right, so a part can look different on each side.
2. Put it in the folder of that body part in `docs/assets/AvatarItems/`.
3. Add a line to `ITEMS` in `docs/js/avatar.js`. `set` puts it in a set, for example `Sans` or `Kip`: a set with all 6 parts gets a "Whole set" button. With `color: '#rrggbb'` visitors can change that colour in your PNG, with `skin: '#rrggbb'` that colour follows the skin colour.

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
