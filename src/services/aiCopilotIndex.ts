import type { App } from 'obsidian';
import type { MemosSettings } from '../setting';
import { decodeVector, encodeVector } from '../helpers/vectorCodec';
import { ensureParentFolder, getPluginDataDir } from '../helpers/pluginStorage';

/**
 * Copilot 笔记索引（可选数据源）。
 *
 * Copilot 插件把语义索引以 JSON 分块存在 `.obsidian/copilot-index-chunk-*-N.json`：
 * Orama 序列化库，docs 里直接带 path / tags / embedding / embeddingModel。
 * 这里只抽取「带标签且有向量」的文档片段，转存成 Rememo 自己的轻量缓存；
 * 只有当 Copilot 的 embedding 模型与 Rememo 当前模型一致时才参与建议。
 *
 * 注意：这是 Copilot 的内部存储格式，属实验性接入；格式变化时同步会失败并给出提示。
 */

const CACHE_VERSION = 1;
const CACHE_FILE = 'copilot-note-index.json';
const METADATA_RE = /^(copilot-index-chunk-.+)-metadata\.json$/;
const STALE_TOLERANCE_MS = 1500;

export interface CopilotNoteEntry {
  path: string;
  tags: string[];
  vec: number[];
  mtime: number;
}

export interface CopilotIndexInfo {
  available: boolean;
  synced: boolean;
  model: string;
  dims: number;
  /** 带标签的唯一笔记数 */
  notes: number;
  /** 带标签的片段数 */
  chunks: number;
  /** Copilot 索引构建时间（metadata.lastModified） */
  builtAt: number;
  importedAt: number;
  sourceName: string;
  modelMismatch: boolean;
  error?: string;
}

export interface CopilotSyncResult {
  info: CopilotIndexInfo;
  error?: string;
  staleSkipped: number;
  missingSkipped: number;
}

interface SerializedEntry {
  p: string;
  t: string[];
  m: number;
  v: string;
}

interface CacheFile {
  version: number;
  signature: string;
  sourceName: string;
  sourceLastModified: number;
  model: string;
  dims: number;
  importedAt: number;
  entries: SerializedEntry[];
}

interface SourceInfo {
  metadataName: string;
  signature: string;
  lastModified: number;
  chunkPaths: string[];
}

interface CopilotDocLike {
  path?: unknown;
  tags?: unknown;
  embedding?: unknown;
  embeddingModel?: unknown;
  mtime?: unknown;
}

let cachedEntries: CopilotNoteEntry[] | null = null;
let cachedModel = '';
let syncing: Promise<CopilotSyncResult> | null = null;

function emptyInfo(error?: string): CopilotIndexInfo {
  return {
    available: false,
    synced: false,
    model: '',
    dims: 0,
    notes: 0,
    chunks: 0,
    builtAt: 0,
    importedAt: 0,
    sourceName: '',
    modelMismatch: false,
    error,
  };
}

function normalizeModelName(model: string): string {
  // Copilot 有的配置带 provider 后缀，如 "qwen3-embedding:0.6b|ollama"
  return model.trim().split('|')[0].trim().toLowerCase();
}

function modelMatches(settings: MemosSettings, indexModel: string): boolean {
  const source = normalizeModelName(indexModel);
  return !source || source === normalizeModelName(settings.AiEmbeddingModel);
}

function normalizeTags(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\s,]+/) : [];
  const out = new Set<string>();
  for (const item of list) {
    if (typeof item !== 'string' && typeof item !== 'number') {
      continue;
    }
    const tag = String(item).trim().replace(/^#+/, '').trim();
    if (!tag || tag.startsWith('/') || tag.endsWith('/')) {
      continue;
    }
    out.add(tag);
  }
  return [...out];
}

function infoFromCache(file: CacheFile): CopilotIndexInfo {
  return {
    available: true,
    synced: true,
    model: file.model,
    dims: file.dims,
    notes: new Set(file.entries.map((entry) => entry.p)).size,
    chunks: file.entries.length,
    builtAt: file.sourceLastModified,
    importedAt: file.importedAt,
    sourceName: file.sourceName,
    modelMismatch: false,
  };
}

