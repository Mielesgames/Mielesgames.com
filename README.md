# Mielesgames.com

The website [mielesgames.nl](https://mielesgames.nl). Plain HTML, CSS and a little JavaScript: no framework, nothing to install or build.

| File | Page |
| --- | --- |
| `docs/index.html` | Homepage (`/`) |
| `docs/home.html` | Sends `/home` to the homepage |
| `docs/games.html` | `/games`, the arcade where you pick a game |
| `docs/kippenschuur.html` | `/kippenschuur`, the game De Kippenschuur |
| `docs/about.html` | `/about` |
| `docs/avatar.html` | `/avatar`, unfinished and not in the menu |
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

On a first visit the site follows the language of the browser. A choice in the menu is saved in the browser (`localStorage`, key `language`), so it is not in the URL. `docs/js/site.js` does this, and De Kippenschuur uses the same key.

## Add a game

1. Put the game in `docs/` as one HTML file, for example `docs/mygame.html`. To use the language of the site, read `localStorage.getItem('language')`, which is `nl`, `en` or empty.
2. Put an image of 16:9 in `docs/assets/Featured/`, and a few screenshots of 16:9 in `docs/assets/Screenshots/`.
3. Copy these three parts in `docs/games.html`, and change the texts, the images and the links. The name `mygame` has to be the same everywhere:

| Part | Change |
| --- | --- |
| `<li><a href="#kippenschuur">` in the list | `#mygame`. Put it in the place of a `???` |
| `<article class="machine" id="kippenschuur">` | `id="mygame"`, and `popovertarget="mygame-info"` on the gold button |
| `<div class="window game-info" id="kippenschuur-info">` | `id="mygame-info"`, also in `aria-labelledby`, the title and the close button |

The window can have any number of screenshots: copy or remove a `<figure class="slide">`. With `/games#mygame` you link straight to a game.

## The homepage

The homepage is the arcade from the outside, and `/games` is the inside. To show another game behind the glass next to the door, change the link and the images of `<a class="case now-playing">` in `docs/index.html`.

The pixel art is in `docs/assets/Home/` and the style is in `docs/css/home.css`. Sans sits on the bench and stands up when you click him (`docs/js/home.js`), his images are in `docs/assets/Sans/`.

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

- [ ] **Avatar creator** on `/avatar`: build your own avatar, a bit like a Mii, and export and import it as JSON.
  - The page now only shows the template character.
  - An avatar has 6 parts: head, torso, left arm, right arm, left leg and right leg. The images are in `docs/assets/AvatarItems/`, one folder per part.
  - Every part could belong to a collection, for example "SANS" or "Mii". The old Angular version had a start of this list in `client/src/app/Models/characterParts.interface.ts` (commit `885b493`).
- [ ] **Avatar renderer for other websites**: one `.js` file that anyone can import on their own website to show an avatar, using the JSON from the avatar creator.
