# coterm-claude-code-leak-prompt

このリポジトリは、ローカルで復元した Claude Code のソーススナップショットから prompt 関連テキストを抽出し、研究目的で整理したものです。Anthropic または Claude Code の公式リポジトリではありません。

## 内容

- `raw/`: 英語の raw prompt テキスト
- `catalog/prompts.en.md`: 英語カタログ
- `catalog/prompts.zh-CN.md`: 簡体字中国語カタログ
- `catalog/prompts.zh-TW.md`: 繁体字中国語カタログ
- `catalog/prompts.ja.md`: 日本語カタログ
- `catalog/prompts.de.md`: ドイツ語カタログ
- `catalog/prompts.fr.md`: フランス語カタログ
- `manifest.json`: 機械可読インデックス

## 位置づけ

- このリポジトリは、ローカルで復元したコードスナップショット由来の prompt 関連資料を要約し、索引化したものです。
- 研究、記録、prompt 分析、ソース考古学を目的としています。
- 完全性、正確性、公式性、Anthropic の承認は主張しません。
- raw prompt 本文は英語のまま保持し、説明メタデータのみ多言語化しています。

## 免責事項

- このリポジトリは独立した研究成果であり、Anthropic の公式製品、配布物、文書ではありません。
- 抽出された内容は、不完全、不正確、古い、または元の文脈から切り離されている可能性があります。
- 製品名、商標、ブランド表記はそれぞれの権利者に帰属します。
- メンテナは、元の Claude Code ソース、prompt テキスト、または保護対象となり得る素材について所有権を主張しません。
- 権利者が権利侵害または配布不適切を主張する場合、該当内容は通知後すみやかに削除または修正されるべきです。

## 公開アップロードのリスク

- 抽出内容が proprietary material、漏洩資料の派生整理、または原文に近すぎると判断された場合、公開アップロードは著作権、営業秘密、DMCA のリスクを伴います。
- より安全な公開版にしたい場合は、自分自身の要約、分類、コメントを残し、`raw/` の逐語テキストを削除する方が無難です。
- private repository の方が public repository より明らかに安全です。
