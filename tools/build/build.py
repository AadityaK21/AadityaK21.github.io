import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
import sources
from sources import stat, inline
import pages
import notes
import quick
import trace_print

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def write(path, html):
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("wrote", path, len(html))


person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Aaditya Kumawat",
    "url": SITE + "/",
    "email": "mailto:" + EMAIL,
    "jobTitle": "B.Tech student, Production and Industrial Engineering",
    "affiliation": {"@type": "CollegeOrUniversity", "name": "Indian Institute of Technology Delhi"},
    "alumniOf": {"@type": "CollegeOrUniversity", "name": "Indian Institute of Technology Delhi"},
    "sameAs": [u for u in (GITHUB, LINKEDIN, X, CODEFORCES, ORCID) if u],
    "knowsAbout": ["Machine learning systems", "LLM inference", "Reinforcement learning for LLMs", "Speech recognition and diarization", "Signal processing", "Storage engines", "C++", "Python"],
}


def chapter(slug, shape, title, kind, text, stats, links, caption, side="r"):
    """One project, held on screen while the liquid takes its shape. side: where the shape sits."""
    link_html = f'<a class="btn" href="/work/{slug}/">Read the case study</a>'
    for label, href in links:
        link_html += f'<a class="link" href="{href}">{label}</a>'
    return f"""
    <article class="chapter chapter-{side}" id="p-{slug}" data-stage="{shape}" data-side="{side}" aria-labelledby="t-{slug}">
      <div class="chapter-in">
        <div class="chapter-text">
          <h3 class="chapter-title" id="t-{slug}"><a href="/work/{slug}/" style="view-transition-name: vt-{slug}" data-letters>{title}</a></h3>
          <p class="chapter-kind">{kind}</p>
          <p class="chapter-lede">{text}</p>
          <div class="stats">{"".join(stats)}</div>
          <p class="actions">{link_html}</p>
        </div>
        <p class="caption">{caption}</p>
      </div>
    </article>"""


def entry(org, role, when, text, by="", links=(), status="", nxt=""):
    side = "".join(f'<a class="link" href="{href}">{label}</a>' for label, href in links)
    return f"""
      <article class="entry">
        <div class="entry-head">
          <h3>{org}</h3>
          <p>{role}</p>
          <p class="when">{when}{f'<span class="tag">{status}</span>' if status else ""}</p>
        </div>
        <div class="entry-body">
          <p>{text}</p>
          {f'<p><b>Next:</b> {nxt}</p>' if nxt else ""}
          {f'<p class="by">{by}</p>' if by else ""}
          {f'<p class="entry-links">{side}</p>' if side else ""}
        </div>
      </article>"""


SURVEY = GITHUB + "/llm-as-a-judge-survey/blob/main/llm_as_a_judge_survey.pdf"
OVERVIEW = [
    ("nanoserve", "nanoserve", "nanoserve", "An LLM inference server"),
    ("sextant", "sextant", "Sextant", "A data platform that can prove its values"),
    ("legal-audio", "legal", "Legal audio to notes", "Court recordings into notes"),
    ("company-hub", "hub", "Company Hub", "A live interview-prep site"),
    ("st-bemd", "stbemd", "ST-BEMD", "Splitting images along their ridges"),
]

