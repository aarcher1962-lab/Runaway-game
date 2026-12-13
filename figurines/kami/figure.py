#!/usr/bin/env python3
"""Kami figurine: a 100 mm, 4-color, 3D-printable figure built from smooth shapes.

Every part is a signed-distance shape. Each voxel goes to one color (higher-priority
parts win), then each color is meshed so the color regions share their boundaries
exactly: no gaps or overlaps for the slicer. Output: a 3MF with one part per color.
Axes: x = her right, y = forward (toward the viewer), z = up. Units: mm.
"""
import numpy as np, zipfile, io, sys
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import trimesh, fast_simplification

VOX = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3
X0, X1, Y0, Y1, Z0, Z1 = -23, 23, -19, 19, -1, 100
xs = np.arange(X0, X1, VOX, dtype=np.float32); ys = np.arange(Y0, Y1, VOX, dtype=np.float32); zs = np.arange(Z0, Z1, VOX, dtype=np.float32)
X, Y, Z = np.meshgrid(xs, ys, zs, indexing='ij')
print('grid', X.shape, X.size / 1e6, 'M voxels')

# ---------------- SDF helpers ----------------
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def ellipsoid(c, r):
    px, py, pz = (X - c[0]) / r[0], (Y - c[1]) / r[1], (Z - c[2]) / r[2]
    return (np.sqrt(px * px + py * py + pz * pz) - 1) * min(r)

def capsule(a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a = np.array(a, np.float32); b = np.array(b, np.float32); ab = b - a
    t = ((X - a[0]) * ab[0] + (Y - a[1]) * ab[1] + (Z - a[2]) * ab[2]) / float(ab @ ab)
    t = np.clip(t, 0, 1)
    dx, dy, dz = X - (a[0] + ab[0] * t), Y - (a[1] + ab[1] * t), Z - (a[2] + ab[2] * t)
    return np.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)

def chain(points, r0, r1, k=0.6):
    d = None
    n = len(points) - 1
    for i in range(n):
        ra = r0 + (r1 - r0) * i / n; rb = r0 + (r1 - r0) * (i + 1) / n
        c = capsule(points[i], points[i + 1], ra, rb)
        d = c if d is None else smin(d, c, k)
    return d

def rbox(c, h, r):
    qx = np.abs(X - c[0]) - (h[0] - r); qy = np.abs(Y - c[1]) - (h[1] - r); qz = np.abs(Z - c[2]) - (h[2] - r)
    out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
    return out + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r

HS = 1.22   # head scale: a slightly bigger head reads younger and friendlier
_XYZ = None
def head_space(on):
    global X, Y, Z, _XYZ
    if on: _XYZ = (X, Y, Z); X, Y, Z = X / HS, Y / HS, 86.5 + (Z - 86.5) / HS
    else: X, Y, Z = _XYZ

def union(*ds): return np.minimum.reduce(ds)
def inter(a, b): return np.maximum(a, b)
def sub(a, b): return np.maximum(a, -b)

# ---------------- the figure ----------------
WHITE, YELLOW, RED, BLACK = 1, 2, 3, 4
label = np.zeros(X.shape, np.uint8); best = np.full(X.shape, -1, np.int16)
def add(pri, mat, d):   # paint this part's voxels unless a higher-priority part already owns them
    m = (d < 0) & (best <= pri)
    label[m] = mat; best[m] = pri

# base: oval stand with a pocket underneath for a 25 mm NFC tag
base = rbox((0, 1.5, 1.75), (20, 15.5, 1.75), 1.2)
base = sub(base, np.maximum(np.sqrt(X * X + (Y - 1.5) ** 2) - 12.9, np.maximum(-1 - Z, Z - 1.2)))   # flat 25.8 x 1.2 mm pocket
add(1, BLACK, base)

# high-top sneakers: black uppers, white soles, toe caps and laces
for sx in (-1, 1):
    x = sx * 4.9
    add(3, WHITE, rbox((x, 2.4, 4.3), (3.25, 7.4, 0.8), 0.6))                                  # sole
    upper = smin(rbox((x, 2.4, 7.0), (3.0, 7.0, 2.4), 1.7), capsule((x, -0.4, 6), (x, -0.4, 13.5), 3.0, 2.6), 1.2)
    add(4, BLACK, upper)
    add(5, WHITE, inter(ellipsoid((x, 8.4, 6.0), (3.4, 2.6, 2.1)), upper - 0.0))               # toe cap
    for i, yy in enumerate((1.6, 3.2, 4.8)):                                                  # laces
        add(5, WHITE, capsule((x - 1.6, yy, 9.6 - i * 0.6 + 0.4), (x + 1.6, yy + 0.4, 9.6 - i * 0.6 + 0.4), 0.42))

# legs in white leggings
for sx in (-1, 1):
    add(6, WHITE, chain([(sx * 3.8, 0, 52), (sx * 4.1, 0.9, 30), (sx * 4.7, -0.2, 12.5)], 4.4, 2.6))

