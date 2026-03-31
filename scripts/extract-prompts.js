#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

const REPO_ROOT = path.resolve(__dirname, '..')
const WORKSPACE_ROOT = path.resolve(REPO_ROOT, '..')
const SOURCE_ROOT = path.join(WORKSPACE_ROOT, 'restored-src', 'src')
const RAW_DIR = path.join(REPO_ROOT, 'raw')
const CATALOG_DIR = path.join(REPO_ROOT, 'catalog')
const MANIFEST_PATH = path.join(REPO_ROOT, 'manifest.json')

const MIN_PROMPT_LENGTH = 24
const GENERIC_CONTEXT_NAMES = new Set([
  'items',
  'lines',
  'shared',
  'howToSave',
  'sections',
  'examples',
  'example',
  'usage',
  'instructions',
])

function i18n(en, zhCN, zhTW, ja, de, fr) {
  return {
    en,
    'zh-CN': zhCN,
    'zh-TW': zhTW,
    ja,
    de,
    fr,
  }
}

const LOCALES = {
  en: {
    catalogFile: 'prompts.en.md',
    title: '# Claude Code Prompt Catalog (English Index)',
    intro: [
      'This index lists prompt-related text extracted from the current `claude-code-sourcemap` source tree.',
      'Explanatory metadata is localized for this catalog, while raw prompt text remains English-only in `raw/`.',
    ],
    total: count => `Total entries: ${count}`,
    labels: {
      sourcePath: 'Source path',
      contextName: 'Symbol/context',
      lines: 'Lines',
      possibleUse: 'Possible use',
      rawText: 'Raw text',
      preview: 'Preview',
    },
  },
  'zh-CN': {
    catalogFile: 'prompts.zh-CN.md',
    title: '# Claude Code Prompt Catalog（简体中文索引）',
    intro: [
      '这个索引列出从当前 `claude-code-sourcemap` 仓库源码中抽取出的 prompt 相关文本。',
      '本索引的说明元数据使用简体中文，原始 prompt 文本仍保留英文并单独写入 `raw/` 目录。',
    ],
    total: count => `总条目数：${count}`,
    labels: {
      sourcePath: '来源路径',
      contextName: '符号/上下文',
      lines: '行号',
      possibleUse: '可能用途',
      rawText: '原始文本',
      preview: '预览',
    },
  },
  'zh-TW': {
    catalogFile: 'prompts.zh-TW.md',
    title: '# Claude Code Prompt Catalog（繁體中文索引）',
    intro: [
      '這個索引列出從目前 `claude-code-sourcemap` 倉庫原始碼中抽取出的 prompt 相關文本。',
      '本索引的說明中繼資料使用繁體中文，原始 prompt 文本仍保留英文並單獨寫入 `raw/` 目錄。',
    ],
    total: count => `總條目數：${count}`,
    labels: {
      sourcePath: '來源路徑',
      contextName: '符號/上下文',
      lines: '行號',
      possibleUse: '可能用途',
      rawText: '原始文本',
      preview: '預覽',
    },
  },
  ja: {
    catalogFile: 'prompts.ja.md',
    title: '# Claude Code Prompt Catalog（日本語索引）',
    intro: [
      'この索引は、現在の `claude-code-sourcemap` ソースツリーから抽出した prompt 関連テキストを一覧化したものです。',
      'このカタログでは説明メタデータを日本語化していますが、raw prompt 本文は `raw/` 内で英語のまま保持しています。',
    ],
    total: count => `総エントリ数: ${count}`,
    labels: {
      sourcePath: 'ソースパス',
      contextName: 'シンボル/コンテキスト',
      lines: '行番号',
      possibleUse: '想定用途',
      rawText: '原文テキスト',
      preview: 'プレビュー',
    },
  },
  de: {
    catalogFile: 'prompts.de.md',
    title: '# Claude Code Prompt Catalog (Deutscher Index)',
    intro: [
      'Dieser Index listet promptbezogene Texte auf, die aus dem aktuellen `claude-code-sourcemap`-Quellbaum extrahiert wurden.',
      'Die Metadaten dieses Katalogs sind auf Deutsch lokalisiert; der rohe Prompt-Text bleibt in `raw/` auf Englisch erhalten.',
    ],
    total: count => `Gesamtanzahl der Einträge: ${count}`,
    labels: {
      sourcePath: 'Quellpfad',
      contextName: 'Symbol/Kontext',
      lines: 'Zeilen',
      possibleUse: 'Möglicher Zweck',
      rawText: 'Rohtext',
      preview: 'Vorschau',
    },
  },
  fr: {
    catalogFile: 'prompts.fr.md',
    title: '# Claude Code Prompt Catalog (Index français)',
    intro: [
      'Cet index répertorie les textes liés aux prompts extraits de l’arborescence source actuelle de `claude-code-sourcemap`.',
      'Les métadonnées explicatives de ce catalogue sont localisées en français, tandis que le texte brut des prompts reste en anglais dans `raw/`.',
    ],
    total: count => `Nombre total d’entrées : ${count}`,
    labels: {
      sourcePath: 'Chemin source',
      contextName: 'Symbole/contexte',
      lines: 'Lignes',
      possibleUse: 'Usage possible',
      rawText: 'Texte brut',
      preview: 'Aperçu',
    },
  },
}

