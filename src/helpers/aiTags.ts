import { TAG_REG } from './consts';

/**
 * AI 标签建议的纯函数层（无 Obsidian 依赖，便于复用/自测）。
 *
 * 思路：memo 短文本直接做 embedding，新草稿与旧 memo 算余弦相似度，
 * 把近邻 memo 上的 #标签 按相似度加权聚合，作为建议——只复用库内已有标签。
 */

export interface AiTagSuggestion {
  tag: string;
  score: number;
}

export interface TagNeighbor {
  tags: ReadonlyArray<string>;
  sim: number;
}

/** 独立实例：避免共享 TAG_REG 的 lastIndex 被其他调用方影响 */
const TAG_RE = new RegExp(TAG_REG.source, 'gu');

const IMAGE_RE = /!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g;
const MEMO_REF_RE = /\[@[^\]]*\]\([^)]*\)/g;
const MD_LINK_RE = /\[([^\]]*)\]\([^)]*\)/g;

/** 从正文提取 #标签（与 memoService 的提取口径一致：允许层级斜杠，过滤首尾斜杠） */
export function extractTagsFromText(content: string): Set<string> {
  const found = new Set<string>();
  // 补一个前导空格：文首标签也能命中 TAG_REG（其要求 # 前有空白）
  const text = ` ${content}`;
  TAG_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TAG_RE.exec(text)) !== null) {
    const tag = match[1]?.trim();
    if (tag && !tag.startsWith('/') && !tag.endsWith('/')) {
      found.add(tag);
    }
  }
  return found;
}

/**
 * 生成用于 embedding 的正文：
 * - 去掉图片/引用链接（无语义或纯路径噪音），普通链接保留文字
 * - 去掉已有标签（标签是"要迁移的答案"，不参与相似度，避免标签互相强化）
 * - 折叠空白；空串表示这条 memo 没有可嵌入的文字（例如只有标签/图片）
 */
export function prepareMemoText(content: string): string {
  let text = content.replace(IMAGE_RE, ' ').replace(MEMO_REF_RE, ' ').replace(MD_LINK_RE, '$1');
  // 前缀空格让文首标签也命中
  text = ` ${text}`.replace(TAG_RE, ' ').replace(/\s+/g, ' ').trim();
  // memo 一般很短；防止粘贴长文把请求撑大
  if (text.length > 4000) {
    text = text.slice(0, 4000);
  }
  return text;
}

/** 内容指纹（双 32 位混合 + 长度），用于索引增量失效判断 */
export function hashText(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(36)}-${h2.toString(36)}-${text.length.toString(36)}`;
}

/** 余弦相似度（不假设向量已归一化） */
export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const x = a[i];
    const y = b[i];
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / Math.sqrt(normA * normB);
}

/**
 * 聚合近邻 memo 的标签：权重 = 相似度³（把高相似邻居拉开差距）；
 * 已存在于草稿里的标签不再建议。
 */
export function aggregateTagScores(
  neighbors: ReadonlyArray<TagNeighbor>,
  exclude: ReadonlySet<string>,
  limit = 5,
): AiTagSuggestion[] {
  const scores = new Map<string, number>();
  for (const neighbor of neighbors) {
    if (!Number.isFinite(neighbor.sim) || neighbor.sim <= 0) {
      continue;
    }
    const weight = neighbor.sim * neighbor.sim * neighbor.sim;
    for (const tag of neighbor.tags) {
      if (exclude.has(tag)) {
        continue;
      }
      scores.set(tag, (scores.get(tag) ?? 0) + weight);
    }
  }
  return Array.from(scores, ([tag, score]) => ({ tag, score }))
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}
