# Cinematic portfolio review

The homepage pairs a responsive processor illustration with one animated orbital trail. The trail runs in Full motion and stops outside the viewport or when the tab is hidden. The headline passes through websites, web apps, and automations once, then settles on websites. Assistive technology gets one stable heading. The processor stays visible with JavaScript disabled and when motion is reduced or turned off. On phones, the smaller artwork and compact featured cards bring a real case study into view sooner. Interior pages keep their existing decorative canvas.

The processor artwork was made with the built-in ImageGen tool. Dark mode uses the [480-pixel](../app/static/images/hero-processor-480.webp) and [960-pixel](../app/static/images/hero-processor-960.webp) versions. Light mode uses a daylight edit with a transparent backdrop in [480-pixel](../app/static/images/hero-processor-light-480.webp) and [960-pixel](../app/static/images/hero-processor-light-960.webp) sizes.

> Use case: stylized-concept. Asset: premium software developer portfolio hero artwork, landscape 4:3. One imagined desktop processor, floating in an exploded isometric technical assembly with three clearly separated square layers: a smoky translucent lavender glass lid, a warm peach-lit silicon tile, and a graphite ceramic circuit substrate with precise etched electronics. Subject angled toward camera, centered, contained with ample dark space at all edges, fills about 65 percent of frame. Elegant editorial product photography with crisp physically plausible reflections, subtle violet rim lighting, deep nearly-black violet studio environment, restrained warm peach glow, clean large forms and small refined machining details. A tiny far background haze only, the backdrop is quiet for animated overlays added in code. Sophisticated and minimal, no text, no digits, no labels, no icons, no UI, no watermark, no frame.

> Use case: lighting-weather. Asset: the light-theme artwork for the existing software portfolio hero. Reference image is the edit target. Relight this exact exploded isometric processor for a warm ivory daylight webpage. Keep the three-layer geometry, orientation, centering, relative scale and clear separation of the reference. Give the upper translucent glass lid a defined lavender edge, the middle silicon tile softly lit brushed peach-copper, and the lowest circuit substrate cool muted slate-lavender ceramic with precise trace detail. Bright softbox illumination above and left for an editorial hardware product render. Use real transparent alpha everywhere around the complete object, between its separated layers, and outside at the edges; no backdrop, no vignette, no plinth, no floor or reflection. Keep the silhouette intact, no black fringe, restrained sheen with ample detail on ivory. Landscape 4:3 with the same generous margins as the reference. No text, logos, graphic overlays, or watermark.

The mobile page also defers rendering of large sections outside the viewport and uses the same self-hosted font compressed to WOFF2 (49 KB, down from 137 KB). The project carousel still uses perspective transitions, touch navigation, and the selected project’s backlight.

The footer offers Full motion, Less motion, and Motion off. The choice persists. A system reduced motion setting keeps Full motion disabled. Project links and the contact form remain available without JavaScript.

The carousel uses featured CMS records and any uploaded project media. Records without media use labeled illustrations. Seven service cards preselect the corresponding inquiry on the existing form. The database schema and Vercel configuration are unchanged.

## Preview and evidence

Run `python tests/portfolio_v5_preview.py` to start an isolated local preview at `http://127.0.0.1:5025/`. The preview uses an in-memory database.

- `output/portfolio-cinematic/home-1440.png` and `home-390.png` show the full desktop and mobile homepages.
- `output/portfolio-cinematic/motion-demo.webm` records the scene, project carousel and scrolling.
- `output/portfolio-cinematic/browser.json`, `lighthouse-before-mobile.json`, and `lighthouse.json` contain the automated checks and mobile audit comparison.

## Original cinematic release verification

- 92 Flask tests and 8 JavaScript unit tests passed.
- Chromium passed 98 combinations of page, theme and viewport across seven widths from 320 to 1920 px. The browser checks covered autoplay, keyboard and touch navigation, pause, circuit movement, all seven service inquiry links, the inquiry form with CSRF, and no JavaScript.
- A separate Chromium pass checked all three motion settings, saved preferences, simulated hidden-tab suspension, and 31 internal links. External destinations were outside the sweep.
- The separate skills browser suite passed public skill interactions and isolated admin login and editing.
- axe-core reported zero automated violations on five pages.
- Under the same throttled mobile Lighthouse configuration, performance improved from **62 to 93**, LCP from **2.9 s to 2.6 s**, and total blocking time from **1,780 ms to 170 ms**. Accessibility and SEO scored 100 in both runs, with CLS at 0. These are local lab measurements.

## References

- [Bruno Simon’s portfolio](https://bruno-simon.com/) for interaction as a demonstration of craft.
- [Lusion’s portfolio, Communication Arts](https://www.commarts.com/project/36283/lusion) for using lighting and a central visual to carry an interactive scene.
