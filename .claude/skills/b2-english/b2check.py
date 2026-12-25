#!/usr/bin/env python3
"""Check text for CEFR B2 readability, and check that a rewrite kept its structure.

Standard library only, so it runs without `npm install`.

  python3 b2check.py stats  FILE [--slug SLUG] [--long N]
  python3 b2check.py diff   OLD.json NEW.json
  python3 b2check.py titles FILE.json

FILE is blog-posts.json (posts are checked one by one, plus a corpus total),
or any .md / .txt file (checked as one text).

The readability numbers come from a heuristic syllable counter. Use them to
compare before and after on the same text, not as absolute scores.
"""
import json
import re
import sys
from collections import Counter

MAX_TITLE = 60  # MAX_TITLE_LENGTH in vite-project/src/lib/seo/titles.ts

# Words the B2 rewrite of the blog (#88) replaced most often. Not banned:
# keep one if no common word says the same thing. Contractions are handled
# separately.
SWAPS = {
    "adaptation": "change / the body adapting",
    "adequate": "enough",
    "accumulate": "build up",
    "accumulates": "builds up",
    "approximately": "about",
    "capacity": "ability / how much you can",
    "consecutive": "in a row",
    "consume": "eat / drink / take",
    "cumulative": "total / added up",
    "derived": "comes from",
    "distinct": "different / clear",
    "effectively": "well",
    "elevated": "higher / raised",
    "entirely": "completely",
    "execute": "run / do",
    "executed": "ran / did",
    "expenditure": "use / spend",
    "fatigued": "tired",
    "fatigue": "tiredness",
    "insufficient": "not enough",
    "maintain": "keep / hold",
    "methodology": "method",
    "multiple": "several / many",
    "optimal": "best",
    "prioritize": "put first",
    "regardless": "no matter",
    "require": "need",
    "requires": "needs",
    "significant": "big / large / real",
    "significantly": "a lot / much",
    "subsequently": "then / later",
    "sustain": "hold / keep up",
    "terrain": "ground / hills",
    "translates": "means / turns into",
    "typically": "usually",
    "utilize": "use",
    # Informal or idiomatic words a B2 reader may not know.
    "clunky": "awkward / heavy",
    "corral": "start pen / start area",
    "dial": "set / tune",
    "dialled": "set / practised",
    "dumb": "silly",
    "nagging": "small but constant",
    "unravel": "fall apart",
    "weird": "strange",
}

CONTRACTION = re.compile(r"\b[A-Za-z]+(?:'|’)(?:s|re|ve|ll|d|t|m)\b")
# "it's" etc. are contractions; "runner's" is a possessive. Only flag the
# forms that are almost always contractions.
CONTRACTION_WORDS = re.compile(
    r"\b(?:i'm|i've|i'd|i'll|you're|you've|you'd|you'll|we're|we've|we'd|we'll|"
    r"they're|they've|they'd|they'll|he's|she's|it's|that's|there's|here's|"
    r"what's|who's|let's|"
    r"[a-z]+n't)\b",
    re.IGNORECASE,
)


# ---------------------------------------------------------------- loading

def load_texts(path, slug=None):
    """Return [(name, text)]. JSON → one entry per post (excerpt + content)."""
    raw = open(path, encoding="utf-8").read()
    if path.endswith(".json"):
        posts = json.loads(raw)["posts"]
        if slug:
            posts = [p for p in posts if p["slug"] == slug]
            if not posts:
                sys.exit(f"No post with slug {slug!r}")
        return [(p["slug"], p.get("excerpt", "") + "\n\n" + p["content"]) for p in posts]
    return [(path, raw)]


# ---------------------------------------------------------------- prose

def prose_units(md):
    """Markdown → list of prose units (sentences). Skips headings, tables, code."""
    units = []
    in_code = False
    for line in md.splitlines():
        s = line.strip()
        if s.startswith("```"):
            in_code = not in_code
            continue
        if in_code or not s or s.startswith(("#", "|", "---", "<")):
            continue
        s = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", s)           # images
        s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", s)        # links → text
        s = re.sub(r"^([-*+]|\d+\.)\s+", "", s)               # list markers
        s = re.sub(r"^>\s*", "", s)                           # quotes
        s = s.replace("**", "").replace("__", "").replace("`", "")
        # A list item or a line without end punctuation is one unit.
        parts = re.split(r"(?<=[.!?])[\"”)]?\s+(?=[A-Z0-9\"“(])", s)
        units.extend(p for p in (x.strip() for x in parts) if p)
    return units


