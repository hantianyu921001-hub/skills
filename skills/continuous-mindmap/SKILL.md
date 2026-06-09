---
name: continuous-mindmap
description: Use when the user provides links, articles, notes, reports, or recurring briefings and wants to turn them into a clear mind map that can be archived and continuously updated over time. Handles source reading, single-source Markmap creation, durable theme-based map updates, HTML rendering, and portable filing without hardcoded local paths or domain-specific assumptions.
---

# Continuous Mindmap

## Goal

Turn one or more sources into a maintainable Markmap system:

- one detailed mindmap per source
- one long-lived thematic mindmap that is updated over time
- optional interactive `.html` output rendered from Markmap
- a lightweight index that links sources, generated maps, and the sustained map

Do not build a knowledge graph, `nodes.json`, `edges.json`, or Mermaid graph unless the user explicitly asks. The default output is a clear, editable mind map.

## Required Companion Skills

- For web reading, use `web-access` first.
- For creating or updating this skill, use `skill-creator`.

## Output Root Selection

Never assume a hardcoded local path.

Choose the output root in this order:

1. Use the folder, vault, repo, or workspace path the user provides.
2. If the task refers to an existing mindmap collection, locate and reuse that collection.
3. If no path is provided, create a portable folder under the current working directory:

```text
mindmaps/<collection-slug>/
```

Use a short, filesystem-safe `<collection-slug>` from the topic, such as `market-briefing`, `product-research`, or `reading-notes`.

## Portable Layout

Use this structure unless the existing collection already has a clear convention:

```text
<root>/
├── 00_index.md
├── sustained.markmap.md
├── sustained.markmap.html
└── sources/
    └── YYYY-MM-DD_<source-slug>/
        ├── source.txt
        ├── metadata.json
        ├── mindmap.markmap.md
        └── mindmap.markmap.html
```

If the target is Obsidian, keep Markdown links Obsidian-friendly. If it is a normal folder or repo, use relative Markdown links.

## Workflow

### 1. Read The Source

For web pages, save the HTML first:

```bash
curl -L --max-time 40 \
  -A 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/125 Safari/537.36' \
  '<URL>' -o /tmp/continuous_mindmap_source.html
```

Resolve this skill's directory, then extract article-like text:

```bash
node "$SKILL_DIR/scripts/extract_article_html.js" \
  /tmp/continuous_mindmap_source.html \
  /tmp/continuous_mindmap_source.json \
  /tmp/continuous_mindmap_source.txt
```

If static extraction fails, follow `web-access` browser guidance. For non-web inputs, create equivalent `metadata.json` and `source.txt` from the provided material.

### 2. Define The Collection

Before writing files, identify:

- collection title
- output root
- source title, source URL or origin, publisher/author if known, date
- language for generated mindmap text, defaulting to the user's language
- sustained-map organizing principle

The sustained map should be organized by durable themes, concepts, workflows, entities, or decision areas. Do not add first-level date branches unless the user explicitly asks for a chronological map.

### 3. Create The Single-Source Mindmap

Create:

```text
sources/YYYY-MM-DD_<source-slug>/mindmap.markmap.md
```

Recommended shape:

```markdown
# <source title>｜脑图

- Source: <URL or origin>
- Title: <original title>
- Publisher/Author: <publisher or author>
- Date: YYYY-MM-DD
- Sustained map: [sustained.markmap.md](../../sustained.markmap.md)

## Core Takeaway
- ...

## Theme A
- ...

## Theme B
- ...

## Follow-Up
- ...
```

Keep it detailed enough to preserve useful context, but do not paste the full source.

### 4. Update The Sustained Mindmap

Edit:

```text
sustained.markmap.md
```

If the file does not exist, create it with stable first-level themes derived from the source and the user's goal.

For updates, merge new information into existing first-level themes where possible. Add a new first-level theme only when the source introduces a durable category that does not fit the current structure.

Recommended theme shape:

```markdown
## <Durable Theme>

### Current Understanding
- ...

### Signals / Evidence
- <event, claim, data point, product, person, company, or concept>
  - Why it matters
  - Source: [<source title>](sources/YYYY-MM-DD_<source-slug>/mindmap.markmap.md)

### Follow-Up
- ...
```

Keep the sustained map concise. It should improve over time instead of becoming a date-by-date dump.

### 5. Render Markmap HTML

Render the single-source map:

```bash
npx -y markmap-cli --offline --no-open \
  -o '<root>/sources/YYYY-MM-DD_<source-slug>/mindmap.markmap.html' \
  '<root>/sources/YYYY-MM-DD_<source-slug>/mindmap.markmap.md'
```

Render the sustained map:

```bash
npx -y markmap-cli --offline --no-open \
  -o '<root>/sustained.markmap.html' \
  '<root>/sustained.markmap.md'
```

If `markmap-cli` is unavailable and installing packages is not appropriate, still produce the Markdown source and clearly report that HTML rendering was skipped.

### 6. Update The Index

Create or update:

```text
00_index.md
```

Include:

- collection title and purpose
- sustained map source and HTML links
- source entries with date, title, origin, single-source map, and HTML
- maintenance rule: update durable themes instead of adding date branches

### 7. Verify Before Reporting Done

Run checks adapted to the selected `<root>`:

```bash
node - <<'NODE'
const fs = require('fs');
const path = require('path');
const root = process.env.MINDMAP_ROOT;
if (!root) throw new Error('Set MINDMAP_ROOT');
const sustainedMd = path.join(root, 'sustained.markmap.md');
const sustainedHtml = path.join(root, 'sustained.markmap.html');
const md = fs.readFileSync(sustainedMd, 'utf8');
const h2 = [...md.matchAll(/^## (.+)$/gm)].map(m => m[1]);
const dateHeadings = h2.filter(x => /^\d{4}-\d{2}-\d{2}/.test(x));
if (dateHeadings.length) throw new Error(`date first-level headings found: ${dateHeadings.join(', ')}`);
const result = { themes: h2.length, dateFirstLevelHeadings: dateHeadings.length };
if (fs.existsSync(sustainedHtml)) {
  const html = fs.readFileSync(sustainedHtml, 'utf8');
  if (!html.includes('<svg') || !html.toLowerCase().includes('markmap')) {
    throw new Error('sustained HTML is not Markmap output');
  }
  result.htmlBytes = Buffer.byteLength(html);
}
console.log(JSON.stringify(result, null, 2));
NODE
```

Also check that the new source folder contains `source.txt`, `metadata.json`, `mindmap.markmap.md`, and, when rendered, `mindmap.markmap.html`.

## Conventions

- Match the user's requested language; otherwise use the user's current conversation language.
- Prefer clear reusable theme nodes over chronological accumulation.
- Preserve source attribution for every major claim added to the sustained map.
- Keep generated filenames portable: lowercase Latin slugs, digits, and hyphens where possible.
- Avoid absolute links inside generated files unless the user explicitly wants them.
