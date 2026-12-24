# leonardotemporal.dev

My portfolio, in English and Spanish: **[leonardotemporal.dev](https://leonardotemporal.dev/en/)** · [Leer en español](README.es.md)

[![The cover of the site: my name over a wave of dots](portfolio/public/share.png)](https://leonardotemporal.dev/en/)

I trained a classifier that reads a product description and predicts its Mexican tax category. The cover draws its lab test: each of the 5,277 dots is one product. The switch sends the doubtful cases to a person, and the wave parts in two to show what the model keeps and what it hands over.

## What is inside

- **Astro 7, built to static files.** Preact runs only the interactive pieces.
- **The cover is WebGL2**, with a 2D drawing for browsers without it. The dots step aside under the cursor.
- **One page per featured project**, with a drawing that follows the step being read.
- **It works without the extras:** less motion, no scripts and keyboard only all lead to the same content.
- **One layout from 320 to 3440 pixels**, in a light and a dark theme.

| Folder | Contents |
|---|---|
| `portfolio/src` | Pages, drawings and styles |
| `portfolio/src/scripts` | The dots, the theme sweep and the step-by-step drawings |
| `specs/portafolio` | What the site must do, one numbered requirement per line (in Spanish) |
| `tests` | Browser tests; each one names the requirement it covers |
| `tools` | The release gate and the picture for social networks |

## How it is checked

The tests drive a real Chrome with Playwright. They read the pixels of the cover, walk the site by keyboard and run axe for accessibility.

Before each release, `tools/distribution.mjs` goes through the built files. It stops if it finds a file that is not on the list, a contact other than mine, a link to an unknown address, a private word or data hidden in the picture.

## Run it

You need Node 24 and pnpm 11.

```sh
pnpm install
mkdir profile
echo you@example.com > profile/work-email.local.txt
pnpm dev
```

The site reads the contact address from that file. The tests and the release gate compare the site with my own résumés and a private list of words, so they only run on my computer.

## Credits

- Three components come from [React Bits](https://reactbits.dev), under [their licence](portfolio/src/reactbits/LICENSE.md).
- The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the [SIL Open Font License](portfolio/src/fonts/LICENSE).
- The theme sweep follows a pattern by rudrodip (theme-toggle-effect, MIT).

The rest of the code is here to be read. My texts, my name and my résumés are not licensed for reuse.
