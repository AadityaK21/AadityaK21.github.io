"""Pictures of the liquid: share cards, the stand-ins for browsers without WebGL
or JavaScript, the favicon and the touch icon.

    python tools/build/pictures.py [cards] [stills] [icons]
    python tools/build/pictures.py films [shape ...]

Films are the short loops shown where there is no graphics card to draw with.
They need ffmpeg as well, and are only made when asked for.

Uses the Chrome or Edge already on the machine (set CHROME to point at another
one) and draws everything with the site's own stylesheet and liquid.js, so the
pictures always match the site. Run it after changing a title, a dek or the look.
Needs Pillow."""
import concurrent.futures as cf
import functools, html, http.server, os, shutil, subprocess, sys, tempfile, threading
from collections import defaultdict
from PIL import Image
import notes

R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TMP = f"_pictures{os.getpid()}"
SEED = 7  # the live print is different for everyone; the pictures all show this one

# where a note title breaks on its card; new notes need a line here if they are long
TITLES = {
    "same-words-different-notes": "Same words,<br>different<br>notes",
    "gpu-waiting-not-working": "My GPU was<br>waiting, not<br>working",
    "gaussian-blur-beat-my-method": "A Gaussian<br>blur beat<br>my method",
}

# file, shape, title, line underneath
CARDS = [
    ("nanoserve", "nanoserve", "nanoserve", "An LLM inference server written from scratch. 1.65&times; the tokens per second of static batching."),
    ("sextant", "sextant", "Sextant", "A mini-Foundry for ships and ports. Every stored value traces back to the row it came from."),
    ("legal-audio", "legal", "Legal audio<br>to notes", "Court recordings into notes, with nothing leaving the machine."),
    ("company-hub", "hub", "Company<br>Hub", "Which LeetCode questions 669 companies really ask, and how often."),
    ("st-bemd", "stbemd", "ST-BEMD", "Splitting fingerprints into layers along their ridges, then testing the test."),
] + [(n["slug"], "sign", TITLES.get(n["slug"], html.escape(n["title"])), html.escape(n["dek"])) for n in notes.NOTES]

STILLS = ["print", "nanoserve", "sextant", "legal", "hub", "stbemd", "speech", "sign"]

PAGE = """<!doctype html><html lang="en" class="js" data-theme="dark"><head><meta charset="utf-8"><link rel="preload" href="/assets/fonts/mona-sans-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/css/site.css">
<style>html,body{{margin:0;background:#000;overflow:hidden}}
.liquid{{position:absolute;inset:0 auto auto 0;width:{w}px;height:{h}px;opacity:1}}
main{{position:absolute;inset:0 auto auto 0;width:{w}px;height:{h}px;z-index:1}}
main.card::before{{content:"";position:absolute;inset:0;background:linear-gradient(to right,#000 8%,#000c 38%,transparent 66%)}}
main.home::before{{content:"";position:absolute;inset:44% 0 0;background:linear-gradient(transparent,#000c 55%,#000)}}
main>div{{position:absolute;left:54px;right:54px}}
.t{{font-family:var(--big);font-stretch:125%;font-weight:500;letter-spacing:-.045em;line-height:.94;color:var(--ink);white-space:nowrap;margin-left:-.045em;font-size:{size}px}}
.d{{margin-top:28px;max-width:18.6em;font-size:28px;line-height:1.34;color:var(--text);text-wrap:pretty}}
.b{{font-family:var(--big);font-stretch:125%;font-weight:550;letter-spacing:-.03em;font-size:24px;color:var(--ink)}}</style></head>
<body><canvas class="liquid"></canvas><main class="{cls}" data-stage="{shape}" data-side="{side}">{inner}</main>
<img src="/_wait/{name}" alt="" width="0" height="0">
<script src="/assets/js/field-data.js"></script><script src="/assets/js/liquid.js"></script>
<script>
// the browser takes its picture once the page has loaded, and /_wait holds that
// back until the liquid is drawn and copied into a plain image
(async function () {{
  var c = document.querySelector("canvas"), im = new Image(), pause = function (ms) {{ return new Promise(function (r) {{ setTimeout(r, ms); }}); }};
  var look = document.createElement("canvas").getContext("2d", {{ willReadFrequently: true }}), bright = 0;
  for (var i = 0; i < 40 && bright < 90; i++) {{ // until there is a picture on it
    await pause(i ? 250 : 2000);
    if (!window.LIQUID) continue;
    LIQUID.freeze({at}); LIQUID.now(); look.drawImage(c, 0, 0, 300, 150); im.src = c.toDataURL("image/png");
    bright = Math.max.apply(null, look.getImageData(0, 0, 300, 150).data.filter(function (_, k) {{ return k % 4 === 1; }}));
  }}
  im.className = "liquid"; await im.decode(); c.replaceWith(im); await Promise.race([document.fonts.ready, pause(1500)]); await pause(100); fetch("/_done/{name}");
}})();
</script></body></html>"""

