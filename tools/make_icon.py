#!/usr/bin/env python3
"""Renders a game's app icons from its 3D runner (needs Playwright + a local server).
   python3 tools/make_icon.py abel http://localhost:8123 '#7cc8ff'"""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
gid, base, bg = sys.argv[1], sys.argv[2], sys.argv[3]
k = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0   # runner's size (e.g. 0.88 for a smaller kid)
out = pathlib.Path(__file__).resolve().parent.parent / gid
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 512, 'height': 512})
        await pg.goto(f'{base}/{gid}/')
        await pg.wait_for_function('window.game && !document.getElementById("loading")', timeout=30000)
        await pg.evaluate(f"""() => {{
          document.querySelectorAll('.screen, #hud').forEach((e) => (e.style.display = 'none'));
          game.scene.background = null; game.renderer.setClearColor('{bg}');
          game.scene.fog.far = 1e4; game.scene.fog.near = 1e4;
          game.scene.children.forEach((c) => {{ if (!c.isLight && c !== game.player.group) c.visible = false; }});
          game.zoneLook.forEach((l) => (l.backdrop.visible = false));
          const f = game.frame.bind(game);
          game.frame = (dt) => {{ f(dt); game.camera.fov = 40; game.camera.aspect = 1; game.camera.updateProjectionMatrix();
            game.camera.position.set(0.45 * {k}, 1.98 * {k}, -2.15 * {k}); game.camera.lookAt(0, 1.8 * {k}, 0); game.renderer.render(game.scene, game.camera); }};
        }}""")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(out / '_raw.png'))
        await b.close()
asyncio.run(main())
raw = Image.open(out / '_raw.png').convert('RGB')
def rounded(img, size, pad=0.0):
    canvas = Image.new('RGB', (size, size), bg)
    inner = int(size * (1 - 2 * pad))
    canvas.paste(img.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    return canvas
rounded(raw, 512).save(out / 'icon-512.png')
rounded(raw, 192).save(out / 'icon-192.png')
rounded(raw, 512, pad=0.1).save(out / 'icon-maskable-512.png')
(out / '_raw.png').unlink()
print('icons written to', out)