function cacheFilePath(app: App): string {
  return `${getPluginDataDir(app)}/${CACHE_FILE}`;
}

async function findSource(app: App): Promise<SourceInfo | null> {
  const adapter = app.vault.adapter;
  let listing: { files: string[]; folders: string[]; };
  try {
    listing = await adapter.list(app.vault.configDir);
  } catch {
    return null;
  }
  // Copilot 在 enableIndexSync 时把索引直接放在 configDir(.obsidian) 根下；
  // 只取文件名、再用 configDir 重组，避免 list() 返回相对/绝对路径的差异。
  const names = listing.files.map((filePath) => filePath.split('/').pop() ?? '');
  const metadataNames = names.filter((name) => METADATA_RE.test(name));
  if (metadataNames.length === 0) {
    // 兼容默认配置（numPartitions=1）：Copilot 只写单个 copilot-index-<vault>.json
    const legacyNames = names.filter(
      (name) =>
        /^copilot-index-.+\.json$/i.test(name) &&
        !name.includes('-chunk-') &&
        !name.endsWith('-metadata.json'),
    );
    let legacyName = '';
    let legacyMtime = -1;
    let legacySize = 0;
    for (const name of legacyNames) {
      const filePath = `${app.vault.configDir}/${name}`;
      try {
        const stat = await adapter.stat(filePath);
        if (stat && stat.mtime > legacyMtime) {
          legacyMtime = stat.mtime;
          legacySize = stat.size;
          legacyName = name;
        }
      } catch {
        // 跳过读不到的旧式索引
      }
    }
    if (!legacyName) {
      return null;
    }
    return {
      metadataName: legacyName,
      signature: `legacy|${legacyName}|${legacySize}|${legacyMtime}`,
      lastModified: legacyMtime,
      chunkPaths: [`${app.vault.configDir}/${legacyName}`],
    };
  }

  let bestName = '';
  let bestMtime = -1;
  for (const name of metadataNames) {
    const metadataPath = `${app.vault.configDir}/${name}`;
    try {
      const stat = await adapter.stat(metadataPath);
      if (stat && stat.mtime > bestMtime) {
        bestMtime = stat.mtime;
        bestName = name;
      }
    } catch {
      // 单个元数据文件读不到就跳过
    }
  }
  if (!bestName) {
    return null;
  }

  const match = bestName.match(METADATA_RE);
  if (!match) {
    return null;
  }
  const prefix = match[1];

  let metadata: unknown;
  try {
    metadata = JSON.parse(await adapter.read(`${app.vault.configDir}/${bestName}`));
  } catch {
    return null;
  }
  const meta = metadata as { numPartitions?: unknown; lastModified?: unknown; };
  const rawPartitions = typeof meta.numPartitions === 'number' ? meta.numPartitions : 1;
  // 损坏的 numPartitions（Infinity/1e9）不能让同步去 stat 海量文件
  const numPartitions = Number.isFinite(rawPartitions)
    ? Math.min(Math.max(1, Math.floor(rawPartitions)), 64)
    : 1;
  const lastModified = typeof meta.lastModified === 'number' ? meta.lastModified : bestMtime;

  const chunkPaths: string[] = [];
  const signatureParts: string[] = [bestName, String(lastModified)];
  for (let index = 0; index < numPartitions; index++) {
    const chunkPath = `${app.vault.configDir}/${prefix}-${index}.json`;
    try {
      const stat = await adapter.stat(chunkPath);
      if (stat) {
        chunkPaths.push(chunkPath);
        signatureParts.push(`${index}:${stat.size}:${stat.mtime}`);
      }
    } catch {
      // 缺块就少用一块
    }
  }
  if (chunkPaths.length === 0) {
    return null;
  }
  return {
    metadataName: bestName,
    signature: signatureParts.join('|'),
    lastModified,
    chunkPaths,
  };
}

