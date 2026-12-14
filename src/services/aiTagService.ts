import { App, Notice, requestUrl } from 'obsidian';
import type { MemosSettings } from '../setting';
import memoService from './memoService';
import { tf } from '../translations/helper';
import {
  aggregateTagScores,
  cosineSimilarity,
  extractTagsFromText,
  hashText,
  prepareMemoText,
} from '../helpers/aiTags';
import type { AiTagSuggestion } from '../helpers/aiTags';
import { decodeVector, encodeVector } from '../helpers/vectorCodec';
import { ensureParentFolder, getPluginDataDir } from '../helpers/pluginStorage';
import { loadCopilotEntries } from './aiCopilotIndex';

/**
 * AI 标签建议服务：本地 OpenAI 兼容 embedding 接口 + memo 向量索引。
 *
 * - 只用用户自己的标签：新草稿找相似旧 memo，把旧 memo 的 #标签 加权借过来。
 * - 索引缓存在插件目录（base64 Float32），按正文指纹增量更新；不进 data.json。
 * - 所有请求只发往用户设置的服务地址（默认本机 Ollama），无遥测。
 */

const CACHE_VERSION = 1;
const EMBED_BATCH_SIZE = 8;
const TOP_K = 30;
/** 低于该相似度的邻居视为不相关（不同模型基线不同，取一个保守下限） */
const MIN_SIMILARITY = 0.15;
/** 邻居还要在"最佳匹配置信带"内：sim ≥ bestSim × 0.8，避免大量低相似度邻居稀释/带偏标签 */
const RELATIVE_SIMILARITY = 0.8;
/** 最佳邻居都低于此值时不给建议——宁可不猜，不同模型基线不同，这档对常见模型偏保守 */
const MIN_BEST_SIMILARITY = 0.45;
/** 带标签的已索引 memo 少于此数 → 冷启动提示（建议质量太差） */
const MIN_TAGGED_MEMOS = 5;
const SUGGEST_LIMIT = 5;
const DRAFT_VECTOR_CACHE_LIMIT = 24;
const REQUEST_TIMEOUT_MS = 90_000;
const CACHE_WRITE_INTERVAL_MS = 5_000;

interface CacheEntry {
  h: string;
  v: number[];
}

interface IndexCache {
  version: number;
  baseUrl: string;
  model: string;
  dims: number;
  entries: Record<string, CacheEntry>;
}

interface SerializedEntry {
  h: string;
  v: string;
}

export interface AiSuggestionResult {
  suggestions: AiTagSuggestion[];
  /** 已建索引的 memo 数（缓存条目数） */
  indexed: number;
  /** 当前库里有可嵌入正文的 memo 总数 */
  total: number;
  /** 是否还有 memo 在后台建索引 */
  indexing: boolean;
  /** 带标签的样本太少（冷启动） */
  cold: boolean;
  error?: string;
}

export interface AiConnectionTestResult {
  ok: boolean;
  dims?: number;
  ms?: number;
  error?: string;
}

export interface AiIndexSummary {
  indexed: number;
  total: number;
  pending: number;
  dims: number;
}

export interface AiBuildState {
  building: boolean;
  /** 当前这轮构建已嵌入的条数 */
  done: number;
  /** 当前这轮构建开始时的待嵌入总数 */
  total: number;
  error: string;
  /** 每完成一批（有新向量落盘）自增，设置页据此刷新统计 */
  generation: number;
}

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

let cache: IndexCache | null = null;
let cacheKey = '';
let building = false;
/** 每次设置/重建变更自增，旧构建循环据此退出 */
let buildToken = 0;
let lastCacheWrite = 0;
/** 最近一次建索引失败的原因（成功后清空；供建议入口转成可见错误，避免 UI 永远"索引中"） */
let lastBuildError = '';
let buildState: AiBuildState = { building: false, done: 0, total: 0, error: '', generation: 0 };

export function getAiBuildState(): AiBuildState {
  return { ...buildState };
}

const draftVectorCache = new Map<string, number[]>();

export function isAiTagConfigured(settings: MemosSettings | null | undefined): boolean {
  return Boolean(settings?.AiBaseUrl?.trim() && settings?.AiEmbeddingModel?.trim());
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown; }).message;
    if (typeof message === 'string') {
      return message;
    }
  }
  return 'Unknown error';
}

