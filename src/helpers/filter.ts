import { t } from '../translations/helper';
import {
  IMAGE_URL_REG,
  MARKDOWN_URL_REG,
  MEMO_LINK_REG,
  NOP_FIRST_TAG_REG,
  TAG_REG,
  WIKI_IMAGE_URL_REG,
} from './consts';
import { moment, Notice } from 'obsidian';
import appStore from '../stores/appStore';
import utils from './utils';

export const relationConsts = [
  { text: t('AND'), value: 'AND' },
  { text: t('OR'), value: 'OR' },
];

export const filterConsts = {
  TAG: {
    value: 'TAG',
    text: t('TAG'),
    operators: [
      {
        text: t('INCLUDE'),
        value: 'CONTAIN',
      },
      {
        text: t('EXCLUDE'),
        value: 'NOT_CONTAIN',
      },
    ],
  },
  TYPE: {
    value: 'TYPE',
    text: t('TYPE'),
    operators: [
      {
        value: 'IS',
        text: t('IS'),
      },
      {
        value: 'IS_NOT',
        text: t('ISNOT'),
      },
    ],
    values: [
      {
        value: 'CONNECTED',
        text: t('Has references'),
      },
      {
        value: 'NOT_TAGGED',
        text: t('No tags'),
      },
      {
        value: 'LINKED',
        text: t('Has links'),
      },
      {
        value: 'WIKI_LINKED',
        text: t('Has wiki links'),
      },
      {
        value: 'IMAGED',
        text: t('Has images'),
      },
      {
        value: 'TASK_TODO',
        text: t('Open tasks'),
      },
      {
        value: 'TASK_DONE',
        text: t('Done tasks'),
      },
    ],
  },
  TEXT: {
    value: 'TEXT',
    text: t('TEXT'),
    operators: [
      {
        value: 'CONTAIN',
        text: t('INCLUDE'),
      },
      {
        value: 'NOT_CONTAIN',
        text: t('EXCLUDE'),
      },
    ],
  },
  DATE: {
    value: 'DATE',
    text: t('DATE'),
    operators: [
      {
        value: 'NOT_CONTAIN',
        text: t('BEFORE'),
      },
      {
        value: 'CONTAIN',
        text: t('AFTER'),
      },
    ],
  },
};

export const memoSpecialTypes = filterConsts['TYPE'].values;

export const getTextWithMemoType = (type: string): string => {
  for (const t of memoSpecialTypes) {
    if (t.value === type) {
      return t.text;
    }
  }
  return '';
};

/** 全新日期模式（相对日期）可选值 */
export const relativeDateModes: Array<{ value: string; text: string }> = [
  { value: 'RANGE', text: t('Date range') },
  { value: 'TODAY', text: t('Today') },
  { value: 'LAST_7', text: t('Last 7 days') },
  { value: 'THIS_MONTH', text: t('This month') },
];

/** 正文是否含 URL 外链（裸链 / Markdown 链接目标为 http(s)|ftp）；图片与 Ob 双链不算 */
export const hasUrlLink = (content: string): boolean => {
  const withoutImages = content.replace(MARKDOWN_URL_REG, '').replace(WIKI_IMAGE_URL_REG, '');
  return /(?:https?|ftp):\/\/[^\s<>"')\]]+/i.test(withoutImages);
};

/** 正文是否含 Obsidian 双链 [[...]]（图片 ![[...]] 不算） */
export const hasWikiLink = (content: string): boolean => /(^|[^!])\[\[[^\]]+\]\]/.test(content);

/** 由条件生成默认标题：标题留空时使用（同时作为输入框占位提示） */
export const getDefaultQueryTitle = (filters: Filter[]): string => {
  const parts: string[] = [];
  filters.forEach((filter) => {
    const { operator, value, from, to } = filter.value;
    let text = '';
    if (filter.type === 'TAG') {
      if (!value) return;
      text = `${operator === 'NOT_CONTAIN' ? `${t('EXCLUDE')} ` : ''}#${value}`;
    } else if (filter.type === 'TYPE') {
      if (!value) return;
      text = `${operator === 'IS_NOT' ? `${t('ISNOT')} ` : ''}${getTextWithMemoType(value)}`;
    } else if (filter.type === 'TEXT') {
      if (!value) return;
      text = `${operator === 'NOT_CONTAIN' ? `${t('EXCLUDE')} ` : ''}“${value}”`;
    } else if (filter.type === 'DATE') {
      if (operator === 'RANGE') {
        if (!from && !to) return;
        text = `${from || '…'} ~ ${to || '…'}`;
      } else if (relativeDateModes.some((m) => m.value === operator)) {
        text = relativeDateModes.find((m) => m.value === operator)?.text ?? '';
      } else {
        if (!value) return;
        text = value;
      }
    }
    if (parts.length === 0) {
      parts.push(text);
    } else {
      parts.push(`${filter.relation === 'OR' ? t('OR') : t('AND')} ${text}`);
    }
  });
  return parts.join(' ');
};

export const getDefaultFilter = (): BaseFilter => {
  return {
    type: 'TAG',
    value: {
      operator: 'CONTAIN',
      value: '',
    },
    relation: 'AND',
  };
};

