"""Light on the page around and under the reading stone, as a ratio against the open page.

python blender/light_ratio.py <out.png> [size=1024] [dirs=96] [oversample=3]

A forward ray trace of the key light through the dome (same profile, IOR and key direction as dome.py):
every ray that misses the dome lands where it was going, every ray that meets it is refracted in (Fresnel
weighted), walks to the page, and leaves through the side wall if it gets there first. Summed over the disc of the
key, that gives the soft contact shadow, the dark ring where light was bent away and the caustic where it landed.
Cycles was tried first (shadow caustics, sun and area key): it lost most of the transmitted light, see NOTES.md.

Output channels: R = ratio up to 1 (shadow), G = sqrt((ratio - 1) / 4) (light above the open page), B = ratio / 4.
Row 0 of the PNG is the top of the page (+Y).
"""
import sys, math, time
import numpy as np
from PIL import Image

OUT = sys.argv[1]
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
NDIR = int(sys.argv[3]) if len(sys.argv) > 3 else 96
OVER = int(sys.argv[4]) if len(sys.argv) > 4 else 3

IOR = 1.56
Z0, HC = 0.09, 0.52
RHO = (1 + HC * HC) / (2 * HC)
ZC = Z0 + HC - RHO
KEY = np.array([-0.42, 0.38, 0.82]); KEY /= np.linalg.norm(KEY)
KEY_ANGLE = 16.0
HALF = 1.8
AMBIENT = 0.40      # share of the page light that does not come from the key

t0 = time.time()
# directions on the disc of the key (sunflower pattern: even coverage, no banding)
u = np.cross(KEY, [0, 0, 1.0]); u /= np.linalg.norm(u)
v = np.cross(KEY, u)
rad = math.tan(math.radians(KEY_ANGLE / 2))
dirs = []
for i in range(NDIR):
    r = rad * math.sqrt((i + 0.5) / NDIR)
    a = i * 2.39996323
    d = KEY + u * r * math.cos(a) + v * r * math.sin(a)
    dirs.append(-d / np.linalg.norm(d))          # travelling from the light to the page

# Rays are defined by where they would land on the open page. Only the ones aimed near the dome can meet it:
# the rest land where they aim, so the open page is 1 and the trace only moves light around.
acc = np.ones(SIZE * SIZE, dtype=np.float64)
step = 2 * HALF / (SIZE * OVER)
xs = np.arange(-1.25, 1.85, step) + step / 2      # the shadow falls towards +x, -y
ys = np.arange(-1.85, 1.25, step) + step / 2
gx, gy = np.meshgrid(xs, ys)
gx = gx.ravel(); gy = gy.ravel()


def splat(px, py, w):
    fx = (px + HALF) / (2 * HALF) * SIZE - 0.5
    fy = (HALF - py) / (2 * HALF) * SIZE - 0.5
    ix = np.floor(fx).astype(np.int64); iy = np.floor(fy).astype(np.int64)
    tx = fx - ix; ty = fy - iy
    for dx, dy, ww in ((0, 0, (1 - tx) * (1 - ty)), (1, 0, tx * (1 - ty)), (0, 1, (1 - tx) * ty), (1, 1, tx * ty)):
        x = ix + dx; y = iy + dy
        ok = (x >= 0) & (x < SIZE) & (y >= 0) & (y < SIZE)
        acc[:] += np.bincount(y[ok] * SIZE + x[ok], weights=(w * ww)[ok], minlength=SIZE * SIZE)


def refract(d, nrm, eta):
    """d, nrm: (N,3), nrm against d. Returns the refracted direction, the transmittance and a total-reflection mask."""
    cosi = -(d * nrm).sum(1)
    k = 1 - eta * eta * (1 - cosi * cosi)
    tir = k < 0
    cost = np.sqrt(np.clip(k, 0, None))
    t = eta * d + (eta * cosi - cost)[:, None] * nrm
    # unpolarised Fresnel
    n1, n2 = (1.0, IOR) if eta < 1 else (IOR, 1.0)
    rs = ((n1 * cosi - n2 * cost) / (n1 * cosi + n2 * cost + 1e-12)) ** 2
    rp = ((n1 * cost - n2 * cosi) / (n1 * cost + n2 * cosi + 1e-12)) ** 2
    return t, 1 - 0.5 * (rs + rp), tir


