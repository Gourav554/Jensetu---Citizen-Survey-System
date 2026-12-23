// Applies the saved theme before first paint. A file of its own, because the content security
// policy allows no scripts inside the page. Keep the key in step with ThemeProvider.jsx.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem('jansetu.theme');
  } catch {
    // Storage is blocked: follow the device.
  }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();
