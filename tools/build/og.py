"""Share cards, favicon, touch icon and the no-JavaScript thumbprint.

    python tools/build/og.py

Uses the Chrome or Edge already on the machine (set CHROME to point at another
one), and draws the cards with the site's own stylesheet and field.js, so they
always match the site. Run it after changing a title, a dek or the look."""
import concurrent.futures as cf
import functools, html, http.server, json, os, shutil, subprocess, tempfile, threading
from PIL import Image
import notes

R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TMP = "_og"
# where a note title breaks on its card; new notes need a line here if they are long
TITLES = {
    "same-words-different-notes": "Same words,<br>different notes",
    "gpu-waiting-not-working": "My GPU was<br>waiting, not<br>working",
    "gaussian-blur-beat-my-method": "A Gaussian blur<br>beat my method",
}

# file, shape, ground, title, line underneath
CARDS = [
    ("og.png", "print", "paper", "", "ML systems, built from scratch,<br>then checked until every number holds."),
    ("assets/og/nanoserve.png", "nanoserve", "ink", "nanoserve", "An LLM inference server written from scratch. 1.65&times; the tokens per second of static batching."),
    ("assets/og/sextant.png", "sextant", "ink", "Sextant", "A mini-Foundry for ships and ports. Every stored value traces back to the row it came from."),
    ("assets/og/legal-audio.png", "legal", "ink", "Legal audio<br>to notes", "Court recordings into notes, with nothing leaving the machine."),
    ("assets/og/company-hub.png", "hub", "ink", "Company<br>Hub", "Which LeetCode questions 669 companies really ask, and how often."),
    ("assets/og/st-bemd.png", "stbemd", "ink", "ST-BEMD", "Splitting fingerprints into layers along their ridges, and testing the test."),
] + [(f"assets/og/{n['slug']}.png", "print", "paper", TITLES.get(n["slug"], html.escape(n["title"])), html.escape(n["dek"])) for n in notes.NOTES]

