# Output Layout

Default portable collection layout:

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

Use this layout when no existing convention is present.

For existing collections, preserve their naming and folder conventions if they are coherent. The invariant is conceptual, not path-specific:

- one source archive per input
- one single-source mindmap per input
- one sustained mindmap organized by durable structure
- one index that links everything together

Avoid hardcoded local paths in skill instructions and generated files.
