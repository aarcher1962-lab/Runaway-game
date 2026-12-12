// "Add to Home Screen" and "Bookmark" buttons.
// Browsers only let a page *offer* installation (Chrome/Edge/Samsung on Android and
// desktop); everywhere else, and for bookmarks always, we show short how-to steps.
const $ = (id) => document.getElementById(id);

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });

const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const isMac = /Mac/.test(navigator.platform) && !isIOS;
const isFirefox = /Firefox|FxiOS/.test(ua);
const isSamsung = /SamsungBrowser/.test(ua);
const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;

const shareIcon = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11v9h12v-9" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
const dots = '<b>⋮</b>';

function help(title, steps) {
  $('saveTitle').textContent = title;
  $('saveSteps').innerHTML = steps.map((s) => `<li>${s}</li>`).join('');
  $('saveHelp').classList.remove('hidden');
}

export function setupSaving({ title }) {
  if (!$('installBtn')) return;
  // Offline play + installability
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  if (standalone()) $('installBtn').classList.add('hidden');

  $('installBtn').onclick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      try { const r = await installPrompt.userChoice; if (r.outcome === 'accepted') $('installBtn').classList.add('hidden'); } catch {}
      installPrompt = null;
      return;
    }
    if (isIOS) help('Add to Home Screen', [
      `Tap the <b>Share</b> button ${shareIcon} at the bottom (or top) of Safari.`,
      'Scroll down and tap <b>Add to Home Screen</b>.',
      `Tap <b>Add</b>. ${title} now has its own icon and opens full screen.`,
    ]);
    else if (isAndroid) help('Add to Home Screen', [
      `Tap the menu ${isSamsung ? '<b>☰</b>' : dots} in the corner of the browser.`,
      `Tap <b>${isFirefox ? 'Install' : 'Add to Home screen'}</b>${isFirefox ? '' : ' (it may say <b>Install app</b>)'}.`,
      `Tap <b>Add</b> or <b>Install</b>. Look for the ${title} icon on your home screen.`,
    ]);
    else help('Install the game', [
      'In Chrome or Edge, click the <b>install</b> icon at the right end of the address bar, or open the menu and choose <b>Cast, save and share → Install page as app</b>.',
      'Safari on a Mac: choose <b>File → Add to Dock</b>.',
      `${title} then opens in its own window, like an app.`,
    ]);
  };

  $('bookmarkBtn').onclick = () => {
    if (isIOS) help('Bookmark it', [
      `Tap the <b>Share</b> button ${shareIcon}.`,
      'Tap <b>Add Bookmark</b> (or <b>Add to Favorites</b> to see it every time you open a new tab).',
      'Tap <b>Save</b>.',
    ]);
    else if (isAndroid) help('Bookmark it', [
      `Tap the menu ${dots} in the corner of the browser.`,
      'Tap the <b>☆ star</b> at the top of the menu.',
      'Find it later under <b>Bookmarks</b> in the same menu.',
    ]);
    else help('Bookmark it', [
      `Press <b>${isMac ? '⌘ Cmd' : 'Ctrl'} + D</b> and click <b>Done</b>. In the <b>Folder</b> list, pick <b>Bookmarks bar</b> (Chrome/Edge) or <b>Favorites</b> (Safari).`,
      `Don't see the bookmarks bar? Press <b>${isMac ? '⌘ Cmd + Shift' : 'Ctrl + Shift'} + B</b> to show it.`,
      `Now ${title} is one click away at the top of the browser.`,
    ]);
  };
  $('saveOk').onclick = () => $('saveHelp').classList.add('hidden');
}
