(() => {
  const key = 'portfolio-theme';
  let theme;
  try { theme = localStorage.getItem(key); } catch (error) { theme = null; }
  if (theme !== 'dark' && theme !== 'light') {
    theme = 'light';
  }
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F7F9FF' : '#101735');
  let paused = false;
  try { paused = localStorage.getItem('portfolio-motion') === 'paused'; } catch { /* Optional preference storage. */ }
  document.documentElement.dataset.motion = matchMedia('(prefers-reduced-motion: reduce)').matches || paused ? 'paused' : 'running';
})();
