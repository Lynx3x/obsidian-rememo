// 筛选（saved filters，原「检索式」）持久层：插件目录下的 filters.json。
// 历史：daily 目录 query.md（旧行格式）→ 插件目录 query.json（2026-12-12）→ filters.json。
// 旧行首次加载时自动迁移，旧 query.md 保留不删；query.json 会在首次加载时原样改名（先写后删）。
import { App, moment, normalizePath } from 'obsidian';
import { QUERY_FILE_NAME } from './consts';
import { getDailyNotePath } from './utils';
import { t } from '../translations/helper';

const PLUGIN_ID = 'rememo';
const FILTERS_JSON_NAME = 'filters.json';
/** 旧版 JSON 文件名：首次读取时迁移到 filters.json */
const LEGACY_QUERY_JSON_NAME = 'query.json';
/** 预置版本：升级时补齐新增的内置快速筛选（已有项与用户改动保留）。v2 = 增补未完成任务/最近 7 天 */
const PRESETS_VERSION = 2;

export type QueryShowIn = 'sidebar' | 'quick';

interface StoredQuery extends Model.Query {
  showIn?: QueryShowIn;
}

interface QueryFileState {
  version: number;
  queries: StoredQuery[];
}

const nowString = () => moment().format('YYYY/MM/DD HH:mm:ss');

/** 插件目录（vault 相对路径）：优先取 manifest.dir，取不到用 configDir 兜底 */
const getPluginDir = (app: App): string => {
  const plugins = (app as unknown as { plugins?: { plugins?: Record<string, { manifest?: { dir?: string } }> } })
    .plugins;
  const dir = plugins?.plugins?.[PLUGIN_ID]?.manifest?.dir;
  return dir ? normalizePath(dir) : normalizePath(`${app.vault.configDir}/plugins/obsidian-rememo`);
};

const getFiltersJsonPath = (app: App): string => normalizePath(`${getPluginDir(app)}/${FILTERS_JSON_NAME}`);
const getLegacyQueryJsonPath = (app: App): string => normalizePath(`${getPluginDir(app)}/${LEGACY_QUERY_JSON_NAME}`);

const sanitize = (raw: unknown): StoredQuery[] => {
  if (!Array.isArray(raw)) return [];
  return raw.filter((q): q is StoredQuery => {
    return (
      !!q &&
      typeof q === 'object' &&
      typeof (q as StoredQuery).id === 'string' &&
      typeof (q as StoredQuery).title === 'string' &&
      typeof (q as StoredQuery).querystring === 'string'
    );
  });
};

/** 读取 { version, queries }；兼容旧版纯数组格式（数组 = v1）。旧 query.json 读取成功后自动改名。 */
const readJsonState = async (app: App): Promise<QueryFileState | null> => {
  const adapter = app.vault.adapter;
  const path = getFiltersJsonPath(app);
  const legacyPath = getLegacyQueryJsonPath(app);
  let readPath = path;
  if (!(await adapter.exists(path))) {
    if (!(await adapter.exists(legacyPath))) return null;
    readPath = legacyPath;
  }
  try {
    const raw = await adapter.read(readPath);
    const parsed: unknown = JSON.parse(raw);
    let state: QueryFileState;
    if (Array.isArray(parsed)) {
      state = { version: 1, queries: sanitize(parsed) };
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as { version?: unknown; queries?: unknown };
      state = {
        version: typeof obj.version === 'number' ? obj.version : 1,
        queries: sanitize(obj.queries),
      };
    } else {
      state = { version: 0, queries: [] };
    }

    // 旧文件名迁移：解析成功后原样写到 filters.json，再删旧文件（先写后删，失败保留旧文件）
    if (readPath === legacyPath) {
      try {
        await adapter.write(path, raw);
        await adapter.remove(legacyPath);
      } catch (migrationError) {
        console.error('[rememo] failed to migrate query.json → filters.json', migrationError);
      }
    }
    return state;
  } catch (e) {
    console.error('[rememo] failed to read filters.json', e);
    return { version: 0, queries: [] };
  }
};

const readQueries = async (app: App): Promise<StoredQuery[]> => (await readJsonState(app))?.queries ?? [];

const writeQueries = async (app: App, queries: StoredQuery[]): Promise<void> => {
  const state: QueryFileState = { version: PRESETS_VERSION, queries };
  await app.vault.adapter.write(getFiltersJsonPath(app), JSON.stringify(state, null, 2));
};

/** 旧版 query.md 一行：<14位时间><行号> 标题 [查询条件JSON] [pinnedAt: <14位时间><行号>] */
const parseLegacyLine = (line: string): StoredQuery | null => {
  const m = /^(\d{14})(\d+)\s(.+)\s(\[[\s\S]*\])(?:\spinnedAt:\s(\d{14,}))?\s*$/.exec(line.trim());
  if (!m) return null;
  const [, dateStr, idTail, title, querystring, pinnedRaw] = m;
  const createdAt = moment(dateStr, 'YYYYMMDDHHmmss').format('YYYY/MM/DD HH:mm:ss');
  return {
    id: dateStr + idTail,
    title: title.trim(),
    querystring,
    pinnedAt: pinnedRaw ? moment(pinnedRaw.slice(0, 14), 'YYYYMMDDHHmmss').format('YYYY/MM/DD HH:mm:ss') : '',
    createdAt,
    updatedAt: createdAt,
    showIn: 'sidebar',
  };
};

