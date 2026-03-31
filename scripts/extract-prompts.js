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

const TOOL_USE_MAP = {
  AgentTool: {
    en: 'Instructions for spawning or forking subagents, including delegation examples and prompt-writing guidance.',
    zh: '用于指导主代理启动或分叉子代理，包含委派示例和 prompt 编写规则。',
  },
  AskUserQuestionTool: {
    en: 'Prompt text for structured user clarification requests during execution.',
    zh: '执行过程中向用户发起结构化澄清问题时使用的 prompt。',
  },
  BashTool: {
    en: 'Shell command tool instructions, including sandbox, git, and safety rules.',
    zh: 'Shell 命令工具说明，包含沙箱、git 与安全规则。',
  },
  BriefTool: {
    en: 'Instructions for proactively sending concise user-facing updates.',
    zh: '用于主动向用户发送简短进度更新的指令。',
  },
  ConfigTool: {
    en: 'Prompt text for reading or updating Claude Code configuration.',
    zh: '读取或修改 Claude Code 配置时使用的 prompt。',
  },
  EnterPlanModeTool: {
    en: 'Instructions for entering plan mode and presenting plans for approval.',
    zh: '进入计划模式并展示待审批计划时的说明。',
  },
  EnterWorktreeTool: {
    en: 'Prompt text for entering a git worktree context.',
    zh: '进入 git worktree 上下文时使用的 prompt。',
  },
  ExitPlanModeTool: {
    en: 'Instructions for leaving plan mode after preparing a plan.',
    zh: '在完成计划编写后退出计划模式时的说明。',
  },
  ExitWorktreeTool: {
    en: 'Prompt text for leaving a git worktree context.',
    zh: '退出 git worktree 上下文时使用的 prompt。',
  },
  FileEditTool: {
    en: 'Instructions for in-place file editing.',
    zh: '就地编辑文件时的说明。',
  },
  FileReadTool: {
    en: 'Prompt text for reading files, offsets, and line formatting.',
    zh: '读取文件、偏移量与行号格式相关的说明。',
  },
  FileWriteTool: {
    en: 'Instructions for writing files to disk.',
    zh: '向磁盘写入文件时的说明。',
  },
  GlobTool: {
    en: 'Fast file pattern matching tool description and usage guidance.',
    zh: '快速文件模式匹配工具的说明与使用提示。',
  },
  GrepTool: {
    en: 'Text search tool description and usage guidance.',
    zh: '文本搜索工具的说明与使用提示。',
  },
  LSPTool: {
    en: 'Language Server Protocol tool description and code-intelligence guidance.',
    zh: 'Language Server Protocol 工具说明与代码智能能力提示。',
  },
  ListMcpResourcesTool: {
    en: 'Instructions for listing MCP resources exposed by connected servers.',
    zh: '列出已连接 MCP 服务器资源时的说明。',
  },
  MCPTool: {
    en: 'Placeholder MCP tool prompt definitions.',
    zh: 'MCP 工具占位型 prompt 定义。',
  },
  NotebookEditTool: {
    en: 'Instructions for replacing, inserting, or deleting notebook cells.',
    zh: '替换、插入或删除 Notebook 单元格时的说明。',
  },
  PowerShellTool: {
    en: 'PowerShell command tool instructions and safety constraints.',
    zh: 'PowerShell 命令工具说明与安全约束。',
  },
  ReadMcpResourceTool: {
    en: 'Instructions for reading specific MCP resources.',
    zh: '读取指定 MCP 资源时的说明。',
  },
  RemoteTriggerTool: {
    en: 'Prompt text for calling the claude.ai remote-trigger API.',
    zh: '调用 claude.ai remote-trigger API 时使用的 prompt。',
  },
  ScheduleCronTool: {
    en: 'Instructions for creating, listing, or deleting scheduled cron jobs.',
    zh: '创建、列出或删除定时 cron 任务时的说明。',
  },
  SendMessageTool: {
    en: 'Instructions for sending messages to another agent.',
    zh: '向其他代理发送消息时的说明。',
  },
  SkillTool: {
    en: 'Instructions for loading and invoking skills or slash-command-backed capabilities.',
    zh: '加载并调用技能或 slash command 能力时的说明。',
  },
  SleepTool: {
    en: 'Prompt text for the sleep/wait tool.',
    zh: 'Sleep/等待工具的 prompt。',
  },
  TaskCreateTool: {
    en: 'Instructions for creating a task entry.',
    zh: '创建任务条目时的说明。',
  },
  TaskGetTool: {
    en: 'Instructions for fetching a task by ID.',
    zh: '按 ID 获取任务时的说明。',
  },
  TaskListTool: {
    en: 'Instructions for listing tasks.',
    zh: '列出任务时的说明。',
  },
  TaskStopTool: {
    en: 'Instructions for stopping a running task.',
    zh: '停止运行中任务时的说明。',
  },
  TaskUpdateTool: {
    en: 'Instructions for updating a task entry.',
    zh: '更新任务条目时的说明。',
  },
  TeamCreateTool: {
    en: 'Prompt text for creating a team.',
    zh: '创建团队时使用的 prompt。',
  },
  TeamDeleteTool: {
    en: 'Prompt text for deleting a team.',
    zh: '删除团队时使用的 prompt。',
  },
  TodoWriteTool: {
    en: 'Instructions for maintaining a structured session todo list.',
    zh: '维护结构化会话待办列表时的说明。',
  },
  ToolSearchTool: {
    en: 'Instructions for discovering deferred tools before using them.',
    zh: '在使用延迟加载工具前进行发现时的说明。',
  },
  WebFetchTool: {
    en: 'Instructions for fetching and optionally summarizing a webpage.',
    zh: '抓取网页并按需总结内容时的说明。',
  },
  WebSearchTool: {
    en: 'Instructions for web search usage.',
    zh: 'Web 搜索工具的使用说明。',
  },
}