# red tutu: a ruffled, flared skirt with a scalloped hem
theta = np.arctan2(Y, X); rr = np.sqrt(X * X + (Y * 1.15) ** 2)
zt0, zt1 = 33.0, 57.5
f = np.clip((zt1 - Z) / (zt1 - zt0), 0, 1)
radius = 8.4 + 9.0 * f ** 1.1 + (0.45 + 0.9 * f) * np.sin(16 * theta + 2.0 * f)
hem = zt0 + 1.3 * np.sin(9 * theta) + 0.6 * np.sin(23 * theta)
tutu = np.maximum.reduce([rr - radius, hem - Z, Z - zt1])
tutu = smin(tutu, rr - radius + 0.6, 0.3) if False else tutu
add(7, RED, tutu * 0.8)
add(7, RED, ellipsoid((0, 0, 57.0), (8.6, 6.0, 1.6)))   # waistband

# yellow T-shirt (torso + short sleeves) with a red star on the front
torso = smin(ellipsoid((0, 0.2, 67.5), (8.3, 5.3, 7.6)), ellipsoid((0, 0.1, 59.5), (7.0, 4.7, 5.0)), 2.2)
torso = smin(torso, capsule((-6.8, 0, 72.6), (6.8, 0, 72.6), 3.1), 2.0)
add(8, YELLOW, torso)
for sx in (-1, 1):
    add(11, YELLOW, capsule((sx * 8.4, 0, 72.0), (sx * 10.9, -0.6, 67.2), 2.95, 2.65))           # sleeve (covers the upper arm)
# 5-point star (2D star SDF, extruded through the front of the shirt)
def star_sdf(cx, cz, R, ri):
    px, pz = X - cx, Z - cz
    ang = np.arctan2(px, pz); rad = np.sqrt(px * px + pz * pz)
    seg = np.pi / 5
    a = np.mod(ang + seg, 2 * seg) - seg            # fold into one wedge
    # star edge in the folded wedge, from outer point (R at a=0) to inner corner (ri at a=seg)
    ox, oz = 0.0, R; ix, iz = ri * np.sin(seg), ri * np.cos(seg)
    qx, qz = rad * np.sin(np.abs(a)), rad * np.cos(np.abs(a))
    ex, ez = ix - ox, iz - oz
    cross = (qx - ox) * ez - (qz - oz) * ex
    return -cross / np.hypot(ex, ez)
star = inter(star_sdf(0, 66.5, 3.4, 1.45), np.maximum(4.4 - Y, Y - 6.3))
add(9, RED, star)

# skin (white): neck, arms with hands on hips, head with jaw, nose and ears
CZ = 86.5
skin = capsule((0, 0, 74), (0, 0.5, 79.5), 2.8)
for sx in (-1, 1):
    arm = chain([(sx * 8.5, 0, 71.8), (sx * 14.0, -1.6, 62.0), (sx * 8.2, 0.4, 56.4)], 2.35, 1.75, k=0.9)
    hand = ellipsoid((sx * 7.8, 0.6, 56.2), (1.7, 2.1, 2.6))
    skin = union(skin, smin(arm, hand, 0.8))
head_space(True)
head = smin(ellipsoid((0, 0, CZ), (6.7, 7.0, 7.9)), ellipsoid((0, 1.3, CZ - 4.2), (5.0, 5.4, 4.6)), 2.4)
head = smin(head, ellipsoid((0, 7.0, CZ - 1.3), (0.85, 1.0, 1.2)), 0.6)                         # nose
for sx in (-1, 1):
    head = smin(head, ellipsoid((sx * 6.5, -0.6, CZ - 0.6), (0.9, 1.5, 2.1)), 0.5)              # ears
head_space(False)
skin = union(skin, head)
add(10, WHITE, skin)
head_space(True)
for sx in (-1, 1):
    add(11, YELLOW, ellipsoid((sx * 6.9, -0.3, CZ - 2.6), (0.55, 0.55, 0.55)))                   # earrings

# hair: pulled back with a natural hairline, combed strands, ponytail over her right shoulder
shell = ellipsoid((0, -0.3, CZ + 0.3), (7.4, 7.6, 8.6))
hairline = (CZ - 0.5) + 5.0 * np.clip((Y + 1.0) / 7.0, -1.5, 1)       # high at the forehead, low at the nape
hairline = np.where(np.abs(X) > 5.6, np.maximum(hairline, CZ + 1.2 - 2.0 * (Y < -2)), hairline)   # clear of the ears
hair = inter(shell + 0.12 * np.sin(np.arctan2(X, Z - CZ) * 38), hairline - Z)
add(12, YELLOW, hair)
head_space(False)
tie = (3.6 * HS, -7.1 * HS, CZ + 2.6 * HS)
tail = chain([tie, (5.4, -8.0, CZ - 2.0), (7.4, -6.6, CZ - 8.0), (8.6, -3.2, CZ - 13.0), (8.9, 0.4, CZ - 17.0), (8.4, 2.6, CZ - 19.6)], 2.7, 1.05, k=1.0)
add(12, YELLOW, tail)
head_space(True)
tie = (3.6, -7.1, CZ + 2.6)
for sx in (-1, 1):                                                       # eyebrows
    add(13, YELLOW, capsule((sx * 1.2, 6.6, CZ + 2.5), (sx * 3.4, 6.0, CZ + 2.3), 0.42))