async function readCache(app: App): Promise<CacheFile | null> {
  try {
    const filePath = cacheFilePath(app);
    const adapter = app.vault.adapter;
    if (!(await adapter.exists(filePath))) {
      return null;
    }
    const parsed: unknown = JSON.parse(await adapter.read(filePath));
    const candidate = parsed as Partial<CacheFile>;
    if (candidate.version !== CACHE_VERSION || !Array.isArray(candidate.entries)) {
      return null;
    }
    const entries: SerializedEntry[] = [];
    for (const raw of candidate.entries) {
      const entry = raw as Partial<SerializedEntry>;
      if (
        entry &&
        typeof entry.p === 'string' &&
        Array.isArray(entry.t) &&
        typeof entry.v === 'string'
      ) {
        entries.push({
          p: entry.p,
          t: entry.t.map(String),
          m: typeof entry.m === 'number' ? entry.m : 0,
          v: entry.v,
        });
      }
    }
    return {
      version: CACHE_VERSION,
      signature: typeof candidate.signature === 'string' ? candidate.signature : '',
      sourceName: typeof candidate.sourceName === 'string' ? candidate.sourceName : '',
      sourceLastModified:
        typeof candidate.sourceLastModified === 'number' ? candidate.sourceLastModified : 0,
      model: typeof candidate.model === 'string' ? candidate.model : '',
      dims: typeof candidate.dims === 'number' ? candidate.dims : 0,
      importedAt: typeof candidate.importedAt === 'number' ? candidate.importedAt : 0,
      entries,
    };
  } catch {
    return null;
  }
}

async function writeCache(app: App, file: CacheFile): Promise<void> {
  const filePath = cacheFilePath(app);
  await ensureParentFolder(app, filePath);
  await app.vault.adapter.write(filePath, JSON.stringify(file));
}

function getVaultFileInfo(
  app: App,
  vaultPath: string,
  cache: Map<string, { found: boolean; mtime: number; }>,
): { found: boolean; mtime: number; } {
  const hit = cache.get(vaultPath);
  if (hit) {
    return hit;
  }
  let result = { found: false, mtime: 0 };
  const file = app.vault.getAbstractFileByPath(vaultPath);
  if (file && 'stat' in file) {
    const stat = (file as { stat: { mtime: number; }; }).stat;
    result = { found: true, mtime: stat.mtime };
  }
  cache.set(vaultPath, result);
  return result;
}

async function yieldToUi(): Promise<void> {
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
}

function parseCacheEntries(file: CacheFile): CopilotNoteEntry[] {
  const entries: CopilotNoteEntry[] = [];
  for (const entry of file.entries) {
    try {
      const vec = decodeVector(entry.v);
      if (vec.length === 0 || vec.some((value) => !Number.isFinite(value))) {
        continue;
      }
      entries.push({
        path: entry.p,
        tags: normalizeTags(entry.t),
        vec,
        mtime: entry.m,
      });
    } catch {
      // 单个坏向量丢弃
    }
  }
  return entries;
}