# name: start and length in seconds. Lengths follow each shape's own rhythm, and
# starts are placed so that the slow drift of the camera is the same at both ends.
FILMS = {"print": (17.44, 10), "nanoserve": (17.44, 10), "sextant": (19.3, 6.25), "legal": (13.35, 18.18), "hub": (16.44, 12), "stbemd": (19.82, 5.24), "speech": (18.44, 8), "sign": (17.44, 10)}
FPS, FADE = 30, 0.6

FILM = """<!doctype html><html lang="en" class="js" data-theme="{theme}"><head><meta charset="utf-8"><link rel="stylesheet" href="/assets/css/site.css">
<style>html,body{{margin:0;overflow:hidden}}.liquid{{opacity:1;width:1600px;height:1000px}}</style></head>
<body><canvas class="liquid"></canvas><main data-stage="{shape}" data-side=""></main>
<script src="/assets/js/field-data.js"></script><script src="/assets/js/liquid.js"></script>
<script>
(async function () {{
  var c = document.querySelector("canvas"), pause = function (ms) {{ return new Promise(function (r) {{ setTimeout(r, ms); }}); }}, posts = [];
  var o = document.createElement("canvas"), x = o.getContext("2d"); o.width = 1440; o.height = 900; x.imageSmoothingQuality = "high";
  var send = function (n, go, b) {{ return fetch("/_frame/{name}/" + String(n).padStart(4, "0"), {{ method: "POST", body: b }}).catch(function (e) {{ if (go > 20) throw e; return pause(100).then(function () {{ return send(n, go + 1, b); }}); }}); }};
  await pause(2500); LIQUID.hand = true; // the print has grown and the shape has arrived
  while (!LIQUID.step({start}, 1 / 30)) await pause(100);
  for (var i = -60; i < {frames}; i++) {{ // the first two seconds only settle the surface
    var s = i / {fps}, t = "{shape}" === "hub" ? 22.44 + 2.5 * Math.sin(2 * Math.PI * s / {length}) : {start} + s;
    LIQUID.step(t, 1 / {fps});
    if (i < 0) {{ if (i % 10 === 0) await pause(0); continue; }}
    x.drawImage(c, 0, 0, 1440, 900);
    posts.push(new Promise(function (r) {{ o.toBlob(r, "image/jpeg", 0.95); }}).then(send.bind(null, i, 0)));
    if (posts.length > 7) await posts.shift(); else await pause(0);
  }}
  await Promise.all(posts); fetch("/_done/{name}");
}})();
</script></body></html>"""

# The opening as liquid.js plays it on a first visit, for browsers without a
# graphics card. It ends at the moment the "print" loop begins, on the same spot of
# the screen, so one runs into the other. Every frame is three moments laid over
# each other, the way a camera would see it.
OPENING = {"open": (1600, 1000, 1440, 900, "null"), "open-tall": (480, 818, 720, 1226, "{yaw: -18, pitch: 50, dist: 6.77, x: 0, y: 0.51}")}
OPEN_FOR = 4.4

OPEN = """<!doctype html><html lang="en" class="js" data-theme="{theme}"><head><meta charset="utf-8"><link rel="stylesheet" href="/assets/css/site.css">
<style>html,body{{margin:0;overflow:hidden}}.liquid{{opacity:1;width:{w}px;height:{h}px}}</style></head>
<body><canvas class="liquid"></canvas><main data-stage="print" data-side=""></main>
<script src="/assets/js/field-data.js"></script><script src="/assets/js/liquid.js"></script>
<script>
LIQUID.hand = true;
(async function () {{
  var c = document.querySelector("canvas"), pause = function (ms) {{ return new Promise(function (r) {{ setTimeout(r, ms); }}); }}, posts = [];
  var o = document.createElement("canvas"), x = o.getContext("2d"); o.width = {pw}; o.height = {ph}; x.imageSmoothingQuality = "high";
  var send = function (n, go, b) {{ return fetch("/_frame/{name}/" + String(n).padStart(4, "0"), {{ method: "POST", body: b }}).catch(function (e) {{ if (go > 20) throw e; return pause(100).then(function () {{ return send(n, go + 1, b); }}); }}); }};
  var from = {start}; LIQUID.open(from, {pose});
  while (!LIQUID.step(from, 1 / 1000)) await pause(100);
  LIQUID.open(from, {pose});
  for (var i = 0; i < {frames}; i++) {{
    for (var k = 0; k < 3; k++) {{ LIQUID.step(from + (i + k / 3) / {fps}, 1 / 3 / {fps}); x.globalAlpha = 1 / (k + 1); x.drawImage(c, 0, 0, {pw}, {ph}); }}
    posts.push(new Promise(function (r) {{ o.toBlob(r, "image/jpeg", 0.95); }}).then(send.bind(null, i, 0)));
    if (posts.length > 7) await posts.shift(); else await pause(0);
  }}
  await Promise.all(posts); fetch("/_done/{name}");
}})();
</script></body></html>"""

