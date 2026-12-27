# Cinematic portfolio review

On desktop, the circuit scene projects original 3D geometry onto Canvas. Its camera and lighting react to pointer movement and scroll position. The renderer caps its resolution and frame rate and pauses when the tab is hidden. On mobile, a 50 KB WebP of the same artwork reacts to scroll through a CSS perspective transform. Separate transform animations move the circuit signals, while the ambient light changes by section. The desktop renderer is skipped on mobile.

The mobile page also defers rendering of large sections outside the viewport and uses the same self-hosted font compressed to WOFF2 (49 KB, down from 137 KB). The project carousel still uses perspective transitions, touch navigation, and the selected project’s backlight.

The header offers Full Motion, Reduced Motion, and Motion Off. The choice persists. A system reduced motion setting keeps Full Motion disabled. Project links and the contact form remain available without JavaScript.

The carousel uses featured CMS records and any uploaded project media. Records without media use labeled illustrations. Seven service cards preselect the corresponding inquiry on the existing form. The database schema and Vercel configuration are unchanged.

## Preview and evidence

Run `python tests/portfolio_v5_preview.py` to start an isolated local preview at `http://127.0.0.1:5025/`. The preview uses an in-memory database.

- `output/portfolio-cinematic/home-1440.png` and `home-390.png` show the full desktop and mobile homepages.
- `output/portfolio-cinematic/motion-demo.webm` records the scene, project carousel and scrolling.
- `output/portfolio-cinematic/browser.json`, `lighthouse-before-mobile.json`, and `lighthouse.json` contain the automated checks and mobile audit comparison.

## Verification

- 92 Flask tests and 8 JavaScript unit tests passed.
- Chromium passed 98 combinations of page, theme and viewport across seven widths from 320 to 1920 px. The browser checks covered autoplay, keyboard and touch navigation, pause, circuit movement, all seven service inquiry links, the inquiry form with CSRF, and no JavaScript.
- A separate Chromium pass checked all three motion settings, saved preferences, simulated hidden-tab suspension, and 31 internal links. External destinations were outside the sweep.
- The separate skills browser suite passed public skill interactions and isolated admin login and editing.
- axe-core reported zero automated violations on five pages.
- Under the same throttled mobile Lighthouse configuration, performance improved from **62 to 93**, LCP from **2.9 s to 2.6 s**, and total blocking time from **1,780 ms to 170 ms**. Accessibility and SEO scored 100 in both runs, with CLS at 0. These are local lab measurements.

## References

- [Bruno Simon’s portfolio](https://bruno-simon.com/) for interaction as a demonstration of craft.
- [Lusion’s portfolio, Communication Arts](https://www.commarts.com/project/36283/lusion) for using lighting and a central visual to carry an interactive scene.
