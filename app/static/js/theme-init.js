(() => {
  let light = false;
  try { light = localStorage.getItem('portfolio-theme') === 'light'; } catch { /* Storage is optional. */ }
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').content = light ? '#f7f3ed' : '#101019';

  const { darkSrcset, lightSrcset, heroSizes } = document.currentScript.dataset;
  if (!darkSrcset) return;
  const currentSrcset = () => document.documentElement.dataset.theme === 'light' ? lightSrcset : darkSrcset;
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.imageSrcset = currentSrcset();
  preload.imageSizes = heroSizes;
  preload.fetchPriority = 'high';
  document.head.append(preload);

  // The parser has finished at "interactive", before deferred scripts run.
  document.addEventListener('readystatechange', () => {
    const template = document.querySelector('template[data-hero-processor]');
    if (!template) return;
    const image = template.content.firstElementChild;
    const syncProcessor = () => {
      const srcset = currentSrcset();
      if (image.srcset !== srcset) image.srcset = srcset;
    };
    syncProcessor();
    template.replaceWith(image);
    document.addEventListener('portfolio:theme', syncProcessor);
  }, { once: true });
})();