# bow: white loops, red knot, on the ponytail tie
bx, by, bz = tie
add(14, WHITE, union(ellipsoid((bx - 2.0, by - 0.9, bz + 0.6), (2.0, 0.9, 1.4)), ellipsoid((bx + 2.0, by - 0.9, bz - 0.6), (2.0, 0.9, 1.4))))
add(15, RED, ellipsoid((bx, by - 0.6, bz), (1.1, 1.0, 1.1)))

# face: almond eyes with highlights, rosy smile
for sx in (-1, 1):
    add(16, BLACK, ellipsoid((sx * 2.5, 6.45, CZ + 0.4), (1.15, 0.7, 0.85)))
    add(17, WHITE, ellipsoid((sx * 2.5 + 0.35, 6.95, CZ + 0.7), (0.32, 0.3, 0.32)))
smile = [(x, 6.3 + 0.35 * (1 - (x / 1.8) ** 2), CZ - 4.0 - 0.6 * (1 - (x / 1.8) ** 2)) for x in np.linspace(-1.8, 1.8, 7)]
add(16, RED, chain(smile, 0.36, 0.36, k=0.2))
head_space(False)

# ---------------- assign each voxel to one color ----------------
print('voxels per color:', {m: int((label == m).sum()) for m in range(5)})

# smooth indicator per color; a color's surface is where it stops being the strongest
ind = [gaussian_filter((label == m).astype(np.float32), 1.1) for m in range(5)]
names = {WHITE: 'White', YELLOW: 'Yellow', RED: 'Red', BLACK: 'Black'}
meshes = {}
for m in (WHITE, YELLOW, RED, BLACK):
    others = np.maximum.reduce([ind[j] for j in range(5) if j != m])
    g = np.pad(ind[m] - others, 1, constant_values=-1)
    v, f, _, _ = marching_cubes(g, 0.0, spacing=(VOX, VOX, VOX))
    v = v + np.array([X0 - VOX, Y0 - VOX, Z0 - VOX])
    v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=0.45)
    mesh = trimesh.Trimesh(v, f, process=True)
    trimesh.smoothing.filter_taubin(mesh, lamb=0.5, nu=-0.53, iterations=12)   # irons out voxel terracing
    mesh.fix_normals()
    meshes[m] = mesh
    print(names[m], len(mesh.faces), 'faces', 'watertight' if mesh.is_watertight else 'open')

# drop the figure so the base sits on z = 0
zmin = min(mm.bounds[0][2] for mm in meshes.values())
for mm in meshes.values(): mm.apply_translation((0, 0, -zmin))

# ---------------- write the 3MF: one object, four colored parts ----------------
COLORS = {WHITE: '#FFFFFFFF', YELLOW: '#F7CF1FFF', RED: '#D7262EFF', BLACK: '#1A1A1AFF'}
objs = []; comps = []
mats = ''.join(f'<base name="{names[m]}" displaycolor="{COLORS[m]}"/>' for m in (WHITE, YELLOW, RED, BLACK))
for i, m in enumerate((WHITE, YELLOW, RED, BLACK)):
    mm = meshes[m]; oid = i + 2
    vs = '\n'.join(f'<vertex x="{a:.3f}" y="{b:.3f}" z="{c:.3f}"/>' for a, b, c in mm.vertices)
    ts = '\n'.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a, b, c in mm.faces)
    objs.append(f'<object id="{oid}" name="Kami - {names[m]}" type="model" pid="1" pindex="{i}"><mesh><vertices>\n{vs}\n</vertices><triangles>\n{ts}\n</triangles></mesh></object>')
    comps.append(f'<component objectid="{oid}"/>')
model = f'''<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Title">Kami figurine</metadata>
<metadata name="Designer">Made for Grandpa's Arcade</metadata>
<resources>
<basematerials id="1">{mats}</basematerials>
{''.join(objs)}
<object id="10" name="Kami figurine" type="model"><components>{''.join(comps)}</components></object>
</resources>
<build><item objectid="10" transform="1 0 0 0 1 0 0 0 1 60 60 0"/></build>
</model>'''
buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
    z.writestr('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
    z.writestr('3D/3dmodel.model', model)
open('Kami_figurine.3mf', 'wb').write(buf.getvalue())
for m, mm in meshes.items(): mm.export(f'part_{names[m]}.stl')
print('height %.1f mm' % max(mm.bounds[1][2] for mm in meshes.values()), '3MF %.1f MB' % (len(buf.getvalue()) / 1e6))
