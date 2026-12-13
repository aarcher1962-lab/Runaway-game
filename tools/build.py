#!/usr/bin/env python3
"""Builds the arcade from tools/games.json.

For every live game it writes <id>/index.html, game.js, manifest.webmanifest and sw.js,
and it rebuilds the arcade home page (index.html). All script and style URLs get a
version stamp so phones always load matching files after an update.

    python3 tools/build.py          # bump the version and rebuild everything
"""
import json, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / 'tools/games.json').read_text())
vfile = ROOT / 'tools/VERSION'
V = int(vfile.read_text()) + 1 if vfile.exists() else 11
vfile.write_text(str(V))

template = (ROOT / 'tools/game-template.html').read_text()
src_files = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'src').rglob('*.js'))


def importmap():
    imports = {'three': '../lib/three.module.min.js'}
    for f in src_files:
        imports['../' + f] = f'../{f}?v={V}'
    return '<script type="importmap">\n' + json.dumps({'imports': imports}, indent=1) + '\n</script>'


ICONS = {
    'gear': '<svg viewBox="0 0 24 24" class="gicon"><path d="M12 1.5l1.6 2.8 3.1-.9.4 3.2 3 1.2-1.4 2.9 1.9 2.6-2.8 1.6.3 3.2-3.2.1-1.1 3-2.9-1.3-2.6 1.9-1.6-2.8-3.2.3-.1-3.2-3-1.1 1.3-2.9L1.6 9.4l2.8-1.6-.3-3.2 3.2-.1 1.1-3 2.9 1.3z" fill="#ffc21a" stroke="#7a4a00" stroke-width="1.2"/><circle cx="12" cy="12" r="3.2" fill="#7a4a00"/></svg>',
    'egg': '<svg viewBox="0 0 24 24" class="gicon bob"><ellipse cx="12" cy="13" rx="7.5" ry="9.5" fill="#fff1cc" stroke="#5a3418" stroke-width="1.4"/><circle cx="9" cy="10" r="1.8" fill="#4fb35a"/><circle cx="15" cy="14" r="2.2" fill="#4fb35a"/><circle cx="10.5" cy="17" r="1.4" fill="#4fb35a"/></svg>',
    'note': '<svg viewBox="0 0 24 24" class="gicon bob"><path d="M9 18.5a3 3 0 1 1-2-2.8V4l11-2v13.5a3 3 0 1 1-2-2.8V6.5L9 8z" fill="#ffd23a" stroke="#7a4a00" stroke-width="1.2"/></svg>',
    'coin': '<svg viewBox="0 0 24 24" class="gicon"><circle cx="12" cy="12" r="9.5" fill="#ffc21a" stroke="#7a4a00" stroke-width="1.4"/><circle cx="12" cy="12" r="6" fill="none" stroke="#7a4a00" stroke-width="1.2"/></svg>',
}

SW = """// Lets the game work offline once it has been opened. Pages are fetched fresh
// when online; everything else (versioned scripts, art, fonts) comes from the cache.
const CACHE = 'arcade-%(id)s-v%(v)s';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('arcade-%(id)s-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const keep = (res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE).then((cache) => cache.put(req, c)); } return res; };
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(keep).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(keep)));
});
"""

for g in cfg['games']:
    if g['status'] != 'live':
        continue
    d = ROOT / g['id']
    d.mkdir(exist_ok=True)
    esc = lambda s: html.escape(s, quote=True)
    page = (template
            .replace('{{IMPORTMAP}}', importmap())
            .replace('{{TITLE}}', esc(g['title']))
            .replace('{{SHORT}}', esc(g['short']))
            .replace('{{SUBTITLE}}', esc(g['subtitle']))
            .replace('{{DESC}}', esc(g['desc']))
            .replace('{{CHASE}}', esc(g['chase']))
            .replace('{{CURRENCY}}', esc(g['currency']))
            .replace('{{THEME_COLOR}}', g['color'])
            .replace('{{CURRENCY_ICON}}', ICONS[g.get('icon', 'gear')])
            .replace('{{SPLASH}}', (f'<!-- Playbill title card -->\n<div id="splash" class="splash"><img src="poster.jpg?v={V}" alt="{esc(g["title"])} poster"><p>Tap to start</p></div>\n'
                                    if (d / 'poster.jpg').exists() else ''))
            .replace('{{V}}', str(V)))
    (d / 'index.html').write_text(page)
    (d / 'game.js').write_text(
        f"import {{ startGame }} from '../src/main.js';\n"
        f"import {{ {g['export']} }} from '{g['theme']}';\n\n"
        f"startGame({g['export']}, {{ storageKey: {json.dumps(g['storageKey'])}, title: {json.dumps(g['title'])} }});\n")
    (d / 'manifest.webmanifest').write_text(json.dumps({
        'name': g['title'], 'short_name': g['short'], 'id': './', 'start_url': './', 'scope': './',
        'display': 'fullscreen', 'orientation': 'portrait',
        'background_color': g['bg'], 'theme_color': g['color'],
        'icons': [
            {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }, indent=1))
    (d / 'sw.js').write_text(SW % {'id': g['id'], 'v': V})

# ---- arcade home page
cards = []
for g in cfg['games']:
    live = g['status'] == 'live'
    has_poster = live and (ROOT / g['id'] / 'poster.jpg').exists()
    if has_poster:   # real pixel size, so each poster shows whole at its own shape
        from PIL import Image as _I
        pw, ph = _I.open(ROOT / g['id'] / 'poster.jpg').size
    art = (f'<img class="poster" src="{g["id"]}/poster.jpg?v={V}" width="{pw}" height="{ph}" alt="{html.escape(g["title"])} poster">' if has_poster
           else f'<img src="{g["id"]}/icon-192.png" alt="">' if live
           else f'<div class="soonart">{html.escape(g["kid"][0])}</div>')
    cta = (f'<a class="play" href="{g["id"]}/">Play</a>' if live else '<span class="soon">Coming soon</span>')
    cards.append(f'''  <article class="game{'' if live else ' locked'}{' has-poster' if has_poster else ''}" style="--c:{g['card']}">
    {art}
    <div class="info"><small>{html.escape(g['kid'])}'s game</small><h2>{html.escape(g['title'])}</h2><p>{html.escape(g['blurb'])}</p></div>
    {cta}
  </article>''')
hub = (ROOT / 'tools/hub-template.html').read_text()
hub = hub.replace('{{TITLE}}', html.escape(cfg['arcadeTitle'])).replace('{{CARDS}}', '\n'.join(cards))
(ROOT / 'index.html').write_text(hub)
print('built version', V)