const USE_SUFFIX_DESCRIPTION = i18n(
  'This specific entry looks like tool description text surfaced to the model.',
  '这一条更像是暴露给模型的工具描述文本。',
  '這一條更像是暴露給模型的工具描述文本。',
  'この項目は、モデルに提示されるツール説明テキストに見えます。',
  'Dieser konkrete Eintrag wirkt wie Beschreibungstext eines Tools, der dem Modell angezeigt wird.',
  'Cette entrée ressemble à un texte descriptif d’outil présenté au modèle.',
)

const USE_SUFFIX_ACTIONABLE = i18n(
  'This specific entry looks like actionable usage instructions.',
  '这一条更像是可执行的使用说明。',
  '這一條更像是可執行的使用說明。',
  'この項目は、実行可能な利用手順に見えます。',
  'Dieser konkrete Eintrag wirkt wie eine direkt anwendbare Nutzungsanweisung.',
  'Cette entrée ressemble à une consigne d’utilisation directement exploitable.',
)

const USE_FALLBACK = i18n(
  'Prompt-related text extracted from a prompt-focused source file.',
  '从 prompt 相关源码文件中提取出的文本。',
  '從 prompt 相關原始碼檔案中抽取出的文本。',
  'prompt 関連のソースファイルから抽出されたテキストです。',
  'Prompt-bezogener Text, der aus einer prompt-orientierten Quelldatei extrahiert wurde.',
  'Texte lié aux prompts extrait d’un fichier source centré sur les prompts.',
)

