(() => {
  let light = false;
  try { light = localStorage.getItem('portfolio-theme') === 'light'; } catch { /* Storage is optional. */ }
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').content = light ? '#f7f3ed' : '#101019';

  // The parser has finished at "interactive", before deferred scripts run.
  document.addEventListener('readystatechange', () => {
    const template = document.querySelector('template[data-hero-processor]');
    if (!template) return;
    const image = template.content.firstElementChild;
    const syncProcessor = () => {
      const { lightSrcset, darkSrcset } = image.dataset;
      const srcset = document.documentElement.dataset.theme === 'light' ? lightSrcset : darkSrcset;
      if (image.srcset !== srcset) image.srcset = srcset;
    };
    syncProcessor();
    template.replaceWith(image);
    document.addEventListener('portfolio:theme', syncProcessor);
  }, { once: true });
})();