export const checkShouldShowMemoWithFilters = (memo: Model.Memo, filters: Filter[]) => {
  let shouldShow = true;

  for (const f of filters) {
    const { relation } = f;
    const r = checkShouldShowMemo(memo, f);
    if (relation === 'OR') {
      shouldShow = shouldShow || r;
    } else {
      shouldShow = shouldShow && r;
    }
  }

  return shouldShow;
};

export const checkShouldShowMemo = (memo: Model.Memo, filter: Filter) => {
  const {
    type,
    value: { operator, value, from, to },
  } = filter;

  // 空条件跳过。注意 DATE 新模式的判断依据不是 value：
  //  - 区间（RANGE）看 from/to 是否填写
  //  - 相对日期（今天/最近7天/本月）永远算有效条件
  // 旧实现只认 value===''，导致日期条件被当成空条件直接放行（2026-12-12 修复）
  const isRelativeDate = operator === 'TODAY' || operator === 'LAST_7' || operator === 'THIS_MONTH';
  const isEmpty =
    type === 'DATE'
      ? operator === 'RANGE'
        ? !from && !to
        : !isRelativeDate && value === ''
      : value === '';

  if (isEmpty) {
    return true;
  }

  let shouldShow = true;

  if (type === 'TAG') {
    let contained = true;
    const tagsSet = new Set<string>();
    for (const t of Array.from(memo.content.match(TAG_REG) ?? [])) {
      const tag = t.replace(TAG_REG, '$1').trim();
      const items = tag.split('/');
      let temp = '';
      for (const i of items) {
        temp += i;
        tagsSet.add(temp);
        temp += '/';
      }
    }
    for (const t of Array.from(memo.content.match(NOP_FIRST_TAG_REG) ?? [])) {
      const tag = t.replace(NOP_FIRST_TAG_REG, '$1').trim();
      const items = tag.split('/');
      let temp = '';
      for (const i of items) {
        temp += i;
        tagsSet.add(temp);
        temp += '/';
      }
    }
    if (!tagsSet.has(value)) {
      contained = false;
    }
    if (operator === 'NOT_CONTAIN') {
      contained = !contained;
    }
    shouldShow = contained;
  } else if (type === 'TYPE') {
    let matched = false;
    if (value === 'NOT_TAGGED' && memo.content.match(TAG_REG) === null) {
      matched = true;
    } else if (value === 'LINKED' && hasUrlLink(memo.content)) {
      matched = true;
    } else if (value === 'WIKI_LINKED' && hasWikiLink(memo.content)) {
      matched = true;
    } else if (value === 'IMAGED' && memo.content.match(IMAGE_URL_REG) !== null) {
      matched = true;
    } else if (value === 'CONNECTED' && memo.content.match(MEMO_LINK_REG) !== null) {
      matched = true;
    } else if (value === 'TASK_TODO' && memo.memoType === 'TASK-TODO') {
      matched = true;
    } else if (value === 'TASK_DONE' && memo.memoType === 'TASK-DONE') {
      matched = true;
    }
    if (operator === 'IS_NOT') {
      matched = !matched;
    }
    shouldShow = matched;
  } else if (type === 'TEXT') {
    // 大小写不敏感（2026-12-12）：直接 includes 曾把 "Obsidian" 和 "obsidian" 当两种东西
    let contained = memo.content.toLowerCase().includes(value.toLowerCase());
    if (operator === 'NOT_CONTAIN') {
      contained = !contained;
    }
    shouldShow = contained;
  } else if (type === 'DATE') {
    if (operator === 'RANGE' || operator === 'TODAY' || operator === 'LAST_7' || operator === 'THIS_MONTH') {
      // 新版：区间（含端点，留空=不限）或相对日期（每次求值按当前时间算，不会写死过期区间）
      let from = -Infinity;
      let to = Infinity;
      if (operator === 'RANGE') {
        from = filter.value.from ? moment(filter.value.from).startOf('day').valueOf() : -Infinity;
        to = filter.value.to ? moment(filter.value.to).endOf('day').valueOf() : Infinity;
      } else if (operator === 'TODAY') {
        from = moment().startOf('day').valueOf();
        to = moment().endOf('day').valueOf();
      } else if (operator === 'LAST_7') {
        from = moment().subtract(6, 'days').startOf('day').valueOf();
        to = moment().endOf('day').valueOf();
      } else if (operator === 'THIS_MONTH') {
        from = moment().startOf('month').valueOf();
        to = moment().endOf('month').valueOf();
      }
      const timestamp = utils.getTimeStampByDate(memo.createdAt);
      shouldShow = timestamp >= from && timestamp <= to;
    } else {
      // 旧版 DATE 条件（nldates 自然语言"早于/晚于"）：继续兼容已保存的检索式
      const app = appStore.getState().dailyNotesState.app;
      if (!app.plugins.enabledPlugins.has('nldates-obsidian')) {
        new Notice(t('OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED'));
      } else {
        const nldatesPlugin = app.plugins.getPlugin('nldates-obsidian');
        const parsedResult = nldatesPlugin.parseDate(value);
        let contained;
        if (parsedResult.date !== null) {
          contained = parsedResult.moment.isBefore(moment(memo.createdAt), 'day');
        }

        if (operator === 'NOT_CONTAIN') {
          contained = !contained;
        }
        shouldShow = contained;
      }
    }
  }

  shouldShow = memo.linkId === '' ? shouldShow : false;

  return shouldShow;
};