export async function syncCopilotIndex(
  app: App,
  settings: MemosSettings,
  options?: { force?: boolean; },
): Promise<CopilotSyncResult> {
  if (syncing !== null) {
    return syncing;
  }
  const task = (async (): Promise<CopilotSyncResult> => {
    try {
      const source = await findSource(app);
      if (!source) {
        const info = emptyInfo('Copilot index not found');
        return { info, error: info.error, staleSkipped: 0, missingSkipped: 0 };
      }

      if (!options?.force) {
        const cached = await readCache(app);
        if (cached && cached.signature === source.signature) {
          const info = infoFromCache(cached);
          if (!modelMatches(settings, cached.model)) {
            info.modelMismatch = true;
            info.error = `model mismatch: ${cached.model} vs ${settings.AiEmbeddingModel.trim()}`;
            cachedEntries = null;
          } else {
            cachedEntries = null; // 首次使用时按需从缓存解码
          }
          cachedModel = cached.model;
          return { info, error: info.error, staleSkipped: 0, missingSkipped: 0 };
        }
      }

      const adapter = app.vault.adapter;
      const collected: CopilotNoteEntry[] = [];
      const fileInfoCache = new Map<string, { found: boolean; mtime: number; }>();
      let model = '';
      let dims = 0;
      let staleSkipped = 0;
      let missingSkipped = 0;

      for (const chunkPath of source.chunkPaths) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(await adapter.read(chunkPath));
        } catch (error) {
          console.error('[rememo] Failed to read Copilot index chunk', chunkPath, error);
          continue;
        }
        const docs = (parsed as { docs?: { docs?: Record<string, unknown>; }; }).docs?.docs;
        if (!docs || typeof docs !== 'object') {
          continue;
        }
        for (const raw of Object.values(docs)) {
          const doc = raw as CopilotDocLike;
          if (
            typeof doc.path !== 'string' ||
            !Array.isArray(doc.embedding) ||
            !Array.isArray(doc.tags)
          ) {
            continue;
          }
          const tags = normalizeTags(doc.tags);
          if (tags.length === 0) {
            continue;
          }
          if (typeof doc.embeddingModel === 'string' && doc.embeddingModel.trim() && !model) {
            model = doc.embeddingModel.trim();
          }
          const vec = (doc.embedding as unknown[]).map((value) => Number(value));
          if (vec.length < 8 || vec.some((value) => !Number.isFinite(value))) {
            continue;
          }
          if (dims === 0) {
            dims = vec.length;
          } else if (vec.length !== dims) {
            continue;
          }
          const fileInfo = getVaultFileInfo(app, doc.path, fileInfoCache);
          if (!fileInfo.found) {
            missingSkipped++;
            continue;
          }
          // 兼容秒/毫秒两种时间戳
          const rawMtime = typeof doc.mtime === 'number' ? doc.mtime : 0;
          const indexedMtime = rawMtime > 0 && rawMtime < 1e12 ? rawMtime * 1000 : rawMtime;
          if (indexedMtime > 0 && fileInfo.mtime > indexedMtime + STALE_TOLERANCE_MS) {
            staleSkipped++;
            continue;
          }
          collected.push({ path: doc.path, tags, vec, mtime: indexedMtime });
        }
        await yieldToUi();
      }

      const importedAt = Date.now();
      const cacheFile: CacheFile = {
        version: CACHE_VERSION,
        signature: source.signature,
        sourceName: source.metadataName,
        sourceLastModified: source.lastModified,
        model,
        dims,
        importedAt,
        entries: collected.map((entry) => ({
          p: entry.path,
          t: entry.tags,
          m: entry.mtime,
          v: encodeVector(entry.vec),
        })),
      };
      await writeCache(app, cacheFile);

      cachedModel = model;
      cachedEntries = modelMatches(settings, model) ? collected : null;
      const info = infoFromCache(cacheFile);
      if (!modelMatches(settings, model)) {
        info.modelMismatch = true;
        info.error = `model mismatch: ${model || 'unknown'} vs ${settings.AiEmbeddingModel.trim()}`;
      }
      return { info, error: info.error, staleSkipped, missingSkipped };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const info = emptyInfo(message);
      return { info, error: message, staleSkipped: 0, missingSkipped: 0 };
    }
  })();
  syncing = task;
  try {
    return await task;
  } finally {
    syncing = null;
  }
}

/** 供建议引擎使用：返回当前可用的 Copilot 笔记片段（模型不匹配/未同步时为空） */
export async function loadCopilotEntries(
  app: App,
  settings: MemosSettings,
): Promise<CopilotNoteEntry[]> {
  if (!settings.AiUseCopilotIndex) {
    return [];
  }
  if (cachedEntries && modelMatches(settings, cachedModel)) {
    return cachedEntries;
  }
  const file = await readCache(app);
  if (!file) {
    return [];
  }
  cachedModel = file.model;
  if (!modelMatches(settings, file.model)) {
    cachedEntries = null;
    return [];
  }
  cachedEntries = parseCacheEntries(file);
  return cachedEntries;
}

export async function getCopilotIndexInfo(
  app: App,
  settings: MemosSettings,
): Promise<CopilotIndexInfo> {
  const file = await readCache(app);
  if (!file) {
    const source = await findSource(app);
    if (source) {
      return { ...emptyInfo(), available: true };
    }
    return emptyInfo();
  }
  const info = infoFromCache(file);
  if (!modelMatches(settings, file.model)) {
    info.modelMismatch = true;
    info.error = `model mismatch: ${file.model} vs ${settings.AiEmbeddingModel.trim()}`;
  }
  return info;
}
