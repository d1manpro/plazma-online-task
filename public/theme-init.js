// Runs before styles and React to apply the stored palette on the first paint.
(() => {
  let theme = 'dark'
  try {
    if (localStorage.getItem('buyer-theme') === 'light') theme = 'light'
  } catch {
    // The default also applies when storage is blocked.
  }

  document.documentElement.dataset.theme = theme
})()
