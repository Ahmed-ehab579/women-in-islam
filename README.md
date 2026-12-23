# Women in Islam

Website for the book *Women in Islam versus Women in the Judaeo-Christian Tradition: The Myth & the Reality* by Dr. Sherif Abdel Azeem.

**Live:** https://ahmed-ehab579.github.io/women-in-islam/

Plain HTML, CSS and JavaScript, with no build step. The 3D book uses Three.js (loaded from a CDN).

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk does not work, because the scripts are ES modules.

## Structure

| Path | What it holds |
|---|---|
| `index.html` | The page |
| `css/` | `story.css` (page), `menu.css` (phone menu), `desk-index.css` (desktop index), `contact.css` |
| `js/` | `main.js` (scroll story), `book.js` (3D book), `chapters.js` (chapter data), menus, contact form |
| `assets/` | Images, icons, page-turn sounds |
