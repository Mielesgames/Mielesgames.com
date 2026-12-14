# Mielesgames.com

The website [mielesgames.nl](https://mielesgames.nl). Plain HTML and CSS: no framework, nothing to install or build.

| File | Page |
| --- | --- |
| `docs/index.html` | Homepage (`/`) |
| `docs/home.html` | Sends `/home` to the homepage |
| `docs/games.html` | `/games`, the list of games |
| `docs/kippenschuur.html` | `/kippenschuur`, the game De Kippenschuur |
| `docs/about.html` | `/about` |
| `docs/avatar.html` | `/avatar`, unfinished and not in the menu |
| `docs/404.html` | Shown for every unknown URL |

Styling is in `docs/css/`, images are in `docs/assets/`. `docs/CNAME` holds the domain name for GitHub Pages.

## Add a page

Make `docs/something.html` (copy an existing page) and it is available at `/something`. Keep the file name lowercase: `404.html` sends visitors of `/Something` to `/something`. The menu (`<header class="header">`) is in every page, so add the link there too. It is one menu for desktop and phone: `style.css` turns it into a full-screen menu on small screens.

## Add a game

Put the game in `docs/` as one HTML file, for example `docs/mygame.html`. Then copy a card in `docs/games.html` and change the link, the texts and the image. Images of 16:9 fit best and go in `docs/assets/Featured/`.

## De Kippenschuur

The whole game is in `docs/kippenschuur.html`. It loads three.js and two fonts from the internet. These can be added to the URL:

| URL | What it does |
| --- | --- |
| `/kippenschuur?seed=GEHAKT` | Fills in a seed. The same seed gives the same run: maze, items, mutators and events. |
| `/kippenschuur?debug` | Turns on the debug menu (🐞 button or F3) |
| `/kippenschuur#en` or `#nl` | Sets the language |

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