const SERVICE_USE_MAP = {
  'services/compact/prompt.ts': {
    en: 'Conversation compaction and summary-generation prompts.',
    zh: '对话压缩与摘要生成 prompt。',
  },
  'services/extractMemories/prompts.ts': {
    en: 'Background memory-extraction subagent prompts.',
    zh: '后台记忆抽取子代理 prompt。',
  },
  'services/SessionMemory/prompts.ts': {
    en: 'Session memory templates and update prompts.',
    zh: '会话记忆模板与更新 prompt。',
  },
  'services/MagicDocs/prompts.ts': {
    en: 'Prompts used to generate or update MagicDocs content.',
    zh: '生成或更新 MagicDocs 内容时使用的 prompt。',
  },
}

const SPECIAL_USE_MAP = {
  'constants/prompts.ts': {
    en: 'Core Claude Code system prompt sections and default delegated-agent prompt.',
    zh: 'Claude Code 核心 system prompt 分段，以及默认委派代理 prompt。',
  },
  'constants/systemPromptSections.ts': {
    en: 'Helpers for composing and caching system prompt sections.',
    zh: '组合并缓存 system prompt 分段的辅助逻辑。',
  },
  'utils/systemPrompt.ts': {
    en: 'Final system prompt composition and override logic.',
    zh: '最终 system prompt 组装与覆盖逻辑。',
  },
  'utils/claudeInChrome/prompt.ts': {
    en: 'Prompt addendum for Chrome browser automation skills and tools.',
    zh: 'Chrome 浏览器自动化技能与工具的附加 prompt。',
  },
  'buddy/prompt.ts': {
    en: 'Companion or buddy introduction prompt text.',
    zh: '陪伴型 buddy/companion 的介绍 prompt 文本。',
  },
  'memdir/teamMemPrompts.ts': {
    en: 'Team memory related prompt text and routing instructions.',
    zh: '团队记忆相关 prompt 与路由说明。',
  },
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
    const base = TOOL_USE_MAP[tool] || {
      en: `Prompt text associated with ${tool}.`,
      zh: `与 ${tool} 相关的 prompt 文本。`,
    }
    if (/DESCRIPTION/i.test(contextName)) {
      return {
        en: `${base.en} This specific entry looks like tool description text surfaced to the model.`,
        zh: `${base.zh} 这一条更像是暴露给模型的工具描述文本。`,
      }
    }
    if (/PROMPT|getPrompt|generatePrompt|build/i.test(contextName)) {
      return {
        en: `${base.en} This specific entry looks like actionable usage instructions.`,
        zh: `${base.zh} 这一条更像是可执行的使用说明。`,
      }
    }
    return base
  }

  return {
    en: 'Prompt-related text extracted from a prompt-focused source file.',
    zh: '从 prompt 相关源码文件中提取出的文本。',
  }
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