sources.reset()
index = head(
    "Aaditya Kumawat: ML systems, built from scratch and checked",
    "Aaditya Kumawat is a third-year engineering student at IIT Delhi and a research intern at Aalborg University. He builds ML systems from scratch, including an LLM inference server and an LSM storage engine, and works on LLM post-training and meeting speech.",
    "/",
    extra='<script type="application/ld+json">' + json.dumps(person) + "</script>\n",
    cls="home",
) + header(home=True) + f"""
<main id="main">
  <section class="hero" data-stage="print" aria-label="Introduction">
    {trace_print.svg()}
    <div class="pad" data-hold></div>
    <div class="hero-in wrap">
      <h1 class="name" aria-label="Aaditya Kumawat"><span aria-hidden="true">{letters("Aaditya Kumawat")}</span></h1>
      <div class="hero-row">
        <p class="hero-lede">I build machine learning systems from scratch, then check every number until it holds up.</p>
        <div>
          <p class="hero-sub">Third-year engineering student at IIT Delhi and research intern at Aalborg University. Looking for an ML, software or research internship for <b>summer 2027</b>.</p>
          <p class="actions">
            <a class="btn" href="#work">See my work</a>
            <a class="btn btn-line" href="/quick/" title="Everything on one page, no animation">Quick view<span class="if-wide">, no animation</span></a>
            <span class="ties"><a class="link" href="mailto:{EMAIL}">Email me</a>{tie("cv", '<span class="if-wide">Download </span>CV')}{rounds()}</span>
          </p>
        </div>
      </div>
    </div>
    <p class="caption hero-note">This fingerprint didn&rsquo;t exist until you opened the page. Reload and it grows another. Press and hold it to switch the lights.</p>
  </section>

  <section class="statement" data-stage="macro" aria-label="What I build">
    <div class="statement-in wrap">
      <p data-lit>Most of what I build sits where machine learning meets systems: an inference server, a storage engine, reinforcement learning for small models, speech pipelines.</p>
    </div>
  </section>

  <section class="work" id="work" aria-labelledby="work-title">
    <div class="work-top" data-stage="calm">
      <div class="wrap">
        <div class="work-head">
          <h2 class="title" id="work-title" data-letters>Work</h2>
          <p class="say">The liquid that made the fingerprint takes the shape of how each project works. {inline("nano-throughput", "Press any number")} to see where it came from.</p>
        </div>
        <ul class="index">""" + "".join(
    f'<li><a href="#p-{slug}" data-show="{shape}"><b data-letters>{name}</b><span>{what}</span></a></li>' for slug, shape, name, what in OVERVIEW) + f"""</ul>
      </div>
    </div>
""" + chapter(
    "nanoserve", "nanoserve", "nanoserve", "LLM inference server. PyTorch, Triton, CUDA. June 2026 to now.",
    "An inference server for language models, written from scratch with no vLLM or TGI underneath. It answers many people at once on one laptop GPU by never leaving a finished slot empty.",
    [stat("nano-throughput", "the tokens per second of static batching"), stat("nano-ttft", "shorter wait for the slowest 1% of first tokens"), stat("nano-tests", "tests")],
    [("Code", GITHUB + "/nanoserve")],
    "One queue of requests, six slots each. <b>Far side:</b> static batching, where finished slots <i>wait, glowing,</i> for the slowest request. <b>Near side:</b> nanoserve refills a slot the moment it frees up. A simulation, not a benchmark.",
) + chapter(
    "sextant", "sextant", "Sextant", "Ontology and lineage platform. C++20, React, TypeScript. June to August 2026.",
    "A mini-Foundry for ships and ports. It merges messy records from three public sources into real entities, and can trace any stored value back to the row it came from. Underneath is a storage engine I also wrote.",
    [stat("sex-lineage", "of 4,201 values replay from their source"), stat("sex-writes", "batched writes per second"), stat("sex-f1", "F1 on merging duplicates")],
    [("Code", GITHUB + "/sextant")],
    "Records from three sources run in on the left and come out merged on the right. 38 strands stand in for 1,451 records. The <i>glowing path</i> is one entity being traced back to the rows that made it.",
    "l",
) + chapter(
    "legal-audio", "legal", "Legal audio to notes", "Legal AI research, HEC Lausanne. Whisper, pyannote, local LLMs. May to July 2026.",
    "Turns court recordings into notes without anything leaving the machine. In one mode the language model can only point at sentences, never write them, so it has no way to make something up.",
    [stat("leg-wer", "word error rate"), stat("leg-der", "diarization error rate"), stat("leg-verbatim", "word for word in that mode")],
    [],
    "A transcript, one sentence per row. The model returns only row numbers. The <i>picked rows</i> rise and are copied into the notes word for word.",
) + chapter(
    "company-hub", "hub", "Company Hub", "Live product at companyhub.fun. Next.js, TypeScript, PostgreSQL. June 2026 to now.",
    "Shows which LeetCode questions each company really asks, and how often. I built it, I run it, and I fixed the failures that only show up once real people arrive.",
    [stat("hub-questions", "questions"), stat("hub-companies", "companies"), stat("hub-languages", "languages in the editor")],
    [("Visit companyhub.fun", "https://companyhub.fun"), ("Code", GITHUB + "/leetcode-company-hub")],
    "One spike for each of the 669 companies, to scale. The five tallest hold almost half of all listings, and 213 companies have just one. <i>Glowing tips:</i> more than one question in six is rated hard.",
    "l",
) + chapter(
    "st-bemd", "stbemd", "ST-BEMD", "Signal processing research. Python, NumPy, SciPy. May to July 2026.",
    "Splits images like fingerprints into layers by following the ridges instead of treating every direction alike. Then I tested the test, and found it gave its best score for doing nothing.",
    [stat("emd-noise", "closer than the standard method in heavy noise"), stat("emd-ablation", "of the clean-data gain wasn&rsquo;t from the new idea"), stat("emd-baselines", "baselines, written from scratch")],
    [("Code", GITHUB + "/stbemd-signal-processing")],
    "What the method pulls out of a print: fine ridges, then broader rings, then the slow trend. The <i>glowing ellipse</i> is the averaging window, which stretches along the ridge.",
) + f"""
  </section>

  <section class="now" id="now" aria-labelledby="now-title">
    <div class="now-top" data-stage="speech" data-side="r">
      <div class="wrap">
        <div class="now-main">
          <h2 class="title" id="now-title" data-letters>Now</h2>
          <h3>Who said that?</h3>
          <p class="when">Research intern (remote), Audio Analysis Lab, Aalborg University, with Jesper Rindom Jensen. Since October 2026.</p>
          <p class="big">When people in a meeting talk over each other, the usual way of assigning words to speakers gives {inline("aal-overlap")} of the overlapped words to the wrong person.</p>
          <p>That happens even with perfect diarization, meaning the system knows exactly who spoke when. Changing only how the reference marks turn boundaries also flips which of two diarization systems wins.</p>
          <p><b>Next:</b> recover the quieter talker before recognition, and give words to speakers from the audio rather than from timestamps.</p>
          <p class="by">pyannote, Whisper, NeMo Sortformer, MeetEval</p>
        </div>
        <p class="caption">Four people in one meeting, one row each. <i>Glowing:</i> two of them talking at once. An illustration, not a recording.</p>
      </div>
    </div>
    <div class="wrap entries" data-stage="calm">""" + entry(
    "GRPO advantage benchmark", "Independent research project", "Since September 2026",
    "Reinforcement learning for small language models, written from scratch in PyTorch. My training loop matches Hugging Face TRL step for step on Qwen2.5-0.5B, and I&rsquo;m using it to compare " + inline("grpo-variants", "16 published GRPO variants") + " under one matched budget.",
    "PyTorch, Hugging Face TRL, LoRA. 232 tests.",
    [("Code", GITHUB + "/GRPO_advanced_benchmark")],
    status="In progress", nxt="the pipeline is built and tested; the full benchmark runs come next.",
) + entry(
    "TU Eindhoven and Victoria University of Wellington", "Research collaborator (remote), with Dr. Yaoxin Wu, Xia Jiang and Dr. Fangfang Zhang", "Since November 2026",
    "Language models that solve scheduling problems. For Eindhoven I built the training and evaluation pipeline that tests whether 0.5B and 1.5B models can match a 7B scheduling solver. For Wellington I linked Python language models to the lab&rsquo;s Java simulator with bit-identical results, and reproduced its published baseline in all six scenarios, 180 runs in total.",
    "LoRA, GRPO, distillation, beam search. Python and Java.",
    status="In progress",
) + f"""
    </div>
  </section>

  <section class="section" id="experience" aria-labelledby="exp-title">
    <div class="wrap">
      <h2 class="title" id="exp-title" data-letters>Experience</h2>
      <div class="entries">""" + entry(
    "HEC Lausanne", "Research intern (remote), Applied AI Laboratory", "May to July 2026",
    "Built a fully local pipeline that turns court audio into speaker-attributed notes on an 8 GB GPU, the evaluation harness around it, and a probe for speaker bias. Left with a letter of recommendation from the lab.",
    "Whisper, pyannote, 4-bit local LLM",
    [("Case study", "/work/legal-audio/")],
) + entry(
    "IIT Delhi, SURGE", "Undergraduate researcher, with Prof. Amartansh Dubey", "Summer 2026",
    "Co-wrote <cite>Towards Reliable LLM-as-a-Judge Systems</cite>, a 16-page survey of 68 papers on when language models can be trusted to grade other models, including a threat model for prompt injection against the judge.",
    "With Avaneesh R and Suvit Vishwakarma",
    [("Paper (PDF)", SURVEY)],
) + entry(
    "QRT return prediction", "Self-led project", "March 2026",
    "Predicts whether a stock rises tomorrow from anonymised market data, built to resist leakage: purged cross-validation with a 20-day embargo, and a 72-day holdout that tuning never sees. It captures " + inline("qrt-edge") + " of the edge a simulator says is there.",
    "LightGBM, XGBoost, Optuna",
    [("Code", GITHUB + "/qrt-stock-return-prediction")],
) + f"""
      </div>
    </div>
  </section>

  <section class="section" id="looking" aria-labelledby="look-title">
    <div class="wrap">
      <h2 class="title" id="look-title" data-letters>What I&rsquo;m looking for</h2>
      <div class="look">
        <div class="look-yes">
          <h3>Yes, please</h3>
          <ul>
            <li><b>An internship for summer 2027.</b> From May, in ML, software or research.</li>
            <li><b>Work where ML meets systems.</b> Inference, post-training for language models, speech, storage.</li>
            <li><b>Remote or far away.</b> Both of my research internships abroad have been remote.</li>
            <li><b>People who will argue with my numbers.</b> They come out better.</li>
          </ul>
        </div>
        <div class="look-no">
          <h3>Not for me</h3>
          <ul>
            <li><b>Results nobody tried to break.</b> I beat my own method with a blur filter, then <a href="/notes/gaussian-blur-beat-my-method/">wrote it up</a>.</li>
            <li><b>Rules that change once the results are in.</b> My GRPO benchmark wrote down its pass mark before the first run.</li>
            <li><b>Models that can invent things where it matters.</b> My court notes have a mode where the model <a href="/work/legal-audio/">can&rsquo;t write a word</a>.</li>
            <li><b>Building on a box I can&rsquo;t open.</b> It&rsquo;s why I wrote the inference server and the storage engine myself.</li>
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="notes" aria-labelledby="notes-title">
    <div class="wrap">
      <h2 class="title" id="notes-title" data-letters>Notes</h2>
      <p class="say">What my projects measured, including the parts that didn&rsquo;t go to plan.</p>
      """ + notes.notes_list_html() + f"""
    </div>
  </section>

  <section class="section" id="about" aria-labelledby="about-title">
    <div class="wrap about">
      <div class="about-text">
        <h2 class="title" id="about-title" data-letters>About</h2>
        <p class="big">I&rsquo;m in the third year of a B.Tech in Production and Industrial Engineering at IIT Delhi, graduating in 2028.</p>
        <p>I like rebuilding things from first principles to understand them, and I try to break my own numbers before anyone else does.</p>
        <p>Outside of projects I do competitive programming, mostly on Codeforces, where I went from unrated to Candidate Master in 8 rated contests.</p>
        <p class="by" data-lastpush="AadityaK21" hidden>Last pushed to <a href="{GITHUB}">GitHub</a>, <span data-ago></span></p>
      </div>
      <dl class="facts">
        <div><dt>Languages</dt><dd>Python, C++20, Java, TypeScript, JavaScript, SQL</dd></div>
        <div><dt>Machine learning</dt><dd>PyTorch, Hugging Face Transformers and TRL, LoRA, scikit-learn, LightGBM, XGBoost, Optuna</dd></div>
        <div><dt>RL for language models</dt><dd>REINFORCE, PPO and GRPO, written from scratch</dd></div>
        <div><dt>Speech</dt><dd>Whisper, pyannote, NeMo Sortformer, MeetEval</dd></div>
        <div><dt>GPU and inference</dt><dd>CUDA, Triton, INT4 and INT8 quantization</dd></div>
        <div><dt>Web and backend</dt><dd>Next.js, React, Node.js, PostgreSQL, Prisma</dd></div>
        <div><dt>Tools</dt><dd>Git, GitHub Actions, Linux, Docker, CMake, pytest, ASan, UBSan, TSan</dd></div>
      </dl>
    </div>
    <div class="wrap" id="recognition">
      <h3 class="sub">Recognition</h3>
      <ul class="honors">
        <li><b>{inline("cf-rating")}</b><span>Candidate Master on Codeforces as <a href="{CODEFORCES}">codeleon</a></span><span class="num">2026</span></li>
        <li><b>170th</b><span>in Codeforces Educational Round 193</span><span class="num">2026</span></li>
        <li><b>Top 3%</b><span>All India Rank among about 200,000 who qualified JEE Advanced</span><span class="num">2024</span></li>
        <li><b>99.33</b><span>percentile in JEE Main, among about 1.5 million candidates</span><span class="num">2024</span></li>
      </ul>
    </div>
  </section>

  <section class="contact" id="contact" data-stage="sign" aria-labelledby="contact-title">
    <div class="pad" data-hold></div>
    <div class="wrap contact-in">
      <h2 class="title" id="contact-title" data-letters>Write to me</h2>
      <p class="say">An internship, a research problem, or a question about one of these numbers.</p>
      <a class="email" href="mailto:{EMAIL}">{EMAIL.replace("@", "<wbr>@")}</a>
      <div class="contact-row">
        <p class="actions">
          <button class="btn" type="button" data-copy="{EMAIL}"><span aria-live="polite">Copy email</span></button>
          {tie("cv", "Download CV")}
        </p>
        <p class="ties ties-big">{tie("bird", "Twitter")}{tie("in", "LinkedIn")}{tie("git", "GitHub")}<span class="elsewhere"><a href="{CODEFORCES}">Codeforces</a><a href="{ORCID}">ORCID</a></span></p>
      </div>
    </div>
  </section>
{sources.slips()}
</main>
""" + footer(home=True)

write("index.html", index)

for path, html in pages.build():
    write(path, html)
for path, html in quick.build():
    write(path, html)
for path, html in notes.build_notes():
    write(path, html)

urls = ["/", "/quick/", "/work/nanoserve/", "/work/sextant/", "/work/legal-audio/", "/work/company-hub/", "/work/st-bemd/", "/notes/"] + [f"/notes/{n['slug']}/" for n in notes.NOTES]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>2027-01-01</lastmod></url>\n" for u in urls) + "</urlset>\n"
write("sitemap.xml", sm)
print("sitemap", len(urls))