for d in dirs:
    # each ray is defined by where it would land on the open page
    o = np.stack([gx, gy, np.zeros_like(gx)], 1)
    D = np.broadcast_to(d, o.shape)
    hit = np.zeros(len(gx), dtype=bool)
    P = np.zeros_like(o); N = np.zeros_like(o)
    # sphere cap: |o + s d - c|^2 = rho^2, first hit coming from above (most negative s along d from the page point)
    oc = o - np.array([0, 0, ZC])
    b = (oc * D).sum(1)
    c = (oc * oc).sum(1) - RHO * RHO
    disc = b * b - c
    ok = disc > 0
    s = -b - np.sqrt(np.clip(disc, 0, None))
    ps = o + s[:, None] * D
    cap = ok & (ps[:, 2] >= Z0)
    P[cap] = ps[cap]; N[cap] = (ps[cap] - np.array([0, 0, ZC])) / RHO; hit |= cap
    # side wall: x^2 + y^2 = 1, 0 <= z <= Z0, entry point
    a2 = D[:, 0] ** 2 + D[:, 1] ** 2
    b2 = o[:, 0] * D[:, 0] + o[:, 1] * D[:, 1]
    c2 = o[:, 0] ** 2 + o[:, 1] ** 2 - 1
    disc2 = b2 * b2 - a2 * c2
    ok2 = disc2 > 0
    s2 = (-b2 - np.sqrt(np.clip(disc2, 0, None))) / a2
    pw = o + s2[:, None] * D
    wall = ok2 & ~cap & (pw[:, 2] >= 0) & (pw[:, 2] < Z0)
    P[wall] = pw[wall]; N[wall] = np.stack([pw[wall, 0], pw[wall, 1], np.zeros(wall.sum())], 1); hit |= wall

    w0 = np.full(len(gx), 1.0 / (OVER * OVER * NDIR))
    splat(gx[hit], gy[hit], -w0[hit])                           # light taken from where it was going

    p = P[hit]; nr = N[hit]; dd = D[hit]; ww = w0[hit]
    t, T, _ = refract(dd, nr, 1 / IOR)
    ww = ww * T
    s = p[:, 2] / -t[:, 2]
    land = p + s[:, None] * t
    inside = land[:, 0] ** 2 + land[:, 1] ** 2 <= 1
    splat(land[inside, 0], land[inside, 1], ww[inside])
    # the rest reaches the side wall from inside first
    p = p[~inside]; t = t[~inside]; ww = ww[~inside]
    a3 = t[:, 0] ** 2 + t[:, 1] ** 2
    b3 = p[:, 0] * t[:, 0] + p[:, 1] * t[:, 1]
    c3 = p[:, 0] ** 2 + p[:, 1] ** 2 - 1
    s3 = (-b3 + np.sqrt(np.clip(b3 * b3 - a3 * c3, 0, None))) / a3
    q = p + s3[:, None] * t
    nin = -np.stack([q[:, 0], q[:, 1], np.zeros(len(q))], 1)   # wall normal, against the ray
    t2, T2, tir = refract(t, nin, IOR)
    out = ~tir
    s4 = q[out, 2] / -t2[out, 2]
    l2 = q[out] + s4[:, None] * t2[out]
    splat(l2[:, 0], l2[:, 1], (ww * T2)[out])
    # total reflection: back into the dome, on to the page
    refl = t[tir] - 2 * (t[tir] * nin[tir]).sum(1)[:, None] * nin[tir]
    s5 = q[tir, 2] / -refl[:, 2]
    l3 = q[tir] + s5[:, None] * refl
    splat(l3[:, 0], l3[:, 1], ww[tir])

key = acc.reshape(SIZE, SIZE)
ratio = AMBIENT + (1 - AMBIENT) * key
img = np.zeros((SIZE, SIZE, 3), dtype=np.float64)
img[:, :, 0] = np.clip(ratio, 0, 1)
img[:, :, 1] = np.sqrt(np.clip((ratio - 1) / 4, 0, 1))
img[:, :, 2] = np.clip(ratio / 4, 0, 1)
Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(OUT)
print(f"ratio min {ratio.min():.3f} max {ratio.max():.3f} p99 {np.percentile(ratio, 99):.3f} corner {ratio[4, 4]:.3f} in {time.time() - t0:.1f}s")
