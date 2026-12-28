"""Grow the synthetic thumbprint that the site is drawn with, and pack the
Company Hub counts next to it. Writes assets/js/field-data.js.

The print is not anyone's. An orientation field with two cores and two deltas
(the Sherlock-Monro zero-pole model) steers a bank of Gabor filters over random
noise until ridges appear; the ridges are then thinned to lines and stored as
short polylines with a thickness at every point.

    python tools/build/print_data.py [path/to/company-counts.json]

Needs numpy and scipy. Only run it to change the print; the output is committed.
"""
import json, os, sys
import numpy as np
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets", "js", "field-data.js")
W, H, LAM = 400, 540, 11.0
rng = np.random.default_rng(21)


def orientation():
    y, x = np.mgrid[0:H, 0:W]
    z = (x - W / 2) / W + 1j * (H * 0.47 - y) / W
    cores = [0.012 + 0.050j, -0.010 - 0.085j]
    deltas = [-0.40 - 0.47j, 0.43 - 0.43j]
    th = sum(np.angle(z - c) for c in cores) - sum(np.angle(z - d) for d in deltas)
    return th / 2, z


def grow(theta):
    n = 36
    k = np.arange(-17, 18)
    ky, kx = np.meshgrid(k, k, indexing="ij")
    shape = (H + 34, W + 34)
    banks = []
    for i in range(n):
        a = np.pi * i / n
        u = -kx * np.sin(a) - ky * np.cos(a)      # across the ridge (image y points down)
        v = kx * np.cos(a) - ky * np.sin(a)
        g = np.exp(-(u ** 2 / (2 * (0.42 * LAM) ** 2) + v ** 2 / (2 * (0.62 * LAM) ** 2))) * np.cos(2 * np.pi * u / LAM)
        g -= g.mean()
        g /= np.abs(g).sum()
        banks.append(np.fft.rfft2(g, shape))
    idx = np.mod(theta, np.pi) / np.pi * n
    lo = np.floor(idx).astype(int) % n
    fr = idx - np.floor(idx)
    img = rng.normal(size=(H, W)) * 0.6
    for _ in range(34):
        F = np.fft.rfft2(img, shape)
        stack = np.stack([np.fft.irfft2(F * b, shape)[17:17 + H, 17:17 + W] for b in banks])
        a = np.take_along_axis(stack, lo[None], 0)[0]
        b = np.take_along_axis(stack, ((lo + 1) % n)[None], 0)[0]
        img = np.tanh((a * (1 - fr) + b * fr) * 5.5)
    return img


def thin(b):
    """Zhang-Suen thinning, vectorised."""
    b = np.pad(b.astype(np.uint8), 1)
    while True:
        changed = 0
        for step in (0, 1):
            p = [np.roll(b, s, (0, 1)) for s in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            s = sum(p)
            t = sum(((p[i] == 0) & (p[(i + 1) % 8] == 1)).astype(np.uint8) for i in range(8))
            if step == 0:
                c = (p[0] * p[2] * p[4] == 0) & (p[2] * p[4] * p[6] == 0)
            else:
                c = (p[0] * p[2] * p[6] == 0) & (p[0] * p[4] * p[6] == 0)
            kill = (b == 1) & (s >= 2) & (s <= 6) & (t == 1) & c
            changed += int(kill.sum())
            b[kill] = 0
        if not changed:
            return b[1:-1, 1:-1]


def trace(sk):
    pts = set(map(tuple, np.argwhere(sk)))
    nb = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, -1), (-1, 1)) if (p[0] + dy, p[1] + dx) in pts]
    deg = {p: len(nb(p)) for p in pts}
    used, lines = set(), []

    def walk(start):
        line, cur = [start], start
        used.add(start)
        while True:
            nxt = [q for q in nb(cur) if q not in used]
            if not nxt:
                return line
            if len(line) > 1:  # keep going straight through junctions
                d = np.subtract(line[-1], line[max(0, len(line) - 6)])
                nxt.sort(key=lambda q: -np.dot(d, np.subtract(q, cur)))
            cur = nxt[0]
            used.add(cur)
            line.append(cur)

    for p in sorted(pts, key=lambda p: deg[p]):
        if p not in used:
            lines.append(walk(p))
    return [l for l in lines if len(l) > 14]


