import type { App, RequestUrlResponse } from 'obsidian';
import { requestUrl } from 'obsidian';
import type { MemosSettings } from '../setting';
import memoService from './memoService';
import { extractTagsFromText } from '../helpers/aiTags';
import type { AiTagSuggestion } from '../helpers/aiTags';
import { loadCopilotEntries } from './aiCopilotIndex';

/**
 * Chat 自由规则建议（手动触发）。
 *
 * embedding 只懂语义、不懂规则，所以复杂规则交给本地 chat 模型：
 * 草稿 + 库内已有标签词表 + 用户写的自然语言规则 → 只返回允许词表里的标签。
 *
 * Ollama 的 thinking 模型在 OpenAI 兼容口上无法关闭思考（会耗尽 max_tokens 只剩空 content），
 * 因此优先走 Ollama 原生 /api/chat 并传 think:false；非 Ollama 服务回退 OpenAI /chat/completions。
 */

const REQUEST_TIMEOUT_MS = 120_000;
const MAX_TAG_VOCAB = 200;
const TEMPERATURE = 0.2;
const MAX_OUTPUT_TOKENS = 300;
const MAX_NEW_TAGS = 5;
/** 与库内标签语法一致：Unicode 字母/数字/emoji + / _ - */
const TAG_NAME_RE = /^[\p{Letter}\p{Emoji_Presentation}\p{Number}/_-]+$/u;

export interface ChatTagResult {
  /** 库内已有标签（正常插入） */
  suggestions: AiTagSuggestion[];
  /** 库里还没有的候选新标签（单独一组展示，点击才插入） */
  newTags: string[];
  error?: string;
}

interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error';
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`Request timed out after ${Math.round(ms / 1000)}s`));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(toErrorMessage(error)));
      },
    );
  });
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

/** 从 OpenAI 兼容 base（.../v1）推导 Ollama 原生 /api/chat；不带 /v1 的地址不尝试 */
function nativeChatUrl(baseUrl: string): string | null {
  const base = normalizeBase(baseUrl);
  const index = base.toLowerCase().indexOf('/v1');
  if (index === -1) {
    return null;
  }
  return `${base.slice(0, index)}/api/chat`;
}

function completionsUrl(baseUrl: string): string {
  const base = normalizeBase(baseUrl);
  return /\/chat\/completions$/i.test(base) ? base : `${base}/chat/completions`;
}

function normalizeTagName(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return '';
  }
  return String(value).trim().replace(/^#+/, '').trim();
}

/**
 * 宽松收集模型输出里的标签候选：接受 {"existing":[],"new":[]}、扁平数组，
 * 或模型自作主张多出来的 tags 字段；归类由调用方按词表判定（不信任模型的键名）。
 */