const TOOL_USE_MAP = {
  AgentTool: i18n(
    'Instructions for spawning or forking subagents, including delegation examples and prompt-writing guidance.',
    '用于指导主代理启动或分叉子代理，包含委派示例和 prompt 编写规则。',
    '用於指導主代理啟動或分叉子代理，包含委派範例與 prompt 撰寫規則。',
    'サブエージェントの起動やフォーク方法、委譲例、prompt 作成指針を含む指示。',
    'Anweisungen zum Starten oder Forken von Subagenten, einschließlich Delegationsbeispielen und Hinweisen zum Schreiben von Prompts.',
    'Instructions pour lancer ou forker des sous-agents, avec des exemples de délégation et des conseils de rédaction de prompts.',
  ),
  AskUserQuestionTool: i18n(
    'Prompt text for structured user clarification requests during execution.',
    '执行过程中向用户发起结构化澄清问题时使用的 prompt。',
    '執行過程中向使用者發起結構化澄清問題時使用的 prompt。',
    '実行中にユーザーへ構造化された確認質問を行うための prompt テキスト。',
    'Prompt-Text für strukturierte Rückfragen an den Nutzer während der Ausführung.',
    'Texte de prompt pour les demandes structurées de clarification adressées à l’utilisateur pendant l’exécution.',
  ),
  BashTool: i18n(
    'Shell command tool instructions, including sandbox, git, and safety rules.',
    'Shell 命令工具说明，包含沙箱、git 与安全规则。',
    'Shell 命令工具說明，包含沙箱、git 與安全規則。',
    'sandbox、git、安全ルールを含む Shell コマンドツールの説明。',
    'Anweisungen für das Shell-Befehlstool, einschließlich Sandbox-, Git- und Sicherheitsregeln.',
    'Instructions pour l’outil de commandes shell, y compris les règles de sandbox, git et de sécurité.',
  ),
  BriefTool: i18n(
    'Instructions for proactively sending concise user-facing updates.',
    '用于主动向用户发送简短进度更新的指令。',
    '用於主動向使用者發送簡短進度更新的指令。',
    '簡潔なユーザー向け進捗更新を能動的に送るための指示。',
    'Anweisungen zum proaktiven Senden knapper nutzerorientierter Updates.',
    'Instructions pour envoyer de manière proactive des mises à jour concises à destination de l’utilisateur.',
  ),
  ConfigTool: i18n(
    'Prompt text for reading or updating Claude Code configuration.',
    '读取或修改 Claude Code 配置时使用的 prompt。',
    '讀取或修改 Claude Code 設定時使用的 prompt。',
    'Claude Code の設定を読み取ったり更新したりするための prompt テキスト。',
    'Prompt-Text zum Lesen oder Aktualisieren der Claude-Code-Konfiguration.',
    'Texte de prompt pour lire ou mettre à jour la configuration de Claude Code.',
  ),
  EnterPlanModeTool: i18n(
    'Instructions for entering plan mode and presenting plans for approval.',
    '进入计划模式并展示待审批计划时的说明。',
    '進入計畫模式並展示待審批計畫時的說明。',
    'プランモードへ入り、承認待ちの計画を提示するための説明。',
    'Anweisungen zum Wechsel in den Planmodus und zum Vorlegen von Plänen zur Genehmigung.',
    'Instructions pour entrer en mode plan et présenter des plans à approuver.',
  ),
  EnterWorktreeTool: i18n(
    'Prompt text for entering a git worktree context.',
    '进入 git worktree 上下文时使用的 prompt。',
    '進入 git worktree 上下文時使用的 prompt。',
    'git worktree コンテキストに入るための prompt テキスト。',
    'Prompt-Text für das Betreten eines Git-Worktree-Kontexts.',
    'Texte de prompt pour entrer dans le contexte d’un git worktree.',
  ),
  ExitPlanModeTool: i18n(
    'Instructions for leaving plan mode after preparing a plan.',
    '在完成计划编写后退出计划模式时的说明。',
    '在完成計畫撰寫後退出計畫模式時的說明。',
    '計画作成後にプランモードを終了するための説明。',
    'Anweisungen zum Verlassen des Planmodus nach dem Ausarbeiten eines Plans.',
    'Instructions pour quitter le mode plan après avoir préparé un plan.',
  ),
  ExitWorktreeTool: i18n(
    'Prompt text for leaving a git worktree context.',
    '退出 git worktree 上下文时使用的 prompt。',
    '退出 git worktree 上下文時使用的 prompt。',
    'git worktree コンテキストを離れるための prompt テキスト。',
    'Prompt-Text für das Verlassen eines Git-Worktree-Kontexts.',
    'Texte de prompt pour quitter le contexte d’un git worktree.',
  ),
  FileEditTool: i18n(
    'Instructions for in-place file editing.',
    '就地编辑文件时的说明。',
    '就地編輯檔案時的說明。',
    'ファイルをその場で編集するための説明。',
    'Anweisungen für direkte Dateiänderungen.',
    'Instructions pour modifier un fichier sur place.',
  ),
  FileReadTool: i18n(
    'Prompt text for reading files, offsets, and line formatting.',
    '读取文件、偏移量与行号格式相关的说明。',
    '讀取檔案、偏移量與行號格式相關的說明。',
    'ファイル読取、オフセット、行番号形式に関する prompt テキスト。',
    'Prompt-Text zum Lesen von Dateien, Offsets und Zeilenformatierung.',
    'Texte de prompt pour la lecture des fichiers, des offsets et du formatage des lignes.',
  ),
  FileWriteTool: i18n(
    'Instructions for writing files to disk.',
    '向磁盘写入文件时的说明。',
    '向磁碟寫入檔案時的說明。',
    'ファイルをディスクへ書き込むための説明。',
    'Anweisungen zum Schreiben von Dateien auf die Festplatte.',
    'Instructions pour écrire des fichiers sur le disque.',
  ),
  GlobTool: i18n(
    'Fast file pattern matching tool description and usage guidance.',
    '快速文件模式匹配工具的说明与使用提示。',
    '快速檔案模式匹配工具的說明與使用提示。',
    '高速なファイルパターン一致ツールの説明と利用ガイド。',
    'Beschreibung und Nutzungshinweise für ein schnelles Dateimuster-Matching-Tool.',
    'Description et guide d’utilisation d’un outil rapide de correspondance de motifs de fichiers.',
  ),
  GrepTool: i18n(
    'Text search tool description and usage guidance.',
    '文本搜索工具的说明与使用提示。',
    '文本搜尋工具的說明與使用提示。',
    'テキスト検索ツールの説明と利用ガイド。',
    'Beschreibung und Nutzungshinweise für ein Textsuchwerkzeug.',
    'Description et guide d’utilisation d’un outil de recherche textuelle.',
  ),
  LSPTool: i18n(
    'Language Server Protocol tool description and code-intelligence guidance.',
    'Language Server Protocol 工具说明与代码智能能力提示。',
    'Language Server Protocol 工具說明與程式碼智慧能力提示。',
    'Language Server Protocol ツールの説明とコードインテリジェンス利用ガイド。',
    'Beschreibung des Language-Server-Protocol-Tools und Hinweise zur Code-Intelligence.',
    'Description de l’outil Language Server Protocol et guide d’usage pour l’intelligence de code.',
  ),
  ListMcpResourcesTool: i18n(
    'Instructions for listing MCP resources exposed by connected servers.',
    '列出已连接 MCP 服务器资源时的说明。',
    '列出已連線 MCP 伺服器資源時的說明。',
    '接続済みサーバーが公開する MCP リソースを一覧表示するための説明。',
    'Anweisungen zum Auflisten von MCP-Ressourcen verbundener Server.',
    'Instructions pour lister les ressources MCP exposées par les serveurs connectés.',
  ),
  MCPTool: i18n(
    'Placeholder MCP tool prompt definitions.',
    'MCP 工具占位型 prompt 定义。',
    'MCP 工具占位型 prompt 定義。',
    'MCP ツール用のプレースホルダー prompt 定義。',
    'Platzhalterhafte Prompt-Definitionen für MCP-Tools.',
    'Définitions de prompts provisoires pour les outils MCP.',
  ),
  NotebookEditTool: i18n(
    'Instructions for replacing, inserting, or deleting notebook cells.',
    '替换、插入或删除 Notebook 单元格时的说明。',
    '替換、插入或刪除 Notebook 儲存格時的說明。',
    'Notebook セルの置換、挿入、削除に関する説明。',
    'Anweisungen zum Ersetzen, Einfügen oder Löschen von Notebook-Zellen.',
    'Instructions pour remplacer, insérer ou supprimer des cellules de notebook.',
  ),
  PowerShellTool: i18n(
    'PowerShell command tool instructions and safety constraints.',
    'PowerShell 命令工具说明与安全约束。',
    'PowerShell 命令工具說明與安全約束。',
    'PowerShell コマンドツールの説明と安全上の制約。',
    'Anweisungen und Sicherheitsbeschränkungen für das PowerShell-Befehlstool.',
    'Instructions et contraintes de sécurité pour l’outil de commandes PowerShell.',
  ),
  ReadMcpResourceTool: i18n(
    'Instructions for reading specific MCP resources.',
    '读取指定 MCP 资源时的说明。',
    '讀取指定 MCP 資源時的說明。',
    '特定の MCP リソースを読むための説明。',
    'Anweisungen zum Lesen bestimmter MCP-Ressourcen.',
    'Instructions pour lire des ressources MCP spécifiques.',
  ),
  RemoteTriggerTool: i18n(
    'Prompt text for calling the claude.ai remote-trigger API.',
    '调用 claude.ai remote-trigger API 时使用的 prompt。',
    '呼叫 claude.ai remote-trigger API 時使用的 prompt。',
    'claude.ai remote-trigger API を呼び出すための prompt テキスト。',
    'Prompt-Text zum Aufruf der claude.ai Remote-Trigger-API.',
    'Texte de prompt pour appeler l’API remote-trigger de claude.ai.',
  ),
  ScheduleCronTool: i18n(
    'Instructions for creating, listing, or deleting scheduled cron jobs.',
    '创建、列出或删除定时 cron 任务时的说明。',
    '建立、列出或刪除排程 cron 工作時的說明。',
    'スケジュールされた cron ジョブの作成、一覧、削除に関する説明。',
    'Anweisungen zum Erstellen, Auflisten oder Löschen geplanter Cron-Jobs.',
    'Instructions pour créer, lister ou supprimer des tâches cron planifiées.',
  ),
  SendMessageTool: i18n(
    'Instructions for sending messages to another agent.',
    '向其他代理发送消息时的说明。',
    '向其他代理發送訊息時的說明。',
    '別のエージェントへメッセージを送るための説明。',
    'Anweisungen zum Senden von Nachrichten an einen anderen Agenten.',
    'Instructions pour envoyer des messages à un autre agent.',
  ),
  SkillTool: i18n(
    'Instructions for loading and invoking skills or slash-command-backed capabilities.',
    '加载并调用技能或 slash command 能力时的说明。',
    '載入並呼叫技能或 slash command 能力時的說明。',
    'スキルや slash command ベースの機能を読み込み実行するための説明。',
    'Anweisungen zum Laden und Aufrufen von Skills oder durch Slash-Commands gestützten Fähigkeiten.',
    'Instructions pour charger et invoquer des skills ou des capacités basées sur des slash commands.',
  ),
  SleepTool: i18n(
    'Prompt text for the sleep/wait tool.',
    'Sleep/等待工具的 prompt。',
    'Sleep/等待工具的 prompt。',
    'sleep / wait ツール用の prompt テキスト。',
    'Prompt-Text für das Sleep-/Wait-Tool.',
    'Texte de prompt pour l’outil d’attente / sleep.',
  ),
  TaskCreateTool: i18n(
    'Instructions for creating a task entry.',
    '创建任务条目时的说明。',
    '建立任務項目時的說明。',
    'タスク項目を作成するための説明。',
    'Anweisungen zum Erstellen eines Task-Eintrags.',
    'Instructions pour créer une entrée de tâche.',
  ),
  TaskGetTool: i18n(
    'Instructions for fetching a task by ID.',
    '按 ID 获取任务时的说明。',
    '依 ID 取得任務時的說明。',
    'ID でタスクを取得するための説明。',
    'Anweisungen zum Abrufen einer Aufgabe per ID.',
    'Instructions pour récupérer une tâche par identifiant.',
  ),
  TaskListTool: i18n(
    'Instructions for listing tasks.',
    '列出任务时的说明。',
    '列出任務時的說明。',
    'タスク一覧を表示するための説明。',
    'Anweisungen zum Auflisten von Aufgaben.',
    'Instructions pour lister les tâches.',
  ),
  TaskStopTool: i18n(
    'Instructions for stopping a running task.',
    '停止运行中任务时的说明。',
    '停止執行中任務時的說明。',
    '実行中のタスクを停止するための説明。',
    'Anweisungen zum Stoppen einer laufenden Aufgabe.',
    'Instructions pour arrêter une tâche en cours.',
  ),
  TaskUpdateTool: i18n(
    'Instructions for updating a task entry.',
    '更新任务条目时的说明。',
    '更新任務項目時的說明。',
    'タスク項目を更新するための説明。',
    'Anweisungen zum Aktualisieren eines Task-Eintrags.',
    'Instructions pour mettre à jour une entrée de tâche.',
  ),
  TeamCreateTool: i18n(
    'Prompt text for creating a team.',
    '创建团队时使用的 prompt。',
    '建立團隊時使用的 prompt。',
    'チーム作成用の prompt テキスト。',
    'Prompt-Text zum Erstellen eines Teams.',
    'Texte de prompt pour créer une équipe.',
  ),
  TeamDeleteTool: i18n(
    'Prompt text for deleting a team.',
    '删除团队时使用的 prompt。',
    '刪除團隊時使用的 prompt。',
    'チーム削除用の prompt テキスト。',
    'Prompt-Text zum Löschen eines Teams.',
    'Texte de prompt pour supprimer une équipe.',
  ),
  TodoWriteTool: i18n(
    'Instructions for maintaining a structured session todo list.',
    '维护结构化会话待办列表时的说明。',
    '維護結構化工作階段待辦清單時的說明。',
    '構造化されたセッション TODO リストを維持するための説明。',
    'Anweisungen zum Pflegen einer strukturierten Sitzungs-Todo-Liste.',
    'Instructions pour maintenir une liste de tâches structurée pour la session.',
  ),
  ToolSearchTool: i18n(
    'Instructions for discovering deferred tools before using them.',
    '在使用延迟加载工具前进行发现时的说明。',
    '在使用延遲載入工具前進行探索時的說明。',
    '遅延ロードされるツールを使用前に発見するための説明。',
    'Anweisungen zum Auffinden verzögert geladener Tools vor deren Nutzung.',
    'Instructions pour découvrir les outils différés avant de les utiliser.',
  ),
  WebFetchTool: i18n(
    'Instructions for fetching and optionally summarizing a webpage.',
    '抓取网页并按需总结内容时的说明。',
    '抓取網頁並視需要摘要內容時的說明。',
    'Web ページを取得し、必要に応じて要約するための説明。',
    'Anweisungen zum Abrufen und optionalen Zusammenfassen einer Webseite.',
    'Instructions pour récupérer et éventuellement résumer une page web.',
  ),
  WebSearchTool: i18n(
    'Instructions for web search usage.',
    'Web 搜索工具的使用说明。',
    'Web 搜尋工具的使用說明。',
    'Web 検索の利用方法に関する説明。',
    'Anweisungen zur Nutzung der Websuche.',
    'Instructions d’utilisation de la recherche web.',
  ),
}

