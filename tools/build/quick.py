"""Quick view: the whole portfolio on one still page, for people in a hurry.

No liquid, no video, nothing that moves. On a laptop it fits on one screen, so
keep every line short. Numbers come from sources.py, like everywhere else.
"""
from common import *
from sources import N


# the other pages fade into each other; this one is simply there
CUT = "::view-transition-old(*) { display: none; } ::view-transition-group(*), ::view-transition-new(*) { animation: none !important; mix-blend-mode: normal; }"


def v(key):
    return f'<b>{N[key]["v"]}</b>'


def rows(items):
    out = ""
    for name, href, text in items:
        out += f'<li><h3><a href="{href}">{name}</a></h3><p>{text}</p></li>'
    return f'<ul class="q-rows">{out}</ul>'


def places(items):
    out = ""
    for name, when, role, text in items:
        out += f'<li><h3>{name}</h3><p class="q-when">{role}. {when}.</p><p>{text}</p></li>'
    return f'<ul class="q-places">{out}</ul>'


SURVEY = GITHUB + "/llm-as-a-judge-survey/blob/main/llm_as_a_judge_survey.pdf"

WORK = [
    ("nanoserve", "/work/nanoserve/", f"LLM inference server, written from scratch. {v('nano-throughput')} the tokens per second of static batching on a laptop GPU."),
    ("Sextant", "/work/sextant/", f"C++20 data platform on a storage engine I wrote. {v('sex-lineage')} of its values trace back to their source."),
    ("Legal audio to notes", "/work/legal-audio/", f"Turns court recordings into notes, fully local. {v('leg-wer')} word error rate."),
    ("Company Hub", "/work/company-hub/", f"Live interview-prep site: {v('hub-questions')} questions from {v('hub-companies')} companies."),
    ("ST-BEMD", "/work/st-bemd/", f"Splits fingerprint images along their ridges. {v('emd-noise')} closer than the standard method in heavy noise."),
    ("GRPO benchmark", GITHUB + "/GRPO_advanced_benchmark", f"{v('grpo-variants')} ways to train small language models with RL, compared on one budget. In progress."),
    ("QRT returns", GITHUB + "/qrt-stock-return-prediction", f"Predicts stock moves from market data. Captures {v('qrt-edge')} of the edge a simulator says is there."),
]

PLACES = [
    ("Aalborg University", "Since October 2026", "Research intern, remote", "Working out who said what when people in a meeting talk over each other."),
    ("TU Eindhoven and Victoria University of Wellington", "Since November 2026", "Research collaborator, remote", "Testing whether small language models can match a 7B scheduling solver."),
    ("HEC Lausanne", "May to July 2026", "Research intern, remote", 'Court audio into speaker-attributed notes on an 8&nbsp;GB GPU.'),
    ("IIT Delhi, SURGE", "Summer 2026", "Undergraduate researcher", f'Co-wrote a <a href="{SURVEY}">survey of 68 papers</a> on language models as judges.'),
]

SKILLS = [
    ("Languages", "Python, C++20, Java, TypeScript, JavaScript, SQL"),
    ("ML", "PyTorch, Transformers, TRL, LoRA, <span class='nb'>scikit-learn</span>, LightGBM, XGBoost"),
    ("RL for LLMs", "REINFORCE, PPO and GRPO from scratch"),
    ("Speech", "Whisper, pyannote, NeMo Sortformer"),
    ("GPU", "CUDA, Triton, INT4 and INT8 quantization"),
    ("Web", "Next.js, React, PostgreSQL"),
    ("Tools", "Git, Docker, CMake, sanitizers"),
]


def build():
    honors = [
        (N["cf-rating"]["v"], f'peak on <a href="{CODEFORCES}">Codeforces</a>, Candidate Master'),
        ("Top 3%", "All India Rank, JEE Advanced 2024"),
        ("99.33", "percentile, JEE Main 2024"),
    ]
    html = head(
        "Aaditya Kumawat: quick view",
        "Everything about Aaditya Kumawat on one page, with no animation: ML systems projects, research experience, skills and contact details.",
        "/quick/", extra="<style>" + CUT + "</style>\n", cls="quick", liquid=False,
    ) + f"""<header class="site-header at-top">
  <a class="logo" href="/" aria-label="Aaditya Kumawat, full site">Aaditya Kumawat</a>
  <div class="header-actions">
    <button class="lights" type="button" data-theme-toggle aria-label="Lights on: switch to the white theme">{THEME}<span>Lights on</span></button>
    <a class="btn btn-sm btn-line" href="/">Full site</a>
  </div>
</header>
<main id="main" class="wrap">
  <div class="q-top">
    <div>
      <h1>Aaditya Kumawat</h1>
      <p class="q-lede">I build machine learning systems from scratch, then check every number until it holds up.</p>
    </div>
    <div>
      <p>Third year of a B.Tech in Production and Industrial Engineering at IIT Delhi, graduating in 2028. Research intern at Aalborg University. <b class="q-want">Looking for an ML, software or research internship for summer 2027.</b></p>
      <p class="q-links"><a class="btn btn-sm" href="{CV}" download>Download CV</a><a href="mailto:{EMAIL}">{EMAIL}</a><span class="ties">{rounds(play=False)}</span></p>
    </div>
  </div>
  <div class="q-cols">
    <section aria-labelledby="q-work"><h2 id="q-work">Work</h2>{rows(WORK)}</section>
    <section aria-labelledby="q-exp"><h2 id="q-exp">Experience</h2>{places(PLACES)}</section>
    <div>
      <section aria-labelledby="q-skills"><h2 id="q-skills">Skills</h2><dl class="q-skills">{"".join(f"<div><dt>{k}</dt><dd>{t}</dd></div>" for k, t in SKILLS)}</dl></section>
      <section aria-labelledby="q-rec"><h2 id="q-rec">Recognition</h2><ul class="q-honors">{"".join(f"<li><b>{k}</b> <span>{t}</span></li>" for k, t in honors)}</ul></section>
    </div>
  </div>
  <p class="q-more">The <a href="/">full site</a> shows how each of these numbers was measured.</p>
</main>
<script src="/assets/js/lights.js?v={VERSION}" defer></script>
</body>
</html>
"""
    return [("quick/index.html", html)]