def words_of(text):
    return re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)?", text)


def syllables(word):
    w = word.lower().replace("’", "'").split("'")[0]
    if len(w) <= 3:
        return 1
    w = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w = re.sub(r"^y", "", w)
    return max(1, len(re.findall(r"[aeiouy]{1,2}", w)))


def measure(text, long_limit):
    units = prose_units(text)
    words = [w for u in units for w in words_of(u)]
    n_s, n_w = max(1, len(units)), max(1, len(words))
    syl = [syllables(w) for w in words]
    n_syl = sum(syl)
    poly = sum(1 for s in syl if s >= 3)
    long = [u for u in units if len(words_of(u)) > long_limit]
    lower = [w.lower().replace("’", "'") for w in words]
    swaps = Counter(w for w in lower if w in SWAPS)
    contractions = Counter(m.group(0).lower().replace("’", "'")
                           for m in CONTRACTION_WORDS.finditer(" ".join(units)))
    return {
        "sentences": len(units),
        "words": len(words),
        "wps": n_w / n_s,
        "fk_grade": 0.39 * n_w / n_s + 11.8 * n_syl / n_w - 15.59,
        "ease": 206.835 - 1.015 * n_w / n_s - 84.6 * n_syl / n_w,
        "poly_pct": 100 * poly / n_w,
        "long": long,
        "swaps": swaps,
        "contractions": contractions,
    }


def cmd_stats(args):
    path = args[0]
    slug = args[args.index("--slug") + 1] if "--slug" in args else None
    long_limit = int(args[args.index("--long") + 1]) if "--long" in args else 25
    texts = load_texts(path, slug)

    print(f"{'post':48} {'FK':>5} {'ease':>5} {'3+syl%':>6} {'w/sent':>6} {'long':>4} {'swap':>4} {'cont':>4}")
    all_text = []
    for name, text in texts:
        m = measure(text, long_limit)
        all_text.append(text)
        print(f"{name[:48]:48} {m['fk_grade']:5.1f} {m['ease']:5.1f} {m['poly_pct']:6.1f} "
              f"{m['wps']:6.1f} {len(m['long']):4} {sum(m['swaps'].values()):4} "
              f"{sum(m['contractions'].values()):4}")
    if len(texts) > 1:
        m = measure("\n\n".join(all_text), long_limit)
        print(f"{'CORPUS':48} {m['fk_grade']:5.1f} {m['ease']:5.1f} {m['poly_pct']:6.1f} "
              f"{m['wps']:6.1f} {len(m['long']):4} {sum(m['swaps'].values()):4} "
              f"{sum(m['contractions'].values()):4}")

    # Details only when looking at one text: a corpus run would print pages.
    if len(texts) == 1:
        m = measure(texts[0][1], long_limit)
        if m["long"]:
            print(f"\nSentences over {long_limit} words:")
            for u in m["long"]:
                print(f"  ({len(words_of(u))}) {u}")
        if m["swaps"]:
            print("\nWords to consider swapping:")
            for w, n in m["swaps"].most_common():
                print(f"  {w} ×{n} → {SWAPS[w]}")
        if m["contractions"]:
            print("\nContractions (write them out):")
            print("  " + ", ".join(f"{w} ×{n}" for w, n in m["contractions"].most_common()))


# ---------------------------------------------------------------- diff

NUMBER = re.compile(r"\d+(?:[.:,/–-]\d+)*(?:\s?%|°[CF]?)?")
LINK = re.compile(r"\]\(([^)\s]+)")
KEPT_FIELDS = ("title", "seoTitle", "date", "author", "category", "tags",
               "readingTime", "featured")