const SERVICE_USE_MAP = {
  'services/compact/prompt.ts': i18n(
    'Conversation compaction and summary-generation prompts.',
    '对话压缩与摘要生成 prompt。',
    '對話壓縮與摘要生成 prompt。',
    '会話圧縮と要約生成の prompt。',
    'Prompts für Gesprächsverdichtung und Zusammenfassungsgenerierung.',
    'Prompts utilisés pour la compaction de conversation et la génération de résumés.',
  ),
  'services/extractMemories/prompts.ts': i18n(
    'Background memory-extraction subagent prompts.',
    '后台记忆抽取子代理 prompt。',
    '背景記憶抽取子代理 prompt。',
    'バックグラウンドのメモリ抽出サブエージェント用 prompt。',
    'Prompts für Hintergrund-Subagenten zur Speicherextraktion.',
    'Prompts des sous-agents d’extraction de mémoire en arrière-plan.',
  ),
  'services/SessionMemory/prompts.ts': i18n(
    'Session memory templates and update prompts.',
    '会话记忆模板与更新 prompt。',
    '工作階段記憶模板與更新 prompt。',
    'セッションメモリのテンプレートと更新 prompt。',
    'Vorlagen und Aktualisierungs-Prompts für Sitzungsspeicher.',
    'Modèles et prompts de mise à jour pour la mémoire de session.',
  ),
  'services/MagicDocs/prompts.ts': i18n(
    'Prompts used to generate or update MagicDocs content.',
    '生成或更新 MagicDocs 内容时使用的 prompt。',
    '生成或更新 MagicDocs 內容時使用的 prompt。',
    'MagicDocs コンテンツの生成または更新に使われる prompt。',
    'Prompts zum Erzeugen oder Aktualisieren von MagicDocs-Inhalten.',
    'Prompts utilisés pour générer ou mettre à jour du contenu MagicDocs.',
  ),
}

