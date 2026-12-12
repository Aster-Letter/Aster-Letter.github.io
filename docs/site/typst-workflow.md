# Typst Workflow

Typst can be used as a source format for `post`, `writing`, or `project` entries. It is not a separate top-level Astro content collection.

## Front Matter

```yaml
source_format: typst
typst_source: /assets/posts/example/source.typ
html_output: /assets/posts/example/output.html
pdf_output: https://example.org/published/example.pdf
outputs: []
```

`html_output` is experimental. Keep `pdf_output` as the stable fallback.

## Local Commands

```powershell
typst compile source.typ output.pdf
typst compile --features html source.typ output.html
```

Typst HTML export is experimental. The public build rejects PDF files. Keep the PDF locally and omit `pdf_output` unless an external publication URL already exists.

## Output Location

Prefer content-scoped asset directories:

```text
assets/
  posts/<slug>/
    source.typ
    output.html
```

Use the matching content type directory for writing, projects, and logs.

## Publishing Rule

Astro should read already-generated static outputs. Do not require GitHub Pages to compile Typst during the normal site build until the workflow is stable.
