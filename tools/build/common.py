import os

SITE = "https://aadityakumawat.me"
EMAIL = "aaditya@aadityakumawat.me"
EMAIL2 = "aaditya.kumawat21@gmail.com"
GITHUB = "https://github.com/AadityaK21"
LINKEDIN = "https://www.linkedin.com/in/aaditya-kumawat-9588012b2/"
X_HANDLE = os.environ.get("X_HANDLE", "")  # the Twitter (X) name without the @; while it is empty the bird stays off the site
X = f"https://x.com/{X_HANDLE}" if X_HANDLE else ""
CODEFORCES = "https://codeforces.com/profile/codeleon"
ORCID = "https://orcid.org/0009-0001-2877-2219"
CV = "/assets/Aaditya_Kumawat_CV.pdf"
VERSION = "17"
THEME_FIRST = "dark"  # what a new visitor sees: "dark" (black metal) or "light" (white porcelain)

ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10.5M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
DOWN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v9.5M4.2 7.8 8 11.6l3.8-3.8M3 14.2h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
COPY = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.8 3.4V3.2a1.2 1.2 0 0 0-1.2-1.2H3.6a1.2 1.2 0 0 0-1.2 1.2v6a1.2 1.2 0 0 0 1.2 1.2h.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
THEME = '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 14.2V9.6a7 7 0 0 1 14 0v2.6"/><path d="M6.5 16.6V9.7a3.5 3.5 0 0 1 7 0v6.6"/><path d="M10 10v7.4"/></g></svg>'
BACK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M13.5 8H3M7 4 3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'


# the marks of the four places a visitor can go (GitHub, LinkedIn and the bird are from Bootstrap Icons, MIT)
MARKS = {
    "bird": '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5.026 15c6.038 0 9.341-5.003 9.341-9.334q0-.212-.006-.422A6.7 6.7 0 0 0 16 3.542a6.7 6.7 0 0 1-1.889.518 3.3 3.3 0 0 0 1.447-1.817 6.5 6.5 0 0 1-2.087.793A3.286 3.286 0 0 0 7.875 6.03a9.32 9.32 0 0 1-6.767-3.429 3.29 3.29 0 0 0 1.018 4.382A3.3 3.3 0 0 1 .64 6.575v.045a3.29 3.29 0 0 0 2.632 3.218 3.2 3.2 0 0 1-.865.115 3 3 0 0 1-.614-.057 3.28 3.28 0 0 0 3.067 2.277A6.6 6.6 0 0 1 .78 13.58a6 6 0 0 1-.78-.045A9.34 9.34 0 0 0 5.026 15"/></svg>',
    "in": '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4.943 13.394V6.169H2.542v7.225zM3.743 5.182c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z"/></svg>',
    "git": '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
    "cv": '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.6h5.2L12.6 5v8.2a1.2 1.2 0 0 1-1.2 1.2H4.6a1.2 1.2 0 0 1-1.2-1.2V2.2M9 1.8V5.2h3.4M5.8 8.2h4.4M5.8 11h4.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
}
TIES = {  # mark: (name, address, what play.js does when it is pointed at)
    "bird": ("Twitter", X, "birds"),
    "in": ("LinkedIn", LINKEDIN, "people"),
    "git": ("GitHub", GITHUB, "squares"),
    "cv": ("Download CV", CV, "paper"),
}


def tie(mark, label=None, play=True, cls=""):
    """A link with its mark in a coloured circle. Without a label it is only the circle."""
    name, href, does = TIES[mark]
    if not href:
        return ""
    bits = f'<a class="tie tie-{mark}{"" if label else " tie-round"}{cls}" href="{href}"'
    if mark == "cv":
        bits += " download"
    if play:
        bits += f' data-play="{does}"'
    if label is None:
        bits += f' aria-label="{name}"'
    return bits + f'><i>{MARKS[mark]}</i>{f"<span>{label}</span>" if label else ""}</a>'


def rounds(play=True):
    return "".join(tie(m, play=play) for m in ("bird", "in", "git"))


MENU = '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6.5h16"/><path d="M2 13.5h16"/></g></svg>'

NAV = [("work", "Work"), ("now", "Now"), ("experience", "Experience"), ("notes", "Notes"), ("about", "About"), ("contact", "Contact")]


