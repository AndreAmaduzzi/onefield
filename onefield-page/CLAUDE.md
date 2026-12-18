# OneField project page

Static project page for the ICLR 2027 paper "OneField: A Shared Embedding Space for NeRFs and 3D Gaussian Splatting". Plain HTML, CSS and JavaScript: no build step, no framework, no dependencies besides Google Fonts. Keep it that way.

## Files

```
index.html                 all text content and section structure
static/css/style.css       design tokens at the top (colours, fonts), then one block per section
static/js/main.js          interactive parts, one block each (see below)
static/images/             figures and tiles extracted from the submission PDF
  retrieval/{cat}-{nerf|3dgs}-{rank}.webp   rank 00 is the query (Figs. 3 and 7)
  seg/{cat}-{method}.webp                   part segmentation point clouds (Fig. 6)
  method.webp, tsne.webp, vicreg-ablation.webp   figure crops
  og.png                                     1200x630 social preview
.nojekyll                  makes GitHub Pages serve files as-is
```

## Before publishing: fill every TODO

Run `grep -n "TODO" index.html` and resolve each one.

1. **Authors** (`TODO(authors)`): the submission is anonymous, so the hero has placeholder names. Fill names, personal links, affiliation superscripts and affiliations. Then delete the `<p class="note">Placeholder authors...</p>` line. Fill the BibTeX author list too (`Last, First and Last, First`).
2. **Links** (`TODO(links)`): replace `https://arxiv.org/abs/XXXX.XXXXX` (2 places), `https://github.com/ORG/onefield` (4 places), the OpenReview id, and the dataset link in the Dataset section. Set `og:url`, `og:image` and `twitter:image` to absolute URLs of the deployed page.
3. **Acknowledgements** (`TODO(ack)`) in the footer, if any.
4. Search for `XXXX` and `ORG` afterwards to make sure nothing is left.

Keep the other `.note` lines: they mark the hero and the tokenization panels as schematics, which they are.

## Swap in sharper figures (recommended)

The images were extracted from the review PDF. If the original figure sources are available, replace them at the same paths, keeping the file names:

- `method.webp`: export Fig. 2 at about 2400 px wide (WebP or PNG, white background). Update `width`/`height` in `index.html` to the new size.
- `tsne.webp`: Fig. 1 right panel, with its legend.
- Retrieval tiles: 256 to 512 px squares. Scores in `main.js` (`GAL`) come from Figs. 3 and 7; update them if the camera-ready figures change.
- `og.png`: regenerate if the hero changes (screenshot the hero at 1200x630).

## What the scripts do (main.js)

1. **Hero embedding schematic**: synthetic points (seeded, deterministic). Toggle between "format-specific encoders" (two unrelated spaces) and "OneField" (each 3DGS dot inside its NeRF ring). Plays once on load unless the user prefers reduced motion. Not real data: it is labelled as a schematic on the page.
2. **Tokenization explainer**: a small MLP where choosing a neuron shows its token (incoming row + outgoing column), and a Gaussian chair where choosing a Gaussian shows its 14-d token. Matches Sections 3.2 and 3.3 of the paper.
3. **Retrieval gallery**: real tiles and cosine scores; `diff` marks out-of-category hits (red frames in Fig. 7).
4. **Recall@1 bars** (Table 2), **segmentation viewer** (Fig. 6 with per-shape mIoU), **BibTeX copy**.

All numbers on the page are copied from the paper. If the camera-ready changes any number, update both `index.html` (facts strip, tables, prose) and `main.js` (`R1`, `IOU`, `GAL`).

## Local preview

```
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

Same setup as https://andreamaduzzi.github.io/spatial-llana/ : a public repository under the personal account, served by GitHub Pages at `https://andreamaduzzi.github.io/<repo>/`.

1. Create a public repository `andreamaduzzi/onefield` (the repo name becomes the URL path).
2. Push these files to the root of `main` (keep `.nojekyll`).
3. Settings > Pages > Build and deployment > Source: Deploy from a branch > `main` / `(root)` > Save.
4. After a minute the page is live at https://andreamaduzzi.github.io/onefield/ . Every push to `main` redeploys it.
5. If the repo gets another name, update `og:url`, `og:image` and `twitter:image` in `index.html` (they currently point to `andreamaduzzi.github.io/onefield/`).

Then add the page URL to the code repository's README and "About" box, and check the social preview and the page on a phone.

## Conventions

- Colours follow the paper: purple `--nerf` for NeRF, orange `--gs` for 3DGS, teal for outgoing weights. Light and dark themes come from `light-dark()` in `:root`.
- Fonts: Fira Sans (headings, UI, captions) and Source Serif 4 (body).
- Sentence case for headings and buttons. No all-caps labels.
- Every interactive control is a real `<button>` with `aria-pressed` or `aria-selected`, reachable by keyboard; motion respects `prefers-reduced-motion`.
- Images below the fold use `loading="lazy"` and explicit `width`/`height` to avoid layout shift.

## Optional additions

- A teaser or overview video: add a `<figure class="wide"><video controls playsinline muted loop poster="..."><source src="static/videos/overview.mp4" type="video/mp4"></video></figure>` after the facts strip. Encode H.264, 1920x1080, under about 20 MB.
- Real t-SNE in the hero: export 2-D coordinates per object and format, and replace the synthetic `pts` in block 1 of `main.js` (keep `id`, `ci`, `rep`, and set `one` to the coordinates scaled into [-1, 1]).
- An interactive splat viewer (e.g. a WebGL Gaussian splat viewer) for a few dataset objects next to their NeRF renders.
