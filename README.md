# coterm-claude-code-leak-prompt

This repository is a research-style extraction and catalog of prompt-related text derived from a locally restored Claude Code source snapshot. It is not an official Anthropic or Claude Code repository.

The current contents are organized into:

- `raw/`: raw English prompt text files
- `catalog/prompts.en.md`: English catalog with source paths, line numbers, and possible use
- `catalog/prompts.zh-CN.md`: Chinese catalog with source paths, line numbers, and possible use
- `manifest.json`: machine-readable index

## Project position

- This repository summarizes and indexes prompt-related material derived from a locally restored Claude Code code snapshot.
- It is intended for research, documentation, prompt analysis, and source archaeology.
- It does not claim to be complete, authoritative, or endorsed by Anthropic.
- Prompt text is preserved in English when extracted; explanatory metadata is provided in Chinese and English.

## Disclaimer

- This repository is an independent research artifact, not an official Anthropic product, release, or documentation set.
- The extracted material may be incomplete, inaccurate, stale, or decontextualized relative to the original product.
- All product names, trademarks, and brand references belong to their respective owners.
- The maintainer of this repository does not claim ownership of any original Claude Code source, prompt text, or proprietary material that may have informed the extraction.
- If any copyright holder or rights holder believes material here infringes their rights or should not be distributed, the maintainer should remove or revise the relevant content promptly after notice.
- This repository should not be relied on as legal, security, or product-trustworthy source material.
- This repository must not be used to bypass access controls, violate terms of service, or facilitate unauthorized use of third-party systems.

## Public upload risk

- Public upload may create copyright, trade secret, or DMCA takedown risk if the extracted content is considered proprietary or derived too closely from leaked material.
- If you want to publish something safer, prefer publishing summaries, classifications, and your own commentary instead of verbatim raw prompt text.
- A private repository is materially safer than a public repository.
- If you choose to publish publicly, review every file first and remove sensitive, proprietary, or verbatim high-risk content.

中文说明：

- 这个仓库是基于本地恢复出的 Claude Code 源码快照，对其中 prompt 相关内容做的研究型抽取与整理。
- 它不是 Anthropic 或 Claude Code 的官方仓库，也不代表官方立场。
- `raw/`：原始英文 prompt 文本
- `catalog/prompts.en.md`：英文索引，带来源路径、行号、可能用途
- `catalog/prompts.zh-CN.md`：中文索引，带来源路径、行号、可能用途
- `manifest.json`：机器可读索引

## 项目定位

- 这是一个基于本地恢复代码快照整理出来的 prompt 研究仓库。
- 主要用于研究、归档、分析与源码考古，不构成官方文档。
- 仓库中的 prompt 原文尽量保持英文；中文和英文索引用于补充路径、行号和可能用途。

## 免责申明

- 本仓库为独立研究整理结果，不是 Anthropic 官方产品、发布包或文档。
- 抽取内容可能不完整、不准确、已过时，或者脱离原始上下文。
- 仓库中涉及的产品名称、商标、品牌均归其各自权利人所有。
- 仓库维护者不主张对原始 Claude Code 源码、prompt 文本或其他可能受保护内容享有所有权。
- 如果相关权利人认为仓库内容侵犯其权利，或不适合继续分发，维护者应在收到通知后尽快删除或修订相关内容。
- 本仓库内容不应被视为法律意见、安全承诺或官方可信产品资料。
- 本仓库不得用于绕过访问控制、违反服务条款，或帮助实施对第三方系统的未授权使用。

## 公开上传风险

- 如果这些内容被认定为 proprietary material、泄露资料的衍生整理、或与原始内容过于接近，公开上传到 GitHub 可能会面临版权、商业秘密或 DMCA 下架风险。
- 如果你想降低风险，更稳妥的做法是只公开你自己的总结、分类和评论，不公开 `raw/` 里的逐字 prompt 文本。
- 私有仓库明显比公开仓库更安全。
- 如果仍要公开，请先逐文件审查并移除敏感内容、专有内容，以及高风险的逐字文本。

Regenerate the extraction with:

```bash
node scripts/extract-prompts.js
```