/** 读取旧版 query.md（日记目录）；不存在/为空返回 [] */
const readLegacyQueries = async (app: App): Promise<StoredQuery[]> => {
  const folder = getDailyNotePath();
  if (!folder) return [];
  const path = normalizePath(`${folder}/${QUERY_FILE_NAME}.md`);
  const adapter = app.vault.adapter;
  if (!(await adapter.exists(path))) return [];
  try {
    const raw = await adapter.read(path);
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map(parseLegacyLine)
      .filter((q): q is StoredQuery => q !== null);
  } catch (e) {
    console.error('[rememo] failed to migrate legacy query.md', e);
    return [];
  }
};

const basePreset = (id: string, title: string, querystring: string): StoredQuery => ({
  id,
  title,
  querystring,
  pinnedAt: '',
  createdAt: nowString(),
  updatedAt: nowString(),
  showIn: 'quick',
});

const preset = (id: string, title: string, typeValue: MemoSpecType): StoredQuery =>
  basePreset(
    id,
    title,
    JSON.stringify([{ type: 'TYPE', value: { operator: 'IS', value: typeValue }, relation: 'AND' }]),
  );

const datePreset = (id: string, title: string, operator: string): StoredQuery =>
  basePreset(id, title, JSON.stringify([{ type: 'DATE', value: { operator, value: '' }, relation: 'AND' }]));

/** 默认快速筛选（本质是预置检索式，用户可编辑/删除/改显示位置） */
const buildPresets = (): StoredQuery[] => [
  preset('q-preset-references', t('Has references'), 'CONNECTED'),
  preset('q-preset-images', t('Has images'), 'IMAGED'),
  preset('q-preset-links', t('Has links'), 'LINKED'),
  preset('q-preset-wikilinks', t('Has wiki links'), 'WIKI_LINKED'),
  preset('q-preset-untagged', t('No tags'), 'NOT_TAGGED'),
  preset('q-preset-open-tasks', t('Open tasks'), 'TASK_TODO'),
  datePreset('q-preset-last-7', t('Last 7 days'), 'LAST_7'),
];

/**
 * 加载全部筛选：
 *  - filters.json 不存在：迁移旧 query.md 行（showIn='sidebar'）并追加默认预置
 *  - 旧版本文件（纯数组 / version < PRESETS_VERSION）：补齐新增预置，保留已有项与用户改动
 * 旧 md 文件保留（不删用户数据）。
 */
export const loadQueries = async (app: App): Promise<StoredQuery[]> => {
  const state = await readJsonState(app);
  if (state === null) {
    const migrated = await readLegacyQueries(app);
    const presets = buildPresets().filter((p) => !migrated.some((q) => q.id === p.id));
    const queries = [...presets, ...migrated];
    await writeQueries(app, queries);
    return queries;
  }

  if (state.version < PRESETS_VERSION) {
    const missing = buildPresets().filter((p) => !state.queries.some((q) => q.id === p.id));
    if (missing.length > 0) {
      const queries = [...missing, ...state.queries];
      await writeQueries(app, queries);
      return queries;
    }
    await writeQueries(app, state.queries);
  }
  return state.queries;
};

export const addQuery = async (
  app: App,
  title: string,
  querystring: string,
  showIn: QueryShowIn,
  random = false,
): Promise<StoredQuery> => {
  const queries = await readQueries(app);
  const now = nowString();
  const query: StoredQuery = {
    id: moment().format('YYYYMMDDHHmmss') + String(queries.length + 1),
    title,
    querystring,
    pinnedAt: '',
    createdAt: now,
    updatedAt: now,
    showIn,
    random,
  };
  await writeQueries(app, [...queries, query]);
  return query;
};

export const updateQuery = async (
  app: App,
  id: string,
  patch: Pick<StoredQuery, 'title' | 'querystring' | 'showIn' | 'random'>,
): Promise<StoredQuery> => {
  const queries = await readQueries(app);
  const index = queries.findIndex((q) => q.id === id);
  if (index < 0) throw new Error('Query not found');
  const updated: StoredQuery = { ...queries[index], ...patch, updatedAt: nowString() };
  queries[index] = updated;
  await writeQueries(app, queries);
  return updated;
};

export const setQueryPinned = async (app: App, id: string, pinned: boolean): Promise<string> => {
  const queries = await readQueries(app);
  const index = queries.findIndex((q) => q.id === id);
  if (index < 0) return '';
  const pinnedAt = pinned ? nowString() : '';
  queries[index] = { ...queries[index], pinnedAt };
  await writeQueries(app, queries);
  return pinnedAt;
};

export const deleteQuery = async (app: App, id: string): Promise<void> => {
  const queries = await readQueries(app);
  await writeQueries(
    app,
    queries.filter((q) => q.id !== id),
  );
};