function currentMemos(): Model.Memo[] {
  return memoService.getState().memos.filter(
    (memo) => !memo.isDeleted && prepareMemoText(memo.content).length > 0,
  );
}

function memoKey(memo: Model.Memo): string {
  return memo.hasId ? `${memo.path ?? ''}#${memo.hasId}` : memo.id;
}

function cacheIdentity(settings: MemosSettings): string {
  return `${settings.AiBaseUrl.trim().replace(/\/+$/, '')}|${settings.AiEmbeddingModel.trim()}`;
}

function emptyCache(settings: MemosSettings): IndexCache {
  return {
    version: CACHE_VERSION,
    baseUrl: settings.AiBaseUrl.trim(),
    model: settings.AiEmbeddingModel.trim(),
    dims: 0,
    entries: {},
  };
}

function cacheFilePath(app: App): string {
  return `${getPluginDataDir(app)}/ai-tag-index.json`;
}

async function readCache(app: App, settings: MemosSettings): Promise<IndexCache> {
  const identity = cacheIdentity(settings);
  if (cache && cacheKey === identity) {
    return cache;
  }
  cache = null;
  cacheKey = identity;
  try {
    const path = cacheFilePath(app);
    if (await app.vault.adapter.exists(path)) {
      const parsed: unknown = JSON.parse(await app.vault.adapter.read(path));
      const candidate = parsed as Partial<{
        version: number;
        baseUrl: string;
        model: string;
        dims: number;
        entries: Record<string, SerializedEntry>;
      }>;
      if (
        candidate.version === CACHE_VERSION &&
        candidate.baseUrl === settings.AiBaseUrl.trim() &&
        candidate.model === settings.AiEmbeddingModel.trim() &&
        candidate.entries &&
        typeof candidate.entries === 'object'
      ) {
        const entries: Record<string, CacheEntry> = {};
        for (const [key, raw] of Object.entries(candidate.entries)) {
          if (!raw || typeof raw.h !== 'string' || typeof raw.v !== 'string') {
            continue;
          }
          try {
            const vector = decodeVector(raw.v);
            if (vector.length > 0 && vector.every(Number.isFinite)) {
              entries[key] = { h: raw.h, v: vector };
            }
          } catch {
            // 单个坏条目丢弃即可，不影响其余索引
          }
        }
        cache = {
          version: CACHE_VERSION,
          baseUrl: settings.AiBaseUrl.trim(),
          model: settings.AiEmbeddingModel.trim(),
          dims: typeof candidate.dims === 'number' ? candidate.dims : 0,
          entries,
        };
      }
    }
  } catch (error) {
    console.error('[rememo] Failed to read AI tag index', error);
  }
  if (!cache) {
    cache = emptyCache(settings);
  }
  return cache;
}

async function writeCache(app: App): Promise<void> {
  if (!cache) {
    return;
  }
  const entries: Record<string, SerializedEntry> = {};
  for (const [key, entry] of Object.entries(cache.entries)) {
    entries[key] = { h: entry.h, v: encodeVector(entry.v) };
  }
  const payload = JSON.stringify({
    version: cache.version,
    baseUrl: cache.baseUrl,
    model: cache.model,
    dims: cache.dims,
    entries,
  });
  await ensureParentFolder(app, cacheFilePath(app));
  await app.vault.adapter.write(cacheFilePath(app), payload);
  lastCacheWrite = Date.now();
}