def head(title, desc, path, extra="", og="/og.jpg", cls="", liquid=True):
    url = SITE + path
    return f"""<!doctype html>
<html lang="en" data-theme="{THEME_FIRST}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="author" content="Aaditya Kumawat">
<meta name="theme-color" content="{"#000000" if THEME_FIRST == "dark" else "#f3f3f1"}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Aaditya Kumawat">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{f'<meta name="twitter:creator" content="@{X_HANDLE}">{chr(10)}' if X_HANDLE else ""}<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE}{og}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/atom+xml" title="Notes by Aaditya Kumawat" href="/notes/feed.xml">
<link rel="preload" href="/assets/fonts/mona-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("js");try{{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);if(sessionStorage.getItem("seen"))document.documentElement.classList.add("seen")}}catch(e){{}}window.OPEN=function(ms){{clearTimeout(OPEN.t);OPEN.t=setTimeout(function(){{document.documentElement.classList.add("go")}},ms)}};OPEN(document.documentElement.classList.contains("seen")?40:2300)</script>
<link rel="stylesheet" href="/assets/css/site.css?v={VERSION}">
{extra}</head>
<body{f' class="{cls}"' if cls else ""}>
<a class="skip" href="#main">Skip to content</a>
{'<canvas class="liquid" aria-hidden="true"></canvas>' if liquid else ""}
"""


def header(home=False):
    pre = "" if home else "/"
    links = "".join(f'<a href="{pre}#{i}">{t}</a>' for i, t in NAV)
    big = "".join(f'<a href="{pre}#{i}" style="--n:{k}" aria-label="{t}"><span aria-hidden="true">{letters(t)}</span></a>' for k, (i, t) in enumerate(NAV))
    return f"""<header class="site-header">
  <a class="logo" href="/" aria-label="Aaditya Kumawat, home">Aaditya Kumawat</a>
  <nav class="nav" aria-label="Main">{links}</nav>
  <div class="header-actions">
    <button class="lights" type="button" data-theme-toggle aria-label="Lights on: switch to the white theme">{THEME}<span>Lights on</span></button>
    <a class="btn btn-sm btn-line header-quick" href="/quick/" title="Everything on one page, no animation">Quick view</a>
    <a class="btn btn-sm header-cv" href="{CV}" download data-play="paper">Download CV</a>
    <button class="icon-btn menu-btn" type="button" popovertarget="menu" aria-label="Menu">{MENU}</button>
  </div>
</header>
<nav class="menu" id="menu" popover aria-label="Menu">
  <svg class="melt" aria-hidden="true"><defs><radialGradient id="melt-heat" gradientUnits="userSpaceOnUse"><stop offset="0"/><stop offset=".55"/><stop offset=".86"/><stop offset="1"/></radialGradient></defs><path class="melt-hot melt-glow" stroke-width="48"/><path class="melt-hot melt-glow" stroke-width="32"/><path class="melt-hot melt-glow" stroke-width="18"/><path class="melt-hot" fill="url(#melt-heat)"/><path class="melt-hot melt-lip" stroke-width="15" stroke-opacity=".34"/><path class="melt-hot melt-lip" stroke-width="7" stroke-opacity=".4"/><path class="melt-hot melt-lip" stroke-width="2.5"/><path class="melt-skin"/></svg>
  <div class="menu-bar">
    <a class="logo" href="/" aria-label="Aaditya Kumawat, home">Aaditya Kumawat</a>
    <div class="header-actions">
      <button class="lights" type="button" data-theme-toggle aria-label="Lights on: switch to the white theme">{THEME}<span>Lights on</span></button>
      <button class="icon-btn menu-close" type="button" popovertarget="menu" popovertargetaction="hide" aria-label="Close menu">{MENU}</button>
    </div>
  </div>
  <div class="menu-list">{big}</div>
  <div class="menu-foot">
    <p class="actions"><a class="btn btn-sm" href="/quick/">Quick view</a><a class="btn btn-sm btn-line" href="{CV}" download>Download CV</a></p>
    <p class="ties"><a class="link" href="mailto:{EMAIL}">Email</a>{rounds()}</p>
  </div>
</nav>
"""


def letters(text):
    """One span per letter, so assets/css/site.css can stretch them one after another."""
    n, out = 0, []
    for word in text.split(" "):
        out.append('<span class="w">' + "".join(f'<span class="l" style="--i:{n + i}">{c}</span>' for i, c in enumerate(word)) + "</span>")
        n += len(word)
    return " ".join(out)


def footer(home=False):
    return f"""<footer class="site-footer" data-footer>
  <span>&copy; <span data-year>2026</span> Aaditya Kumawat</span>
  <span>New Delhi, <span class="num" data-clock>IST</span></span>
  <span class="foot-links"><a href="/notes/">Notes</a> <a href="#top">Back to top</a>{"" if home else " " + rounds()}</span>
</footer>
<script src="/assets/js/field-data.js?v={VERSION}" defer></script>
<script src="/assets/js/liquid.js?v={VERSION}" defer></script>
<script src="/assets/js/lights.js?v={VERSION}" defer></script>
<script src="/assets/js/site.js?v={VERSION}" defer></script>
<script src="/assets/js/play.js?v={VERSION}" defer></script>
</body>
</html>
"""