def structure(md):
    lines = md.splitlines()
    return {
        "heading levels": [l.strip().split(" ")[0] for l in lines if l.lstrip().startswith("#")],
        "table rows": sum(1 for l in lines if l.lstrip().startswith("|")),
        "list items": sum(1 for l in lines if re.match(r"\s*([-*+]|\d+\.)\s+", l)),
        "links": sorted(LINK.findall(md)),
        "code blocks": sum(1 for l in lines if l.strip().startswith("```")),
    }


def cmd_diff(args):
    old = {p["slug"]: p for p in json.load(open(args[0], encoding="utf-8"))["posts"]}
    new = {p["slug"]: p for p in json.load(open(args[1], encoding="utf-8"))["posts"]}
    problems = 0

    for slug in sorted(set(old) ^ set(new)):
        print(f"[{slug}] only in {'old' if slug in old else 'new'} file")
        problems += 1

    for slug in sorted(set(old) & set(new)):
        a, b = old[slug], new[slug]
        out, notes = [], []
        for f in KEPT_FIELDS:
            if a.get(f) != b.get(f):
                out.append(f"field {f!r} changed: {a.get(f)!r} → {b.get(f)!r}")
        sa, sb = structure(a["content"]), structure(b["content"])
        for k in sa:
            if sa[k] != sb[k]:
                if isinstance(sa[k], list):
                    gone = [x for x in sa[k] if x not in sb[k]]
                    added = [x for x in sb[k] if x not in sa[k]]
                    out.append(f"{k} differ: -{gone} +{added}")
                else:
                    out.append(f"{k}: {sa[k]} → {sb[k]}")
        na = Counter(NUMBER.findall(a["content"] + a.get("excerpt", "")))
        nb = Counter(NUMBER.findall(b["content"] + b.get("excerpt", "")))
        ha = [l.strip() for l in a["content"].splitlines() if l.lstrip().startswith("#")]
        hb = [l.strip() for l in b["content"].splitlines() if l.lstrip().startswith("#")]
        if len(ha) == len(hb):
            for x, y in zip(ha, hb):
                if x != y:
                    notes.append(f"heading reworded: {x!r} → {y!r}")
        if na != nb:
            gone, added = na - nb, nb - na
            out.append(f"numbers differ: -{sorted(gone.elements())} +{sorted(added.elements())}")
        if out or notes:
            problems += len(out)
            print(f"[{slug}]")
            for o in out:
                print(f"  FAIL {o}")
            for n in notes:
                print(f"  note {n}")

    if problems:
        print(f"\n{problems} failure(s). Put each one back, or say in the PR why it changed.")
        sys.exit(1)
    print(f"OK: {len(set(old) & set(new))} posts. Structure, fields and numbers unchanged "
          "(check any reworded headings above).")


# ---------------------------------------------------------------- titles

def blog_post_title(post):
    """Mirror of blogPostTitle() in vite-project/src/lib/seo/titles.ts."""
    t = post.get("seoTitle") or post["title"]
    for c in (f"{t} | TrainPace Blog", f"{t} | TrainPace", t):
        if len(c) <= MAX_TITLE:
            return c
    return t


def cmd_titles(args):
    posts = json.load(open(args[0], encoding="utf-8"))["posts"]
    bad = 0
    for p in posts:
        final = blog_post_title(p)
        seo = p.get("seoTitle")
        if len(final) > MAX_TITLE:
            bad += 1
            what = "seoTitle" if seo else "title"
            print(f"[{p['slug']}] {what} is {len(final)} chars, over {MAX_TITLE}: add or shorten seoTitle")
        elif seo and len(f"{p['title']} | TrainPace") <= MAX_TITLE:
            print(f"[{p['slug']}] note: title fits on its own now; seoTitle may be unneeded")
        if len(p.get("excerpt", "")) >= 160:
            bad += 1
            print(f"[{p['slug']}] excerpt is {len(p['excerpt'])} chars; descriptions should be under 160")
    if bad:
        sys.exit(1)
    print(f"OK: all {len(posts)} titles ≤ {MAX_TITLE} chars and excerpts < 160.")


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("stats", "diff", "titles"):
        sys.exit(__doc__)
    {"stats": cmd_stats, "diff": cmd_diff, "titles": cmd_titles}[sys.argv[1]](sys.argv[2:])