async function persistCache(app: App, force = false): Promise<void> {
  if (!force && Date.now() - lastCacheWrite < CACHE_WRITE_INTERVAL_MS) {
    return;
  }
  try {
    await writeCache(app);
  } catch (error) {
    console.error('[rememo] Failed to write AI tag index', error);
  }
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

function embeddingsUrl(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  return /\/embeddings$/i.test(base) ? base : `${base}/embeddings`;
}

async function requestEmbeddingBatch(
  settings: MemosSettings,
  inputs: string[],
): Promise<number[][]> {
  const response = await withTimeout(
    requestUrl({
      url: embeddingsUrl(settings.AiBaseUrl),
      method: 'POST',
      contentType: 'application/json',
      body: JSON.stringify({
        model: settings.AiEmbeddingModel.trim(),
        input: inputs,
      }),
      throw: false,
    }),
    REQUEST_TIMEOUT_MS,
  );

  if (response.status < 200 || response.status >= 300) {
    const detail = response.text.slice(0, 300).replace(/\s+/g, ' ').trim();
    throw new HttpError(response.status, `HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }

  let payload: unknown;
  try {
    payload = response.json as unknown;
  } catch {
    throw new Error('Embedding response is not valid JSON');
  }
  const data = (payload as { data?: unknown; })?.data;
  if (!Array.isArray(data)) {
    throw new Error('Embedding response has no "data" array');
  }

  const rows: Array<{ index: number; embedding: number[]; }> = [];
  data.forEach((item, fallbackIndex) => {
    const row = item as { index?: unknown; embedding?: unknown; };
    if (!Array.isArray(row.embedding) || row.embedding.length === 0) {
      return;
    }
    const vector = row.embedding.map((value) => Number(value));
    if (vector.some((value) => !Number.isFinite(value))) {
      return;
    }
    rows.push({
      index: typeof row.index === 'number' ? row.index : fallbackIndex,
      embedding: vector,
    });
  });
  if (rows.length !== inputs.length) {
    throw new Error(`Expected ${inputs.length} embeddings, got ${rows.length}`);
  }
  rows.sort((left, right) => left.index - right.index);
  return rows.map((row) => row.embedding);
}

/** 批量失败且是"服务端不接受数组"类错误时，退回逐条请求 */
async function embedTexts(settings: MemosSettings, inputs: string[]): Promise<number[][]> {
  try {
    return await requestEmbeddingBatch(settings, inputs);
  } catch (error) {
    if (
      inputs.length > 1 &&
      error instanceof HttpError &&
      (error.status === 400 || error.status === 422)
    ) {
      const vectors: number[][] = [];
      for (const input of inputs) {
        const [vector] = await requestEmbeddingBatch(settings, [input]);
        vectors.push(vector);
      }
      return vectors;
    }
    throw error;
  }
}

async function embedDraft(settings: MemosSettings, text: string): Promise<number[]> {
  const key = `${cacheIdentity(settings)}|${hashText(text)}`;
  const cached = draftVectorCache.get(key);
  if (cached) {
    return cached;
  }
  const [vector] = await embedTexts(settings, [text]);
  if (!vector || vector.length === 0) {
    throw new Error('Empty embedding for draft');
  }
  draftVectorCache.set(key, vector);
  if (draftVectorCache.size > DRAFT_VECTOR_CACHE_LIMIT) {
    const oldest = draftVectorCache.keys().next().value as string | undefined;
    if (oldest !== undefined) {
      draftVectorCache.delete(oldest);
    }
  }
  return vector;
}

interface PendingMemo {
  key: string;
  text: string;
  hash: string;
}

function pendingMemos(cached: IndexCache, memos: Model.Memo[]): PendingMemo[] {
  const pending: PendingMemo[] = [];
  for (const memo of memos) {
    const text = prepareMemoText(memo.content);
    if (!text) {
      continue;
    }
    const hash = hashText(text);
    const key = memoKey(memo);
    const entry = cached.entries[key];
    if (!entry || entry.h !== hash) {
      pending.push({ key, text, hash });
    }
  }
  return pending;
}

function pruneEntries(cached: IndexCache, memos: Model.Memo[]): boolean {
  if (memos.length === 0) {
    return false;
  }
  const keys = new Set(memos.map(memoKey));
  let changed = false;
  for (const key of Object.keys(cached.entries)) {
    if (!keys.has(key)) {
      delete cached.entries[key];
      changed = true;
    }
  }
  return changed;
}

function invalidateBuild(): void {
  buildToken++;
  building = false;
  buildState = { ...buildState, building: false };
}

/**
 * 建索引：mode='budget' 最多嵌入 budget 条（建议前的快速预热）；
 * mode='full' 直到全量完成。失败只记录，不抛出（下一次调用会重试）。
 */
async function runBuild(
  app: App,
  settings: MemosSettings,
  mode: 'budget' | 'full',
  budget = EMBED_BATCH_SIZE,
): Promise<void> {
  if (building) {
    return;
  }
  building = true;
  lastBuildError = '';
  let embedded = 0;
  buildState = { building: true, done: 0, total: 0, error: '', generation: buildState.generation };
  const token = ++buildToken;
  const identity = cacheIdentity(settings);
  try {
    const cached = await readCache(app, settings);
    if (token !== buildToken || identity !== cacheIdentity(settings)) {
      return;
    }
    const memos = currentMemos();
    let dirty = pruneEntries(cached, memos);
    const pending = pendingMemos(cached, memos);
    const limit = mode === 'full' ? pending.length : Math.min(budget, pending.length);
    buildState = { ...buildState, total: pending.length };

    for (let start = 0; start < limit; start += EMBED_BATCH_SIZE) {
      if (token !== buildToken || identity !== cacheIdentity(settings)) {
        break;
      }
      const batch = pending.slice(start, Math.min(start + EMBED_BATCH_SIZE, limit));
      const vectors = await embedTexts(settings, batch.map((item) => item.text));
      if (token !== buildToken) {
        break;
      }
      batch.forEach((item, index) => {
        const vector = vectors[index];
        if (!vector || vector.length === 0) {
          return;
        }
        cached.dims = vector.length;
        cached.entries[item.key] = { h: item.hash, v: vector };
      });
      embedded += batch.length;
      dirty = true;
      buildState = { ...buildState, done: Math.min(start + batch.length, pending.length) };
      await persistCache(app);
      // 让出一帧，长索引不卡界面
      await new Promise<void>((resolve) => window.setTimeout(resolve, 20));
    }

    const remaining = pendingMemos(cached, currentMemos()).length;
    if (dirty) {
      await persistCache(app, true);
    }
    // 首次建完/重建完成给一次提示；日常单条增量（≤2）不打扰
    if (token === buildToken && remaining === 0 && embedded > 0 && (mode === 'full' || buildState.total > 2)) {
      new Notice(
        tf('AI tag index ready: {n} memos indexed', { n: Object.keys(cached.entries).length }),
      );
    }
  } catch (error) {
    lastBuildError = toErrorMessage(error);
    console.error('[rememo] AI tag index build failed', error);
  } finally {
    if (token === buildToken) {
      building = false;
      buildState = {
        ...buildState,
        building: false,
        error: lastBuildError,
        generation: embedded > 0 ? buildState.generation + 1 : buildState.generation,
      };
    }
  }
}

export async function testAiConnection(settings: MemosSettings): Promise<AiConnectionTestResult> {
  if (!isAiTagConfigured(settings)) {
    return { ok: false, error: 'Service address and embedding model are required' };
  }
  const started = Date.now();
  try {
    const [vector] = await embedTexts(settings, ['ping']);
    return { ok: true, dims: vector?.length ?? 0, ms: Date.now() - started };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

/**
 * 输入停顿后的建议入口：
 * 1. 冷启动/有增量时先同步预热一小批（最多 8 条），让当前建议有基础样本
 * 2. 剩余增量转后台全量构建
 * 3. 草稿向量的最近邻聚合标签
 */
export async function suggestAiTags(
  app: App,
  settings: MemosSettings,
  draft: string,
  options?: { excludeMemoId?: string; limit?: number; },
): Promise<AiSuggestionResult> {
  const base: AiSuggestionResult = {
    suggestions: [],
    indexed: 0,
    total: 0,
    indexing: false,
    cold: false,
  };
  if (!isAiTagConfigured(settings)) {
    return { ...base, error: 'AI tag suggestions are not configured' };
  }
  const prepared = prepareMemoText(draft);
  if (!prepared) {
    return base;
  }

  try {
    const cached = await readCache(app, settings);
    let memos = currentMemos();
    if (pruneEntries(cached, memos)) {
      void persistCache(app);
    }
    let pending = pendingMemos(cached, memos);
    if (!building && pending.length > 0) {
      await runBuild(app, settings, 'budget', EMBED_BATCH_SIZE);
      memos = currentMemos();
      pending = pendingMemos(cached, memos);
    }
    const indexing = building || pending.length > 0;
    // 预热批次刚失败且仍有待索引：把原因交给 UI，别再显示"索引中"吊着
    const buildError = !building && pending.length > 0 ? lastBuildError : '';
    if (pending.length > 0) {
      void runBuild(app, settings, 'full');
    }

    const excludeId = options?.excludeMemoId;
    const excludePath = excludeId ? memoService.getMemoById(excludeId)?.path : undefined;
    const memoByKey = new Map(memos.map((memo) => [memoKey(memo), memo]));
    const excludedTags = extractTagsFromText(draft);
    const draftVector = await embedDraft(settings, prepared);

    const scored: Array<{ tags: string[]; sim: number; }> = [];
    let taggedMemoEntries = 0;
    for (const [key, entry] of Object.entries(cached.entries)) {
      const memo = memoByKey.get(key);
      if (!memo || entry.v.length !== draftVector.length) {
        continue;
      }
      const tags = [...extractTagsFromText(memo.content)];
      if (tags.length > 0) {
        taggedMemoEntries++;
      }
      if (excludeId && memo.id === excludeId) {
        continue;
      }
      const sim = cosineSimilarity(draftVector, entry.v);
      if (Number.isFinite(sim) && sim >= MIN_SIMILARITY) {
        scored.push({ tags, sim });
      }
    }

    // Copilot 笔记索引（可选）：按 path 去重，只保留相似度最高的片段
    let taggedNotePaths = new Set<string>();
    if (settings.AiUseCopilotIndex) {
      try {
        const notes = await loadCopilotEntries(app, settings);
        taggedNotePaths = new Set(notes.map((note) => note.path));
        const bestByPath = new Map<string, { tags: string[]; sim: number; }>();
        for (const note of notes) {
          // 正在编辑的 memo 所在日记本身也是 Copilot 笔记，避免自己给自己借标签
          if (excludePath && note.path === excludePath) {
            continue;
          }
          if (note.vec.length !== draftVector.length) {
            continue;
          }
          const sim = cosineSimilarity(draftVector, note.vec);
          if (!Number.isFinite(sim) || sim < MIN_SIMILARITY) {
            continue;
          }
          const previous = bestByPath.get(note.path);
          if (!previous || sim > previous.sim) {
            bestByPath.set(note.path, { tags: note.tags, sim });
          }
        }
        scored.push(...bestByPath.values());
      } catch (error) {
        console.error('[rememo] Failed to use Copilot notes index', error);
      }
    }

    scored.sort((left, right) => right.sim - left.sim);
    const bestSim = scored[0]?.sim ?? 0;
    const cutoff = Math.max(MIN_SIMILARITY, bestSim * RELATIVE_SIMILARITY);
    const neighbors =
      bestSim >= MIN_BEST_SIMILARITY
        ? scored.filter((neighbor) => neighbor.sim >= cutoff).slice(0, TOP_K)
        : [];
    const suggestions =
      neighbors.length === 0
        ? []
        : aggregateTagScores(neighbors, excludedTags, options?.limit ?? SUGGEST_LIMIT);

    return {
      suggestions,
      indexed: Object.keys(cached.entries).length,
      total: memos.length,
      indexing,
      cold: taggedMemoEntries + taggedNotePaths.size < MIN_TAGGED_MEMOS,
      error: buildError || undefined,
    };
  } catch (error) {
    return { ...base, error: toErrorMessage(error) };
  }
}

/** 设置页：清空当前模型的索引并启动全量重建 */
export async function rebuildAiIndex(
  app: App,
  settings: MemosSettings,
): Promise<{ total: number; error?: string; }> {
  if (!isAiTagConfigured(settings)) {
    return { total: 0, error: 'Service address and embedding model are required' };
  }
  try {
    if (memoService.getState().memos.length === 0) {
      await memoService.fetchAllMemos({ silent: true });
    }
    invalidateBuild();
    const fresh = emptyCache(settings);
    cache = fresh;
    cacheKey = cacheIdentity(settings);
    draftVectorCache.clear();
    await writeCache(app);
    const total = pendingMemos(fresh, currentMemos()).length;
    void runBuild(app, settings, 'full');
    return { total };
  } catch (error) {
    return { total: 0, error: toErrorMessage(error) };
  }
}

/** 设置页：索引概况（读缓存文件，不触网） */
export async function getAiIndexSummary(
  app: App,
  settings: MemosSettings,
): Promise<AiIndexSummary> {
  if (!isAiTagConfigured(settings)) {
    return { indexed: 0, total: 0, pending: 0, dims: 0 };
  }
  const cached = await readCache(app, settings);
  const memos = currentMemos();
  // 统计前先清掉已不存在 memo 的条目，避免出现「已索引 6 / 共 5」这种读数
  if (pruneEntries(cached, memos)) {
    void persistCache(app);
  }
  return {
    indexed: Object.keys(cached.entries).length,
    total: memos.length,
    pending: pendingMemos(cached, memos).length,
    dims: cached.dims,
  };
}