function collectTagCandidates(text: string): string[] {
  if (!text) {
    return [];
  }
  const cleaned = text.replace(/```(?:json)?/gi, ' ').trim();
  const parseSlice = (slice: string): unknown => {
    try {
      return JSON.parse(slice);
    } catch {
      return undefined;
    }
  };

  let parsed: unknown;
  const objectStart = cleaned.indexOf('{');
  const objectEnd = cleaned.lastIndexOf('}');
  if (objectStart !== -1 && objectEnd > objectStart) {
    parsed = parseSlice(cleaned.slice(objectStart, objectEnd + 1));
  }
  if (parsed === undefined) {
    const arrayStart = cleaned.indexOf('[');
    const arrayEnd = cleaned.lastIndexOf(']');
    if (arrayStart !== -1 && arrayEnd > arrayStart) {
      parsed = parseSlice(cleaned.slice(arrayStart, arrayEnd + 1));
    }
  }
  if (parsed === undefined) {
    return [];
  }

  const out: string[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) {
        visit(item);
      }
      return;
    }
    if (typeof value === 'string' || typeof value === 'number') {
      const tag = normalizeTagName(value);
      if (tag) {
        out.push(tag);
      }
    }
  };
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    for (const value of Object.values(parsed as Record<string, unknown>)) {
      visit(value);
    }
  } else {
    visit(parsed);
  }
  return [...new Set(out)];
}

function isValidNewTag(tag: string): boolean {
  return (
    tag.length > 0 &&
    tag.length <= 40 &&
    !tag.startsWith('/') &&
    !tag.endsWith('/') &&
    TAG_NAME_RE.test(tag)
  );
}

/** 原生 Ollama：think:false 才能让 thinking 模型直接给出结果。非 Ollama 服务返回 null 让调用方回退。 */
async function requestNativeOllama(
  baseUrl: string,
  model: string,
  messages: ChatMessage[],
): Promise<string | null> {
  const url = nativeChatUrl(baseUrl);
  if (!url) {
    return null;
  }
  let response: RequestUrlResponse;
  try {
    response = await withTimeout(
      requestUrl({
        url,
        method: 'POST',
        contentType: 'application/json',
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          think: false,
          options: { temperature: TEMPERATURE, num_predict: MAX_OUTPUT_TOKENS },
        }),
        throw: false,
      }),
      REQUEST_TIMEOUT_MS,
    );
  } catch {
    return null;
  }
  if (response.status < 200 || response.status >= 300) {
    return null;
  }
  let payload: unknown;
  try {
    payload = response.json as unknown;
  } catch {
    return null; // 2xx 但不是 JSON → 交给 OpenAI 兼容口兜底
  }
  const content = (payload as { message?: { content?: unknown; }; })?.message?.content;
  // 空内容也视为失败（thinking 模型没关掉时会走到这里）
  return typeof content === 'string' && content.trim() ? content : null;
}

async function requestOpenAiCompatChat(
  baseUrl: string,
  model: string,
  messages: ChatMessage[],
): Promise<string> {
  const response = await withTimeout(
    requestUrl({
      url: completionsUrl(baseUrl),
      method: 'POST',
      contentType: 'application/json',
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        temperature: TEMPERATURE,
        max_tokens: MAX_OUTPUT_TOKENS,
      }),
      throw: false,
    }),
    REQUEST_TIMEOUT_MS,
  );
  if (response.status < 200 || response.status >= 300) {
    const detail = response.text.slice(0, 300).replace(/\s+/g, ' ').trim();
    throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }
  const payload = response.json as unknown;
  const content = (payload as {
    choices?: Array<{ message?: { content?: unknown; }; }>;
  })?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('Chat response has no message content');
  }
  return content;
}

/** 收集现有标签词表：memo +（可选）Copilot 笔记；按出现频次取前 N 个 */
async function collectTagVocabulary(app: App, settings: MemosSettings): Promise<string[]> {
  const counts = new Map<string, number>();
  for (const memo of memoService.getState().memos) {
    if (memo.isDeleted) {
      continue;
    }
    for (const tag of extractTagsFromText(memo.content)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  if (settings.AiUseCopilotIndex) {
    try {
      for (const note of await loadCopilotEntries(app, settings)) {
        for (const tag of note.tags) {
          counts.set(tag, (counts.get(tag) ?? 0) + 1);
        }
      }
    } catch {
      // Copilot 索引不可用时只用 memo 词表
    }
  }
  return Array.from(counts.entries())
    .sort((left, right) => right[1] - left[1])
    .slice(0, MAX_TAG_VOCAB)
    .map(([tag]) => tag);
}

export async function suggestTagsWithRules(
  app: App,
  settings: MemosSettings,
  draft: string,
  options?: { limit?: number; },
): Promise<ChatTagResult> {
  const model = settings.AiChatModel?.trim() ?? '';
  if (!model) {
    return { suggestions: [], newTags: [], error: 'Chat model is not configured' };
  }
  if (!settings.AiBaseUrl?.trim()) {
    return { suggestions: [], newTags: [], error: 'AI service address is required' };
  }
  // memo 一般很短；防止粘贴长文把本地模型上下文撑爆
  const text = draft.trim().slice(0, 4000);
  if (!text) {
    return { suggestions: [], newTags: [] };
  }

  const excluded = extractTagsFromText(text);
  const vocabulary = await collectTagVocabulary(app, settings);
  if (vocabulary.length === 0) {
    return { suggestions: [], newTags: [], error: 'No existing tags are available' };
  }

  const rules = settings.AiTagRules?.trim() || '(no extra rules)';
  const baseSystemPrompt = settings.AiChatSystemPrompt?.trim() ?? '';
  // 标签范围由设置决定，作为输出规则追加（用户可改基础指令，但范围开关始终生效）
  const scopeRule = settings.AiTagAllowNewTags
    ? 'Tag scope: ALLOWED TAGS may be broader than the memo topic. When the memo is about a specific subject that no allowed tag names directly, propose one or more more-specific new tags in "new" (up to 5). Do not force a loosely related allowed tag. Return existing and new tags together when both apply.'
    : 'Tag scope: use ONLY tags from ALLOWED TAGS. Return an empty "new" array.';
  const systemPrompt = [baseSystemPrompt, scopeRule].filter((part) => part.length > 0).join('\n\n');
  const messages: ChatMessage[] = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({
    role: 'user',
    content: `MEMO:\n${text}\n\nALLOWED TAGS:\n${vocabulary.join(', ')}\n\nRULES:\n${rules}`,
  });

  try {
    const nativeContent = await requestNativeOllama(settings.AiBaseUrl, model, messages);
    const content =
      nativeContent ?? (await requestOpenAiCompatChat(settings.AiBaseUrl, model, messages));
    const candidates = collectTagCandidates(content);
    const allowed = new Set(vocabulary);
    const allowedLower = new Set(vocabulary.map((tag) => tag.toLowerCase()));
    const excludedLower = excluded; // 标签大小写敏感，草稿里的精确排除
    const seen = new Set<string>();
    const existing: AiTagSuggestion[] = [];
    const newTags: string[] = [];

    for (const tag of candidates) {
      // 归类以词表为准，不信任模型把标签放进哪个键
      if (!tag || excludedLower.has(tag) || seen.has(tag) || !isValidNewTag(tag)) {
        continue;
      }
      if (allowed.has(tag)) {
        seen.add(tag);
        existing.push({ tag, score: 1 });
        continue;
      }
      // 只是大小写不同的已有标签 → 不当作新标签
      if (allowedLower.has(tag.toLowerCase())) {
        continue;
      }
      seen.add(tag);
      newTags.push(tag);
    }

    return {
      suggestions: existing.slice(0, options?.limit ?? 5),
      newTags: settings.AiTagAllowNewTags ? newTags.slice(0, MAX_NEW_TAGS) : [],
    };
  } catch (error) {
    return { suggestions: [], newTags: [], error: toErrorMessage(error) };
  }
}
