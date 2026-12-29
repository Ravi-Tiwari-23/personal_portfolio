(() => {
  const key = 'portfolio-theme';
  let theme;
  try { theme = localStorage.getItem(key); } catch (error) { theme = null; }
  if (theme !== 'dark' && theme !== 'light') {
    theme = 'dark';
  }
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f7f3ed' : '#101019');

  const lightProcessor = document.querySelector('[data-light-processor]');
  if (lightProcessor) {
    const syncProcessor = () => {
      lightProcessor.media = document.documentElement.dataset.theme === 'light' ? 'all' : 'not all';
    };
    syncProcessor();
    document.addEventListener('portfolio:theme', syncProcessor);
  }
})();