FROZEN = {"hub": 0.4, "sextant": 3.4, "legal": 15.5, "stbemd": 1.5, "speech": 2.6}  # the moment of its loop each shape is shown at

ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="{r}" fill="#000"/><g fill="none" stroke="#f5f4f0" stroke-width="6" stroke-linecap="round"><path d="M12 45V31a20 20 0 0 1 40 0v8"/><path d="M22 52V31a10 10 0 0 1 20 0v20"/><path d="M32 32v22" stroke="#ff4d12"/></g></svg>
"""


def card(name, shape, title, dek):
    lines = title.split("<br>")
    size = min(150, int(5.1 * 150 / max(len(x) for x in lines) * 1.32), 330 // len(lines) + 20, 118)
    inner = f'<div class="b" style="top:44px">Aaditya Kumawat</div><div style="bottom:50px"><div class="t">{title}</div><div class="d">{dek}</div></div>'
    return PAGE.format(w=1200, h=630, size=size, name=name, at=FROZEN.get(shape, 6), cls="card", shape=shape, side="r", inner=inner)


def home():
    inner = '<div style="bottom:44px"><div class="d" style="margin:0 0 20px;max-width:none">I build machine learning systems from scratch,<br>then check every number until it holds up.</div><div class="t">Aaditya Kumawat</div></div>'
    return PAGE.format(w=1200, h=630, size=129, name="home", at=6, cls="home", shape="print", side="", inner=inner)


def still(shape):
    return PAGE.format(w=1600, h=1000, size=0, name="still-" + shape, at=FROZEN.get(shape, 6), cls="", shape=shape, side="", inner="")


def chrome():
    for c in [os.environ.get("CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", shutil.which("google-chrome"), shutil.which("chromium")]:
        if c and os.path.exists(c):
            return c
    raise SystemExit("No Chrome or Edge found. Set CHROME to its path.")


def shoot(url, out, w, h, scale=2):
    # In a taller window than needed: the window size includes the browser's own
    # frame, so the picture is cropped back afterwards. With reduced motion on,
    # liquid.js draws one settled frame instead of animating.
    prof = tempfile.mkdtemp(prefix="pic-")
    try:
        subprocess.run([chrome(), "--headless=new", f"--user-data-dir={prof}", "--no-first-run", "--hide-scrollbars", "--force-prefers-reduced-motion", "--enable-gpu", "--ignore-gpu-blocklist",
                        "--default-background-color=00000000", f"--force-device-scale-factor={scale}", f"--window-size={w + 40},{h + 200}", f"--screenshot={out}", url],
                       check=True, timeout=22, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        shutil.rmtree(prof, ignore_errors=True)
    return Image.open(out).crop((0, 0, w * scale, h * scale))


def main():
    want = set(sys.argv[1:]) or {"cards", "stills", "icons"}
    tmp = os.path.join(R, TMP)
    os.makedirs(tmp, exist_ok=True)
    os.makedirs(os.path.join(R, "assets/og"), exist_ok=True)

    drawn = defaultdict(threading.Event)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_POST(self):  # one frame of a film
            _, _, name, n = self.path.split("/")
            os.makedirs(os.path.join(tmp, name), exist_ok=True)
            open(os.path.join(tmp, name, n + ".jpg"), "wb").write(self.rfile.read(int(self.headers["Content-Length"])))
            self.send_response(204)
            self.end_headers()

        def do_GET(self):
            kind, _, name = self.path[1:].partition("/")
            if kind not in ("_wait", "_done"):
                return super().do_GET()
            drawn[name].set() if kind == "_done" else drawn[name].wait(30)
            self.send_response(204)
            self.end_headers()

    http.server.ThreadingHTTPServer.request_queue_size = 128  # many frames arrive at once
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=R))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    def picture(name, page, out, w, h, size, quality, scale=2):
        open(os.path.join(tmp, name + ".html"), "w", encoding="utf-8").write(page)
        for go in range(4):  # a headless browser sometimes stalls or misses the frame; ask again
            drawn[name].clear()
            try:
                im = shoot(f"http://127.0.0.1:{srv.server_port}/{TMP}/{name}.html?q=0&seed={SEED}", os.path.join(tmp, name + ".png"), w, h, scale)
            except (subprocess.TimeoutExpired, FileNotFoundError):
                continue
            part = im.crop((im.width * 6 // 10 if name.startswith("card") else 0, 0, im.width, im.height // 2))  # clear of the words
            if max(b for _, b in part.convert("RGB").getextrema()) > 120:
                break
        else:
            raise SystemExit(f"{name}: no picture after four tries")
        out = os.path.join(R, out)
        im = im.resize(size, Image.LANCZOS)
        if out.endswith(".png"):
            im.save(out, optimize=True)
        else:
            im.convert("RGB").save(out, quality=quality, **({"method": 6} if out.endswith(".webp") else {"optimize": True, "progressive": True, "subsampling": 0}))
        return f"{os.path.relpath(out, R)}  {os.path.getsize(out) // 1024} KB"

    def film(shape, theme):
        name = f"film-{shape}-{theme}"
        if shape in OPENING:
            w, h, pw, ph, pose = OPENING[shape]
            page = OPEN.format(name=name, theme=theme, w=w, h=h, pw=pw, ph=ph, pose=pose, start=FILMS["print"][0] + FADE - OPEN_FOR, frames=round(OPEN_FOR * FPS), fps=FPS)
        else:
            start, length = FILMS[shape]
            frames = round((length + FADE) * FPS)
            page = FILM.format(name=name, shape=shape, theme=theme, start=start, length=length, frames=frames, fps=FPS)
        open(os.path.join(tmp, name + ".html"), "w", encoding="utf-8").write(page)
        prof = tempfile.mkdtemp(prefix="film-")
        ch = subprocess.Popen([chrome(), "--headless=new", f"--user-data-dir={prof}", "--no-first-run", "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist", "--force-device-scale-factor=1", "--window-size=1640,1200",
                               "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
                               "--remote-debugging-port=0", f"http://127.0.0.1:{srv.server_port}/{TMP}/{name}.html?q=0&seed={SEED}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            if not drawn[name].wait(100):
                raise SystemExit(f"{name}: not finished after 100 s")
        finally:
            ch.kill()
            ch.wait()
            shutil.rmtree(prof, ignore_errors=True)
        out = os.path.join(R, "assets/film", shape + ("-light" if theme == "light" else "") + ".mp4")
        # the end of a loop fades into its beginning, so there is no seam
        body = "null" if shape in OPENING else f"split[a][b];[a]trim=end={FADE},setpts=PTS-STARTPTS[head];[b]trim=start={FADE},setpts=PTS-STARTPTS[body];[body][head]xfade=duration={FADE}:offset={length - FADE:.3f}"
        color = "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,hqdn3d=1.5:1.5:4:4,format=yuv420p"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(tmp, name, "%04d.jpg"), "-filter_complex", f"[0:v]{color},{body},format=yuv420p[v]", "-map", "[v]", "-an",
                        "-c:v", "libx264", "-preset", "medium", "-crf", "28", "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out], check=True)
        return f"{os.path.relpath(out, R)}  {os.path.getsize(out) // 1024} KB"

    if "films" in want:
        os.makedirs(os.path.join(R, "assets/film"), exist_ok=True)
        shapes = [s for s in [*OPENING, *FILMS] if s in want] or [*OPENING, *FILMS]
        try:
            with cf.ThreadPoolExecutor(3) as ex:
                for line in ex.map(lambda j: film(*j), [(s, t) for s in shapes for t in ("dark", "light")]):
                    print(line, flush=True)
        finally:
            srv.shutdown()
            shutil.rmtree(tmp, ignore_errors=True)
        return

    jobs = []
    if "cards" in want:
        jobs.append(("home", home(), "og.jpg", 1200, 630, (1200, 630), 86))
        jobs += [("card-" + slug, card("card-" + slug, shape, title, dek), f"assets/og/{slug}.jpg", 1200, 630, (1200, 630), 86) for slug, shape, title, dek in CARDS]
    if "stills" in want:
        jobs += [("still-" + s, still(s), f"assets/img/still-{s}.webp", 1600, 1000, (1600, 1000), 74, 1) for s in STILLS]
    if "icons" in want:
        open(os.path.join(R, "favicon.svg"), "w", newline="\n").write(ICON.format(r=12))
        for name, r, px in (("favicon", 12, 64), ("apple-touch-icon", 0, 180)):
            jobs.append((name, "<!doctype html><style>*{margin:0}svg{display:block;width:512px;height:512px}</style>" + ICON.format(r=r), name + ".png", 512, 512, (px, px), 0))
    try:
        with cf.ThreadPoolExecutor(3) as ex:
            for line in ex.map(lambda j: picture(*j), jobs):
                print(line)
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