PAGE = """<!doctype html><html class="js" data-theme="dark"><head><meta charset="utf-8"><link rel="preload" href="/assets/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/css/site.css">
<style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
main{{width:1200px;height:630px;padding:56px 60px 52px;display:grid;grid-template-columns:minmax(0,1fr) {side}px;column-gap:28px;grid-template-rows:minmax(0,1fr) auto;row-gap:20px;background:var(--paper)}}
.a{{align-self:center;position:relative;z-index:2}}
h1.t{{font-size:{size}px;font-weight:800;font-stretch:62%;line-height:.88;letter-spacing:-.012em;margin:0;white-space:nowrap}}
h1.name{{font-size:167px}}
.d{{font-size:{small}px;line-height:1.28;font-weight:500;color:var(--text);margin:30px 0 0;max-width:17.5em;text-wrap:pretty}}
.f{{position:absolute;right:60px;top:{top}px;width:{side}px;height:{tall}px}} .f .slot{{height:100%}}
.b{{grid-column:1;grid-row:2;white-space:nowrap;font-size:25px;font-weight:600;color:var(--stamp);position:relative;z-index:2}}
</style></head><body><main class="{ground}"{ink}><div class="a">{title}<p class="d">{dek}</p></div>
<div class="f"><div class="slot" data-form="{form}"></div></div><div class="b">{by}</div></main>
<script src="/assets/js/field-data.js"></script><script src="/assets/js/field.js"></script></body></html>"""

ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="54" y2="0"><stop offset="0" stop-color="#40b0ff"/><stop offset=".5" stop-color="#e2e8ff"/><stop offset="1" stop-color="#ff5c9e"/></linearGradient></defs><rect width="64" height="64" rx="{r}" fill="#000"/><g fill="none" stroke="url(#g)" stroke-width="6" stroke-linecap="round"><path d="M12 45V31a20 20 0 0 1 40 0v8"/><path d="M22 52V31a10 10 0 0 1 20 0v20"/><path d="M32 32v22" stroke="#ff5a14"/></g></svg>
"""


def page(card):
    _, form, ground, title, dek = card
    plain = title.replace("<br>", " ")
    if title:
        size = 104 if title.count("<br>") > 1 else 190 if len(plain) <= 7 else 164 if len(plain) <= 11 else 128 if form != "print" else 116
        head = f'<h1 class="t">{title}</h1>'
    else:
        size, head = 0, '<h1 class="name"><span>Aaditya</span> <span>Kumawat</span></h1>'
    side, tall = (400, 500) if form == "print" else (520, 470)
    return PAGE.format(size=size, title=head, dek=dek, form=form, ground=ground, side=side, tall=tall, top=(630 - tall) // 2, small=32 if ground == "ink" or not title else 29,
                       ink=" data-ink" if ground == "ink" else "", by="aadityakumawat.me" if not title else "Aaditya Kumawat &nbsp; aadityakumawat.me")


def chrome():
    for c in [os.environ.get("CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", shutil.which("google-chrome"), shutil.which("chromium")]:
        if c and os.path.exists(c):
            return c
    raise SystemExit("No Chrome or Edge found. Set CHROME to its path.")


def shoot(url, out, w, h):
    # Shot at 2x and in a taller window than needed: the window size includes the
    # browser's own frame, so main() crops it back and scales it down.
    prof = tempfile.mkdtemp(prefix="og-")
    try:
        subprocess.run([chrome(), "--headless=new", f"--user-data-dir={prof}", "--no-first-run", "--hide-scrollbars", "--force-prefers-reduced-motion",
                        "--default-background-color=00000000", "--force-device-scale-factor=2", f"--window-size={w},{h + 160}", "--virtual-time-budget=4000", f"--screenshot={out}", url],
                       check=True, timeout=40, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        shutil.rmtree(prof, ignore_errors=True)


def thumbprint_svg():
    """The same ridges field.js draws, as a plain image for browsers without JavaScript."""
    raw = open(os.path.join(R, "assets/js/field-data.js"), encoding="utf-8").read()
    ridges, by_width = json.loads(raw.split("FIELD_DATA=", 1)[1].rstrip().rstrip(";"))["print"], {}
    for r in ridges:
        x = y = 0
        pts, ws = [], []
        for i in range(0, len(r), 3):
            x, y = x + r[i], y + r[i + 1]
            pts.append(f"{272 + x * 0.33:.0f} {340 - y * 0.33:.0f}")
            ws.append(r[i + 2])
        by_width.setdefault(round(sum(ws) / len(ws) * 0.4 * 2) / 2, []).append("M" + " ".join(pts))
    with open(os.path.join(R, "assets/img/print.svg"), "w", encoding="utf-8", newline="\n") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 544 680" fill="none" stroke="#2d1c93" stroke-linecap="round" stroke-linejoin="round">'
                + "".join(f'<path stroke-width="{w:g}" d="{"".join(d)}"/>' for w, d in sorted(by_width.items())) + "</svg>\n")


def main():
    thumbprint_svg()
    open(os.path.join(R, "favicon.svg"), "w", newline="\n").write(ICON.format(r=12))
    tmp = os.path.join(R, TMP)
    os.makedirs(tmp, exist_ok=True)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=R))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_port}/{TMP}/"
    jobs = []
    try:
        for i, c in enumerate(CARDS):
            open(os.path.join(tmp, f"{i}.html"), "w", encoding="utf-8").write(page(c))
            jobs.append((f"{base}{i}.html", os.path.join(R, c[0]), 1200, 630))
        for name, r, px in (("favicon.png", 12, 64), ("apple-touch-icon.png", 0, 180)):
            open(os.path.join(tmp, name + ".html"), "w").write(f"<!doctype html><style>*{{margin:0}}svg{{display:block;width:512px;height:512px}}</style>" + ICON.format(r=r))
            jobs.append((f"{base}{name}.html", os.path.join(R, name), 512, 512))
        with cf.ThreadPoolExecutor(4) as ex:
            list(ex.map(lambda j: shoot(*j), jobs))
        for name, px in (("favicon.png", 64), ("apple-touch-icon.png", 180)):
            p = os.path.join(R, name)
            Image.open(p).crop((0, 0, 1024, 1024)).resize((px, px), Image.LANCZOS).save(p, optimize=True)
        for c in CARDS:  # few colours, so a palette halves the size
            p = os.path.join(R, c[0])
            Image.open(p).crop((0, 0, 2400, 1260)).resize((1200, 630), Image.LANCZOS).convert("RGB").quantize(96, dither=Image.Dither.NONE).save(p, optimize=True)
            print(c[0], os.path.getsize(p))
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
