"""Where every number on the site comes from.

Each entry becomes a small slip that opens when a visitor presses the number:
what was measured, the catch, and a link to the full story. Keep the catch
honest; it is the point of the feature.
"""
from common import GITHUB, CODEFORCES

N = {
    # nanoserve
    "nano-throughput": dict(
        v="1.65&times;", title="1.65&times; the tokens per second",
        how="100.4 tokens per second, against 61.0 for static batching at its best batch size. Same model, same 32 concurrent requests. Measured on an RTX 4060 laptop (8 GB) with Qwen2.5-0.5B-Instruct.",
        but="vLLM, compiled with CUDA graphs, is still about three times faster than nanoserve on this GPU.",
        src=("Read the case study", "/work/nanoserve/#results")),
    "nano-ttft": dict(
        v="12&times;", title="12&times; shorter wait at the slow end",
        how="The slowest 1% of requests waited 60.8 s for their first token with static batching, and 5.2 s with nanoserve.",
        but="One laptop GPU, one small model. Expect a different ratio on other hardware.",
        src=("Read the case study", "/work/nanoserve/#results")),
    "nano-tests": dict(
        v="92", title="92 tests",
        how="The scheduler and the memory manager don&rsquo;t import PyTorch, so the bookkeeping bugs that hurt a serving engine most are caught in fast CPU tests.",
        but="", src=("See the code", GITHUB + "/nanoserve")),
    # Sextant
    "sex-lineage": dict(
        v="100%", title="Every value replays from its source",
        how="For all 4,201 stored values, <code>sextant explain</code> fetches the source row the value names, re-applies the transforms and checks that the result matches.",
        but="A check that can&rsquo;t fail proves nothing, so it also runs against a negative control.",
        src=("Read the case study", "/work/sextant/#results")),
    "sex-writes": dict(
        v="1.53M", title="1.53 million writes per second",
        how="Batched 100-byte values from one process, at 1.20&times; write amplification.",
        but="That is into a warm page cache. Made to sync every write to disk, the same engine does about 655 per second.",
        src=("Read the case study", "/work/sextant/#results")),
    "sex-f1": dict(
        v="0.991", title="0.991 F1 on merging duplicates",
        how="1,451 records from three public sources became 1,187 entities. Rules that can veto a merge took precision from 0.973 to 1.000.",
        but="", src=("Read the case study", "/work/sextant/#results")),
    # Legal audio
    "leg-wer": dict(
        v="6.9%", title="6.9% word error rate",
        how="Measured over 62 minutes of US Supreme Court audio against a gold transcript from Oyez.",
        but="Those recordings are unusually clean, and legally important words were misheard 3.0&times; more often than average ones.",
        src=("Read the case study", "/work/legal-audio/#results")),
    "leg-der": dict(
        v="7.9%", title="7.9% diarization error rate",
        how="How often the pipeline is wrong about who is speaking, on the same 62 minutes.",
        but="People talking over each other is the hard part. That is what I work on now at Aalborg.",
        src=("Read the case study", "/work/legal-audio/#results")),
    "leg-verbatim": dict(
        v="100%", title="Word for word, every time",
        how="In this mode the model returns only sentence numbers, enforced while it generates. The text itself is copied from the transcript.",
        but="Word for word isn&rsquo;t the same as fair. Hiding the speaker names moved one speaker&rsquo;s share of the notes by 40.4 points.",
        src=("Read the note", "/notes/same-words-different-notes/")),
    # Company Hub
    "hub-questions": dict(
        v="3,493", title="3,493 questions",
        how="Counted on the live site, whose list is dated 20 December 2026. The data comes from an open-source dataset of company-tagged LeetCode questions.",
        but="", src=("Check it on companyhub.fun", "https://companyhub.fun/companies")),
    "hub-companies": dict(
        v="669", title="669 companies",
        how="Counted on the live site, whose list is dated 20 December 2026.",
        but="213 of them have a single question. The top five hold almost half of all listings.",
        src=("Check it on companyhub.fun", "https://companyhub.fun/companies")),
    "hub-languages": dict(
        v="9", title="9 languages",
        how="Languages you can write in with the built-in Monaco editor.",
        but="", src=("Read the case study", "/work/company-hub/")),
    # ST-BEMD
    "emd-noise": dict(
        v="3.3&deg;", title="3.3&deg; closer under heavy noise",
        how="At 5 dB noise the standard method is off by 18.33&deg; and mine by 15.06&deg;, measured against the clean print. Two unrelated instruments agree on the order.",
        but="With light noise mine is slightly worse, and leaving the image alone still scores best of all.",
        src=("Read the note", "/notes/gaussian-blur-beat-my-method/")),
    "emd-ablation": dict(
        v="78%", title="78% wasn&rsquo;t the new idea",
        how="The method changes two things at once, so I separated them. On clean data, 78% of the gain comes from averaging locally, which others had done before.",
        but="The part the method is named after helps too, on 70% of prints, but its effect is small.",
        src=("Read the note", "/notes/gaussian-blur-beat-my-method/")),
    "emd-baselines": dict(
        v="4", title="4 baselines, all my own code",
        how="BEMD with a global RBF, Pseudo-BEMD, Serial-EMD and DEMD, written from scratch so every method is compared on equal terms.",
        but="", src=("See the code", GITHUB + "/stbemd-signal-processing")),
    # Now
    "aal-overlap": dict(
        v="43 to 47%", title="43 to 47% to the wrong person",
        how="Overlapped words credited to the wrong speaker by the usual rule, across 16 AMI meetings, even when the system is told exactly who spoke when.",
        but="My scorers match the two standard tools, md-eval and MeetEval, exactly.",
        src=("", "")),
    "grpo-variants": dict(
        v="16", title="16 variants, one budget",
        how="Every variant gets the same training loop, the same budget and ten seeds. The rule for beating the baseline was written down before any run.",
        but="The full runs come next, so there is no result to quote yet.",
        src=("See the code", GITHUB + "/GRPO_advanced_benchmark")),
    # Elsewhere
    "qrt-edge": dict(
        v="73.7%", title="73.7% of what was there to find",
        how="A simulator that knows the true signal shows how much could be predicted at all. The model captures 73.7% of it.",
        but="In plain accuracy that is up to 54.1%. Tomorrow&rsquo;s returns are mostly noise.",
        src=("See the code", GITHUB + "/qrt-stock-return-prediction")),
    "cf-rating": dict(
        v="1935", title="Peak rating 1935",
        how="Candidate Master after 8 rated contests, 1935 after the ninth. Checked against the Codeforces API on 28 December 2026.",
        but="", src=("See the profile", CODEFORCES)),
}

_used = []


def _use(key):
    if key not in _used:
        _used.append(key)
    return N[key]


def reset():
    _used.clear()


def stat(key, label):
    n = _use(key)
    return (f'<button class="stat" type="button" popovertarget="slip-{key}">'
            f'<span class="stat-v"><span>{n["v"]}</span></span> <span class="stat-l">{label}</span></button>')


def inline(key, text=None):
    n = _use(key)
    return f'<button class="ask" type="button" popovertarget="slip-{key}">{text or n["v"]}</button>'


def slips():
    out = ""
    for key in _used:
        n = N[key]
        but = f'<p class="slip-but"><b>{"The catch" if key != "aal-overlap" else "Checked"}</b>{n["but"]}</p>' if n["but"] else ""
        label, href = n["src"]
        link = f'<p><a href="{href}">{label}</a></p>' if href else ""
        out += (f'\n<div class="slip" id="slip-{key}" popover role="dialog" aria-label="Where this number comes from">'
                f'<p class="slip-t">{n["title"]}</p><p>{n["how"]}</p>{but}{link}</div>')
    return out
