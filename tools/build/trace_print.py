"""The first thing a visitor sees: the site's own thumbprint as hairlines, drawn
from the core outwards while the liquid is still being set up. Inline and moved by
CSS alone, so it starts before any script has arrived."""
import json, math, os

SRC = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "js", "field-data.js")


def simplify(p, tol):
    """Ramer-Douglas-Peucker: drop the points that don't change the line."""
    if len(p) < 3:
        return p
    (x0, y0), (x1, y1) = p[0], p[-1]
    dx, dy = x1 - x0, y1 - y0
    n = math.hypot(dx, dy)
    far, at = 0, 0
    for i in range(1, len(p) - 1):
        d = abs(dx * (p[i][1] - y0) - dy * (p[i][0] - x0)) / n if n else math.hypot(p[i][0] - x0, p[i][1] - y0)
        if d > far:
            far, at = d, i
    if far <= tol:
        return [p[0], p[-1]]
    return simplify(p[: at + 1], tol)[:-1] + simplify(p[at:], tol)


def svg():
    text = open(SRC, encoding="utf-8").read()
    ridges = json.loads(text[text.index("{"): text.rindex("}") + 1])["print"]
    out = []
    for r in ridges:
        x = y = 0
        pts = []
        for i in range(0, len(r), 3):
            x += r[i]
            y += r[i + 1]
            pts.append((x, -y))
        if len(pts) < 6:
            continue
        near = min(math.hypot(px / 0.76, (py + 60) / 1.02) for px, py in pts) / 1000
        if math.hypot(pts[0][0], pts[0][1]) > math.hypot(pts[-1][0], pts[-1][1]):
            pts.reverse()  # every line starts from the end nearest the core
        pts = [(round(a), round(b)) for a, b in simplify(pts, 4)]
        # a curve through the middle of every piece, with the points as its handles
        mid = [(round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2)) for a, b in zip(pts, pts[1:])]
        d = f"M{pts[0][0]} {pts[0][1]}L{mid[0][0]} {mid[0][1]}q" if len(mid) > 1 else f"M{pts[0][0]} {pts[0][1]}L{pts[-1][0]} {pts[-1][1]}"
        d += " ".join(f"{p[0] - a[0]} {p[1] - a[1]} {b[0] - a[0]} {b[1] - a[1]}" for a, p, b in zip(mid, pts[1:], mid[1:]))
        out.append((near, d.replace(" -", "-")))
    out.sort()
    paths = "".join(f'<path style="--r:{near:.2f}" pathLength="1" d="{d}"/>' for near, d in out)
    return f'<svg class="trace" viewBox="-690 -900 1380 1800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{paths}</svg>'


if __name__ == "__main__":
    print(len(svg()))