def main():
    theta, z = orientation()
    img = grow(theta)
    up = ndi.zoom(img, 2, order=3)
    y, x = np.mgrid[0:H * 2, 0:W * 2]
    # the contact patch of a thumb: rounder at the tip, a little ragged at the edge
    cx, cy = W, H * 0.985
    dx = (x - cx) / (W * 0.93)
    dy = (y - cy) / np.where(y < cy, H * 0.94, H * 0.955)
    wob = ndi.gaussian_filter(rng.normal(size=dx.shape), 26)
    wob /= np.abs(wob).max()
    r = (np.abs(dx) ** 2.35 + np.abs(dy) ** 2.35) ** (1 / 2.35) + 0.045 * wob
    ink = (up > 0.0) & (r < 1)
    sk = thin(ink)
    dist = ndi.distance_transform_edt(ink)
    press = ndi.gaussian_filter(rng.normal(size=dx.shape), 34)
    press = press / np.abs(press).max()
    lines = trace(sk)
    out = []
    for l in lines:
        a = np.array(l, float)
        w = np.array([dist[int(p[0]), int(p[1])] for p in l])
        for c in (0, 1):
            a[:, c] = ndi.gaussian_filter1d(a[:, c], 3.2, mode="nearest")
        w = ndi.gaussian_filter1d(w, 6, mode="nearest")
        keep = list(range(0, len(a), 7))
        if keep[-1] != len(a) - 1:
            keep.append(len(a) - 1)
        pl = []
        for i in keep:
            yy, xx = a[i]
            pr = press[int(l[i][0]), int(l[i][1])]
            edge = np.clip((1 - r[int(l[i][0]), int(l[i][1])]) / 0.16, 0.25, 1)
            pl += [int(round((xx - W) / H * 1000)), int(round((H - yy) / H * 1000)),
                   int(np.clip(round(w[i] / LAM * 34 * (1 + 0.42 * pr) * edge), 2, 20))]
        out.append(pl)
    n = sum(len(p) // 3 for p in out)
    seg = sum(np.hypot(np.diff(p[0::3]), np.diff(p[1::3])).sum() for p in out) / 1000
    print("ridges", len(out), "points", n, "length", round(seg, 1))
    counts = []
    if len(sys.argv) > 1:
        counts = json.load(open(sys.argv[1]))
    elif os.path.exists(OUT):
        counts = json.loads(open(OUT).read().split("FIELD_DATA=", 1)[1].rstrip(";\n"))["companies"]
    # delta-code the polylines, it roughly halves the file
    enc = []
    for p in out:
        q, px, py = [], 0, 0
        for i in range(0, len(p), 3):
            q += [p[i] - px, p[i + 1] - py, p[i + 2]]
            px, py = p[i], p[i + 1]
        enc.append(q)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write("/* Generated by tools/build/print_data.py */\nwindow.FIELD_DATA=" + json.dumps({"print": enc, "companies": counts}, separators=(",", ":")) + ";\n")
    print("wrote", OUT, os.path.getsize(OUT))
    if os.environ.get("PREVIEW"):
        from PIL import Image, ImageDraw
        im = Image.new("L", (820, 1000), 240)
        d = ImageDraw.Draw(im)
        for p in out:
            for i in range(0, len(p) - 3, 3):
                d.line([410 + p[i] * .48, 500 - p[i + 1] * .48, 410 + p[i + 3] * .48, 500 - p[i + 4] * .48], fill=30, width=max(1, round(p[i + 2] * .42)))
        im.save(os.environ["PREVIEW"])


if __name__ == "__main__":
    main()