const SPECIAL_USE_MAP = {
  'constants/prompts.ts': i18n(
    'Core Claude Code system prompt sections and default delegated-agent prompt.',
    'Claude Code 核心 system prompt 分段，以及默认委派代理 prompt。',
    'Claude Code 核心 system prompt 分段，以及預設委派代理 prompt。',
    'Claude Code の中核 system prompt セクションと、既定の委譲エージェント prompt。',
    'Kernabschnitte des Claude-Code-Systemprompts und der Standard-Prompt für delegierte Agenten.',
    'Sections centrales du system prompt de Claude Code et prompt par défaut pour les agents délégués.',
  ),
  'constants/systemPromptSections.ts': i18n(
    'Helpers for composing and caching system prompt sections.',
    '组合并缓存 system prompt 分段的辅助逻辑。',
    '組合並快取 system prompt 分段的輔助邏輯。',
    'system prompt セクションを構成しキャッシュするための補助ロジック。',
    'Hilfslogik zum Zusammensetzen und Cachen von System-Prompt-Abschnitten.',
    'Logique auxiliaire pour composer et mettre en cache les sections du system prompt.',
  ),
  'utils/systemPrompt.ts': i18n(
    'Final system prompt composition and override logic.',
    '最终 system prompt 组装与覆盖逻辑。',
    '最終 system prompt 組裝與覆寫邏輯。',
    '最終的な system prompt の構成とオーバーライドのロジック。',
    'Endgültige Logik zur Zusammensetzung und Überschreibung des System-Prompts.',
    'Logique finale de composition et de surcharge du system prompt.',
  ),
  'utils/claudeInChrome/prompt.ts': i18n(
    'Prompt addendum for Chrome browser automation skills and tools.',
    'Chrome 浏览器自动化技能与工具的附加 prompt。',
    'Chrome 瀏覽器自動化技能與工具的附加 prompt。',
    'Chrome ブラウザ自動化スキルとツール向けの追加 prompt。',
    'Zusätzlicher Prompt für Chrome-Browser-Automatisierungs-Skills und -Tools.',
    'Complément de prompt pour les skills et outils d’automatisation du navigateur Chrome.',
  ),
  'buddy/prompt.ts': i18n(
    'Companion or buddy introduction prompt text.',
    '陪伴型 buddy/companion 的介绍 prompt 文本。',
    '陪伴型 buddy/companion 的介紹 prompt 文本。',
    'コンパニオンまたは buddy の紹介用 prompt テキスト。',
    'Einführender Prompt-Text für Companion- oder Buddy-Funktionen.',
    'Texte de prompt d’introduction pour un compagnon ou buddy.',
  ),
  'memdir/teamMemPrompts.ts': i18n(
    'Team memory related prompt text and routing instructions.',
    '团队记忆相关 prompt 与路由说明。',
    '團隊記憶相關 prompt 與路由說明。',
    'チームメモリ関連の prompt テキストとルーティング説明。',
    'Prompt-Text und Routing-Hinweise rund um Team-Memory.',
    'Texte de prompt et instructions de routage liés à la mémoire d’équipe.',
  ),
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(fullPath))
    } else if (entry.isFile()) {
      files.push(fullPath)
    }
  }
  return files
}

