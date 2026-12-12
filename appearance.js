/* Runs in the document head so the first painted page uses its final palette. */
const StudioAppearance = (() => {
  const key = 'shark-studio.appearance.v1';
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const valid = value => value === 'light' || value === 'dark';
  const preview = valid(root.dataset.previewTheme);
  let canStore = true;
  function read() {
    try { return localStorage.getItem(key); }
    catch { canStore = false; return null; }
  }
  function save(value) {
    if (preview) return;
    try { localStorage.setItem(key, value); }
    catch { canStore = false; }
  }
  const stored = read();
  const incoming = new URLSearchParams(location.search).get('appearance');
  let preference = preview ? root.dataset.previewTheme : valid(incoming) ? incoming : valid(stored) ? stored : null;
  if (valid(incoming) && !preview) save(incoming);

  function needsLinkPreference() {
    return !preview && (location.protocol === 'file:' || !canStore);
  }
  function refreshControls() {
    document.querySelectorAll('button[data-appearance]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.appearance === root.dataset.theme));
    });
    if (!needsLinkPreference() || !preference) return;
    // Browsers may isolate storage for each offline HTML file. Carry only the
    // selected appearance to the next internal page, preserving filters and anchors.
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || link.target === '_blank') return;
      const target = new URL(href, location.href);
      if (target.protocol !== location.protocol || target.origin !== location.origin || !target.pathname.endsWith('.html')) return;
      target.searchParams.set('appearance', preference);
      link.href = target.href;
    });
  }
  function apply() {
    const theme = preference || (system.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#253746' : '#dceef6';
    refreshControls();
  }
  apply();
  document.addEventListener('DOMContentLoaded', refreshControls);
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-appearance]');
    if (!button || !valid(button.dataset.appearance)) return;
    preference = button.dataset.appearance;
    save(preference);
    if (needsLinkPreference() || valid(incoming)) {
      const url = new URL(location.href);
      url.searchParams.set('appearance', preference);
      try { history.replaceState(history.state, '', url.href); } catch {}
    }
    apply();
  });
  const systemChanged = () => { if (!preference) apply(); };
  if (system.addEventListener) system.addEventListener('change', systemChanged);
  else system.addListener(systemChanged);
  window.addEventListener('storage', event => {
    if (preview || (event.key !== key && event.key !== null)) return;
    preference = valid(event.newValue) ? event.newValue : null;
    apply();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted || preview) return;
    const latest = read();
    if (canStore) preference = valid(latest) ? latest : null;
    apply();
  });
  return { refreshControls };
})();