function renderCatalog(entries, language) {
  const title =
    language === 'zh'
      ? '# Claude Code Prompt Catalog（中文索引）'
      : '# Claude Code Prompt Catalog (English Index)'
  const intro =
    language === 'zh'
      ? [
          '这个索引列出从当前 `claude-code-sourcemap` 仓库源码中抽取出的 prompt 相关文本。',
          '说明使用中文，原始 prompt 文本保留英文，并单独写入 `raw/` 目录。',
          '',
          `总条目数：${entries.length}`,
          '',
        ]
      : [
          'This index lists prompt-related text extracted from the current `claude-code-sourcemap` source tree.',
          'Explanatory metadata is in English here, while raw prompt text remains English-only in `raw/`.',
          '',
          `Total entries: ${entries.length}`,
          '',
        ]

  const lines = [title, '', ...intro]

  for (const entry of entries) {
    lines.push(`## ${entry.id}`)
    lines.push('')
    lines.push(
      language === 'zh'
        ? `- 来源路径：\`${entry.sourcePath}\``
        : `- Source path: \`${entry.sourcePath}\``,
    )
    lines.push(
      language === 'zh'
        ? `- 符号/上下文：\`${entry.contextName}\``
        : `- Symbol/context: \`${entry.contextName}\``,
    )
    lines.push(
      language === 'zh'
        ? `- 行号：\`${entry.startLine}-${entry.endLine}\``
        : `- Lines: \`${entry.startLine}-${entry.endLine}\``,
    )
    lines.push(
      language === 'zh'
        ? `- 可能用途：${entry.possibleUseZh}`
        : `- Possible use: ${entry.possibleUseEn}`,
    )
    lines.push(
      language === 'zh'
        ? `- 原始文本：[\`${entry.rawRelativePath}\`](../${entry.rawRelativePath})`
        : `- Raw text: [\`${entry.rawRelativePath}\`](../${entry.rawRelativePath})`,
    )
    lines.push(
      language === 'zh'
        ? `- 预览：\`${entry.preview}\``
        : `- Preview: \`${entry.preview}\``,
    )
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
        possibleUseEn: use.en,
        possibleUseZh: use.zh,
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
  fs.writeFileSync(
    path.join(CATALOG_DIR, 'prompts.zh-CN.md'),
    renderCatalog(entries, 'zh') + '\n',
    'utf8',
  )
  fs.writeFileSync(
    path.join(CATALOG_DIR, 'prompts.en.md'),
    renderCatalog(entries, 'en') + '\n',
    'utf8',
  )

  console.log(
    JSON.stringify(
      {
        filesScanned: candidateFiles.length,
        entries: entries.length,
        output: {
          manifest: path.relative(REPO_ROOT, MANIFEST_PATH),
          zhCatalog: 'catalog/prompts.zh-CN.md',
          enCatalog: 'catalog/prompts.en.md',
          rawDir: 'raw/',
        },
      },
      null,
      2,
    ),
  )
}

main()
