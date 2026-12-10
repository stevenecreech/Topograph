// Restore the reader's choice before the browser paints either page.
try {
  const theme = localStorage.getItem('math-sites:appearance')
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
} catch {
  // When storage is unavailable, CSS starts with the device's appearance.
}
