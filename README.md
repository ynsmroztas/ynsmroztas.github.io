# mitsec, ynsmroztas.github.io

Personal site of Yunus Emre Öztaş (mitsec): writeups, CVE research and tools.

The pages at the repo root are generated. Edit `src/`, then run:

```
node build.mjs
```

No dependencies. Commit the result and GitHub Pages publishes `main`.

| Path | What it holds |
| --- | --- |
| `src/cases.json` | Title, summary, CVE, tags, date and order of every writeup |
| `src/content/<slug>.html` | Body of each writeup |
| `src/content/tr/<slug>.html` | The same body in Turkish. Code, links and images must match, the build checks it |
| `src/link-check/` | Example manifest and assetlinks.json for the deep link check. The tool itself is `assets/js/link-check.js` |
| `assets/js/figures.js` | The moving figures in the Android research notes, computed in the page |
| `src/content/tr/meta.json` | Turkish title, intro, description and the four steps |
| `src/site.json` | Profiles, X posts, CVE table, Hall of Fame, homepage picks |
| `src/repos.json` | Tool list shown when the GitHub API cannot be reached |
| `src/og.py` | Renders share images into `assets/og/` (run after adding a writeup) |
| `src/css/`, `assets/js/` | Design and behaviour. `assets/css/` is generated |
| `src/css/motion.css` | Everything that moves. Loaded when the system or the visitor allows motion |
| `src/themes.mjs` | The three themes (Carbon, Thermal, Phosphor) and how the source palette maps to them |
| `src/img/`, `src/photos.py` | Drawings and photos before tinting; output goes to `assets/t/<theme>/` |
| `src/lion.json` | The lion mark |
| `live-session.html` | AndroScope walkthrough, edited by hand |

Add a writeup: put the body in `src/content/` and its Turkish version in `src/content/tr/`, add an entry to `src/cases.json`, build, render the share image, commit.

Contact: `m.i.t@mit.tc`. Disclosure: `/security.txt`. Custom domain steps: `DOMAIN.md`.

Earlier versions stay in the history of `main`: `139fe20` is the last page set before the redesign, `4f1a226` the Astro site. Text from the Astro site that is not on the current pages is in `src/legacy/astro/`.
