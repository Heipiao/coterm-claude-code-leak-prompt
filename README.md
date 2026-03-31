# coterm-claude-code-leak-prompt

This repository is a research-style extraction and catalog of prompt-related text derived from a locally restored Claude Code source snapshot. It is not an official Anthropic or Claude Code repository.

## Languages

- [English](docs/README.en.md)
- [简体中文](docs/README.zh-CN.md)
- [繁體中文](docs/README.zh-TW.md)
- [日本語](docs/README.ja.md)
- [Deutsch](docs/README.de.md)
- [Français](docs/README.fr.md)

## Catalogs

- [English catalog](catalog/prompts.en.md)
- [简体中文索引](catalog/prompts.zh-CN.md)
- [繁體中文索引](catalog/prompts.zh-TW.md)
- [日本語索引](catalog/prompts.ja.md)
- [Deutscher Index](catalog/prompts.de.md)
- [Index français](catalog/prompts.fr.md)

## Repository contents

- `raw/`: raw English prompt text files
- `catalog/`: localized indexes with source paths, line numbers, and possible use
- `manifest.json`: machine-readable index
- `scripts/extract-prompts.js`: regeneration script

## Notes

- Raw prompt text remains English-only.
- Explanatory metadata is now generated in six languages.
- This repository may still carry copyright, trade secret, or DMCA takedown risk if published publicly with verbatim extracted text.

Regenerate the extraction with:

```bash
node scripts/extract-prompts.js
```
