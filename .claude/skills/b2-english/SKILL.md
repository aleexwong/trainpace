---
name: b2-english
description: Write or rewrite TrainPace reader-facing text at CEFR B2 (upper-intermediate) English — blog posts in blog-posts.json, FAQ answers, prerendered page copy in page-docs.ts, SEO excerpts. Use when asked to write a new blog post, "simplify", "make it easier to read", "B2", "plain English", or to rewrite existing copy, and whenever new public copy is added. Covers the house rules (short sentences, no contractions, common words, gloss running jargon on first use), what must never change in a rewrite, blog seoTitle and excerpt limits, and a checker script that measures readability and proves structure, links and numbers survived.
---

# B2 English for TrainPace copy

Many TrainPace readers do not speak English as a first language. All 31 blog posts were rewritten at CEFR B2 in #88. New copy should match, so the site does not read at two levels.

B2 means a reader can follow clear, standard English on a familiar topic. It does **not** mean childish. Keep the author's voice, first person, short lines and the running detail. Remove what makes a sentence hard, not what makes it interesting.

## The rules

1. **Short sentences.** Aim for 10–20 words. Over 25 is a flag: split it at "and", "but", a colon or a dash. One idea per sentence.
2. **No contractions.** Write "you are", "it is", "do not", "I had". (#88 removed ~380 of them.) Possessives like "runner's" are fine.
3. **Common words over formal ones.** "need" not "require", "keep" not "maintain", "about" not "approximately", "tired" not "fatigued", "best" not "optimal". The checker's `SWAPS` table lists the words #88 replaced most. A swap is a suggestion: keep the word if no simple word says the same thing.
4. **No idioms or slang.** "at the gun" → "at the start", "dialled in" → "practised", "blow up" → "slow down badly", "sub-2:00" → "under 2:00", "weird" → "strange". Ask: would a careful learner find this in a dictionary with this meaning?
5. **Keep running terms, but explain them once.** Do not replace *taper*, *negative split*, *VDOT*, *VO2max*, *lactate threshold*, *cadence*, *glycogen*, *bonking*, *carb loading*, *tempo run* — readers will meet these words everywhere else. Gloss each one in plain words in brackets the first time it appears in a post:
   - "a controlled negative split (a faster second half)"
   - "glycogen (the sugar your muscles store for fuel)"
   - "taper (the last weeks before a race, when you run less)"
6. **Active and direct.** "Run the first mile slowly", not "The first mile should be run conservatively".
7. **Concrete numbers stay as numbers.** Do not turn "5:35/km" into words. Writing "#1" as "number one" or "9/10" as "9 out of 10" is fine, but the checker will flag it for you to confirm.

### Before → after (from #88)

> Sub-2:00. I'd spent 12 weeks in a structured training block with my coach, built a pacing strategy, dialled in a fueling plan, and came in with a 55:00 10K on tired legs two weeks prior.

> Under 2:00. I had spent 12 weeks in a structured training block with my coach. I had a pacing plan, a fueling plan I had practiced, and a 55:00 10K on tired legs two weeks before.

Same facts, same numbers, same voice. Three sentences instead of one, no contraction, no idiom.

## What a rewrite must not change

A rewrite changes **wording only**. These stay exactly as they are:

- `slug`, `title`, `seoTitle`, `date`, `author`, `category`, `tags`, `readingTime`, `featured`
- The H1 (it repeats `title`)
- Heading **count and levels**, table rows, list items, code blocks
- Every link target (internal links carry SEO weight; a changed slug is a 404)
- Every number, pace, split, time, temperature and percentage, and every citation

Heading *text* below the H1 may be reworded if it holds an idiom ("Why It Feels Weird" → "Why It Feels Strange"). Do it rarely. The checker lists each one.

## Blog post fields

- **Title length.** `blogPostTitle()` in `vite-project/src/lib/seo/titles.ts` tries `"{t} | TrainPace Blog"`, then `"{t} | TrainPace"`, then `t` alone, where `t` is `seoTitle ?? title`. It keeps the first one that is 60 characters or less. If even `t` alone is over 60, add a shorter `seoTitle`. A long, friendly `title` is fine for the H1 as long as `seoTitle` covers search. Never type a `<title>` in a component.
- **Excerpt** is the meta description: under 160 characters, B2 like the body.
- **New posts** are appended to `posts` in `vite-project/src/data/blog-posts.json`. Copy the field set of an existing post. Set `readingTime` from the word count (about 200 words a minute) and do not change it in later rewrites.

## Workflow

1. **Save the base version** so the checker has something to compare with:

   ```bash
   git show HEAD:vite-project/src/data/blog-posts.json > "$SCRATCH/base.json"
   ```

   (`$SCRATCH` = your scratchpad directory. Use absolute paths: the shell's working directory does not persist in this repo.)

2. **Measure first.** Then you know what to fix and can report the change:

   ```bash
   python3 .claude/skills/b2-english/b2check.py stats vite-project/src/data/blog-posts.json
   python3 .claude/skills/b2-english/b2check.py stats vite-project/src/data/blog-posts.json --slug SLUG
   ```

   The single-post view lists long sentences, swap words and contractions. It also works on a `.md` or `.txt` file.

3. **Rewrite one post at a time.** Edit the JSON with a script, not by hand, so escaping stays correct. This keeps the file byte-for-byte in its current format:

   ```python
   import json
   p = "/home/user/trainpace/vite-project/src/data/blog-posts.json"
   d = json.load(open(p, encoding="utf-8"))
   # ... change d["posts"][i]["content"] / ["excerpt"] ...
   open(p, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=2))
   ```

   (`indent=2`, `ensure_ascii=False`, no trailing newline matches the file today. Run `git diff --stat` to confirm only the posts you meant to change show up.)

4. **Prove nothing else moved:**

   ```bash
   python3 .claude/skills/b2-english/b2check.py diff "$SCRATCH/base.json" vite-project/src/data/blog-posts.json
   python3 .claude/skills/b2-english/b2check.py titles vite-project/src/data/blog-posts.json
   ```

   `diff` exits non-zero on any change to a kept field, heading levels, tables, lists, links or numbers. Put each one back, or say in the PR why it changed (for example "9/10 → 9 out of 10"). Reworded headings are printed as notes.

5. **Build.** `npm run build` in `vite-project/` runs `verify-seo`, which checks titles and descriptions on the prerendered blog pages.

6. **Report numbers in the PR**, as #88 did: corpus reading grade and ease before and after, % of 3+ syllable words, and "structure diff: zero" (or the list of intended changes).

## Other copy

The same rules apply to:

- FAQ answers: `vite-project/src/data/faq-data.json`
- Prerendered page copy: `vite-project/src/lib/llm/page-docs.ts` (one source for the static HTML, the `.md` mirror and `llms-full.txt`; never edit `prerender.jsx`)
- PSEO configs: `vite-project/src/features/seo-pages/`
- Titles and descriptions in `vite-project/src/lib/seo/titles.ts` (60-char limit; keep the keywords that people search for, even if a simpler word exists)

`b2check.py stats` reads a `.md` or `.txt` file. For copy inside TypeScript, paste the strings into a scratch `.txt` file and measure that.

## About the numbers

`b2check.py` counts syllables with a heuristic, so its grade and ease scores do not match other tools exactly. Compare before and after **on the same tool**. Do not quote them as absolute scores. As a guide, the blog corpus after #88 measures around grade 4–5 and ease 80+ on this script. New posts should land near there.