function isCandidate(relativePath) {
  return (
    relativePath.endsWith('/prompt.ts') ||
    relativePath.endsWith('/prompts.ts') ||
    relativePath === 'constants/prompts.ts' ||
    relativePath === 'constants/systemPromptSections.ts' ||
    relativePath === 'utils/systemPrompt.ts' ||
    relativePath === 'utils/claudeInChrome/prompt.ts' ||
    relativePath === 'buddy/prompt.ts' ||
    relativePath === 'memdir/teamMemPrompts.ts'
  )
}

function slugify(value) {
  return value
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

function countLines(text) {
  return text === '' ? 1 : text.split('\n').length
}

function decodeQuotedLiteral(text) {
  try {
    return Function(`"use strict"; return (${text});`)()
  } catch {
    return text.slice(1, -1)
  }
}

function isLikelyImportLike(source, startIndex) {
  const lookbehind = source.slice(Math.max(0, startIndex - 80), startIndex)
  return /\bfrom\s*$/.test(lookbehind.trimEnd()) ||
    /\brequire\s*\(\s*$/.test(lookbehind.trimEnd()) ||
    /\bimport\s*\(\s*$/.test(lookbehind.trimEnd())
}

function isPromptLike(value) {
  const trimmed = value.trim()
  if (trimmed.length < MIN_PROMPT_LENGTH) return false
  if (!/[A-Za-z]/.test(trimmed)) return false
  if (!(trimmed.includes(' ') || trimmed.includes('\n'))) return false
  if (/^[./@A-Za-z0-9_-]+(?:\/[./@A-Za-z0-9_-]+)*$/.test(trimmed)) return false
  if (/^[A-Z0-9_ -]+$/.test(trimmed) && !trimmed.includes(' ')) return false
  return true
}

function lastMatch(regex, text) {
  let match
  let result = null
  regex.lastIndex = 0
  while ((match = regex.exec(text)) !== null) {
    result = match
  }
  return result
}

function getNearestContext(source, index) {
  const windowStart = Math.max(0, index - 4000)
  const prefix = source.slice(windowStart, index)
  const functionMatch = lastMatch(
    /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g,
    prefix,
  )
  const constMatch = lastMatch(
    /(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=/g,
    prefix,
  )

  const candidates = []
  if (functionMatch) {
    candidates.push({
      name: functionMatch[1],
      type: 'function',
      index: functionMatch.index,
    })
  }
  if (constMatch) {
    candidates.push({
      name: constMatch[1],
      type: 'const',
      index: constMatch.index,
    })
  }

  if (candidates.length === 0) {
    return { name: 'anonymous', type: 'unknown' }
  }

  candidates.sort((a, b) => a.index - b.index)
  const selected = candidates[candidates.length - 1]
  const latestFunction = [...candidates]
    .reverse()
    .find(candidate => candidate.type === 'function')

  if (
    selected.type === 'const' &&
    GENERIC_CONTEXT_NAMES.has(selected.name) &&
    latestFunction
  ) {
    return { name: latestFunction.name, type: latestFunction.type }
  }

  return { name: selected.name, type: selected.type }
}

function skipLineComment(source, state) {
  state.i += 2
  while (state.i < source.length && source[state.i] !== '\n') {
    state.i += 1
  }
}

function skipBlockComment(source, state) {
  state.i += 2
  while (state.i < source.length) {
    if (source[state.i] === '\n') state.line += 1
    if (source[state.i] === '*' && source[state.i + 1] === '/') {
      state.i += 2
      return
    }
    state.i += 1
  }
}

function skipQuoted(source, state, quote) {
  const start = state.i
  state.i += 1
  while (state.i < source.length) {
    const ch = source[state.i]
    if (ch === '\n') state.line += 1
    if (ch === '\\') {
      state.i += 2
      continue
    }
    if (quote === '`' && ch === '$' && source[state.i + 1] === '{') {
      state.i += 2
      skipTemplateExpression(source, state)
      continue
    }
    if (ch === quote) {
      state.i += 1
      return source.slice(start, state.i)
    }
    state.i += 1
  }
  return source.slice(start, state.i)
}

function skipTemplateExpression(source, state) {
  let depth = 1
  while (state.i < source.length && depth > 0) {
    const ch = source[state.i]
    if (ch === '\n') {
      state.line += 1
      state.i += 1
      continue
    }
    if (ch === '/' && source[state.i + 1] === '/') {
      skipLineComment(source, state)
      continue
    }
    if (ch === '/' && source[state.i + 1] === '*') {
      skipBlockComment(source, state)
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      skipQuoted(source, state, ch)
      continue
    }
    if (ch === '{') depth += 1
    if (ch === '}') depth -= 1
    state.i += 1
  }
}

function scanStrings(source, relativePath) {
  const state = { i: 0, line: 1 }
  const items = []

  while (state.i < source.length) {
    const ch = source[state.i]

    if (ch === '\n') {
      state.line += 1
      state.i += 1
      continue
    }
    if (ch === '/' && source[state.i + 1] === '/') {
      skipLineComment(source, state)
      continue
    }
    if (ch === '/' && source[state.i + 1] === '*') {
      skipBlockComment(source, state)
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const startIndex = state.i
      const startLine = state.line
      const literal = skipQuoted(source, state, ch)
      const value =
        ch === '`' ? literal.slice(1, -1) : decodeQuotedLiteral(literal)
      const endLine = startLine + countLines(value) - 1

      if (
        !isLikelyImportLike(source, startIndex) &&
        isPromptLike(value)
      ) {
        const context = getNearestContext(source, startIndex)
        items.push({
          relativePath,
          contextName: context.name,
          contextType: context.type,
          quote: ch,
          startLine,
          endLine,
          value: value.replace(/\r\n/g, '\n').trim(),
        })
      }
      continue
    }

    state.i += 1
  }

  return items
}

function describeEntry(relativePath, contextName) {
  const special = SPECIAL_USE_MAP[relativePath]
  if (special) {
    return special
  }

  const service = SERVICE_USE_MAP[relativePath]
  if (service) {
    return service
  }

  const toolMatch = relativePath.match(/^tools\/([^/]+)\/prompt\.ts$/)
  if (toolMatch) {
    const tool = toolMatch[1]
    const base = TOOL_USE_MAP[tool] || i18n(
      `Prompt text associated with ${tool}.`,
      `与 ${tool} 相关的 prompt 文本。`,
      `與 ${tool} 相關的 prompt 文本。`,
      `${tool} に関連する prompt テキスト。`,
      `Prompt-Text, der ${tool} zugeordnet ist.`,
      `Texte de prompt associé à ${tool}.`,
    )
    if (/DESCRIPTION/i.test(contextName)) {
      return concatLocalized(base, USE_SUFFIX_DESCRIPTION)
    }
    if (/PROMPT|getPrompt|generatePrompt|build/i.test(contextName)) {
      return concatLocalized(base, USE_SUFFIX_ACTIONABLE)
    }
    return base
  }

  return USE_FALLBACK
}

function makeEntryId(index, relativePath, contextName, startLine) {
  const base = `${relativePath} ${contextName} ${startLine}`
  return `${String(index + 1).padStart(3, '0')}-${slugify(base)}`
}

function ensureCleanDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
  for (const name of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true })
  }
}

function concatLocalized(base, suffix) {
  const result = {}
  for (const locale of Object.keys(LOCALES)) {
    const separator =
      locale === 'zh-CN' || locale === 'zh-TW' || locale === 'ja' ? '' : ' '
    result[locale] = `${base[locale]}${separator}${suffix[locale]}`
  }
  return result
}

function renderCatalog(entries, locale) {
  const config = LOCALES[locale]
  const lines = [
    config.title,
    '',
    ...config.intro,
    '',
    config.total(entries.length),
    '',
  ]

  for (const entry of entries) {
    lines.push(`## ${entry.id}`)
    lines.push('')
    lines.push(`- ${config.labels.sourcePath}: \`${entry.sourcePath}\``)
    lines.push(`- ${config.labels.contextName}: \`${entry.contextName}\``)
    lines.push(`- ${config.labels.lines}: \`${entry.startLine}-${entry.endLine}\``)
    lines.push(`- ${config.labels.possibleUse}: ${entry.possibleUse[locale]}`)
    lines.push(
      `- ${config.labels.rawText}: [\`${entry.rawRelativePath}\`](../${entry.rawRelativePath})`,
    )
    lines.push(`- ${config.labels.preview}: \`${entry.preview}\``)
    lines.push('')
  }

  return lines.join('\n')
}

function main() {
  ensureCleanDir(RAW_DIR)
  fs.mkdirSync(CATALOG_DIR, { recursive: true })

  const candidateFiles = walk(SOURCE_ROOT)
    .map(fullPath => ({
      fullPath,
      relativePath: path.relative(SOURCE_ROOT, fullPath).replace(/\\/g, '/'),
    }))
    .filter(file => isCandidate(file.relativePath))
    .sort((a, b) => a.relativePath.localeCompare(b.relativePath))

  const extracted = []

  for (const file of candidateFiles) {
    const source = fs.readFileSync(file.fullPath, 'utf8')
    const items = scanStrings(source, file.relativePath)
    for (const item of items) {
      extracted.push(item)
    }
  }

  const entries = extracted
    .sort((a, b) => {
      const pathCompare = a.relativePath.localeCompare(b.relativePath)
      if (pathCompare !== 0) return pathCompare
      return a.startLine - b.startLine
    })
    .map((item, index) => {
      const use = describeEntry(item.relativePath, item.contextName)
      const id = makeEntryId(index, item.relativePath, item.contextName, item.startLine)
      const rawFileName = `${id}.txt`
      const rawRelativePath = path.posix.join('raw', rawFileName)
      fs.writeFileSync(
        path.join(REPO_ROOT, rawRelativePath),
        `${item.value}\n`,
        'utf8',
      )

      return {
        id,
        sourcePath: path.posix.join('restored-src', 'src', item.relativePath),
        contextName: item.contextName,
        contextType: item.contextType,
        quote: item.quote,
        startLine: item.startLine,
        endLine: item.endLine,
        possibleUse: use,
        rawRelativePath,
        preview: item.value.replace(/\s+/g, ' ').slice(0, 120),
      }
    })

  const manifest = {
    generatedAt: new Date().toISOString(),
    sourceRoot: 'restored-src/src',
    entryCount: entries.length,
    entries,
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n')
  for (const locale of Object.keys(LOCALES)) {
    fs.writeFileSync(
      path.join(CATALOG_DIR, LOCALES[locale].catalogFile),
      renderCatalog(entries, locale) + '\n',
      'utf8',
    )
  }

  console.log(
    JSON.stringify(
      {
        filesScanned: candidateFiles.length,
        entries: entries.length,
        output: {
          manifest: path.relative(REPO_ROOT, MANIFEST_PATH),
          catalogs: Object.fromEntries(
            Object.entries(LOCALES).map(([locale, config]) => [
              locale,
              `catalog/${config.catalogFile}`,
            ]),
          ),
          rawDir: 'raw/',
        },
      },
      null,
      2,
    ),
  )
}

main()
