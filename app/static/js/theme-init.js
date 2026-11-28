(() => {
  const key = 'portfolio-theme';
  let theme;
  try { theme = localStorage.getItem(key); } catch (error) { theme = null; }
  if (theme !== 'dark' && theme !== 'light') {
    theme = 'light';
  }
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f8f7f2' : '#1d211f');
})();
