(() => {
  let light = false;
  try { light = localStorage.getItem('portfolio-theme') === 'light'; } catch { /* Storage is optional. */ }
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').content = light ? '#f7f3ed' : '#101019';
})();
