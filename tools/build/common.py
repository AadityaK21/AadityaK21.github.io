SITE = "https://aadityakumawat.me"
EMAIL = "aaditya@aadityakumawat.me"
EMAIL2 = "aaditya.kumawat21@gmail.com"
GITHUB = "https://github.com/AadityaK21"
LINKEDIN = "https://www.linkedin.com/in/aaditya-kumawat-9588012b2/"
CODEFORCES = "https://codeforces.com/profile/codeleon"
ORCID = "https://orcid.org/0009-0001-2877-2219"
CV = "/assets/Aaditya_Kumawat_CV.pdf"
VERSION = "16"
THEME_FIRST = "dark"  # what a new visitor sees: "dark" (black metal) or "light" (white porcelain)

ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10.5M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
DOWN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v9.5M4.2 7.8 8 11.6l3.8-3.8M3 14.2h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
COPY = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.8 3.4V3.2a1.2 1.2 0 0 0-1.2-1.2H3.6a1.2 1.2 0 0 0-1.2 1.2v6a1.2 1.2 0 0 0 1.2 1.2h.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
THEME = '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 14.2V9.6a7 7 0 0 1 14 0v2.6"/><path d="M6.5 16.6V9.7a3.5 3.5 0 0 1 7 0v6.6"/><path d="M10 10v7.4"/></g></svg>'
BACK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M13.5 8H3M7 4 3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'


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
<meta name="twitter:title" content="{title}">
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
    <a class="btn btn-sm header-cv" href="{CV}" download>Download CV</a>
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
    <p class="elsewhere"><a href="mailto:{EMAIL}">Email</a><a href="{GITHUB}">GitHub</a><a href="{LINKEDIN}">LinkedIn</a></p>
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


def footer():
    return f"""<footer class="site-footer" data-footer>
  <span>&copy; <span data-year>2026</span> Aaditya Kumawat</span>
  <span>New Delhi, <span class="num" data-clock>IST</span></span>
  <span class="foot-links"><a href="/notes/">Notes</a> <a href="{GITHUB}">GitHub</a> <a href="{LINKEDIN}">LinkedIn</a> <a href="#top">Back to top</a></span>
</footer>
<script src="/assets/js/field-data.js?v={VERSION}" defer></script>
<script src="/assets/js/liquid.js?v={VERSION}" defer></script>
<script src="/assets/js/lights.js?v={VERSION}" defer></script>
<script src="/assets/js/site.js?v={VERSION}" defer></script>
</body>
</html>
"""
