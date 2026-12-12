"use strict";
var require$$0 = require("obsidian");
function _interopDefaultLegacy(e) {
  return e && typeof e === "object" && "default" in e ? e : { "default": e };
}
var require$$0__default = /* @__PURE__ */ _interopDefaultLegacy(require$$0);
const MEMOS_VIEW_TYPE = "memos_view";
const SHOW_SIDERBAR_MOBILE_CLASSNAME = "mobile-show-sidebar";
const ANIMATION_DURATION = 200;
const DAILY_TIMESTAMP = 3600 * 24 * 1e3;
const QUERY_FILE_NAME = "query";
const TAG_REG = /\s#([\p{Letter}\p{Emoji_Presentation}\p{Number}/_-]+)/gu;
const FIRST_TAG_REG = /(<p>|<br>)#([\p{Letter}\p{Emoji_Presentation}\p{Number}/_-]+)/gu;
const NOP_FIRST_TAG_REG = /^#([\p{Letter}\p{Emoji_Presentation}\p{Number}/_-]+)/gu;
const LINK_REG = /(\s|：|>|^)((http|ftp|https):\/\/([\w_-]+(?:(?:\.[\w_-]+)+))([\w.,@?^=%&:/~+#-]*[\w@?^=%&/~+#-]))/g;
const MD_LINK_REG = /\[([\s\S]*?)\]\(([\s\S]*?)\)/gu;
const IMAGE_URL_REG = /([^\s<\\*>']+\.(jpeg|jpg|gif|png|svg|webp|bmp))(\]\])?(\))?/g;
const MARKDOWN_URL_REG = /(!\[([^\]]*)(\|)?(.*?)\]\((.*?)("(?:.*[^"])")?\s*\))/g;
const MARKDOWN_WEB_URL_REG = /(\s|：|^)(http[s]?:\/\/)([^/\s]+\/)(\S*?\.(?:jpeg|jpg|gif|png|svg|bmp|webp)(?:[?#][^\s)]*)?)(?!\))/g;
const WIKI_IMAGE_URL_REG = /!\[\[((.*?)\.(jpeg|jpg|gif|png|svg|bmp|webp))?(\|)?(.*?)\]\]/g;
const MEMO_LINK_REG = /\[@(.*?)\]\((.+?)\)/g;
const NEW_TARGET_REG = /^([^#]+\.md)#\^([A-Za-z0-9]{6})$/;
function parseLinkTarget(target) {
  const t2 = (target != null ? target : "").trim();
  if (!t2)
    return null;
  const m2 = NEW_TARGET_REG.exec(t2);
  if (m2)
    return { fileName: m2[1], id: m2[2], isLegacy: false };
  return { id: t2, isLegacy: true };
}
function extractLinkTargets(content) {
  const set = /* @__PURE__ */ new Set();
  for (const m2 of content.matchAll(MEMO_LINK_REG)) {
    if (m2[2])
      set.add(m2[2]);
  }
  return [...set];
}
function stripMemoLinks(content) {
  return content.replace(MEMO_LINK_REG, "");
}
function hasMemoReferences(content) {
  return content.match(MEMO_LINK_REG) !== null;
}
function refPreview(content, max2) {
  const cleaned = stripMemoLinks(content).replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();
  if (max2 == null)
    return cleaned;
  return cleaned.length > max2 ? `${cleaned.slice(0, Math.max(max2 - 1, 1)).trimEnd()}\u2026` : cleaned;
}
function refTimeLabel(createdAt, targetPath, currentPath) {
  var _a;
  const t2 = createdAt != null ? createdAt : "";
  const timePart = t2.slice(11, 16);
  if (targetPath === currentPath)
    return timePart;
  const curYear = (_a = currentPath.match(/(\d{4})-(\d{2})-(\d{2})\.md$/)) == null ? void 0 : _a[1];
  const targetYear = t2.slice(0, 4);
  const datePart = curYear && targetYear === curYear ? t2.slice(5, 10) : t2.slice(2, 10);
  return `${datePart} ${timePart}`.trim();
}
function buildRefLink(memo2) {
  var _a;
  const fileName = (_a = memo2.path.split("/").pop()) != null ? _a : memo2.path;
  return memo2.hasId ? `[@](${fileName}#^${memo2.hasId})` : `[@](${memo2.id})`;
}
var main$1 = {};
Object.defineProperty(main$1, "__esModule", { value: true });
var obsidian = require$$0__default["default"];
const DEFAULT_DAILY_NOTE_FORMAT = "YYYY-MM-DD";
const DEFAULT_WEEKLY_NOTE_FORMAT = "gggg-[W]ww";
const DEFAULT_MONTHLY_NOTE_FORMAT = "YYYY-MM";
const DEFAULT_QUARTERLY_NOTE_FORMAT = "YYYY-[Q]Q";
const DEFAULT_YEARLY_NOTE_FORMAT = "YYYY";
function shouldUsePeriodicNotesSettings(periodicity) {
  var _a, _b;
  const periodicNotes = window.app.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a[periodicity]) == null ? void 0 : _b.enabled);
}
function getDailyNoteSettings() {
  var _a, _b, _c, _d;
  try {
    const { internalPlugins, plugins } = window.app;
    if (shouldUsePeriodicNotesSettings("daily")) {
      const { format: format2, folder: folder2, template: template2 } = ((_b = (_a = plugins.getPlugin("periodic-notes")) == null ? void 0 : _a.settings) == null ? void 0 : _b.daily) || {};
      return {
        format: format2 || DEFAULT_DAILY_NOTE_FORMAT,
        folder: (folder2 == null ? void 0 : folder2.trim()) || "",
        template: (template2 == null ? void 0 : template2.trim()) || ""
      };
    }
    const { folder, format, template } = ((_d = (_c = internalPlugins.getPluginById("daily-notes")) == null ? void 0 : _c.instance) == null ? void 0 : _d.options) || {};
    return {
      format: format || DEFAULT_DAILY_NOTE_FORMAT,
      folder: (folder == null ? void 0 : folder.trim()) || "",
      template: (template == null ? void 0 : template.trim()) || ""
    };
  } catch (err) {
    console.info("No custom daily note settings found!", err);
  }
}
function getWeeklyNoteSettings() {
  var _a, _b, _c, _d, _e, _f, _g;
  try {
    const pluginManager = window.app.plugins;
    const calendarSettings = (_a = pluginManager.getPlugin("calendar")) == null ? void 0 : _a.options;
    const periodicNotesSettings = (_c = (_b = pluginManager.getPlugin("periodic-notes")) == null ? void 0 : _b.settings) == null ? void 0 : _c.weekly;
    if (shouldUsePeriodicNotesSettings("weekly")) {
      return {
        format: periodicNotesSettings.format || DEFAULT_WEEKLY_NOTE_FORMAT,
        folder: ((_d = periodicNotesSettings.folder) == null ? void 0 : _d.trim()) || "",
        template: ((_e = periodicNotesSettings.template) == null ? void 0 : _e.trim()) || ""
      };
    }
    const settings = calendarSettings || {};
    return {
      format: settings.weeklyNoteFormat || DEFAULT_WEEKLY_NOTE_FORMAT,
      folder: ((_f = settings.weeklyNoteFolder) == null ? void 0 : _f.trim()) || "",
      template: ((_g = settings.weeklyNoteTemplate) == null ? void 0 : _g.trim()) || ""
    };
  } catch (err) {
    console.info("No custom weekly note settings found!", err);
  }
}
function getMonthlyNoteSettings() {
  var _a, _b, _c, _d;
  const pluginManager = window.app.plugins;
  try {
    const settings = shouldUsePeriodicNotesSettings("monthly") && ((_b = (_a = pluginManager.getPlugin("periodic-notes")) == null ? void 0 : _a.settings) == null ? void 0 : _b.monthly) || {};
    return {
      format: settings.format || DEFAULT_MONTHLY_NOTE_FORMAT,
      folder: ((_c = settings.folder) == null ? void 0 : _c.trim()) || "",
      template: ((_d = settings.template) == null ? void 0 : _d.trim()) || ""
    };
  } catch (err) {
    console.info("No custom monthly note settings found!", err);
  }
}
function getQuarterlyNoteSettings() {
  var _a, _b, _c, _d;
  const pluginManager = window.app.plugins;
  try {
    const settings = shouldUsePeriodicNotesSettings("quarterly") && ((_b = (_a = pluginManager.getPlugin("periodic-notes")) == null ? void 0 : _a.settings) == null ? void 0 : _b.quarterly) || {};
    return {
      format: settings.format || DEFAULT_QUARTERLY_NOTE_FORMAT,
      folder: ((_c = settings.folder) == null ? void 0 : _c.trim()) || "",
      template: ((_d = settings.template) == null ? void 0 : _d.trim()) || ""
    };
  } catch (err) {
    console.info("No custom quarterly note settings found!", err);
  }
}
function getYearlyNoteSettings() {
  var _a, _b, _c, _d;
  const pluginManager = window.app.plugins;
  try {
    const settings = shouldUsePeriodicNotesSettings("yearly") && ((_b = (_a = pluginManager.getPlugin("periodic-notes")) == null ? void 0 : _a.settings) == null ? void 0 : _b.yearly) || {};
    return {
      format: settings.format || DEFAULT_YEARLY_NOTE_FORMAT,
      folder: ((_c = settings.folder) == null ? void 0 : _c.trim()) || "",
      template: ((_d = settings.template) == null ? void 0 : _d.trim()) || ""
    };
  } catch (err) {
    console.info("No custom yearly note settings found!", err);
  }
}
function join(...partSegments) {
  let parts = [];
  for (let i = 0, l2 = partSegments.length; i < l2; i++) {
    parts = parts.concat(partSegments[i].split("/"));
  }
  const newParts = [];
  for (let i = 0, l2 = parts.length; i < l2; i++) {
    const part = parts[i];
    if (!part || part === ".")
      continue;
    else
      newParts.push(part);
  }
  if (parts[0] === "")
    newParts.unshift("");
  return newParts.join("/");
}
function basename(fullPath) {
  let base = fullPath.substring(fullPath.lastIndexOf("/") + 1);
  if (base.lastIndexOf(".") != -1)
    base = base.substring(0, base.lastIndexOf("."));
  return base;
}
async function ensureFolderExists(path) {
  const dirs = path.replace(/\\/g, "/").split("/");
  dirs.pop();
  if (dirs.length) {
    const dir = join(...dirs);
    if (!window.app.vault.getAbstractFileByPath(dir)) {
      await window.app.vault.createFolder(dir);
    }
  }
}
async function getNotePath(directory, filename) {
  if (!filename.endsWith(".md")) {
    filename += ".md";
  }
  const path = obsidian.normalizePath(join(directory, filename));
  await ensureFolderExists(path);
  return path;
}
async function getTemplateInfo(template) {
  const { metadataCache, vault } = window.app;
  const templatePath = obsidian.normalizePath(template);
  if (templatePath === "/") {
    return Promise.resolve(["", null]);
  }
  try {
    const templateFile = metadataCache.getFirstLinkpathDest(templatePath, "");
    const contents = await vault.cachedRead(templateFile);
    const IFoldInfo = window.app.foldManager.load(templateFile);
    return [contents, IFoldInfo];
  } catch (err) {
    console.error(`Failed to read the daily note template '${templatePath}'`, err);
    new obsidian.Notice("Failed to read the daily note template");
    return ["", null];
  }
}
function getDateUID(date, granularity = "day") {
  const ts = date.clone().startOf(granularity).format();
  return `${granularity}-${ts}`;
}
function removeEscapedCharacters(format) {
  return format.replace(/\[[^\]]*\]/g, "");
}
function isFormatAmbiguous(format, granularity) {
  if (granularity === "week") {
    const cleanFormat = removeEscapedCharacters(format);
    return /w{1,2}/i.test(cleanFormat) && (/M{1,4}/.test(cleanFormat) || /D{1,4}/.test(cleanFormat));
  }
  return false;
}
function getDateFromFile(file, granularity) {
  return getDateFromFilename(file.basename, granularity);
}
function getDateFromPath(path, granularity) {
  return getDateFromFilename(basename(path), granularity);
}
function getDateFromFilename(filename, granularity) {
  const getSettings = {
    day: getDailyNoteSettings,
    week: getWeeklyNoteSettings,
    month: getMonthlyNoteSettings,
    quarter: getQuarterlyNoteSettings,
    year: getYearlyNoteSettings
  };
  const format = getSettings[granularity]().format.split("/").pop();
  const noteDate = window.moment(filename, format, true);
  if (!noteDate.isValid()) {
    return null;
  }
  if (isFormatAmbiguous(format, granularity)) {
    if (granularity === "week") {
      const cleanFormat = removeEscapedCharacters(format);
      if (/w{1,2}/i.test(cleanFormat)) {
        return window.moment(
          filename,
          format.replace(/M{1,4}/g, "").replace(/D{1,4}/g, ""),
          false
        );
      }
    }
  }
  return noteDate;
}
class DailyNotesFolderMissingError$1 extends Error {
}
async function createDailyNote(date) {
  const app2 = window.app;
  const { vault } = app2;
  const moment = window.moment;
  const { template, format, folder } = getDailyNoteSettings();
  const [templateContents, IFoldInfo] = await getTemplateInfo(template);
  const filename = date.format(format);
  const normalizedPath = await getNotePath(folder, filename);
  try {
    const createdFile = await vault.create(normalizedPath, templateContents.replace(/{{\s*date\s*}}/gi, filename).replace(/{{\s*time\s*}}/gi, moment().format("HH:mm")).replace(/{{\s*title\s*}}/gi, filename).replace(/{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi, (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = moment();
      const currentDate = date.clone().set({
        hour: now.get("hour"),
        minute: now.get("minute"),
        second: now.get("second")
      });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }
      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format(format);
    }).replace(/{{\s*yesterday\s*}}/gi, date.clone().subtract(1, "day").format(format)).replace(/{{\s*tomorrow\s*}}/gi, date.clone().add(1, "d").format(format)));
    app2.foldManager.save(createdFile, IFoldInfo);
    return createdFile;
  } catch (err) {
    console.error(`Failed to create file: '${normalizedPath}'`, err);
    new obsidian.Notice("Unable to create new file.");
  }
}
function getDailyNote(date, dailyNotes) {
  var _a;
  return (_a = dailyNotes[getDateUID(date, "day")]) != null ? _a : null;
}
function getAllDailyNotes() {
  const { vault } = window.app;
  const { folder } = getDailyNoteSettings();
  const dailyNotesFolder = vault.getAbstractFileByPath(obsidian.normalizePath(folder));
  if (!dailyNotesFolder) {
    throw new DailyNotesFolderMissingError$1("Failed to find daily notes folder");
  }
  const dailyNotes = {};
  obsidian.Vault.recurseChildren(dailyNotesFolder, (note) => {
    if (note instanceof obsidian.TFile) {
      const date = getDateFromFile(note, "day");
      if (date) {
        const dateString = getDateUID(date, "day");
        dailyNotes[dateString] = note;
      }
    }
  });
  return dailyNotes;
}
class WeeklyNotesFolderMissingError extends Error {
}
function getDaysOfWeek() {
  const { moment } = window;
  let weekStart = moment.localeData()._week.dow;
  const daysOfWeek = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday"
  ];
  while (weekStart) {
    daysOfWeek.push(daysOfWeek.shift());
    weekStart--;
  }
  return daysOfWeek;
}
function getDayOfWeekNumericalValue(dayOfWeekName) {
  return getDaysOfWeek().indexOf(dayOfWeekName.toLowerCase());
}
async function createWeeklyNote(date) {
  const { vault } = window.app;
  const { template, format, folder } = getWeeklyNoteSettings();
  const [templateContents, IFoldInfo] = await getTemplateInfo(template);
  const filename = date.format(format);
  const normalizedPath = await getNotePath(folder, filename);
  try {
    const createdFile = await vault.create(normalizedPath, templateContents.replace(/{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi, (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = window.moment();
      const currentDate = date.clone().set({
        hour: now.get("hour"),
        minute: now.get("minute"),
        second: now.get("second")
      });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }
      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format(format);
    }).replace(/{{\s*title\s*}}/gi, filename).replace(/{{\s*time\s*}}/gi, window.moment().format("HH:mm")).replace(/{{\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s*:(.*?)}}/gi, (_, dayOfWeek, momentFormat) => {
      const day = getDayOfWeekNumericalValue(dayOfWeek);
      return date.weekday(day).format(momentFormat.trim());
    }));
    window.app.foldManager.save(createdFile, IFoldInfo);
    return createdFile;
  } catch (err) {
    console.error(`Failed to create file: '${normalizedPath}'`, err);
    new obsidian.Notice("Unable to create new file.");
  }
}
function getWeeklyNote(date, weeklyNotes) {
  var _a;
  return (_a = weeklyNotes[getDateUID(date, "week")]) != null ? _a : null;
}
function getAllWeeklyNotes() {
  const weeklyNotes = {};
  if (!appHasWeeklyNotesPluginLoaded()) {
    return weeklyNotes;
  }
  const { vault } = window.app;
  const { folder } = getWeeklyNoteSettings();
  const weeklyNotesFolder = vault.getAbstractFileByPath(obsidian.normalizePath(folder));
  if (!weeklyNotesFolder) {
    throw new WeeklyNotesFolderMissingError("Failed to find weekly notes folder");
  }
  obsidian.Vault.recurseChildren(weeklyNotesFolder, (note) => {
    if (note instanceof obsidian.TFile) {
      const date = getDateFromFile(note, "week");
      if (date) {
        const dateString = getDateUID(date, "week");
        weeklyNotes[dateString] = note;
      }
    }
  });
  return weeklyNotes;
}
class MonthlyNotesFolderMissingError extends Error {
}
async function createMonthlyNote(date) {
  const { vault } = window.app;
  const { template, format, folder } = getMonthlyNoteSettings();
  const [templateContents, IFoldInfo] = await getTemplateInfo(template);
  const filename = date.format(format);
  const normalizedPath = await getNotePath(folder, filename);
  try {
    const createdFile = await vault.create(normalizedPath, templateContents.replace(/{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi, (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = window.moment();
      const currentDate = date.clone().set({
        hour: now.get("hour"),
        minute: now.get("minute"),
        second: now.get("second")
      });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }
      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format(format);
    }).replace(/{{\s*date\s*}}/gi, filename).replace(/{{\s*time\s*}}/gi, window.moment().format("HH:mm")).replace(/{{\s*title\s*}}/gi, filename));
    window.app.foldManager.save(createdFile, IFoldInfo);
    return createdFile;
  } catch (err) {
    console.error(`Failed to create file: '${normalizedPath}'`, err);
    new obsidian.Notice("Unable to create new file.");
  }
}
function getMonthlyNote(date, monthlyNotes) {
  var _a;
  return (_a = monthlyNotes[getDateUID(date, "month")]) != null ? _a : null;
}
function getAllMonthlyNotes() {
  const monthlyNotes = {};
  if (!appHasMonthlyNotesPluginLoaded()) {
    return monthlyNotes;
  }
  const { vault } = window.app;
  const { folder } = getMonthlyNoteSettings();
  const monthlyNotesFolder = vault.getAbstractFileByPath(obsidian.normalizePath(folder));
  if (!monthlyNotesFolder) {
    throw new MonthlyNotesFolderMissingError("Failed to find monthly notes folder");
  }
  obsidian.Vault.recurseChildren(monthlyNotesFolder, (note) => {
    if (note instanceof obsidian.TFile) {
      const date = getDateFromFile(note, "month");
      if (date) {
        const dateString = getDateUID(date, "month");
        monthlyNotes[dateString] = note;
      }
    }
  });
  return monthlyNotes;
}
class QuarterlyNotesFolderMissingError extends Error {
}
async function createQuarterlyNote(date) {
  const { vault } = window.app;
  const { template, format, folder } = getQuarterlyNoteSettings();
  const [templateContents, IFoldInfo] = await getTemplateInfo(template);
  const filename = date.format(format);
  const normalizedPath = await getNotePath(folder, filename);
  try {
    const createdFile = await vault.create(normalizedPath, templateContents.replace(/{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi, (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = window.moment();
      const currentDate = date.clone().set({
        hour: now.get("hour"),
        minute: now.get("minute"),
        second: now.get("second")
      });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }
      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format(format);
    }).replace(/{{\s*date\s*}}/gi, filename).replace(/{{\s*time\s*}}/gi, window.moment().format("HH:mm")).replace(/{{\s*title\s*}}/gi, filename));
    window.app.foldManager.save(createdFile, IFoldInfo);
    return createdFile;
  } catch (err) {
    console.error(`Failed to create file: '${normalizedPath}'`, err);
    new obsidian.Notice("Unable to create new file.");
  }
}
function getQuarterlyNote(date, quarterly) {
  var _a;
  return (_a = quarterly[getDateUID(date, "quarter")]) != null ? _a : null;
}
function getAllQuarterlyNotes() {
  const quarterly = {};
  if (!appHasQuarterlyNotesPluginLoaded()) {
    return quarterly;
  }
  const { vault } = window.app;
  const { folder } = getQuarterlyNoteSettings();
  const quarterlyFolder = vault.getAbstractFileByPath(obsidian.normalizePath(folder));
  if (!quarterlyFolder) {
    throw new QuarterlyNotesFolderMissingError("Failed to find quarterly notes folder");
  }
  obsidian.Vault.recurseChildren(quarterlyFolder, (note) => {
    if (note instanceof obsidian.TFile) {
      const date = getDateFromFile(note, "quarter");
      if (date) {
        const dateString = getDateUID(date, "quarter");
        quarterly[dateString] = note;
      }
    }
  });
  return quarterly;
}
class YearlyNotesFolderMissingError extends Error {
}
async function createYearlyNote(date) {
  const { vault } = window.app;
  const { template, format, folder } = getYearlyNoteSettings();
  const [templateContents, IFoldInfo] = await getTemplateInfo(template);
  const filename = date.format(format);
  const normalizedPath = await getNotePath(folder, filename);
  try {
    const createdFile = await vault.create(normalizedPath, templateContents.replace(/{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi, (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = window.moment();
      const currentDate = date.clone().set({
        hour: now.get("hour"),
        minute: now.get("minute"),
        second: now.get("second")
      });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }
      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format(format);
    }).replace(/{{\s*date\s*}}/gi, filename).replace(/{{\s*time\s*}}/gi, window.moment().format("HH:mm")).replace(/{{\s*title\s*}}/gi, filename));
    window.app.foldManager.save(createdFile, IFoldInfo);
    return createdFile;
  } catch (err) {
    console.error(`Failed to create file: '${normalizedPath}'`, err);
    new obsidian.Notice("Unable to create new file.");
  }
}
function getYearlyNote(date, yearlyNotes) {
  var _a;
  return (_a = yearlyNotes[getDateUID(date, "year")]) != null ? _a : null;
}
function getAllYearlyNotes() {
  const yearlyNotes = {};
  if (!appHasYearlyNotesPluginLoaded()) {
    return yearlyNotes;
  }
  const { vault } = window.app;
  const { folder } = getYearlyNoteSettings();
  const yearlyNotesFolder = vault.getAbstractFileByPath(obsidian.normalizePath(folder));
  if (!yearlyNotesFolder) {
    throw new YearlyNotesFolderMissingError("Failed to find yearly notes folder");
  }
  obsidian.Vault.recurseChildren(yearlyNotesFolder, (note) => {
    if (note instanceof obsidian.TFile) {
      const date = getDateFromFile(note, "year");
      if (date) {
        const dateString = getDateUID(date, "year");
        yearlyNotes[dateString] = note;
      }
    }
  });
  return yearlyNotes;
}
function appHasDailyNotesPluginLoaded() {
  var _a, _b;
  const { app: app2 } = window;
  const dailyNotesPlugin = app2.internalPlugins.plugins["daily-notes"];
  if (dailyNotesPlugin && dailyNotesPlugin.enabled) {
    return true;
  }
  const periodicNotes = app2.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a.daily) == null ? void 0 : _b.enabled);
}
function appHasWeeklyNotesPluginLoaded() {
  var _a, _b;
  const { app: app2 } = window;
  if (app2.plugins.getPlugin("calendar")) {
    return true;
  }
  const periodicNotes = app2.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a.weekly) == null ? void 0 : _b.enabled);
}
function appHasMonthlyNotesPluginLoaded() {
  var _a, _b;
  const { app: app2 } = window;
  const periodicNotes = app2.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a.monthly) == null ? void 0 : _b.enabled);
}
function appHasQuarterlyNotesPluginLoaded() {
  var _a, _b;
  const { app: app2 } = window;
  const periodicNotes = app2.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a.quarterly) == null ? void 0 : _b.enabled);
}
function appHasYearlyNotesPluginLoaded() {
  var _a, _b;
  const { app: app2 } = window;
  const periodicNotes = app2.plugins.getPlugin("periodic-notes");
  return periodicNotes && ((_b = (_a = periodicNotes.settings) == null ? void 0 : _a.yearly) == null ? void 0 : _b.enabled);
}
function getPeriodicNoteSettings(granularity) {
  const getSettings = {
    day: getDailyNoteSettings,
    week: getWeeklyNoteSettings,
    month: getMonthlyNoteSettings,
    quarter: getQuarterlyNoteSettings,
    year: getYearlyNoteSettings
  }[granularity];
  return getSettings();
}
function createPeriodicNote(granularity, date) {
  const createFn = {
    day: createDailyNote,
    month: createMonthlyNote,
    week: createWeeklyNote
  };
  return createFn[granularity](date);
}
main$1.DEFAULT_DAILY_NOTE_FORMAT = DEFAULT_DAILY_NOTE_FORMAT;
main$1.DEFAULT_MONTHLY_NOTE_FORMAT = DEFAULT_MONTHLY_NOTE_FORMAT;
main$1.DEFAULT_QUARTERLY_NOTE_FORMAT = DEFAULT_QUARTERLY_NOTE_FORMAT;
main$1.DEFAULT_WEEKLY_NOTE_FORMAT = DEFAULT_WEEKLY_NOTE_FORMAT;
main$1.DEFAULT_YEARLY_NOTE_FORMAT = DEFAULT_YEARLY_NOTE_FORMAT;
var appHasDailyNotesPluginLoaded_1 = main$1.appHasDailyNotesPluginLoaded = appHasDailyNotesPluginLoaded;
main$1.appHasMonthlyNotesPluginLoaded = appHasMonthlyNotesPluginLoaded;
main$1.appHasQuarterlyNotesPluginLoaded = appHasQuarterlyNotesPluginLoaded;
main$1.appHasWeeklyNotesPluginLoaded = appHasWeeklyNotesPluginLoaded;
main$1.appHasYearlyNotesPluginLoaded = appHasYearlyNotesPluginLoaded;
var createDailyNote_1 = main$1.createDailyNote = createDailyNote;
main$1.createMonthlyNote = createMonthlyNote;
main$1.createPeriodicNote = createPeriodicNote;
main$1.createQuarterlyNote = createQuarterlyNote;
main$1.createWeeklyNote = createWeeklyNote;
main$1.createYearlyNote = createYearlyNote;
var getAllDailyNotes_1 = main$1.getAllDailyNotes = getAllDailyNotes;
main$1.getAllMonthlyNotes = getAllMonthlyNotes;
main$1.getAllQuarterlyNotes = getAllQuarterlyNotes;
main$1.getAllWeeklyNotes = getAllWeeklyNotes;
main$1.getAllYearlyNotes = getAllYearlyNotes;
var getDailyNote_1 = main$1.getDailyNote = getDailyNote;
var getDailyNoteSettings_1 = main$1.getDailyNoteSettings = getDailyNoteSettings;
var getDateFromFile_1 = main$1.getDateFromFile = getDateFromFile;
main$1.getDateFromPath = getDateFromPath;
main$1.getDateUID = getDateUID;
main$1.getMonthlyNote = getMonthlyNote;
main$1.getMonthlyNoteSettings = getMonthlyNoteSettings;
main$1.getPeriodicNoteSettings = getPeriodicNoteSettings;
main$1.getQuarterlyNote = getQuarterlyNote;
main$1.getQuarterlyNoteSettings = getQuarterlyNoteSettings;
main$1.getTemplateInfo = getTemplateInfo;
main$1.getWeeklyNote = getWeeklyNote;
main$1.getWeeklyNoteSettings = getWeeklyNoteSettings;
main$1.getYearlyNote = getYearlyNote;
main$1.getYearlyNoteSettings = getYearlyNoteSettings;
function combineReducers(reducers) {
  const reducerKeys = Object.keys(reducers);
  const finalReducersObj = {};
  for (const key of reducerKeys) {
    if (typeof reducers[key] === "function") {
      finalReducersObj[key] = reducers[key];
    }
  }
  return (state = {}, action) => {
    let hasChanged = false;
    const nextState = {};
    for (const key of reducerKeys) {
      const prevStateForKey = state[key];
      const nextStateForKey = finalReducersObj[key](prevStateForKey, action);
      nextState[key] = nextStateForKey;
      hasChanged = hasChanged || nextStateForKey !== prevStateForKey;
    }
    return hasChanged ? nextState : state;
  };
}
function createStore(preloadedState, reducer2) {
  const listeners2 = [];
  let currentState = preloadedState;
  const dispatch = (action) => {
    const nextState = reducer2(currentState, action);
    const prevState = currentState;
    currentState = nextState;
    for (const cb2 of listeners2) {
      cb2(currentState, prevState);
    }
  };
  const subscribe = (listener) => {
    let isSubscribed = true;
    listeners2.push(listener);
    return () => {
      if (!isSubscribed) {
        return;
      }
      const index = listeners2.indexOf(listener);
      listeners2.splice(index, 1);
      isSubscribed = false;
    };
  };
  const getState = () => {
    return currentState;
  };
  return {
    dispatch,
    getState,
    subscribe
  };
}
function reducer$8(state, action) {
  switch (action.type) {
    case "SET_MARK_MEMO_ID": {
      const id2 = action.payload.markMemoId;
      if (id2 === "") {
        if (state.markMemoIds.length === 0)
          return state;
        return { ...state, markMemoIds: [] };
      }
      const has = state.markMemoIds.includes(id2);
      return {
        ...state,
        markMemoIds: has ? state.markMemoIds.filter((x2) => x2 !== id2) : [...state.markMemoIds, id2]
      };
    }
    case "SET_EDIT_MEMO_ID": {
      if (action.payload.editMemoId === state.editMemoId) {
        return state;
      }
      return {
        ...state,
        editMemoId: action.payload.editMemoId
      };
    }
    case "SET_MOBILE_VIEW": {
      if (action.payload.isMobileView === state.isMobileView) {
        return state;
      }
      return {
        ...state,
        isMobileView: action.payload.isMobileView
      };
    }
    case "SET_SHOW_SIDEBAR_IN_MOBILE_VIEW": {
      if (action.payload.showSiderbarInMobileView === state.showSiderbarInMobileView) {
        return state;
      }
      return {
        ...state,
        showSiderbarInMobileView: action.payload.showSiderbarInMobileView
      };
    }
    case "SET_APP_SETTING": {
      return {
        ...state,
        ...action.payload
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$6 = {
  markMemoIds: [],
  editMemoId: "",
  shouldSplitMemoWord: true,
  shouldHideImageUrl: true,
  shouldUseMarkdownParser: true,
  isMobileView: false,
  showSiderbarInMobileView: false
};
function reducer$7(state, action) {
  switch (action.type) {
    case "SET_LOCATION": {
      return action.payload;
    }
    case "SET_PATHNAME": {
      if (action.payload.pathname === state.pathname) {
        return state;
      }
      return {
        ...state,
        pathname: action.payload.pathname
      };
    }
    case "SET_HASH": {
      if (action.payload.hash === state.hash) {
        return state;
      }
      return {
        ...state,
        hash: action.payload.hash
      };
    }
    case "SET_QUERY": {
      return {
        ...state,
        query: {
          ...action.payload
        }
      };
    }
    case "SET_TAG_QUERY": {
      if (action.payload.tag === state.query.tag) {
        return state;
      }
      return {
        ...state,
        query: {
          ...state.query,
          tag: action.payload.tag
        }
      };
    }
    case "SET_DURATION_QUERY": {
      if (action.payload.duration === state.query.duration) {
        return state;
      }
      return {
        ...state,
        query: {
          ...state.query,
          duration: {
            ...state.query.duration,
            ...action.payload.duration
          }
        }
      };
    }
    case "SET_TYPE": {
      if (action.payload.type === state.query.type) {
        return state;
      }
      return {
        ...state,
        query: {
          ...state.query,
          type: action.payload.type
        }
      };
    }
    case "SET_TEXT": {
      if (action.payload.text === state.query.text) {
        return state;
      }
      return {
        ...state,
        query: {
          ...state.query,
          text: action.payload.text
        }
      };
    }
    case "SET_QUERY_FILTER": {
      if (action.payload === state.query.filter) {
        return state;
      }
      return {
        ...state,
        query: {
          ...state.query,
          filter: action.payload
        }
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$5 = {
  pathname: "/",
  hash: "",
  query: {
    tag: "",
    duration: null,
    type: "",
    text: "",
    filter: ""
  }
};
var utils;
((utils2) => {
  function getNowTimeStamp() {
    return parseInt(require$$0.moment().format("x"));
  }
  utils2.getNowTimeStamp = getNowTimeStamp;
  function getTimeStampByDate(t2) {
    if (typeof t2 === "string") {
      t2 = t2.replaceAll("-", "/");
    }
    return new Date(t2).getTime();
  }
  utils2.getTimeStampByDate = getTimeStampByDate;
  function getDateStampByDate(t2) {
    const d = new Date(getTimeStampByDate(t2));
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }
  utils2.getDateStampByDate = getDateStampByDate;
  function getDateString(t2) {
    const d = new Date(getTimeStampByDate(t2));
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const date = d.getDate();
    return `${year}/${month}/${date}`;
  }
  utils2.getDateString = getDateString;
  function getTimeString(t2, showSeconds = true) {
    const d = new Date(getTimeStampByDate(t2));
    const hours = d.getHours();
    const mins = d.getMinutes();
    const secs = d.getSeconds();
    const hoursStr = hours < 10 ? "0" + hours : hours;
    const minsStr = mins < 10 ? "0" + mins : mins;
    const secsStr = secs < 10 ? "0" + secs : secs;
    return `${hoursStr}:${minsStr}${showSeconds ? ":" + secsStr : ""}`;
  }
  utils2.getTimeString = getTimeString;
  function getDateTimeString(t2, showSeconds = true) {
    const d = new Date(getTimeStampByDate(t2));
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const date = d.getDate();
    const hours = d.getHours();
    const mins = d.getMinutes();
    const secs = d.getSeconds();
    const monthStr = month < 10 ? "0" + month : month;
    const dateStr = date < 10 ? "0" + date : date;
    const hoursStr = hours < 10 ? "0" + hours : hours;
    const minsStr = mins < 10 ? "0" + mins : mins;
    const secsStr = secs < 10 ? "0" + secs : secs;
    return `${year}/${monthStr}/${dateStr} ${hoursStr}:${minsStr}${showSeconds ? ":" + secsStr : ""}`;
  }
  utils2.getDateTimeString = getDateTimeString;
  function dedupe(data) {
    return Array.from(new Set(data));
  }
  utils2.dedupe = dedupe;
  function dedupeObjectWithId(data, getKey) {
    const idSet = /* @__PURE__ */ new Set();
    const result = [];
    const keyOf = getKey || ((d) => d.id);
    for (const d of data) {
      const key = keyOf(d);
      if (!idSet.has(key)) {
        idSet.add(key);
        result.push(d);
      }
    }
    return result;
  }
  utils2.dedupeObjectWithId = dedupeObjectWithId;
  function debounce2(fn2, delay) {
    let timer = null;
    return () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = window.setTimeout(fn2, delay);
      } else {
        timer = window.setTimeout(fn2, delay);
      }
    };
  }
  utils2.debounce = debounce2;
  function debouncePlus(fn2, delay, immdiate = false, resultCallback) {
    let timer = null;
    let isInvoke = false;
    function _debounce(...arg) {
      if (timer)
        window.clearTimeout(timer);
      if (immdiate && !isInvoke) {
        const result = fn2.apply(this, arg);
        if (resultCallback && typeof resultCallback === "function")
          resultCallback(result);
        isInvoke = true;
      } else {
        timer = window.setTimeout(() => {
          const result = fn2.apply(this, arg);
          if (resultCallback && typeof resultCallback === "function")
            resultCallback(result);
          isInvoke = false;
          timer = null;
        }, delay);
      }
    }
    _debounce.cancel = function() {
      if (timer)
        window.clearTimeout(timer);
      timer = null;
      isInvoke = false;
    };
    return _debounce;
  }
  utils2.debouncePlus = debouncePlus;
  function throttle(fn2, delay) {
    let valid = true;
    return () => {
      if (!valid) {
        return false;
      }
      valid = false;
      window.setTimeout(() => {
        fn2();
        valid = true;
      }, delay);
    };
  }
  utils2.throttle = throttle;
  function transformObjectToParamsString(object) {
    const params = [];
    const keys = Object.keys(object).sort();
    for (const key of keys) {
      const val = object[key];
      if (val) {
        if (typeof val === "object") {
          params.push(...transformObjectToParamsString(val).split("&"));
        } else {
          params.push(`${key}=${String(val)}`);
        }
      }
    }
    return params.join("&");
  }
  utils2.transformObjectToParamsString = transformObjectToParamsString;
  function transformParamsStringToObject(paramsString) {
    const object = {};
    const params = paramsString.split("&");
    for (const p2 of params) {
      const [key, val] = p2.split("=");
      if (key && val) {
        object[key] = val;
      }
    }
    return object;
  }
  utils2.transformParamsStringToObject = transformParamsStringToObject;
  function filterObjectNullKeys(object) {
    if (!object) {
      return {};
    }
    const finalObject = {};
    const keys = Object.keys(object).sort();
    for (const key of keys) {
      const val = object[key];
      if (typeof val === "object") {
        const temp = filterObjectNullKeys(JSON.parse(JSON.stringify(val)));
        if (temp && Object.keys(temp).length > 0) {
          finalObject[key] = temp;
        }
      } else {
        if (val) {
          finalObject[key] = val;
        }
      }
    }
    return finalObject;
  }
  utils2.filterObjectNullKeys = filterObjectNullKeys;
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
      } catch (error) {
        console.warn("Copy to clipboard failed.", error);
      }
    } else {
      console.warn("Copy to clipboard failed, methods not supports.");
    }
  }
  utils2.copyTextToClipboard = copyTextToClipboard;
  function getImageSize(src) {
    return new Promise((resolve) => {
      const imgEl = new Image();
      imgEl.onload = () => {
        const { width, height } = imgEl;
        if (width > 0 && height > 0) {
          resolve({ width, height });
        } else {
          resolve({ width: 0, height: 0 });
        }
      };
      imgEl.onerror = () => {
        resolve({ width: 0, height: 0 });
      };
      imgEl.className = "hidden";
      imgEl.src = src;
      document.body.appendChild(imgEl);
      imgEl.remove();
    });
  }
  utils2.getImageSize = getImageSize;
  async function createDailyNoteCheck(date) {
    return await createDailyNote_1(date);
  }
  utils2.createDailyNoteCheck = createDailyNoteCheck;
})(utils || (utils = {}));
function getDailyNotePath() {
  return getDailyNoteSettings_1().folder || "";
}
var utils$1 = utils;
function reducer$6(state, action) {
  switch (action.type) {
    case "SET_MEMOS": {
      const memos = utils$1.dedupeObjectWithId(
        action.payload.memos.sort(
          (a, b) => utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt)
        ),
        (m2) => m2.hasId || m2.id
      );
      return {
        ...state,
        memos: [...memos]
      };
    }
    case "SET_TAGS": {
      return {
        ...state,
        tags: action.payload.tags,
        tagsNum: action.payload.tagsNum
      };
    }
    case "INSERT_MEMO": {
      const memos = utils$1.dedupeObjectWithId(
        [action.payload.memo, ...state.memos].sort(
          (a, b) => utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt)
        ),
        (m2) => m2.hasId || m2.id
      );
      return {
        ...state,
        memos
      };
    }
    case "DELETE_MEMO_BY_ID": {
      return {
        ...state,
        memos: [...state.memos].filter((memo2) => memo2.id !== action.payload.id)
      };
    }
    case "EDIT_MEMO": {
      const memos = state.memos.map((m2) => {
        if (m2.id === action.payload.id) {
          return {
            ...m2,
            ...action.payload
          };
        } else {
          return m2;
        }
      });
      return {
        ...state,
        memos
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$4 = {
  memos: [],
  tags: [],
  tagsNum: {}
};
function reducer$5(state, action) {
  switch (action.type) {
    case "SIGN_IN": {
      return {
        user: action.payload.user
      };
    }
    case "SIGN_OUT": {
      return {
        user: null
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$3 = { user: null };
function reducer$4(state, action) {
  switch (action.type) {
    case "SET_QUERIES": {
      const queries = utils$1.dedupeObjectWithId(
        action.payload.queries.sort((a, b) => utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt)).sort((a, b) => {
          var _a, _b;
          return utils$1.getTimeStampByDate((_a = b.pinnedAt) != null ? _a : 0) - utils$1.getTimeStampByDate((_b = a.pinnedAt) != null ? _b : 0);
        })
      );
      return {
        ...state,
        queries
      };
    }
    case "INSERT_QUERY": {
      const queries = utils$1.dedupeObjectWithId(
        [action.payload.query, ...state.queries].sort(
          (a, b) => utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt)
        )
      );
      return {
        ...state,
        queries
      };
    }
    case "DELETE_QUERY_BY_ID": {
      return {
        ...state,
        queries: [...state.queries].filter((query) => query.id !== action.payload.id)
      };
    }
    case "UPDATE_QUERY": {
      const queries = state.queries.map((m2) => {
        if (m2.id === action.payload.id) {
          return {
            ...m2,
            ...action.payload
          };
        } else {
          return m2;
        }
      });
      return {
        ...state,
        queries
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$2 = {
  queries: []
};
function reducer$3(state, action) {
  switch (action.type) {
    case "SET_DAILYNOTES": {
      const dailyNotes = getAllDailyNotes_1();
      return {
        ...state,
        dailyNotes
      };
    }
    case "SET_APP": {
      return {
        ...state,
        app: action.payload.app
      };
    }
    default: {
      return state;
    }
  }
}
const defaultState$1 = {
  dailyNotes: null,
  app: null
};
const defaultState = {
  settings: {}
};
const reducer$2 = (state = defaultState, action) => {
  switch (action.type) {
    case "SET_SETTINGS":
      return { ...state, settings: action.payload.settings };
    default:
      return state;
  }
};
const appStore = createStore(
  {
    globalState: defaultState$6,
    locationState: defaultState$5,
    memoState: defaultState$4,
    userState: defaultState$3,
    queryState: defaultState$2,
    dailyNotesState: defaultState$1,
    settingsState: defaultState
  },
  combineReducers({
    globalState: reducer$8,
    locationState: reducer$7,
    memoState: reducer$6,
    userState: reducer$5,
    queryState: reducer$4,
    dailyNotesState: reducer$3,
    settingsState: reducer$2
  })
);
const DEFAULT_MEMO_HEADING = "## Memo";
function getMemoSectionRule(heading) {
  const title = (heading != null ? heading : "").trim() || DEFAULT_MEMO_HEADING;
  const m2 = /^(#{1,6})\s/.exec(title);
  return { title, level: m2 ? m2[1].length : 0 };
}
function isMemoHeadingLine(line, rule) {
  return line.trim() === rule.title;
}
function isMemoSectionBoundary(line, rule) {
  const m2 = /^(#{1,6})\s/.exec(line);
  if (!m2) {
    return false;
  }
  return rule.level === 0 || m2[1].length <= rule.level;
}
function computeScope(lines, heading) {
  const rule = getMemoSectionRule(heading);
  const inScope = new Array(lines.length).fill(false);
  let active = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isMemoHeadingLine(line, rule)) {
      active = true;
      continue;
    }
    if (active && isMemoSectionBoundary(line, rule)) {
      active = false;
      continue;
    }
    if (active) {
      inScope[i] = true;
    }
  }
  return inScope;
}
class DailyNotesService {
  getState() {
    return appStore.getState().dailyNotesState;
  }
  getApp(app2) {
    appStore.dispatch({
      type: "SET_APP",
      payload: {
        app: app2
      }
    });
    return app2;
  }
  async getMyAllDailyNotes() {
    const dailyNotes = getAllDailyNotes_1();
    appStore.dispatch({
      type: "SET_DAILYNOTES",
      payload: {
        dailyNotes
      }
    });
    return dailyNotes;
  }
  async getDailyNoteByMemo(date) {
    const { dailyNotes } = this.getState();
    const dailyNote = getDailyNote_1(date, dailyNotes);
    return dailyNote;
  }
}
const dailyNotesService = new DailyNotesService();
async function openMemoFile(memoId, path) {
  const { vault } = appStore.getState().dailyNotesState.app;
  let file = null;
  if (path) {
    const f2 = vault.getAbstractFileByPath(require$$0.normalizePath(path));
    if (f2 instanceof require$$0.TFile)
      file = f2;
  }
  if (!file && /^\d{14,}/.test(memoId)) {
    const date = require$$0.moment(memoId.slice(0, 14), "YYYYMMDDHHmmss");
    const dailyNote = getDailyNote_1(date, dailyNotesService.getState().dailyNotes);
    if (dailyNote instanceof require$$0.TFile)
      file = dailyNote;
  }
  if (!file)
    return null;
  const content = await vault.read(file);
  return { file, lines: content.split(/\r?\n/) };
}
function findHeaderLineIdx(lines, hasId, lineHint = 0) {
  if (hasId) {
    const want = "^" + hasId;
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < lines.length; i++) {
      const l2 = lines[i];
      if (/^[-*]\s.*\^[A-Za-z0-9]{6}\s*$/.test(l2) && l2.trimEnd().endsWith(want)) {
        const d = Math.abs(i - lineHint);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
    }
    if (best !== -1)
      return best;
  }
  if (lineHint >= 0 && lineHint < lines.length && /^[-*]\s/.test(lines[lineHint])) {
    return lineHint;
  }
  return -1;
}
function scanBodyEnd(lines, headerIdx) {
  let last = headerIdx;
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const l2 = lines[i];
    if (l2.trim() === "")
      continue;
    if (l2.length - l2.trimStart().length >= 4) {
      last = i;
      continue;
    }
    break;
  }
  return last;
}
function contentToBodyLines(content) {
  if (content === "")
    return [];
  return content.split("\n").map((l2) => l2 === "" ? "" : "    " + l2);
}
async function waitForInsert(MemoContent, isTASK, insertDate) {
  const date = insertDate ? insertDate : require$$0.moment();
  const timeText = date.format("HH:mm:ss");
  const generatedId = Math.random().toString(36).slice(-6);
  const header = `${isTASK ? "- [ ] " : "- "}${timeText} ^${generatedId}`;
  const content = (MemoContent != null ? MemoContent : "").replace(/\n+$/, "");
  const bodyLines = contentToBodyLines(content);
  const blockText = bodyLines.length > 0 ? [header, ...bodyLines].join("\n") : header;
  const memoType = isTASK ? "TASK-TODO" : "JOURNAL";
  const memo2 = {
    id: "",
    content,
    deletedAt: "",
    createdAt: date.format("YYYY/MM/DD HH:mm:ss"),
    updatedAt: date.format("YYYY/MM/DD HH:mm:ss"),
    memoType,
    path: "",
    hasId: generatedId,
    linkId: ""
  };
  await writeBlockToDailyNote(date, blockText, memo2);
  return memo2;
}
async function writeBlockToDailyNote(date, blockText, memo2) {
  const { vault } = appStore.getState().dailyNotesState.app;
  let headerIdx;
  const dailyNotes = getAllDailyNotes_1();
  const existingFile = getDailyNote_1(date, dailyNotes);
  if (!existingFile) {
    const file = await utils$1.createDailyNoteCheck(date);
    const fileContents = await vault.read(file) || "";
    const inserted = insertMemoBlock(MemoHeading, blockText, fileContents);
    await vault.modify(file, inserted.content);
    headerIdx = inserted.headerIdx;
    memo2.path = file.path;
    void verifyMemoPersisted(file, blockText, memo2.hasId);
  } else {
    const fileContents = await vault.read(existingFile) || "";
    const inserted = insertMemoBlock(MemoHeading, blockText, fileContents);
    await vault.modify(existingFile, inserted.content);
    headerIdx = inserted.headerIdx;
    memo2.path = existingFile.path;
  }
  memo2.id = date.format("YYYYMMDDHHmmss") + headerIdx;
}
async function verifyMemoPersisted(file, blockText, hasId) {
  const { vault } = appStore.getState().dailyNotesState.app;
  for (const delay of [1e3, 3e3]) {
    await new Promise((resolve) => window.setTimeout(resolve, delay));
    try {
      const current = await vault.read(file);
      if (current.includes(`^${hasId}`)) {
        continue;
      }
      await vault.process(file, (data) => {
        if (data.includes(`^${hasId}`)) {
          return data;
        }
        return insertMemoBlock(MemoHeading, blockText, data).content;
      });
    } catch (error) {
      console.error("[rememo] verify memo persisted failed:", error);
      return;
    }
  }
}
function insertMemoBlock(targetString, blockText, fileContent) {
  const lines = fileContent.split(/\r?\n/);
  const blockLines = blockText.split("\n");
  const rule = getMemoSectionRule(targetString);
  if (lines.length === 1 && lines[0].trim() === "") {
    const out = [rule.title, ...blockLines];
    return { content: out.join("\n"), headerIdx: 1 };
  }
  const targetIdx = lines.findIndex((line) => isMemoHeadingLine(line, rule));
  if (targetIdx === -1) {
    return insertWithNewHeading(lines, blockLines, rule.title);
  }
  let nextHeading = -1;
  for (let i = targetIdx + 1; i < lines.length; i++) {
    if (isMemoSectionBoundary(lines[i], rule)) {
      nextHeading = i;
      break;
    }
  }
  if (nextHeading !== -1) {
    let anchor = targetIdx;
    for (let i = nextHeading - 1; i > targetIdx; i--) {
      if (lines[i].trim() !== "") {
        anchor = i;
        break;
      }
    }
    const out = [...lines.slice(0, anchor + 1), ...blockLines, ...lines.slice(anchor + 1)];
    return { content: out.join("\n"), headerIdx: anchor + 1 };
  }
  return appendAtEnd(lines, blockLines);
}
function insertWithNewHeading(lines, blockLines, title) {
  let end2 = lines.length;
  while (end2 > 0 && lines[end2 - 1].trim() === "")
    end2--;
  const out = [...lines.slice(0, end2), "", title, ...blockLines, ""];
  return { content: out.join("\n"), headerIdx: end2 + 1 };
}
function appendAtEnd(lines, blockLines) {
  const last = lines.length - 1;
  if (lines[last] === "") {
    const out2 = [...lines.slice(0, last), ...blockLines, ""];
    return { content: out2.join("\n"), headerIdx: last };
  }
  const out = [...lines, ...blockLines];
  return { content: out.join("\n"), headerIdx: lines.length };
}
async function changeMemo(memoid, content, memoType, path, hasId) {
  const loc = await openMemoFile(memoid, path);
  if (!loc) {
    throw new Error("File not found");
  }
  const hint = parseInt(memoid.slice(14));
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, isNaN(hint) ? 0 : hint);
  if (headerIdx === -1) {
    throw new Error("Memo header not found in file");
  }
  const normalized = (content != null ? content : "").replace(/\n+$/, "");
  const bodyLines = contentToBodyLines(normalized);
  const bodyEnd = scanBodyEnd(loc.lines, headerIdx);
  const before = loc.lines.slice(0, headerIdx + 1);
  const after = loc.lines.slice(bodyEnd + 1);
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, [...before, ...bodyLines, ...after].join("\n"));
  const date = require$$0.moment(memoid.slice(0, 14), "YYYYMMDDHHmmss");
  return {
    id: memoid,
    content: normalized,
    user_id: 1,
    deletedAt: "",
    createdAt: date.format("YYYY/MM/DD HH:mm:ss"),
    updatedAt: date.format("YYYY/MM/DD HH:mm:ss"),
    memoType: memoType || "JOURNAL",
    hasId: hasId || "",
    linkId: "",
    path: loc.file.path
  };
}
const DELETED_AT_VALUE_REG = /\s+deletedAt:\s*(\d{14}|\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/;
const lineHintOf = (memoid) => {
  const n2 = parseInt(memoid.slice(14));
  return isNaN(n2) ? 0 : n2;
};
async function obHideMemo(memoid, hasId, path) {
  if (!/\d{14,}/.test(memoid))
    return null;
  const loc = await openMemoFile(memoid, path);
  if (!loc)
    return null;
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, lineHintOf(memoid));
  if (headerIdx === -1)
    return null;
  const line = loc.lines[headerIdx];
  if (DELETED_AT_VALUE_REG.test(line))
    return null;
  const now = require$$0.moment();
  const deletedAtStr = " deletedAt: " + now.format("YYYY-MM-DD HH:mm:ss");
  let newLine;
  if (/\s*\^[A-Za-z0-9]{6}\s*$/.test(line)) {
    newLine = line.replace(/\s*\^([A-Za-z0-9]{6})\s*$/, deletedAtStr + " ^$1");
  } else {
    newLine = line.trimEnd() + deletedAtStr;
  }
  if (newLine === line)
    return null;
  loc.lines[headerIdx] = newLine;
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, loc.lines.join("\n"));
  return loc.file;
}
async function restoreMemo(memoid, hasId, path) {
  if (!/\d{14,}/.test(memoid))
    return null;
  const loc = await openMemoFile(memoid, path);
  if (!loc)
    return null;
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, lineHintOf(memoid));
  if (headerIdx === -1)
    return null;
  const line = loc.lines[headerIdx];
  const newLine = line.replace(DELETED_AT_VALUE_REG, "");
  if (newLine === line)
    return null;
  loc.lines[headerIdx] = newLine;
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, loc.lines.join("\n"));
  return loc.file;
}
async function deleteMemo(memoid, hasId, path) {
  if (!/\d{14,}/.test(memoid))
    return null;
  const loc = await openMemoFile(memoid, path);
  if (!loc)
    return null;
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, lineHintOf(memoid));
  if (headerIdx === -1)
    return null;
  const bodyEnd = scanBodyEnd(loc.lines, headerIdx);
  const newLines = [...loc.lines.slice(0, headerIdx), ...loc.lines.slice(bodyEnd + 1)];
  if (newLines.length === loc.lines.length)
    return null;
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, newLines.join("\n"));
  return loc.file;
}
async function toggleMemoTask(memoid, hasId, path) {
  if (!/\d{14,}/.test(memoid))
    return null;
  const loc = await openMemoFile(memoid, path);
  if (!loc)
    return null;
  const hint = parseInt(memoid.slice(14));
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, isNaN(hint) ? 0 : hint);
  if (headerIdx === -1)
    return null;
  const line = loc.lines[headerIdx];
  const mark = /^[-*]\s\[([ xX])\]/.exec(line);
  if (!mark)
    return null;
  const nextMark = mark[1] === " " ? "x" : " ";
  const newLine = line.replace(/^([-*]\s)\[[ xX]\]/, `$1[${nextMark}]`);
  if (newLine === line)
    return null;
  loc.lines[headerIdx] = newLine;
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, loc.lines.join("\n"));
  return loc.file;
}
async function toggleMemoTaskType(memoid, hasId, path) {
  if (!/\d{14,}/.test(memoid))
    return null;
  const loc = await openMemoFile(memoid, path);
  if (!loc)
    return null;
  const hint = parseInt(memoid.slice(14));
  const headerIdx = findHeaderLineIdx(loc.lines, hasId, isNaN(hint) ? 0 : hint);
  if (headerIdx === -1)
    return null;
  const line = loc.lines[headerIdx];
  let newLine;
  if (/^[-*]\s\[[ xX]\]/.test(line)) {
    newLine = line.replace(/^([-*]\s)\[[ xX]\]\s?/, "$1");
  } else if (/^[-*]\s(?=\d)/.test(line)) {
    newLine = line.replace(/^([-*]\s)(?=\d)/, "$1[ ] ");
  } else {
    return null;
  }
  if (newLine === line)
    return null;
  loc.lines[headerIdx] = newLine;
  const { vault } = appStore.getState().dailyNotesState.app;
  await vault.modify(loc.file, loc.lines.join("\n"));
  return loc.file;
}
const perFile = /* @__PURE__ */ new Map();
const listeners = /* @__PURE__ */ new Set();
const notify = () => listeners.forEach((l2) => l2());
const legacySignal = {
  report(path, count) {
    if (count === 0) {
      if (!perFile.delete(path))
        return;
    } else {
      if (perFile.get(path) === count)
        return;
      perFile.set(path, count);
    }
    notify();
  },
  replaceAll(counts) {
    perFile.clear();
    counts.forEach((count, path) => {
      if (count > 0)
        perFile.set(path, count);
    });
    notify();
  },
  total() {
    let n2 = 0;
    for (const v2 of perFile.values())
      n2 += v2;
    return n2;
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
};
var ar = {};
var cz = {};
var da$1 = {};
var de$1 = {};
var en = {
  welcome: "Welcome to the Memos",
  ribbonIconTitle: "Rememo",
  to: "to",
  monthsShort: ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."],
  weekDays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  weekDaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  year: null,
  month: null,
  "Basic Options": "Basic Options",
  "User name in Memos": "User name in Memos",
  "Set your user name here. 'Memos \u{1F60F}' By default": "Set your user name here. 'Memos \u{1F60F}' By default",
  "Insert after heading": "Insert after heading",
  "You should set the same heading below if you want to insert and process memos below the same heading.": "You should set the same heading below if you want to insert and process memos below the same heading.",
  "Allows admonitions to be created using ": "Allows admonitions to be created using ",
  "Process Memos below": "Process Memos below",
  "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.": "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.",
  "Save Memo button label": "Save Memo button label",
  "The text shown on the save Memo button in the UI. 'NOTEIT' by default.": "The text shown on the save Memo button in the UI. 'NOTEIT' by default.",
  "Focus on editor when open memos": "Focus on editor when open memos",
  "Focus on editor when open memos. Focus by default.": "Focus on editor when open memos. Focus by default.",
  "Open daily memos with open memos": "Open daily memos with open memos",
  "Open daily memos with open memos. Open by default.": "Open daily memos with open memos. Open by default.",
  "Open Memos when obsidian opens": "Open Memos when obsidian opens",
  "When enable this, Memos will open when Obsidian opens. False by default.": "When enable this, Memos will open when Obsidian opens. False by default.",
  "Hide done tasks in Memo list": "Hide done tasks in Memo list",
  "Hide all done tasks in Memo list. Show done tasks by default.": "Hide all done tasks in Memo list. Show done tasks by default.",
  "Send memo by Enter key": "Send memo by Enter key",
  "When enabled, pressing Enter sends the memo and Ctrl/Cmd+Enter inserts a new line. Off by default.": "When enabled, pressing Enter sends the memo and Ctrl/Cmd+Enter inserts a new line. Off by default.",
  "Advanced Options": "Advanced Options",
  "UI language for date": "UI language for date",
  "Translates the date UI language. Only 'en' and 'zh' are available.": "Translates the date UI language. Only 'en' and 'zh' are available.",
  "Default prefix": "Default prefix",
  "Time display format": "Time display format",
  "Content font size": "Content font size",
  "Font size of memo content inside Rememo only. Does not affect your notes.": "Font size of memo content inside Rememo only. Does not affect your notes.",
  "Follow Obsidian": "Follow Obsidian",
  "Time display format description": "Time in the UI: HH:mm:ss (with seconds, default) or HH:mm (without seconds). This option only affects display - data in your note files is never modified.",
  "Set the default prefix when create memo, 'List' by default.": "Set the default prefix when create memo, 'List' by default.",
  "Default insert date format": "Default insert date format",
  "Set the default date format when insert date by @, 'Tasks' by default.": "Set the default date format when insert date by @, 'Tasks' by default.",
  "Default editor position on mobile": "Default editor position on mobile",
  "Set the default editor position on Mobile, 'Top' by default.": "Set the default editor position on Mobile, 'Top' by default.",
  "Use button to show editor on mobile": "Use button to show editor on mobile",
  "Set a float button to call editor on mobile. Only when editor located at the bottom works.": "Set a float button to call editor on mobile. Only when editor located at the bottom works.",
  "Show Time When Copy Results": "Show Time When Copy Results",
  "Show time when you copy results, like 12:00. Copy time by default.": "Show time when you copy results, like 12:00. Copy time by default.",
  "Show Date When Copy Results": "Show Date When Copy Results",
  "Show date when you copy results, like [[2022-01-01]]. Copy date by default.": "Show date when you copy results, like [[2022-01-01]]. Copy date by default.",
  "Add Blank Line Between Different Date": "Add Blank Line Between Different Date",
  "Add blank line when copy result with date. No blank line by default.": "Add blank line when copy result with date. No blank line by default.",
  "Share Options": "Share Options",
  "Share Memos Image Footer Start": "Share Memos Image Footer Start",
  "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default": "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default",
  "Share Memos Image Footer End": "Share Memos Image Footer End",
  "Set anything you want here. '\u270D\uFE0F Rememo' By default": "Set anything you want here. '\u270D\uFE0F Rememo' By default",
  "Save Shared Image To Folder For Mobile": "Save Shared Image To Folder For Mobile",
  "Save image to folder for mobile. False by Default": "Save image to folder for mobile. False by Default",
  "Say Thank You": "Say Thank You",
  Donate: "Donate",
  "If you like this plugin, consider donating to support continued development:": "If you like this plugin, consider donating to support continued development:",
  "File Name of Recycle Bin": "File Name of Recycle Bin",
  "Set the filename for recycle bin. 'delete' By default": "Set the filename for recycle bin. 'delete' By default",
  "File Name of Query File": "File Name of Query File",
  "Set the filename for query file. 'query' By default": "Set the filename for query file. 'query' By default",
  "Use Tags In Vault": "Use Tags In Vault",
  "Use tags in vault rather than only in Memos. False by default.": "Use tags in vault rather than only in Memos. False by default.",
  "Hide Memos With References In List": "Hide Memos With References In List",
  "Hide referenced memos in the main list (they are shown under the memo they reference). They still appear when searching/filtering. True by default.": "Hide referenced memos in the main list (they are shown under the memo they reference). They still appear when searching/filtering. True by default.",
  REFS: "REFERENCES",
  "Reference target deleted": "Reference target deleted",
  Reply: "Reply",
  "Reply to this memo": "Reply to this memo",
  "Reply to": "Reply to",
  "Reference a memo": "Reference a memo",
  "Search memos...": "Search memos...",
  "No memos found": "No memos found",
  Cancel: "Cancel",
  "Ready to convert image into background": "Ready to convert image into background",
  List: "List",
  Task: "Task",
  Top: "Top",
  Bottom: "Bottom",
  TAG: "TAG",
  MEMO: "MEMO",
  DAY: "DAY",
  QUERY: "FILTERS",
  EDIT: "EDIT",
  PIN: "PIN",
  UNPIN: "UNPIN",
  DELETE: "DELETE",
  "CONFIRM\uFF01": "CONFIRM\uFF01",
  "CREATE FILTER": "CREATE FILTER",
  Settings: "Settings",
  "Recycle bin": "Recycle bin",
  "Enable Recycle Bin": "Enable Recycle Bin",
  "Memo": "Memo",
  "List & Sidebar": "List & Sidebar",
  "Startup & Opening": "Startup & Opening",
  "Memo heading": "Memo heading",
  "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo": "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo",
  "Show Heat Map": "Show Heat Map",
  "Whether to show the usage heat map in the sidebar. True by default.": "Whether to show the usage heat map in the sidebar. True by default.",
  "Start day of week": "Start day of week",
  "The first day of each column in the heat map. Sunday by default.": "The first day of each column in the heat map. Sunday by default.",
  "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.": "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.",
  "DELETE FOREVER?": "DELETE FOREVER?",
  "Delete memo": "Delete memo",
  "This memo has {count} references.": "This memo has {count} references.",
  "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.": "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.",
  "Delete memo + {count} references": "Delete memo + {count} references",
  "Delete only this memo": "Delete only this memo",
  "Deleted memos can be restored from the recycle bin.": "Deleted memos can be restored from the recycle bin.",
  "Recycle bin is off: this cannot be undone.": "Recycle bin is off: this cannot be undone.",
  "Audit data": "Audit data",
  "About Me": "About Me",
  "Fetching data...": "Fetching data...",
  "Here is No Zettels.": "Here is No Zettels.",
  "Frequently Used Tags": "Frequently Used Tags",
  "Flat view": "Flat view",
  "Tree view": "Tree view",
  "What do you think now...": "What do you think now...",
  READ: "READ",
  MARK: "MARK",
  SHARE: "SHARE",
  SOURCE: "SOURCE",
  RESTORE: "RESTORE",
  "Mark as done": "Mark as done",
  "Mark as todo": "Mark as todo",
  "TURN INTO TASK": "TURN INTO TASK",
  "TURN INTO MEMO": "TURN INTO MEMO",
  "DELETE AT": "DELETE AT",
  "Noooop!": "Noooop!",
  "All Data is Loaded \u{1F389}": "All caught up \u{1F389}",
  "Quick filter": "Quick filter",
  "Open mode": "Open mode",
  "Filter list": "Filter list",
  "Random mode": "Random mode",
  "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.": "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.",
  Shuffle: "Shuffle",
  "True random": "True random",
  "Random sound": "Random sound",
  "Play a dice sound when drawing a random memo.": "Play a dice sound when drawing a random memo.",
  "Task & switch sounds": "Task & switch sounds",
  "Play sounds when checking tasks and switching between list and task mode.": "Play sounds when checking tasks and switching between list and task mode.",
  "Task sound volume": "Task sound volume",
  "Volume of the task check and uncheck sounds.": "Volume of the task check and uncheck sounds.",
  "Switch sound volume": "Switch sound volume",
  "Volume of the sound when switching between list and task mode.": "Volume of the sound when switching between list and task mode.",
  AND: "AND",
  OR: "OR",
  Calendar: "Calendar",
  "Display in": "Display in",
  Sidebar: "Sidebar",
  "No quick filters yet": "No quick filters yet",
  "Has references": "Has references",
  "Has images": "Has images",
  "Has links": "Has links",
  "Has wiki links": "Has wiki links",
  "No tags": "No tags",
  "Open tasks": "Open tasks",
  "Done tasks": "Done tasks",
  "Date range": "Date range",
  Today: "Today",
  "Last 7 days": "Last 7 days",
  "This month": "This month",
  "Filter this month": "Filter this month",
  "Filter this year": "Filter this year",
  TYPE: "TYPE",
  LINKED: "LINKED",
  SORT_DESC: "Newest first",
  SORT_ASC: "Oldest first",
  "NO TAGS": "NO TAGS",
  "HAS LINKS": "HAS LINKS",
  "HAS IMAGES": "HAS IMAGES",
  INCLUDE: "INCLUDE",
  EXCLUDE: "EXCLUDE",
  TEXT: "TEXT",
  IS: "IS",
  ISNOT: "ISNOT",
  SELECT: "SELECT",
  "ADD FILTER TERMS": "ADD FILTER TERMS",
  FILTER: "FILTER",
  TITLE: "TITLE",
  "CREATE QUERY": "NEW FILTER",
  "EDIT QUERY": "EDIT FILTER",
  MATCH: "MATCH",
  TIMES: "TIMES",
  "Share Memo Image": "Share Memo Image",
  "\u2197Click the button to save": "\u2197Click the button to save",
  "Image is generating...": "Image is generating...",
  "Image is loading...": "Image is loading...",
  "\u{1F61F} Cannot load image, image link maybe broken": "\u{1F61F} Cannot load image, image link maybe broken",
  "CANCEL EDIT": "CANCEL EDIT",
  "Write to date": "Write to date",
  "Write on": "Write on",
  "Back to now": "Back to now",
  Home: "Home",
  "Random memo": "Random memo",
  "Data tools": "Data tools",
  "Data Audit": "Data Audit",
  "Open the audit page to inspect and migrate memo data in daily notes.": "Open the audit page to inspect and migrate memo data in daily notes.",
  "Draw another": "Draw another",
  "Open the daily note": "Open the daily note",
  "No memo found": "No memo found",
  Today: "Today",
  Time: "Time",
  "LINK TO THE": "LINK TO THE",
  "Mobile Options": "Mobile Options",
  "Experimental Options": "Experimental Options",
  "Don't support web image yet, please input image path in vault": "Don't support web image yet, please input image path in vault",
  "Background Image in Dark Theme": "Background Image in Dark Theme",
  "Background Image in Light Theme": "Background Image in Light Theme",
  'Set background image in dark theme. Set something like "Daily/one.png"': 'Set background image in dark theme. Set something like "Daily/one.png"',
  'Set background image in light theme. Set something like "Daily/one.png"': 'Set background image in light theme. Set something like "Daily/one.png"',
  'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default': 'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default',
  "Default Memo Composition": "Default Memo Composition",
  "Show tasks label near the time text. False by default": "Show tasks label near the time text. False by default",
  "Please Open Memos First": "Please Open Memos First",
  DATE: "DATE",
  OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED: "OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED",
  BEFORE: "BEFORE",
  AFTER: "AFTER",
  "You can comment on memos. False by default": "You can comment on memos. False by default",
  Import: "Import",
  "TITLE CANNOT BE NULL!": "TITLE CANNOT BE NULL!",
  "FILTER CANNOT BE NULL!": "FILTER CANNOT BE NULL!",
  "You should install Dataview Plugin ver 0.5.9 or later to use this feature.": "You should install Dataview Plugin ver 0.5.9 or later to use this feature.",
  "Fetch Error": "\u{1F62D} Fetch Error",
  "Copied to clipboard Successfully": "Copied to clipboard Successfully",
  "Check if you opened Daily Notes Plugin Or Periodic Notes Plugin": "Check if you opened Daily Notes Plugin Or Periodic Notes Plugin",
  "Please finish the last filter setting first": "Please finish the last filter setting first",
  "Close Memos Successfully": "Close Memos Successfully",
  "Insert as Memo": "Insert as Memo",
  "Insert file as memo content": "Insert file as memo content",
  "Image load failed": "Image load failed",
  "Content cannot be empty": "Content cannot be empty",
  "Unable to create new file.": "Unable to create new file.",
  "Failed to fetch deleted memos: ": "Failed to fetch deleted memos: ",
  "RESTORE SUCCEED": "RESTORE SUCCEED",
  "Save Memo button icon": "Save Memo button icon",
  "The icon shown on the save Memo button in the UI.": "The icon shown on the save Memo button in the UI.",
  "Fetch Memos From Particular Notes": "Fetch Memos From Particular Notes",
  'You can set any Dataview Query for memos to fetch it. All memos in those notes will show on list. "#memo" by default': 'You can set any Dataview Query for memos to fetch it. All memos in those notes will show on list. "#memo" by default',
  "Allow Memos to Fetch Memo from Notes": "Allow Memos to Fetch Memo from Notes",
  "Use Memos to manage all memos in your notes, not only in daily notes. False by default": "Use Memos to manage all memos in your notes, not only in daily notes. False by default",
  "Always show memo comments on memos. False by default": "Always show memo comments on memos. False by default",
  "You didn't set folder for daily notes in both periodic-notes and daily-notes plugins.": "You didn't set folder for daily notes in both periodic-notes and daily-notes plugins.",
  "Please check your daily note plugin OR periodic notes plugin settings": "Please check your daily note plugin OR periodic notes plugin settings",
  "Use Which Plugin's Default Configuration": "Use Which Plugin's Default Configuration",
  "Memos use the plugin's default configuration to fetch memos from daily, 'Daily' by default.": "Memos use the plugin's default configuration to fetch memos from daily, 'Daily' by default.",
  Daily: "Daily",
  "Always Show Leaf Sidebar on PC": "Always Show Leaf Sidebar on PC",
  "Show left sidebar on PC even when the leaf width is less than 875px. False by default.": "Show left sidebar on PC even when the leaf width is less than 875px. False by default.",
  "You didn't set format for daily notes in both periodic-notes and daily-notes plugins.": "You didn't set format for daily notes in both periodic-notes and daily-notes plugins.",
  "Previous page": "Previous page",
  "Next page": "Next page",
  "Type Here": "Type Here",
  TagTipFirst: "Input ",
  TagTipSecond: "to create a tag...",
  "Failed to save: ": "Failed to save: ",
  "Auto-clean Recycle Bin": "Auto-clean Recycle Bin",
  "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.": "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.",
  "Never delete": "Never delete",
  "7 days": "7 days",
  "30 days": "30 days",
  "90 days": "90 days",
  "180 days": "180 days",
  "Auto-cleaned {N} expired memos from the recycle bin": "Auto-cleaned {N} expired memos from the recycle bin",
  "Send sound": "Send sound",
  "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.": "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.",
  "Built-in (card deal)": "Built-in (card deal)",
  "Custom path": "Custom path",
  "Not played": "Not played",
  "Sound file path": "Sound file path",
  "Enter a vault-relative path (e.g. assets/send.mp3).": "Enter a vault-relative path (e.g. assets/send.mp3).",
  Preview: "Preview",
  "Failed to play the sound: ": "Failed to play the sound: ",
  "Tag position": "Tag position",
  "Show tags at the bottom of the card, or keep them where they appear in the text.": "Show tags at the bottom of the card, or keep them where they appear in the text.",
  "In place": "In place",
  "What needs doing...": "What needs doing...",
  Afdian: "Afdian",
  "Data health check": "\u{1FA7A} Data health check",
  "Scans your daily notes for structural problems and for memos written by the old Memos plugin. Files are backed up before anything is written.": "Scans your daily notes for structural problems and for memos written by the old Memos plugin. Files are backed up before anything is written.",
  "Recently fixed": "\u2705 Recently fixed",
  Clear: "Clear",
  "Re-scan": "Re-scan",
  "Migrate all legacy files ({n})": "Migrate all legacy files ({n})",
  "Auto-fix all ({n})": "Auto-fix all ({n})",
  "{files} files \xB7 {lines} memos \xB7 {issues} issues": "{files} files \xB7 {lines} memos \xB7 {issues} issues",
  " (incl. {n} legacy-format files)": " (incl. {n} legacy-format files)",
  " ({n} auto-fixable)": " ({n} auto-fixable)",
  "Scanning\u2026 {done}/{total}": "Scanning\u2026 {done}/{total}",
  "Working\u2026": "Working\u2026",
  "No problems found \u{1F389}": "No problems found \u{1F389}",
  "{n} errors": "{n} errors",
  "{n} memos": "{n} memos",
  "Migrate file": "Migrate file",
  "Migrating\u2026": "Migrating\u2026",
  "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.": "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.",
  "{rule} \u2014 fix to:": "{rule} \u2014 fix to:",
  "Fix this line": "Fix this line",
  View: "View",
  Ignore: "Ignore",
  "Fix all": "Fix all",
  "Scan failed: ": "Scan failed: ",
  "Migration failed: ": "Migration failed: ",
  "no auto-fixable issues": "no auto-fixable issues",
  "cannot auto-fix further \u2014 the remaining issues need manual work or a migration": "cannot auto-fix further \u2014 the remaining issues need manual work or a migration",
  "fix-round limit reached; re-scan to check what is left": "fix-round limit reached; re-scan to check what is left",
  "Migration done: {n} entries converted": "Migration done: {n} entries converted",
  "Migrated all: {files} files \xB7 {n} entries converted": "Migrated all: {files} files \xB7 {n} entries converted",
  ", {n} cross-day comments moved to their daily notes": ", {n} cross-day comments moved to their daily notes",
  ", {n} deleted comments dropped": ", {n} deleted comments dropped",
  ", {n} entries kept as-is (could not be mapped)": ", {n} entries kept as-is (could not be mapped)",
  ", failed: {list}": ", failed: {list}",
  ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.": ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.",
  ". Backups are in .rememo-backup/migrate-*.": ". Backups are in .rememo-backup/migrate-*.",
  "Nothing to migrate ({n} lines lack a time and need manual work).": "Nothing to migrate ({n} lines lack a time and need manual work).",
  "This file has no legacy-format lines \u2014 no migration needed.": "This file has no legacy-format lines \u2014 no migration needed.",
  "Legacy <br> line breaks": "Legacy <br> line breaks",
  "Duplicate ^id": "Duplicate ^id",
  "Legacy format row": "Legacy format row",
  "Legacy 14-digit timestamp": "Legacy 14-digit timestamp",
  "Missing ^id": "Missing ^id",
  "This line contains the legacy <br> line-break encoding. The old single-line format is retired: <br> cannot express block-level Markdown, and it reads badly in the file itself. The fix is not line-by-line \u2014 migrate the whole file to the new card-block format.": "This line contains the legacy <br> line-break encoding. The old single-line format is retired: <br> cannot express block-level Markdown, and it reads badly in the file itself. The fix is not line-by-line \u2014 migrate the whole file to the new card-block format.",
  "This top-level line is not a card heading (an old single-line memo, or text written by hand), so Rememo does not render it. Fix: use the migrate button on this file to convert everything at once \u2014 a backup is taken automatically and old comments fold into their parent card.": "This top-level line is not a card heading (an old single-line memo, or text written by hand), so Rememo does not render it. Fix: use the migrate button on this file to convert everything at once \u2014 a backup is taken automatically and old comments fold into their parent card.",
  "The same ^id appears more than once in this file. ^id is the persistent key of a memo or comment: duplicates make comments, the recycle bin and references ambiguous. Fix: keep the first occurrence and give later duplicates a fresh random ^id.": "The same ^id appears more than once in this file. ^id is the persistent key of a memo or comment: duplicates make comments, the recycle bin and references ambiguous. Fix: keep the first occurrence and give later duplicates a fresh random ^id.",
  "The line starts with a legacy 14-digit timestamp (YYYYMMDDHHmmss). Times are stored as HH:mm:ss \u2014 the old reader keeps asking to rewrite it. Fix: replace only the timestamp, keeping the content and the ^id.": "The line starts with a legacy 14-digit timestamp (YYYYMMDDHHmmss). Times are stored as HH:mm:ss \u2014 the old reader keeps asking to rewrite it. Fix: replace only the timestamp, keeping the content and the ^id.",
  "This list line has no trailing ^id. Without a persistent block id, a line cannot be edited, commented on, recycled or referenced once its line number changes. Fix: append a 6-character ^id.": "This list line has no trailing ^id. Without a persistent block id, a line cannot be edited, commented on, recycled or referenced once its line number changes. Fix: append a 6-character ^id.",
  "contains {n} <br>; {m} lines affected in this file \u2014 migrate the whole file": "contains {n} <br>; {m} lines affected in this file \u2014 migrate the whole file",
  "legacy-format row: a whole-file migration converts it into a card block": "legacy-format row: a whole-file migration converts it into a card block",
  "first seen at line {n}": "first seen at line {n}",
  "Your old memos are still here": "Your old memos are still here",
  "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.": "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.",
  "Open data health check": "Open data health check"
};
var enGB = {};
var es = {};
var fr = {
  welcome: "Bienvenue dans M\xE9mo !",
  ribbonIconTitle: "M\xE9mos",
  monthsShort: ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."],
  weekDays: ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
  weekDaysShort: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"],
  to: "\xE0",
  year: null,
  month: null,
  "Basic Options": "Options basique",
  "User name in Memos": "Username dans M\xE9mos",
  "Set your user name here. 'Memos \u{1F60F}' By default": "D\xE9finissez votre username ici. D\xE9faut : 'Memo \u{1F60F}'",
  "Insert after heading": "Ins\xE9rer apr\xE8s le titre",
  "You should set the same heading below if you want to insert and process memos below the same heading.": "Vous devez d\xE9finir le m\xEAme titre en-dessous si vous voulez ins\xE9rer et traiter des m\xE9mos sous le m\xEAme titre.",
  "Allows admonitions to be created using ": "Permet de cr\xE9er des admonitions en utilisant",
  "Process Memos below": "Ins\xE9rer M\xE9mo sous",
  "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.": "Seulement les entr\xE9e sous cette section/phrase dans vos notes seront consid\xE9r\xE9s. S'il n'existe pas, aucune notes ne sera trait\xE9 pour ce fichier.",
  "Save Memo button label": "Titre du bouton de sauvegarde",
  "The text shown on the save Memo button in the UI. 'NOTEIT' by default.": "Le texte affich\xE9 sur le bouton de sauvegarde dans l'UI. D\xE9faut : 'NOTEIT'",
  "Focus on editor when open memos": "Focus sur l'\xE9diteur lors de l'ouverture du m\xE9mo.",
  "Focus on editor when open memos. Focus by default.": "Focus sur l'\xE9diteur lors de l'ouverture du m\xE9mo. Focus par d\xE9faut.",
  "Open daily memos with open memos": "Ouvrir les m\xE9mos quotidiens quand m\xE9mo est ouvert.",
  "Open daily memos with open memos. Open by default.": "Ouvrir les m\xE9mos quotidiens quand m\xE9mo est ouvert.",
  "Open Memos when obsidian opens": "Ouvrir M\xE9mo quand Obsidian est ouvert.",
  "When enable this, Memos will open when Obsidian opens. False by default.": "Quand activ\xE9, Memo sera ouvert quand Obsidian \xE0 l'ouverture d'Obsidian. D\xE9sactiv\xE9 par d\xE9faut.",
  "Hide done tasks in Memo list": "Masquer les t\xE2ches accomplies dans la liste des m\xE9mos.",
  "Hide all done tasks in Memo list. Show done tasks by default.": "Masquer les t\xE2ches accomplies dans les m\xE9mos. Affiche les t\xE2ches accomplies par d\xE9faut.",
  "Advanced Options": "Options avanc\xE9es",
  "UI language for date": "Langue de l'UI pour la date",
  "Translates the date UI language. Only 'en' and 'zh' are available.": "Traduit la langue des dates dans l'UI. Seuls 'en', 'fr' et 'zh' sont disponibles. ",
  "Default prefix": "Pr\xE9fix par d\xE9faut.",
  "Set the default prefix when create memo, 'List' by default.": "D\xE9finit le pr\xE9fix par d\xE9faut lors de la cr\xE9ation d'un m\xE9mo. D\xE9fault : 'Liste'",
  "Default insert date format": "Format de la date ins\xE9r\xE9e par d\xE9faut.",
  "Default editor position on mobile": "Position par d\xE9faut de l'\xE9diteur sur mobile.",
  "Set the default date format when insert date by @, 'Tasks' by default.": "D\xE9finit le format de la date par d\xE9faut lors de l'insertion de la date par @. D\xE9faut : 'T\xE2ches'.",
  "Set the default editor position on Mobile, 'Top' by default.": "Position par d\xE9faut de l'\xE9diteur sur le mobile. D\xE9faut : 'Haut'.",
  "Use button to show editor on mobile": "Utilisation du bouton pour afficher l'\xE9diteur sur le mobile.",
  "Show Time When Copy Results": "Aficher l'heure quand les r\xE9sultats sont copi\xE9s",
  "Set a float button to call editor on mobile. Only when editor located at the bottom works.": "Place un bouton flottant pour appeler l'\xE9diteur sur mobile. Fonctionne uniquement quand l'\xE9diteur est plac\xE9 en bas.",
  "Show time when you copy results, like 12:00. Copy time by default.": "Affiche l'heure quand les r\xE9sultats sont copi\xE9s, comme '12:00'. Copie l'heure par d\xE9faut",
  "Show Date When Copy Results": "Affiche la date quand les r\xE9sultats sont copi\xE9s",
  "Show date when you copy results, like [[2022-01-01]]. Copy date by default.": "Affiche la date quand les r\xE9sultats sont copi\xE9s, comme [[2022-01-01]]. Par d\xE9faut, copie la date.",
  "Add Blank Line Between Different Date": "Ajoute une ligne entre les diff\xE9rentes dates.",
  "Add blank line when copy result with date. No blank line by default.": "Ajoute une ligne lors de la copie du r\xE9sultat avec la date. Pas de ligne par d\xE9faut.",
  "Share Options": "Options de partage",
  "Share Memos Image Footer Start": "D\xE9but du pied de page \u2014 Partage de m\xE9mo de m\xE9mos",
  "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default": "D\xE9finissez ce que vous voulez ici, utilisez {MemosNum} pour afficher le nombre de m\xE9mos, {UsedDay} pour les jours. Par d\xE9faut : '{MemosNum} Memos {UsedDay} Days.",
  "Share Memos Image Footer End": "Fin du pied de page \u2014 Partage de m\xE9mo",
  "Set anything you want here, use {UserName} as your username. '\u270D\uFE0F By {UserName}' By default": "D\xE9finissez ce que vous voulez ici. Utilisez {UserName} comme username. Par d\xE9faut : '\u270D\uFE0F By {UserName}'",
  "Save Shared Image To Folder For Mobile": "Sauvegarde des images partag\xE9s dans un dossier sur mobile.",
  "Save image to folder for mobile. False by Default": "Sauvegarder les images dans un dossier sur mobile. D\xE9sactiv\xE9 par d\xE9faut.",
  "Say Thank You": "Dites Merci",
  Donate: "Faire un don",
  "If you like this plugin, consider donating to support continued development:": "Si vous aimez ce plugin, envisagez de faire un don pour soutenir le d\xE9veloppement continu :",
  "File Name of Recycle Bin": "Nom de la corbeille",
  "Set the filename for recycle bin. 'delete' By default": "D\xE9finition du nom de la poubelle. D\xE9faut : 'Delete'",
  "Set the filename for query file. 'query' By default": "D\xE9finit le nom de fichier pour les requ\xEAte. D\xE9faut : 'Query'",
  "Use Tags In Vault": "Utiliser des tags dans le Coffre",
  "Use tags in vault rather than only in Memos. False by default.": "Utiliser des tags du coffre plut\xF4t que ceux que seulement dans M\xE9mo. D\xE9sactiv\xE9 par d\xE9faut.",
  "Ready to convert image into background": "Pr\xEAt pour convertir des image en arri\xE8re-plan.",
  List: "Liste",
  Task: "T\xE2che",
  Top: "Haut",
  Bottom: "Bas",
  TAG: "TAG",
  MEMO: "MEMO",
  DAY: "JOUR",
  QUERY: "FILTRES",
  EDIT: "EDITER",
  PIN: "PIN",
  UNPIN: "\xC9PINGLER",
  DELETE: "DES\xC9PINGLER",
  "CONFIRM\uFF01": "CONFIRMER \uFF01",
  "CREATE FILTER": "CR\xC9ER FILTRE",
  Settings: "Param\xE8tres",
  "Recycle bin": "Corbeille",
  "Enable Recycle Bin": "Activer la corbeille",
  "Memo": "M\xE9mo",
  "List & Sidebar": "Liste et barre lat\xE9rale",
  "Startup & Opening": "D\xE9marrage et ouverture",
  "Memo heading": "Titre de la section M\xE9mo",
  "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo": "Les nouveaux m\xE9mos sont \xE9crits sous ce titre, et seuls les \xE9l\xE9ments sous celui-ci sont lus. S'il est absent, il sera cr\xE9\xE9 automatiquement. Par d\xE9faut : ## Memo",
  "Show Heat Map": "Afficher la carte de chaleur",
  "Whether to show the usage heat map in the sidebar. True by default.": "Afficher la carte de chaleur d'utilisation dans la barre lat\xE9rale. Activ\xE9 par d\xE9faut.",
  "Start day of week": "Premier jour de la semaine",
  "The first day of each column in the heat map. Sunday by default.": "Premier jour de chaque colonne de la carte de chaleur. Dimanche par d\xE9faut.",
  "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.": "Lorsque cette option est d\xE9sactiv\xE9e, supprimer un m\xE9mo le retire d\xE9finitivement au lieu de le d\xE9placer dans la corbeille. Les m\xE9mos d\xE9j\xE0 dans la corbeille sont conserv\xE9s et r\xE9apparaissent lorsque cette option est r\xE9activ\xE9e.",
  "DELETE FOREVER?": "SUPPRIMER D\xC9FINITIVEMENT ?",
  "Delete memo": "Supprimer le m\xE9mo",
  "This memo has {count} references.": "Ce m\xE9mo a {count} r\xE9f\xE9rences.",
  "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.": "Si vous supprimez uniquement ce m\xE9mo, ses r\xE9f\xE9rences restent dans vos notes quotidiennes mais disparaissent de la liste. Les supprimer ensemble les retire aussi.",
  "Delete memo + {count} references": "Supprimer le m\xE9mo + {count} r\xE9f\xE9rences",
  "Delete only this memo": "Supprimer uniquement ce m\xE9mo",
  "Deleted memos can be restored from the recycle bin.": "Les m\xE9mos supprim\xE9s peuvent \xEAtre restaur\xE9s depuis la corbeille.",
  "Recycle bin is off: this cannot be undone.": "La corbeille est d\xE9sactiv\xE9e : cette action est irr\xE9versible.",
  "About Me": "\xC0 propos de moi",
  "Fetching data...": "R\xE9cup\xE9ration des donn\xE9es...",
  "Here is No Zettels.": "Il n'y a pas de Zettels.",
  "Frequently Used Tags": "Tags fr\xE9quemment utilis\xE9s",
  "Flat view": "Vue \xE0 plat",
  "Tree view": "Vue arborescente",
  "What do you think now...": "Que pensez-vous maintenant...",
  READ: "LU",
  MARK: "MARQUER",
  SHARE: "PARTAGER",
  SOURCE: "SOURCE",
  RESTORE: "RESTAURER",
  "DELETE AT": "SUPPRIMER",
  "Noooop!": "Noooop!",
  "All Data is Loaded \u{1F389}": "C\u2019est tout \u{1F389}",
  "Quick filter": "Filtre rapide",
  "Open mode": "Mode d\u2019ouverture",
  "Filter list": "Filtrer la liste",
  "Random mode": "Mode al\xE9atoire",
  "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.": "M\xE9langer : tirage sans r\xE9p\xE9tition jusqu\u2019\xE0 \xE9puisement, puis nouveau m\xE9lange. Al\xE9atoire pur : chaque tirage est ind\xE9pendant et des r\xE9p\xE9titions sont possibles.",
  Shuffle: "M\xE9langer",
  "True random": "Al\xE9atoire pur",
  "Random sound": "Son al\xE9atoire",
  "Play a dice sound when drawing a random memo.": "Lance un son de d\xE9 quand vous tirez un m\xE9mo al\xE9atoire.",
  "Task & switch sounds": "Sons de t\xE2che et de bascule",
  "Play sounds when checking tasks and switching between list and task mode.": "Joue un son lors du cochage des t\xE2ches et du passage entre les modes liste et t\xE2che.",
  "Task sound volume": "Volume du son de t\xE2che",
  "Volume of the task check and uncheck sounds.": "Volume des sons de cochage et de d\xE9cochage des t\xE2ches.",
  "Switch sound volume": "Volume du son de bascule",
  "Volume of the sound when switching between list and task mode.": "Volume du son lors du passage entre les modes liste et t\xE2che.",
  TYPE: "TYPE",
  LINKED: "LIEN",
  SORT_DESC: "Plus r\xE9cents",
  SORT_ASC: "Plus anciens",
  "NO TAGS": "PAS DE TAGS",
  "HAS LINKS": "A DES LIENS",
  "HAS IMAGES": "A DES IMAGES",
  INCLUDE: "INCLUS",
  EXCLUDE: "EXCLUS",
  TEXT: "TEXTE",
  IS: "EST",
  ISNOT: "N'EST PAS",
  SELECT: "SELECTION",
  "ADD FILTER TERMS": "AJOUTER DES TERMES FILTR\xC9",
  FILTER: "FILTRE",
  TITLE: "TITRE",
  "CREATE QUERY": "CR\xC9ER UNE RECHERCHE",
  "EDIT QUERY": "\xC9DITER UNE RECHERCHE",
  MATCH: "MATCH",
  TIMES: "HEURE",
  "Share Memo Image": "Partager un m\xE9mo image",
  "\u2197Click the button to save": "\u2197Clique pour sauvegarder",
  "Image is generating...": "G\xE9n\xE9ration de l'image...",
  "Image is loading...": "Image en chargement...",
  "\u{1F61F} Cannot load image, image link maybe broken": "\u{1F61F} Impossible de charger l'image, le lien peut \xEAtre bris\xE9",
  "CANCEL EDIT": "ANNULER L'\xC9DITION",
  "LINK TO THE": "LIENS \xC0",
  "Mobile Options": "Options mobile",
  "Don't support web image yet, please input image path in vault": "Ne supporte pas les images webs. Merci d'ins\xE9rer le chemin de l'image depuis le coffre.",
  "Background Image in Dark Theme": "Image de fond en th\xE8me sombre",
  "Background Image in Light Theme": "Image de fond en th\xE8me clair",
  'Set background image in dark theme. Set something like "Daily/one.png"': "D\xE9finir l'image de fond en th\xE8me sombre. D\xE9finir 'Daily/one.png' par exemple.",
  'Set background image in light theme. Set something like "Daily/one.png"': "D\xE9finir l'image de fond en th\xE8me clair. D\xE9finir 'Daily/one.png' par exemple.",
  'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default': 'D\xE9finir la composition par d\xE9faut du m\xE9mo, vous devez utiliser {TIME} comme "HH:mm" et {CONTENT} comme contenu. "{TIME} {CONTENT}" par d\xE9faut',
  "Default Memo Composition": "Composition par d\xE9faut du m\xE9mo",
  "Show Tasks Label": "Afficher les \xE9tiquettes des t\xE2ches",
  "Show tasks label near the time text. False by default": "Afficher les \xE9tiquettes des t\xE2ches \xE0 c\xF4t\xE9 du texte horaire. D\xE9sactiv\xE9 par d\xE9faut.",
  "Please Open Memos First": "Merci d'ouvrir les m\xE9mos en premier",
  "Previous page": "Page pr\xE9c\xE9dente",
  "Next page": "Page suivante",
  "Type Here": "Saisissez ici",
  TagTipFirst: "Saisissez ",
  TagTipSecond: "pour cr\xE9er une \xE9tiquette...",
  "Failed to save: ": "\xC9chec de l'enregistrement : ",
  "Auto-clean Recycle Bin": "Nettoyage auto de la corbeille",
  "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.": "Supprime d\xE9finitivement les m\xE9mos pr\xE9sents dans la corbeille au-del\xE0 de la p\xE9riode de conservation. Action irr\xE9versible.",
  "Never delete": "Ne jamais supprimer",
  "7 days": "7 jours",
  "30 days": "30 jours",
  "90 days": "90 jours",
  "180 days": "180 jours",
  "Auto-cleaned {N} expired memos from the recycle bin": "Corbeille : {N} m\xE9mos expir\xE9s supprim\xE9s d\xE9finitivement",
  "Send sound": "Son d'envoi",
  "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.": "Joue un son lorsqu'un nouveau m\xE9mo est envoy\xE9. Choisissez le son int\xE9gr\xE9 ou votre propre fichier audio.",
  "Built-in (card deal)": "Int\xE9gr\xE9 (carte distribu\xE9e)",
  "Custom path": "Chemin personnalis\xE9",
  "Not played": "Aucun son",
  "Sound file path": "Chemin du fichier son",
  "Enter a vault-relative path (e.g. assets/send.mp3).": "Indiquez un chemin relatif au coffre (ex. : assets/send.mp3).",
  Preview: "\xC9couter",
  "Failed to play the sound: ": "Impossible de lire le son : ",
  "Tag position": "Position des \xE9tiquettes",
  "Show tags at the bottom of the card, or keep them where they appear in the text.": "Affiche les \xE9tiquettes en bas de la carte ou \xE0 leur emplacement d'origine dans le texte.",
  "In place": "Sur place",
  "What needs doing...": "Qu'y a-t-il \xE0 faire...",
  Afdian: "Afdian",
  "Data health check": "\u{1FA7A} V\xE9rification des donn\xE9es",
  "Recently fixed": "\u2705 Corrig\xE9s r\xE9cemment",
  Clear: "Effacer",
  "Re-scan": "Relancer l'analyse",
  "Migrate all legacy files ({n})": "Migrer tous les fichiers anciens ({n})",
  "Auto-fix all ({n})": "Tout corriger automatiquement ({n})",
  "{files} files \xB7 {lines} memos \xB7 {issues} issues": "{files} fichiers \xB7 {lines} memos \xB7 {issues} probl\xE8mes",
  " (incl. {n} legacy-format files)": " (dont {n} fichiers \xE0 l'ancien format)",
  " ({n} auto-fixable)": " ({n} corrigeables)",
  "Scanning\u2026 {done}/{total}": "Analyse\u2026 {done}/{total}",
  "Working\u2026": "Traitement\u2026",
  "No problems found \u{1F389}": "Aucun probl\xE8me trouv\xE9 \u{1F389}",
  "{n} errors": "{n} erreurs",
  "{n} memos": "{n} memos",
  "Migrate file": "Migrer le fichier",
  "Migrating\u2026": "Migration\u2026",
  "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.": "Convertit les lignes \xE0 l'ancien format de ce fichier en blocs-cartes (sauvegarde automatique). Vos memos r\xE9apparaissent ensuite dans le fil.",
  "{rule} \u2014 fix to:": "{rule} \u2014 corriger en :",
  "Fix this line": "Corriger cette ligne",
  View: "Voir",
  Ignore: "Ignorer",
  "Fix all": "Tout corriger",
  "Scan failed: ": "\xC9chec de l'analyse : ",
  "Migration failed: ": "\xC9chec de la migration : ",
  "no auto-fixable issues": "aucun probl\xE8me corrigeable automatiquement",
  "cannot auto-fix further \u2014 the remaining issues need manual work or a migration": "correction automatique impossible \u2014 les probl\xE8mes restants demandent une intervention manuelle ou une migration",
  "fix-round limit reached; re-scan to check what is left": "limite de cycles atteinte ; relancez l'analyse pour voir ce qu'il reste",
  "Migration done: {n} entries converted": "Migration termin\xE9e : {n} entr\xE9es converties",
  "Migrated all: {files} files \xB7 {n} entries converted": "Migration compl\xE8te : {files} fichiers \xB7 {n} entr\xE9es converties",
  ", {n} cross-day comments moved to their daily notes": ", {n} commentaires inter-journ\xE9es d\xE9plac\xE9s dans leur note quotidienne",
  ", {n} deleted comments dropped": ", {n} commentaires supprim\xE9s abandonn\xE9s",
  ", {n} entries kept as-is (could not be mapped)": ", {n} entr\xE9es conserv\xE9es telles quelles (non mappables)",
  ", failed: {list}": ", \xE9checs : {list}",
  ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.": ". Les sauvegardes sont dans .rememo-backup/migrate-*. Vos anciens memos sont maintenant des blocs-cartes.",
  ". Backups are in .rememo-backup/migrate-*.": ". Les sauvegardes sont dans .rememo-backup/migrate-*.",
  "Nothing to migrate ({n} lines lack a time and need manual work).": "Rien \xE0 migrer ({n} lignes sans horaire, \xE0 traiter manuellement).",
  "This file has no legacy-format lines \u2014 no migration needed.": "Ce fichier ne contient pas de lignes \xE0 l'ancien format \u2014 aucune migration n\xE9cessaire.",
  "Legacy <br> line breaks": "Sauts de ligne <br> h\xE9rit\xE9s",
  "Duplicate ^id": "^id en double",
  "Legacy format row": "Ligne \xE0 l ancien format",
  "Legacy 14-digit timestamp": "Horodatage h\xE9rit\xE9 \xE0 14 chiffres",
  "Missing ^id": "^id manquant",
  "Your old memos are still here": "Vos anciens memos sont toujours l\xE0",
  "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.": "Ce coffre contient {n} lignes de memos \xE0 l'ancien format Memos, que Rememo n'affiche pas encore. Rien n'est perdu \u2014 lancez la v\xE9rification des donn\xE9es pour les convertir en blocs-cartes.",
  "Open data health check": "Ouvrir la v\xE9rification des donn\xE9es"
};
var hi$1 = {};
var id$1 = {};
var it = {};
var ja$1 = {};
var ko = {};
var nl = {};
var no = {};
var pl = {};
var pt = {
  welcome: "Bem-vindo ao Memos!",
  ribbonIconTitle: "Rememo",
  monthsShort: ["Jan.", "Fev.", "Mar.", "Abr.", "Maio", "Jun.", "Jul.", "Ago.", "Set.", "Out.", "Nov.", "Dez."],
  weekDays: ["Domingo", "Segunda", "Ter\xE7a", "Quarta", "Quinta", "Sexta", "S\xE1bado"],
  weekDaysShort: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\xE1b"],
  to: "para",
  year: null,
  month: null,
  "Basic Options": "Op\xE7\xF5es B\xE1sicas",
  "User name in Memos": "Nome de Usu\xE1rio no Memos",
  "Set your user name here. 'Memos \u{1F60F}' By default": "Defina o nome de usu\xE1rio. Padr\xE3o: 'Memos \u{1F60F}'.",
  "Insert after heading": "Inserir ap\xF3s o cabe\xE7alho",
  "You should set the same heading below if you want to insert and process memos below the same heading.": "Deve definir o mesmo cabe\xE7alho na configura\xE7\xE3o posterior se pretende inserir e processar memorandos abaixo do cabe\xE7alho aqui definido.",
  "Allows admonitions to be created using ": "Permitir que Admonitions sejam criadas usando ",
  "Process Memos below": "Processar Memorandos abaixo do Cabe\xE7alho",
  "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.": "Somente as entradas abaixo deste cabe\xE7alho ser\xE3o processadas nas suas notas. Se n\xE3o configurar esta funcionalidade, nenhuma nota ser\xE1 processada para o ficheiro respetivo.",
  "Save Memo button label": "Legenda do Bot\xE3o de Guardar Memorandos",
  "The text shown on the save Memo button in the UI. 'NOTEIT' by default.": 'Define o texto apresentado na UI do bot\xE3o guardar memorandos. Padr\xE3o: "NOTEIT".',
  "Focus on editor when open memos": "Focar no Editor ao iniciar o Memos",
  "Focus on Editor when open memos. Focus by default.": 'Focar no editor ao iniciar o Memos. Padr\xE3o: "Focar".',
  "Open daily memos with open memos": "Abrir memorandos di\xE1rios ao iniciar o Memos",
  "Open daily memos with open memos. Open by default.": 'Abrir memorandos di\xE1rios ao iniciar o Memos. Padr\xE3o: "Abrir".',
  "Open Memos when obsidian opens": "Abrir Memos quando o Obsidian inicia",
  "When enable this, Memos will open when Obsidian opens. False by default.": 'Quando esta op\xE7\xE3o est\xE1 activa, o Memos abrir\xE1 quando o Obsidian inicia. Padr\xE3o: "Falso".',
  "Hide done tasks in Memo list": "Ocultar tarefas conclu\xEDdas na lista de memorandos",
  "Hide all done tasks in Memo list. Show done tasks by default.": 'Ocultar todas as tarefas conclu\xEDdas na lista de memorandos. Padr\xE3o: "Mostrar tarefas conclu\xEDdas".',
  "Advanced Options": "Op\xE7\xF5es Avan\xE7adas",
  "UI language for date": "Idioma na UI da Data ",
  "Translates the date UI language. Only 'en' and 'zh' are available.": "Define o idioma na UI da Data. De momento, apenas 'en', 'fr', 'pt' e 'zh' est\xE3o dispon\xEDveis.",
  "Default prefix": "Prefixo Padr\xE3o",
  "Set the default prefix when create memo, 'List' by default.": "Define o prefixo padr\xE3o quando um memorando \xE9 criado. Padr\xE3o: 'Lista'.",
  "Default insert date format": "Formato Padr\xE3o para Inser\xE7\xE3o de Data",
  "Set the default date format when insert date by @, 'Tasks' by default.": "Define o formato de Data padr\xE3o ao inserir a data usando '@'. Padr\xE3o: 'Tarefas'.",
  "Default editor position on mobile": "Posi\xE7\xE3o Padr\xE3o do Editor de Memorandos na Vers\xE3o M\xF3vel",
  "Set the default editor position on Mobile, 'Top' by default.": "Define a posi\xE7\xE3o padr\xE3o do editor de memorandos na vers\xE3o m\xF3vel. Padr\xE3o: 'Topo'.",
  "Use button to show editor on mobile": "Usar Bot\xE3o para Mostrar o Editor na Vers\xE3o M\xF3vel",
  "Set a float button to call editor on mobile. Only when editor located at the bottom works.": "Define um bot\xE3o flutuante para abrir o editor na vers\xE3o m\xF3vel. Op\xE7\xE3o dispon\xEDvel somente quando a posi\xE7\xE3o do editor est\xE1 definida para 'Fundo'.",
  "Show Time When Copy Results": "Mostrar a Hora ao Copiar os Resultados",
  "Show time when you copy results, like 12:00. Copy time by default.": "Mostrar a Hora, no formato '12:00', ao copiar os resultados. Padr\xE3o: 'Copiar a hora'.",
  "Show Date When Copy Results": "Mostrar a Data ao Copiar os Resultados",
  "Show date when you copy results, like [[2022-01-01]]. Copy date by default.": 'Mostrar a Data, no formato [[2022-01-01]], ao copiar os resultados. Padr\xE3o: "Copiar a hora".',
  "Add Blank Line Between Different Date": "Adicionar Linha em Branco entre Datas Diferentes.",
  "Add blank line when copy result with date. No blank line by default.": 'Adicionar linha em branco ao copiar resultados com Data. Padr\xE3o: "N\xE3o adicionar linha."',
  "Share Options": "Op\xE7\xF5es de Partilha",
  "Share Memos Image Footer Start": "Partilhar a Imagem de um memorando - In\xEDcio do Rodap\xE9",
  "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default": "Defina como preferir, use {MemosNum} para mostrar o n\xFAmero de memorandos e use {UsedDay} para dias. 'Padr\xE3o: {MemosNum} Memorandos {UsedDay} Dias'.",
  "Share Memos Image Footer End": "Partilhar a Imagem de um memorando - Fim do Rodap\xE9",
  "Set anything you want here, use {UserName} as your username. '\u270D\uFE0F By {UserName}' By default": "Defina como preferir, use {UserName} como o seu nome de usu\xE1rio. Padr\xE3o: '\u270D\uFE0F Por {UserName}'.",
  "Save Shared Image To Folder For Mobile": "Guardar a Imagem Partilhada para Pasta na Vers\xE3o M\xF3vel",
  "Save image to folder for mobile. False by Default": 'Guardar a imagem partilhada para pasta na vers\xE3o m\xF3vel. Padr\xE3o: "Falso".',
  "Say Thank You": "Agrade\xE7a",
  Donate: "Doar",
  "If you like this plugin, consider donating to support continued development:": "Se gosta deste plugin, considere doar para apoiar o seu desenvolvimento cont\xEDnuo:",
  "File Name of Recycle Bin": "Nome da Reciclagem",
  "Set the filename for recycle bin. 'delete' By default": "Define o nome do ficheiro para a Reciclagem. Padr\xE3o: 'delete'.",
  "File Name of Query File": "Nome do Ficheiro de Query",
  "Set the filename for query file. 'query' By default": "Define o nome do ficheiro de Query. Padr\xE3o: 'Query'.",
  "Use Tags In Vault": "Usar Tags no Vault",
  "Use tags in vault rather than only in Memos. False by default.": 'Usar as Tags do Vault e n\xE3o somente dos memorandos. Padr\xE3o: "Falso".',
  "Ready to convert image into background": "Pronto para converter imagem em fundo",
  List: "Lista",
  Task: "Tarefa",
  Top: "Topo",
  Bottom: "Fundo",
  TAG: "TAG",
  MEMO: "MEMO",
  DAY: "DIA",
  QUERY: "FILTROS",
  EDIT: "EDITAR",
  PIN: "FIXAR",
  UNPIN: "DESAFIXAR",
  DELETE: "ELIMINAR",
  "CONFIRM\uFF01": "CONFIRMAR\uFF01",
  "CREATE FILTER": "CRIAR FILTRO",
  Settings: "Defini\xE7\xF5es",
  "Recycle bin": "Reciclagem",
  "Enable Recycle Bin": "Ativar a lixeira",
  "Memo": "Memo",
  "List & Sidebar": "Lista e barra lateral",
  "Startup & Opening": "Inicializa\xE7\xE3o e abertura",
  "Memo heading": "T\xEDtulo da se\xE7\xE3o de memos",
  "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo": "Novos memos s\xE3o gravados abaixo deste t\xEDtulo, e apenas os itens abaixo dele s\xE3o lidos. Se estiver ausente, ser\xE1 criado automaticamente. Padr\xE3o: ## Memo",
  "Show Heat Map": "Mostrar mapa de calor",
  "Whether to show the usage heat map in the sidebar. True by default.": "Mostrar o mapa de calor de uso na barra lateral. Ativado por padr\xE3o.",
  "Start day of week": "Primeiro dia da semana",
  "The first day of each column in the heat map. Sunday by default.": "Primeiro dia de cada coluna do mapa de calor. Domingo por padr\xE3o.",
  "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.": "Quando desativada, excluir um memo o remove permanentemente em vez de mov\xEA-lo para a lixeira. Os memos j\xE1 na lixeira s\xE3o mantidos e voltam quando esta op\xE7\xE3o \xE9 reativada.",
  "DELETE FOREVER?": "EXCLUIR PERMANENTEMENTE?",
  "Delete memo": "Excluir memo",
  "This memo has {count} references.": "Este memo tem {count} refer\xEAncias.",
  "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.": "Se voc\xEA excluir apenas este memo, as refer\xEAncias permanecem nas notas di\xE1rias, mas somem da lista. Exclu\xED-las junto tamb\xE9m as remove.",
  "Delete memo + {count} references": "Excluir memo + {count} refer\xEAncias",
  "Delete only this memo": "Excluir apenas este memo",
  "Deleted memos can be restored from the recycle bin.": "Memos exclu\xEDdos podem ser restaurados da lixeira.",
  "Recycle bin is off: this cannot be undone.": "A lixeira est\xE1 desativada: isto n\xE3o pode ser desfeito.",
  "About Me": "Acerca de mim",
  "Fetching data...": "A obter dados...",
  "Here is No Zettels.": "N\xE3o existem Zettels.",
  "Frequently Used Tags": "Tags Usadas Frequentemente",
  "Flat view": "Vis\xE3o plana",
  "Tree view": "Vis\xE3o em \xE1rvore",
  "What do you think now...": "Em que est\xE1 a pensar...",
  READ: "LER",
  MARK: "ASSINALAR",
  SHARE: "PARTILHAR",
  SOURCE: "ORIGEM",
  RESTORE: "RESTAURAR",
  "DELETE AT": "ELIMINADO EM",
  "Noooop!": "Noooop!",
  "All Data is Loaded \u{1F389}": "\xC9 s\xF3 isso \u{1F389}",
  "Quick filter": "Filtro r\xE1pido",
  "Open mode": "Modo de abertura",
  "Filter list": "Filtrar lista",
  "Random mode": "Modo aleat\xF3rio",
  "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.": "Embaralhar: sorteia sem repetir at\xE9 esgotar o conjunto e depois embaralha novamente. Aleat\xF3rio puro: cada sorteio \xE9 independente e pode repetir.",
  Shuffle: "Embaralhar",
  "True random": "Aleat\xF3rio puro",
  "Random sound": "Som aleat\xF3rio",
  "Play a dice sound when drawing a random memo.": "Reproduz um som de dado ao sortear um memo aleat\xF3rio.",
  "Task & switch sounds": "Sons de tarefa e altern\xE2ncia",
  "Play sounds when checking tasks and switching between list and task mode.": "Reproduz sons ao marcar tarefas e ao alternar entre os modos lista e tarefa.",
  "Task sound volume": "Volume do som de tarefa",
  "Volume of the task check and uncheck sounds.": "Volume dos sons de marcar e desmarcar tarefas.",
  "Switch sound volume": "Volume do som de altern\xE2ncia",
  "Volume of the sound when switching between list and task mode.": "Volume do som ao alternar entre os modos lista e tarefa.",
  TYPE: "TIPO",
  LINKED: "LINKED",
  SORT_DESC: "Mais recentes",
  SORT_ASC: "Mais antigos",
  "NO TAGS": "SEM TAGS",
  "HAS LINKS": "TEM LINKS",
  "HAS IMAGES": "TEM IMAGENS",
  INCLUDE: "INCLUIR",
  EXCLUDE: "EXCLUIR",
  TEXT: "TEXTO",
  IS: "\xC9",
  ISNOT: "N\xC3O \xC9",
  SELECT: "SELECCIONAR",
  "ADD FILTER TERMS": "ADICIONAR TERMOS DE FILTRAGEM",
  FILTER: "FILTRAR",
  TITLE: "T\xCDTULO",
  "CREATE QUERY": "CRIAR QUERY",
  "EDIT QUERY": "EDITAR QUERY",
  MATCH: "IGUALA",
  TIMES: "VEZES",
  "Share Memo Image": "Partilhar Imagem de Memo",
  "\u2197Click the button to save": "\u2197Clique no bot\xE3o para guardar",
  "Image is generating...": "A gerar Imagem..",
  "Image is loading...": "A carregar Imagem...",
  "\u{1F61F} Cannot load image, image link maybe broken": "\u{1F61F} N\xE3o \xE9 poss\xEDvel carregar a imagem, o link da imagem pode estar incorrecto",
  "CANCEL EDIT": "CANCELAR EDI\xC7\xC3O",
  "LINK TO THE": "LINK PARA O",
  "Mobile Options": "Op\xE7\xF5es M\xF3veis",
  "Don't support web image yet, please input image path in vault": "Ainda n\xE3o existe suporte para imagens de web. Por favor, insira o link para uma imagem do vault",
  "Experimental Options": "Op\xE7\xF5es Experimentais",
  "Background Image in Dark Theme": "Imagem de Fundo no Tema Escuro",
  "Background Image in Light Theme": "Imagem de Fundo no Tema Claro",
  'Set background image in dark theme. Set something like "Daily/one.png"': 'Defina a imagem de fundo para o tema escuro. Defina da seguinte forma: "Daily/one.png".',
  'Set background image in light theme. Set something like "Daily/one.png"': 'Defina a imagem de fundo para o tema claro. Defina da seguinte forma: "Daily/one.png".',
  'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default': 'Defina a composi\xE7\xE3o padr\xE3o do memorando, deve usar {TIME} como "HH:mm" e {CONTENT} como conte\xFAdo. Padr\xE3o: "{TIME} {CONTENT}".',
  "Default Memo Composition": "Composi\xE7\xE3o Padr\xE3o de um Memorando",
  "Show Tasks Label": "Mostrar Etiquetas de Tarefas",
  "Show tasks label near the time text. False by default": 'Mostrar etiquetas de tarefas pr\xF3ximas do texto de tempo. Padr\xE3o: "Falso".',
  "Please Open Memos First": "Por favor, abra o Memos primeiro",
  DATE: "DATA",
  OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED: "OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED",
  BEFORE: "ANTES",
  AFTER: "DEPOIS",
  "Allow Comments On Memos": "Permitir Coment\xE1rios nos Memorandos",
  "You can comment on memos. False by default": 'Permite que comente os memorandos. Padr\xE3o: "Falso".',
  Import: "Importar",
  "TITLE CANNOT BE NULL!": "O T\xCDTULO N\xC3O PODE SER NULO!",
  "FILTER CANNOT BE NULL!": "O FILTRO N\xC3O PODE SER NULO!",
  "Comments In Original DailyNotes/Notes": "Coment\xE1rios nas Notas/Notas Di\xE1rias Originais",
  "You should install Dataview Plug-in ver 0.5.9 or later to use this feature.": "Deve instalar a vers\xE3o 0.5.9 ou posterior do plugin Dataview para usar esta funcionalidade.",
  "Fetch Error": "\u{1F62D} Erro de Fetch",
  "Copied to clipboard Successfully": "Copiado para a \xE1rea de transfer\xEAncia com sucesso",
  "Check if you opened Daily Notes Plugin Or Periodic Notes Plugin": "Verifique se abriu o plugin de Notas Di\xE1rias ou de Notas Peri\xF3dicas",
  "Please finish the last filter setting first": "Por favor, termine  primeiro a configura\xE7\xE3o do \xFAltimo filtro",
  "Close Memos Successfully": "Memos Fechado com Sucesso",
  "Insert as Memo": "Inserir como um Memorando",
  "Insert file as memo content": "Inserir ficheiro como conte\xFAdo de um memorando",
  "Image load failed": "Falha no carregamento da imagem",
  "Content cannot be empty": "O Conte\xFAdo n\xE3o pode estar vazio",
  "Unable to create new file.": "N\xE3o foi poss\xEDvel criar um novo ficheiro.",
  "Failed to fetch deleted memos: ": "Falha no fetch dos memorandos removidos: ",
  "RESTORE SUCCEED": "RESTAURO BEM SUCEDIDO",
  "Save Memo button icon": "\xCDcone do Bot\xE3o para Guardar Memorandos",
  "The icon shown on the save Memo button in the UI.": "O \xEDcone exibido na UI do bot\xE3o para guardar memorandos.",
  "Fetch Memos From Particular Notes": "Obter Memorandos de Notas Espec\xEDficas",
  'You can set any Dataview Query for memos to fetch it. All memos in those notes will show on list. "#memo" by default': 'Pode definir qualquer Query de Dataview para o Memos procurar. Todos os memorandos nessas notas ser\xE3o mostrados na lista. Padr\xE3o: "#memo".',
  "Allow Memos to Fetch Memo from Notes": "Permitir que o Memos Obtenha memorandos das Notas",
  "Use Memos to manage all memos in your notes, not only in daily notes. False by default": 'Use o Memos para gerir todos os memorandos nas suas notas e n\xE3o apenas nas notas di\xE1rias. Padr\xE3o: "Falso".',
  "Always Show Memo Comments": "Mostrar Coment\xE1rios dos Memorandos",
  "Always show memo comments on memos. False by default": 'Mostrar sempre os coment\xE1rios dos memorandos. Padr\xE3o: "Falso".',
  "You didn't set folder for daily notes in both periodic-notes and daily-notes plugins.": "N\xE3o definiu a pasta para as notas di\xE1rias, quer no plugin the Notas Peri\xF3dicas ou de Notas Di\xE1rias.",
  "Please check your daily note plugin OR periodic notes plugin settings": "Por favor, verifique as configura\xE7\xF5es dos plugins de Notas Di\xE1rias OU de Notas Peri\xF3dicas",
  "Use Which Plugin's Default Configuration": "Usar a Configura\xE7\xE3o Padr\xE3o do Plugin",
  "Memos use the plugin's default configuration to fetch memos from daily, 'Daily' by default.": "O Memos usa a configura\xE7\xE3o padr\xE3o do plugin seleccionado para obter memorandos diariamente. Padr\xE3o: 'Notas Di\xE1rias'.",
  Daily: "Di\xE1rio",
  "Previous page": "P\xE1gina anterior",
  "Next page": "Pr\xF3xima p\xE1gina",
  "Type Here": "Digite aqui",
  TagTipFirst: "Digite ",
  TagTipSecond: "para criar uma etiqueta...",
  "Failed to save: ": "Falha ao salvar: ",
  "Auto-clean Recycle Bin": "Limpeza autom\xE1tica da reciclagem",
  "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.": "Elimina permanentemente os memorandos que est\xE3o na reciclagem h\xE1 mais tempo do que o per\xEDodo de reten\xE7\xE3o. N\xE3o pode ser anulado.",
  "Never delete": "Nunca eliminar",
  "7 days": "7 dias",
  "30 days": "30 dias",
  "90 days": "90 dias",
  "180 days": "180 dias",
  "Auto-cleaned {N} expired memos from the recycle bin": "Reciclagem: {N} memorandos expirados eliminados permanentemente",
  "Send sound": "Som de envio",
  "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.": "Toca um som quando um novo memorando \xE9 enviado. Escolha o som integrado ou o seu pr\xF3prio ficheiro de \xE1udio.",
  "Built-in (card deal)": "Integrado (cartas)",
  "Custom path": "Caminho personalizado",
  "Not played": "N\xE3o tocar",
  "Sound file path": "Caminho do ficheiro de som",
  "Enter a vault-relative path (e.g. assets/send.mp3).": "Indique um caminho relativo ao cofre (ex.: assets/send.mp3).",
  Preview: "Ouvir",
  "Failed to play the sound: ": "Falha ao reproduzir o som: ",
  "Tag position": "Posi\xE7\xE3o das etiquetas",
  "Show tags at the bottom of the card, or keep them where they appear in the text.": "Mostra as etiquetas no fim do cart\xE3o ou no local original no texto.",
  "In place": "No local",
  "What needs doing...": "O que h\xE1 para fazer...",
  Afdian: "Afdian",
  "Data health check": "\u{1FA7A} Verifica\xE7\xE3o de dados",
  "Recently fixed": "\u2705 Corrigidos recentemente",
  Clear: "Limpar",
  "Re-scan": "Reanalisar",
  "Migrate all legacy files ({n})": "Migrar todos os ficheiros antigos ({n})",
  "Auto-fix all ({n})": "Corrigir tudo automaticamente ({n})",
  "{files} files \xB7 {lines} memos \xB7 {issues} issues": "{files} ficheiros \xB7 {lines} memos \xB7 {issues} problemas",
  " (incl. {n} legacy-format files)": " (incl. {n} ficheiros em formato antigo)",
  " ({n} auto-fixable)": " ({n} corrig\xEDveis)",
  "Scanning\u2026 {done}/{total}": "A analisar\u2026 {done}/{total}",
  "Working\u2026": "A processar\u2026",
  "No problems found \u{1F389}": "Nenhum problema encontrado \u{1F389}",
  "{n} errors": "{n} erros",
  "{n} memos": "{n} memos",
  "Migrate file": "Migrar ficheiro",
  "Migrating\u2026": "A migrar\u2026",
  "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.": "Converte as linhas em formato antigo deste ficheiro em blocos-cart\xE3o (c\xF3pia de seguran\xE7a autom\xE1tica). Os seus memos voltam a aparecer na lista.",
  "{rule} \u2014 fix to:": "{rule} \u2014 corrigir para:",
  "Fix this line": "Corrigir esta linha",
  View: "Ver",
  Ignore: "Ignorar",
  "Fix all": "Corrigir tudo",
  "Scan failed: ": "Falha na an\xE1lise: ",
  "Migration failed: ": "Falha na migra\xE7\xE3o: ",
  "no auto-fixable issues": "sem problemas corrig\xEDveis automaticamente",
  "cannot auto-fix further \u2014 the remaining issues need manual work or a migration": "n\xE3o \xE9 poss\xEDvel continuar a corre\xE7\xE3o autom\xE1tica \u2014 os problemas restantes exigem interven\xE7\xE3o manual ou migra\xE7\xE3o",
  "fix-round limit reached; re-scan to check what is left": "limite de ciclos atingido; reanalise para ver o que falta",
  "Migration done: {n} entries converted": "Migra\xE7\xE3o conclu\xEDda: {n} entradas convertidas",
  "Migrated all: {files} files \xB7 {n} entries converted": "Migra\xE7\xE3o completa: {files} ficheiros \xB7 {n} entradas convertidas",
  ", {n} cross-day comments moved to their daily notes": ", {n} coment\xE1rios entre dias movidos para as respetivas notas di\xE1rias",
  ", {n} deleted comments dropped": ", {n} coment\xE1rios eliminados descartados",
  ", {n} entries kept as-is (could not be mapped)": ", {n} entradas mantidas como estavam (n\xE3o mape\xE1veis)",
  ", failed: {list}": ", falhas: {list}",
  ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.": ". As c\xF3pias est\xE3o em .rememo-backup/migrate-*. Os seus memos antigos s\xE3o agora blocos-cart\xE3o.",
  ". Backups are in .rememo-backup/migrate-*.": ". As c\xF3pias est\xE3o em .rememo-backup/migrate-*.",
  "Nothing to migrate ({n} lines lack a time and need manual work).": "Nada a migrar ({n} linhas sem hora, requerem trabalho manual).",
  "This file has no legacy-format lines \u2014 no migration needed.": "Este ficheiro n\xE3o tem linhas em formato antigo \u2014 n\xE3o \xE9 precisa migra\xE7\xE3o.",
  "Legacy <br> line breaks": "Quebras de linha <br> antigas",
  "Duplicate ^id": "^id duplicado",
  "Legacy format row": "Linha em formato antigo",
  "Legacy 14-digit timestamp": "Data/hora antiga de 14 d\xEDgitos",
  "Missing ^id": "^id em falta",
  "Your old memos are still here": "Os seus memos antigos continuam aqui",
  "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.": "Este cofre cont\xE9m {n} linhas de memos no formato antigo do Memos, que o Rememo ainda n\xE3o apresenta. Nada foi perdido \u2014 execute a verifica\xE7\xE3o de dados para as converter em blocos-cart\xE3o.",
  "Open data health check": "Abrir verifica\xE7\xE3o de dados"
};
var ptBR = {
  welcome: "Bem-vindo ao Memos!",
  ribbonIconTitle: "Rememo",
  monthsShort: ["Jan.", "Fev.", "Mar.", "Abr.", "Maio", "Jun.", "Jul.", "Ago.", "Set.", "Out.", "Nov.", "Dez."],
  weekDays: ["Domingo", "Segunda", "Ter\xE7a", "Quarta", "Quinta", "Sexta", "S\xE1bado"],
  weekDaysShort: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\xE1b"],
  to: "para",
  year: null,
  month: null,
  "Basic Options": "Op\xE7\xF5es B\xE1sicas",
  "User name in Memos": "Nome de Usu\xE1rio no Memos",
  "Set your user name here. 'Memos \u{1F60F}' By default": "Defina o nome de usu\xE1rio. Padr\xE3o: 'Memos \u{1F60F}'.",
  "Insert after heading": "Inserir ap\xF3s o cabe\xE7alho",
  "You should set the same heading below if you want to insert and process memos below the same heading.": "Deve definir o mesmo cabe\xE7alho na configura\xE7\xE3o posterior se pretende inserir e processar memorandos abaixo do cabe\xE7alho aqui definido.",
  "Allows admonitions to be created using ": "Permitir que Admonitions sejam criadas usando ",
  "Process Memos below": "Processar Memorandos abaixo do Cabe\xE7alho",
  "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.": "Somente as entradas abaixo deste cabe\xE7alho ser\xE3o processadas nas suas notas. Se n\xE3o configurar esta funcionalidade, nenhuma nota ser\xE1 processada para o ficheiro respetivo.",
  "Save Memo button label": "Legenda do Bot\xE3o de Guardar Memorandos",
  "The text shown on the save Memo button in the UI. 'NOTEIT' by default.": 'Define o texto apresentado na UI do bot\xE3o guardar memorandos. Padr\xE3o: "NOTEIT".',
  "Focus on editor when open memos": "Focar no Editor ao iniciar o Memos",
  "Focus on Editor when open memos. Focus by default.": 'Focar no editor ao iniciar o Memos. Padr\xE3o: "Focar".',
  "Open daily memos with open memos": "Abrir memorandos di\xE1rios ao iniciar o Memos",
  "Open daily memos with open memos. Open by default.": 'Abrir memorandos di\xE1rios ao iniciar o Memos. Padr\xE3o: "Abrir".',
  "Open Memos when obsidian opens": "Abrir Memos quando o Obsidian inicia",
  "When enable this, Memos will open when Obsidian opens. False by default.": 'Quando esta op\xE7\xE3o est\xE1 activa, o Memos abrir\xE1 quando o Obsidian inicia. Padr\xE3o: "Falso".',
  "Hide done tasks in Memo list": "Ocultar tarefas conclu\xEDdas na lista de memorandos",
  "Hide all done tasks in Memo list. Show done tasks by default.": 'Ocultar todas as tarefas conclu\xEDdas na lista de memorandos. Padr\xE3o: "Mostrar tarefas conclu\xEDdas".',
  "Advanced Options": "Op\xE7\xF5es Avan\xE7adas",
  "UI language for date": "Idioma na UI da Data ",
  "Translates the date UI language. Only 'en' and 'zh' are available.": "Define o idioma na UI da Data. De momento, apenas 'en', 'fr', 'pt' e 'zh' est\xE3o dispon\xEDveis.",
  "Default prefix": "Prefixo Padr\xE3o",
  "Set the default prefix when create memo, 'List' by default.": "Define o prefixo padr\xE3o quando um memorando \xE9 criado. Padr\xE3o: 'Lista'.",
  "Default insert date format": "Formato Padr\xE3o para Inser\xE7\xE3o de Data",
  "Set the default date format when insert date by @, 'Tasks' by default.": "Define o formato de Data padr\xE3o ao inserir a data usando '@'. Padr\xE3o: 'Tarefas'.",
  "Default editor position on mobile": "Posi\xE7\xE3o Padr\xE3o do Editor de Memorandos na Vers\xE3o M\xF3vel",
  "Set the default editor position on Mobile, 'Top' by default.": "Define a posi\xE7\xE3o padr\xE3o do editor de memorandos na vers\xE3o m\xF3vel. Padr\xE3o: 'Topo'.",
  "Use button to show editor on mobile": "Usar Bot\xE3o para Mostrar o Editor na Vers\xE3o M\xF3vel",
  "Set a float button to call editor on mobile. Only when editor located at the bottom works.": "Define um bot\xE3o flutuante para abrir o editor na vers\xE3o m\xF3vel. Op\xE7\xE3o dispon\xEDvel somente quando a posi\xE7\xE3o do editor est\xE1 definida para 'Fundo'.",
  "Show Time When Copy Results": "Mostrar a Hora ao Copiar os Resultados",
  "Show time when you copy results, like 12:00. Copy time by default.": "Mostrar a Hora, no formato '12:00', ao copiar os resultados. Padr\xE3o: 'Copiar a hora'.",
  "Show Date When Copy Results": "Mostrar a Data ao Copiar os Resultados",
  "Show date when you copy results, like [[2022-01-01]]. Copy date by default.": 'Mostrar a Data, no formato [[2022-01-01]], ao copiar os resultados. Padr\xE3o: "Copiar a hora".',
  "Add Blank Line Between Different Date": "Adicionar Linha em Branco entre Datas Diferentes.",
  "Add blank line when copy result with date. No blank line by default.": 'Adicionar linha em branco ao copiar resultados com Data. Padr\xE3o: "N\xE3o adicionar linha."',
  "Share Options": "Op\xE7\xF5es de Partilha",
  "Share Memos Image Footer Start": "Partilhar a Imagem de um memorando - In\xEDcio do Rodap\xE9",
  "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default": "Defina como preferir, use {MemosNum} para mostrar o n\xFAmero de memorandos e use {UsedDay} para dias. 'Padr\xE3o: {MemosNum} Memorandos {UsedDay} Dias'.",
  "Share Memos Image Footer End": "Partilhar a Imagem de um memorando - Fim do Rodap\xE9",
  "Set anything you want here, use {UserName} as your username. '\u270D\uFE0F By {UserName}' By default": "Defina como preferir, use {UserName} como o seu nome de usu\xE1rio. Padr\xE3o: '\u270D\uFE0F Por {UserName}'.",
  "Save Shared Image To Folder For Mobile": "Guardar a Imagem Partilhada para Pasta na Vers\xE3o M\xF3vel",
  "Save image to folder for mobile. False by Default": 'Guardar a imagem partilhada para pasta na vers\xE3o m\xF3vel. Padr\xE3o: "Falso".',
  "Say Thank You": "Agrade\xE7a",
  Donate: "Doar",
  "If you like this plugin, consider donating to support continued development:": "Se gosta deste plugin, considere doar para apoiar o seu desenvolvimento cont\xEDnuo:",
  "File Name of Recycle Bin": "Nome da Reciclagem",
  "Set the filename for recycle bin. 'delete' By default": "Define o nome do ficheiro para a Reciclagem. Padr\xE3o: 'delete'.",
  "File Name of Query File": "Nome do Ficheiro de Query",
  "Set the filename for query file. 'query' By default": "Define o nome do ficheiro de Query. Padr\xE3o: 'Query'.",
  "Use Tags In Vault": "Usar Tags no Vault",
  "Use tags in vault rather than only in Memos. False by default.": 'Usar as Tags do Vault e n\xE3o somente dos memorandos. Padr\xE3o: "Falso".',
  "Ready to convert image into background": "Pronto para converter imagem em fundo",
  List: "Lista",
  Task: "Tarefa",
  Top: "Topo",
  Bottom: "Fundo",
  TAG: "TAG",
  MEMO: "MEMO",
  DAY: "DIA",
  QUERY: "FILTROS",
  EDIT: "EDITAR",
  PIN: "FIXAR",
  UNPIN: "DESAFIXAR",
  DELETE: "ELIMINAR",
  "CONFIRM\uFF01": "CONFIRMAR\uFF01",
  "CREATE FILTER": "CRIAR FILTRO",
  Settings: "Defini\xE7\xF5es",
  "Recycle bin": "Reciclagem",
  "Enable Recycle Bin": "Ativar a lixeira",
  "Memo": "Memo",
  "List & Sidebar": "Lista e barra lateral",
  "Startup & Opening": "Inicializa\xE7\xE3o e abertura",
  "Memo heading": "T\xEDtulo da se\xE7\xE3o de memos",
  "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo": "Novos memos s\xE3o gravados abaixo deste t\xEDtulo, e apenas os itens abaixo dele s\xE3o lidos. Se estiver ausente, ser\xE1 criado automaticamente. Padr\xE3o: ## Memo",
  "Show Heat Map": "Mostrar mapa de calor",
  "Whether to show the usage heat map in the sidebar. True by default.": "Mostrar o mapa de calor de uso na barra lateral. Ativado por padr\xE3o.",
  "Start day of week": "Primeiro dia da semana",
  "The first day of each column in the heat map. Sunday by default.": "Primeiro dia de cada coluna do mapa de calor. Domingo por padr\xE3o.",
  "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.": "Quando desativada, excluir um memo o remove permanentemente em vez de mov\xEA-lo para a lixeira. Os memos j\xE1 na lixeira s\xE3o mantidos e voltam quando esta op\xE7\xE3o \xE9 reativada.",
  "DELETE FOREVER?": "EXCLUIR PERMANENTEMENTE?",
  "Delete memo": "Excluir memo",
  "This memo has {count} references.": "Este memo tem {count} refer\xEAncias.",
  "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.": "Se voc\xEA excluir apenas este memo, as refer\xEAncias permanecem nas notas di\xE1rias, mas somem da lista. Exclu\xED-las junto tamb\xE9m as remove.",
  "Delete memo + {count} references": "Excluir memo + {count} refer\xEAncias",
  "Delete only this memo": "Excluir apenas este memo",
  "Deleted memos can be restored from the recycle bin.": "Memos exclu\xEDdos podem ser restaurados da lixeira.",
  "Recycle bin is off: this cannot be undone.": "A lixeira est\xE1 desativada: isto n\xE3o pode ser desfeito.",
  "About Me": "Acerca de mim",
  "Fetching data...": "A obter dados...",
  "Here is No Zettels.": "N\xE3o existem Zettels.",
  "Frequently Used Tags": "Tags Usadas Frequentemente",
  "Flat view": "Vis\xE3o plana",
  "Tree view": "Vis\xE3o em \xE1rvore",
  "What do you think now...": "Em que est\xE1 a pensar...",
  READ: "LER",
  MARK: "ASSINALAR",
  SHARE: "PARTILHAR",
  SOURCE: "ORIGEM",
  RESTORE: "RESTAURAR",
  "DELETE AT": "ELIMINADO EM",
  "Noooop!": "Noooop!",
  "All Data is Loaded \u{1F389}": "\xC9 s\xF3 isso \u{1F389}",
  "Quick filter": "Filtro r\xE1pido",
  "Open mode": "Modo de abertura",
  "Filter list": "Filtrar lista",
  "Random mode": "Modo aleat\xF3rio",
  "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.": "Embaralhar: sorteia sem repetir at\xE9 esgotar o conjunto e depois embaralha novamente. Aleat\xF3rio puro: cada sorteio \xE9 independente e pode repetir.",
  Shuffle: "Embaralhar",
  "True random": "Aleat\xF3rio puro",
  "Random sound": "Som aleat\xF3rio",
  "Play a dice sound when drawing a random memo.": "Reproduz um som de dado ao sortear um memo aleat\xF3rio.",
  "Task & switch sounds": "Sons de tarefa e altern\xE2ncia",
  "Play sounds when checking tasks and switching between list and task mode.": "Reproduz sons ao marcar tarefas e ao alternar entre os modos lista e tarefa.",
  "Task sound volume": "Volume do som de tarefa",
  "Volume of the task check and uncheck sounds.": "Volume dos sons de marcar e desmarcar tarefas.",
  "Switch sound volume": "Volume do som de altern\xE2ncia",
  "Volume of the sound when switching between list and task mode.": "Volume do som ao alternar entre os modos lista e tarefa.",
  TYPE: "TIPO",
  LINKED: "LINKED",
  SORT_DESC: "Mais recentes",
  SORT_ASC: "Mais antigos",
  "NO TAGS": "SEM TAGS",
  "HAS LINKS": "TEM LINKS",
  "HAS IMAGES": "TEM IMAGENS",
  INCLUDE: "INCLUIR",
  EXCLUDE: "EXCLUIR",
  TEXT: "TEXTO",
  IS: "\xC9",
  ISNOT: "N\xC3O \xC9",
  SELECT: "SELECCIONAR",
  "ADD FILTER TERMS": "ADICIONAR TERMOS DE FILTRAGEM",
  FILTER: "FILTRAR",
  TITLE: "T\xCDTULO",
  "CREATE QUERY": "CRIAR QUERY",
  "EDIT QUERY": "EDITAR QUERY",
  MATCH: "IGUALA",
  TIMES: "VEZES",
  "Share Memo Image": "Partilhar Imagem de Memo",
  "\u2197Click the button to save": "\u2197Clique no bot\xE3o para guardar",
  "Image is generating...": "A gerar Imagem..",
  "Image is loading...": "A carregar Imagem...",
  "\u{1F61F} Cannot load image, image link maybe broken": "\u{1F61F} N\xE3o \xE9 poss\xEDvel carregar a imagem, o link da imagem pode estar incorrecto",
  "CANCEL EDIT": "CANCELAR EDI\xC7\xC3O",
  "LINK TO THE": "LINK PARA O",
  "Mobile Options": "Op\xE7\xF5es M\xF3veis",
  "Don't support web image yet, please input image path in vault": "Ainda n\xE3o existe suporte para imagens de web. Por favor, insira o link para uma imagem do vault",
  "Experimental Options": "Op\xE7\xF5es Experimentais",
  "Background Image in Dark Theme": "Imagem de Fundo no Tema Escuro",
  "Background Image in Light Theme": "Imagem de Fundo no Tema Claro",
  'Set background image in dark theme. Set something like "Daily/one.png"': 'Defina a imagem de fundo para o tema escuro. Defina da seguinte forma: "Daily/one.png".',
  'Set background image in light theme. Set something like "Daily/one.png"': 'Defina a imagem de fundo para o tema claro. Defina da seguinte forma: "Daily/one.png".',
  'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default': 'Defina a composi\xE7\xE3o padr\xE3o do memorando, deve usar {TIME} como "HH:mm" e {CONTENT} como conte\xFAdo. Padr\xE3o: "{TIME} {CONTENT}".',
  "Default Memo Composition": "Composi\xE7\xE3o Padr\xE3o de um Memorando",
  "Show Tasks Label": "Mostrar Etiquetas de Tarefas",
  "Show tasks label near the time text. False by default": 'Mostrar etiquetas de tarefas pr\xF3ximas do texto de tempo. Padr\xE3o: "Falso".',
  "Please Open Memos First": "Por favor, abra o Memos primeiro",
  DATE: "DATA",
  OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED: "OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED",
  BEFORE: "ANTES",
  AFTER: "DEPOIS",
  "Allow Comments On Memos": "Permitir Coment\xE1rios nos Memorandos",
  "You can comment on memos. False by default": 'Permite que comente os memorandos. Padr\xE3o: "Falso".',
  Import: "Importar",
  "TITLE CANNOT BE NULL!": "O T\xCDTULO N\xC3O PODE SER NULO!",
  "FILTER CANNOT BE NULL!": "O FILTRO N\xC3O PODE SER NULO!",
  "Comments In Original DailyNotes/Notes": "Coment\xE1rios nas Notas/Notas Di\xE1rias Originais",
  "You should install Dataview Plug-in ver 0.5.9 or later to use this feature.": "Deve instalar a vers\xE3o 0.5.9 ou posterior do plugin Dataview para usar esta funcionalidade.",
  "Fetch Error": "\u{1F62D} Erro de Fetch",
  "Copied to clipboard Successfully": "Copiado para a \xE1rea de transfer\xEAncia com sucesso",
  "Check if you opened Daily Notes Plugin Or Periodic Notes Plugin": "Verifique se abriu o plugin de Notas Di\xE1rias ou de Notas Peri\xF3dicas",
  "Please finish the last filter setting first": "Por favor, termine  primeiro a configura\xE7\xE3o do \xFAltimo filtro",
  "Close Memos Successfully": "Memos Fechado com Sucesso",
  "Insert as Memo": "Inserir como um Memorando",
  "Insert file as memo content": "Inserir ficheiro como conte\xFAdo de um memorando",
  "Image load failed": "Falha no carregamento da imagem",
  "Content cannot be empty": "O Conte\xFAdo n\xE3o pode estar vazio",
  "Unable to create new file.": "N\xE3o foi poss\xEDvel criar um novo ficheiro.",
  "Failed to fetch deleted memos: ": "Falha no fetch dos memorandos removidos: ",
  "RESTORE SUCCEED": "RESTAURO BEM SUCEDIDO",
  "Save Memo button icon": "\xCDcone do Bot\xE3o para Guardar Memorandos",
  "The icon shown on the save Memo button in the UI.": "O \xEDcone exibido na UI do bot\xE3o para guardar memorandos.",
  "Fetch Memos From Particular Notes": "Obter Memorandos de Notas Espec\xEDficas",
  'You can set any Dataview Query for memos to fetch it. All memos in those notes will show on list. "#memo" by default': 'Pode definir qualquer Query de Dataview para o Memos procurar. Todos os memorandos nessas notas ser\xE3o mostrados na lista. Padr\xE3o: "#memo".',
  "Allow Memos to Fetch Memo from Notes": "Permitir que o Memos Obtenha memorandos das Notas",
  "Use Memos to manage all memos in your notes, not only in daily notes. False by default": 'Use o Memos para gerir todos os memorandos nas suas notas e n\xE3o apenas nas notas di\xE1rias. Padr\xE3o: "Falso".',
  "Always Show Memo Comments": "Mostrar Coment\xE1rios dos Memorandos",
  "Always show memo comments on memos. False by default": 'Mostrar sempre os coment\xE1rios dos memorandos. Padr\xE3o: "Falso".',
  "You didn't set folder for daily notes in both periodic-notes and daily-notes plugins.": "N\xE3o definiu a pasta para as notas di\xE1rias, quer no plugin the Notas Peri\xF3dicas ou de Notas Di\xE1rias.",
  "Please check your daily note plugin OR periodic notes plugin settings": "Por favor, verifique as configura\xE7\xF5es dos plugins de Notas Di\xE1rias OU de Notas Peri\xF3dicas",
  "Use Which Plugin's Default Configuration": "Usar a Configura\xE7\xE3o Padr\xE3o do Plugin",
  "Memos use the plugin's default configuration to fetch memos from daily, 'Daily' by default.": "O Memos usa a configura\xE7\xE3o padr\xE3o do plugin seleccionado para obter memorandos diariamente. Padr\xE3o: 'Notas Di\xE1rias'.",
  Daily: "Di\xE1rio",
  "Previous page": "P\xE1gina anterior",
  "Next page": "Pr\xF3xima p\xE1gina",
  "Type Here": "Digite aqui",
  TagTipFirst: "Digite ",
  TagTipSecond: "para criar uma etiqueta...",
  "Failed to save: ": "Falha ao salvar: ",
  "Auto-clean Recycle Bin": "Limpeza autom\xE1tica da reciclagem",
  "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.": "Elimina permanentemente os memorandos que est\xE3o na reciclagem h\xE1 mais tempo do que o per\xEDodo de reten\xE7\xE3o. N\xE3o pode ser anulado.",
  "Never delete": "Nunca eliminar",
  "7 days": "7 dias",
  "30 days": "30 dias",
  "90 days": "90 dias",
  "180 days": "180 dias",
  "Auto-cleaned {N} expired memos from the recycle bin": "Reciclagem: {N} memorandos expirados eliminados permanentemente",
  "Send sound": "Som de envio",
  "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.": "Toca um som quando um novo memorando \xE9 enviado. Escolha o som integrado ou o seu pr\xF3prio arquivo de \xE1udio.",
  "Built-in (card deal)": "Integrado (cartas)",
  "Custom path": "Caminho personalizado",
  "Not played": "N\xE3o tocar",
  "Sound file path": "Caminho do arquivo de som",
  "Enter a vault-relative path (e.g. assets/send.mp3).": "Indique um caminho relativo ao cofre (ex.: assets/send.mp3).",
  Preview: "Ouvir",
  "Failed to play the sound: ": "Falha ao reproduzir o som: ",
  "Tag position": "Posi\xE7\xE3o das tags",
  "Show tags at the bottom of the card, or keep them where they appear in the text.": "Mostra as tags no fim do cart\xE3o ou no local original no texto.",
  "In place": "No local",
  "What needs doing...": "O que h\xE1 para fazer...",
  Afdian: "Afdian",
  "Data health check": "\u{1FA7A} Verifica\xE7\xE3o de dados",
  "Recently fixed": "\u2705 Corrigidos recentemente",
  Clear: "Limpar",
  "Re-scan": "Verificar novamente",
  "Migrate all legacy files ({n})": "Migrar todos os arquivos antigos ({n})",
  "Auto-fix all ({n})": "Corrigir tudo automaticamente ({n})",
  "{files} files \xB7 {lines} memos \xB7 {issues} issues": "{files} arquivos \xB7 {lines} memos \xB7 {issues} problemas",
  " (incl. {n} legacy-format files)": " (incl. {n} arquivos em formato antigo)",
  " ({n} auto-fixable)": " ({n} corrig\xEDveis)",
  "Scanning\u2026 {done}/{total}": "Verificando\u2026 {done}/{total}",
  "Working\u2026": "Processando\u2026",
  "No problems found \u{1F389}": "Nenhum problema encontrado \u{1F389}",
  "{n} errors": "{n} erros",
  "{n} memos": "{n} memos",
  "Migrate file": "Migrar arquivo",
  "Migrating\u2026": "Migrando\u2026",
  "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.": "Converte as linhas em formato antigo deste arquivo em blocos-cart\xE3o (backup autom\xE1tico). Seus memos voltam a aparecer na lista depois disso.",
  "{rule} \u2014 fix to:": "{rule} \u2014 corrigir para:",
  "Fix this line": "Corrigir esta linha",
  View: "Ver",
  Ignore: "Ignorar",
  "Fix all": "Corrigir tudo",
  "Scan failed: ": "Falha na verifica\xE7\xE3o: ",
  "Migration failed: ": "Falha na migra\xE7\xE3o: ",
  "no auto-fixable issues": "nenhum problema corrig\xEDvel automaticamente",
  "cannot auto-fix further \u2014 the remaining issues need manual work or a migration": "n\xE3o \xE9 poss\xEDvel continuar a corre\xE7\xE3o autom\xE1tica \u2014 os problemas restantes exigem trabalho manual ou migra\xE7\xE3o",
  "fix-round limit reached; re-scan to check what is left": "limite de rodadas atingido; verifique novamente para ver o que resta",
  "Migration done: {n} entries converted": "Migra\xE7\xE3o conclu\xEDda: {n} entradas convertidas",
  "Migrated all: {files} files \xB7 {n} entries converted": "Migra\xE7\xE3o completa: {files} arquivos \xB7 {n} entradas convertidas",
  ", {n} cross-day comments moved to their daily notes": ", {n} coment\xE1rios entre dias movidos para as respectivas notas di\xE1rias",
  ", {n} deleted comments dropped": ", {n} coment\xE1rios exclu\xEDdos descartados",
  ", {n} entries kept as-is (could not be mapped)": ", {n} entradas mantidas como estavam (n\xE3o mape\xE1veis)",
  ", failed: {list}": ", falhas: {list}",
  ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.": ". Os backups est\xE3o em .rememo-backup/migrate-*. Seus memos antigos agora s\xE3o blocos-cart\xE3o.",
  ". Backups are in .rememo-backup/migrate-*.": ". Os backups est\xE3o em .rememo-backup/migrate-*.",
  "Nothing to migrate ({n} lines lack a time and need manual work).": "Nada a migrar ({n} linhas sem hor\xE1rio, precisam de trabalho manual).",
  "This file has no legacy-format lines \u2014 no migration needed.": "Este arquivo n\xE3o tem linhas em formato antigo \u2014 n\xE3o \xE9 necess\xE1ria migra\xE7\xE3o.",
  "Legacy <br> line breaks": "Quebras de linha <br> antigas",
  "Duplicate ^id": "^id duplicado",
  "Legacy format row": "Linha em formato antigo",
  "Legacy 14-digit timestamp": "Data/hora antiga de 14 d\xEDgitos",
  "Missing ^id": "^id ausente",
  "Your old memos are still here": "Seus memos antigos continuam aqui",
  "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.": "Este cofre cont\xE9m {n} linhas de memos no formato antigo do Memos, que o Rememo ainda n\xE3o exibe. Nada foi perdido \u2014 rode a verifica\xE7\xE3o de dados para convert\xEA-las em blocos-cart\xE3o.",
  "Open data health check": "Abrir verifica\xE7\xE3o de dados"
};
var ro = {};
var ru = {};
var tr = {};
var zhCN = {
  welcome: "\u6B22\u8FCE\u4F7F\u7528 Memos ",
  ribbonIconTitle: "Rememo",
  monthsShort: [null, null, null, null, null, null, null, null, null, null, null, null],
  weekDays: ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"],
  weekDaysShort: ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"],
  to: "\u81F3",
  year: "\u5E74",
  month: "\u6708",
  "Basic Options": "\u57FA\u7840\u9009\u9879",
  "User name in Memos": "\u5728 Memos \u4E2D\u663E\u793A\u7684\u7528\u6237\u540D",
  "Set your user name here. 'Memos \u{1F60F}' By default": "\u5728\u8FD9\u91CC\u8BBE\u7F6E\u4F60\u559C\u6B22\u7684\u7528\u6237\u540D\u3002 \u9ED8\u8BA4\u4E3A 'Memos \u{1F60F}'",
  "Insert after heading": "\u5728\u6307\u5B9A\u6807\u9898\u540E\u63D2\u5165 Memo",
  "You should set the same heading below if you want to insert and process memos below the same heading.": "\u4F60\u5982\u679C\u60F3\u8981\u63D2\u5165\u6807\u9898\u7684\u540C\u65F6\u663E\u793A\u5BF9\u5E94\u6807\u9898\u4E0B\u7684 Memo\uFF0C\u4F60\u5FC5\u987B\u4FDD\u8BC1\u5F53\u524D\u8BBE\u7F6E\u4E0E\u4E0B\u65B9\u7684\u89E3\u6790\u8BBE\u7F6E\u662F\u4E00\u81F4\u7684\u3002\u5F53\u4E3A\u7A7A\u65F6\u63D2\u5165\u5230\u6587\u672B",
  "Process Memos below": "\u89E3\u6790\u6307\u5B9A\u6807\u9898\u540E\u7684 Memo",
  "Only entries below this string/section in your notes will be processed. If it does not exist no notes will be processed for that file.": "\u53EA\u6709\u5728\u8BBE\u7F6E\u7684\u6807\u9898\u540E\u7684 Memo \u624D\u4F1A\u88AB\u89E3\u6790\u3002\u5F53\u4E3A\u7A7A\u65F6\u89E3\u6790\u5168\u6587\u7684 Memo",
  "Save Memo button label": "\u4FDD\u5B58\u6309\u94AE\u4E0A\u7684\u6587\u672C",
  "The text shown on the save Memo button in the UI. 'NOTEIT' by default.": "\u5728\u4FDD\u5B58\u6309\u94AE\u4E0A\u5C55\u793A\u7684\u6587\u672C\u3002\u9ED8\u8BA4\u4E3A 'NOTEIT'",
  "Focus on editor when open memos": "\u81EA\u52A8\u805A\u7126\u5230 Memos \u8F93\u5165\u6846",
  "Focus on editor when open memos. Focus by default.": "\u5F53\u6253\u5F00 Memos \u7684\u65F6\u5019\u81EA\u52A8\u805A\u7126\u5230 Memos \u8F93\u5165\u6846\u3002\u9ED8\u8BA4\u5F00\u542F",
  "Open daily memos with open memos": "\u6253\u5F00\u6BCF\u65E5 Memo \u7684\u65F6\u5019\u6253\u5F00 Memos \u754C\u9762",
  "Open daily memos with open memos. Open by default.": "\u6253\u5F00\u6BCF\u65E5 Memo \u7684\u65F6\u5019\u6253\u5F00 Memos \u754C\u9762\u3002\u9ED8\u8BA4\u5F00\u542F",
  "Open Memos when obsidian opens": "\u5F53\u5F00\u542F Obsidian \u7684\u65F6\u5019\u81EA\u52A8\u6253\u5F00 Memos",
  "When enable this, Memos will open when Obsidian opens. False by default.": "\u5F53\u5F00\u542F\u8BE5\u9009\u9879, Memos \u4F1A\u5728 Obsidian \u6253\u5F00\u65F6\u81EA\u52A8\u6253\u5F00\u3002\u9ED8\u8BA4\u4E0D\u5F00\u542F\u3002",
  "Hide done tasks in Memo list": "\u5728 memo \u5217\u8868\u4E2D\u9690\u85CF\u5DF2\u5B8C\u6210 memo",
  "Hide all done tasks in Memo list. Show done tasks by default.": "\u5728 memo \u5217\u8868\u4E2D\u9690\u85CF\u5DF2\u5B8C\u6210 memo\u3002\u9ED8\u8BA4\u4E0D\u5F00\u542F",
  "Send memo by Enter key": "\u6309 Enter \u76F4\u63A5\u53D1\u9001",
  "When enabled, pressing Enter sends the memo and Ctrl/Cmd+Enter inserts a new line. Off by default.": "\u5F00\u542F\u540E\u6309 Enter \u76F4\u63A5\u53D1\u9001 memo\uFF0CCtrl/Cmd+Enter \u6362\u884C\u3002\u9ED8\u8BA4\u5173\u95ED\uFF08Enter \u6362\u884C\u3001Ctrl+Enter \u53D1\u9001\uFF09\u3002",
  "Advanced Options": "\u8FDB\u9636\u9009\u9879",
  "UI language for date": "\u9488\u5BF9\u65E5\u671F\u5C55\u793A\u7684\u8BED\u8A00\u754C\u9762",
  "Translates the date UI language. Only 'en' and 'zh' are available.": "\u5BF9\u65E5\u671F\u7684\u4E0D\u540C\u7FFB\u8BD1\u3002\u76EE\u524D\u53EA\u80FD\u9009\u62E9 'en' \u548C 'zh'\uFF08\u672A\u6765\u4F1A\u5E9F\u7F6E\uFF09",
  "Default prefix": "\u9ED8\u8BA4\u524D\u7F00",
  "Time display format": "\u65F6\u95F4\u663E\u793A\u683C\u5F0F",
  "Content font size": "\u6B63\u6587\u4E0E\u8F93\u5165\u5B57\u53F7",
  "Font size of memo content inside Rememo only. Does not affect your notes.": "\u53EA\u5F71\u54CD Rememo \u91CC\u6B63\u6587\u548C\u8F93\u5165\u6846\u7684\u5B57\u53F7\uFF0C\u4E0D\u6539\u52A8\u4F60\u7684\u5168\u5C40\u7B14\u8BB0\u8BBE\u7F6E\u3002",
  "Follow Obsidian": "\u8DDF\u968F Obsidian",
  "Time display format description": "\u754C\u9762\u65F6\u95F4\u663E\u793A HH:mm:ss\uFF08\u5E26\u79D2\uFF0C\u9ED8\u8BA4\uFF09\u6216 HH:mm\uFF08\u4E0D\u5E26\u79D2\uFF09\u3002\u8BE5\u9009\u9879\u53EA\u5F71\u54CD\u663E\u793A\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u65E5\u8BB0\u6587\u4EF6\u91CC\u7684\u6570\u636E\u3002",
  "Set the default prefix when create memo, 'List' by default.": "\u8BBE\u7F6E\u9ED8\u8BA4\u7684\u524D\u7F00\u6837\u5F0F\u3002\u9ED8\u8BA4\u4E3A\u5217\u8868",
  "Default insert date format": "\u63D2\u5165\u65E5\u671F\u9644\u5E26\u7684\u6837\u5F0F",
  "Set the default date format when insert date by @, 'Tasks' by default.": "\u5F53\u4F7F\u7528 @ \u6765\u5FEB\u901F\u63D2\u5165\u65E5\u671F\u65F6\uFF0C\u63D2\u5165\u65E5\u671F\u9644\u5E26\u7684\u6837\u5F0F\uFF0C\u9ED8\u8BA4\u4E3A 'Tasks' \u6837\u5F0F",
  "Default editor position on mobile": "\u5728\u79FB\u52A8\u7AEF\u4E0A\u7684\u9ED8\u8BA4\u7F16\u8F91\u5668\u4F4D\u7F6E",
  "Set the default editor position on Mobile, 'Top' by default.": "\u8BBE\u7F6E\u5728\u79FB\u52A8\u7AEF\u4E0A\u7684\u9ED8\u8BA4\u7F16\u8F91\u5668\u4F4D\u7F6E\uFF0C\u9ED8\u8BA4\u5728\u9876\u90E8\u3002",
  "Use button to show editor on mobile": "\u5F53\u7F16\u8F91\u5668\u4F4D\u7F6E\u5728\u5E95\u90E8\u65F6\uFF0C\u7528\u6309\u94AE\u6765\u5524\u51FA\u7F16\u8F91\u5668",
  "Set a float button to call editor on mobile. Only when editor located at the bottom works.": "\u8BBE\u7F6E\u4E00\u4E2A\u6D6E\u52A8\u6309\u94AE\u6765\u5524\u51FA\u7F16\u8F91\u5668\u3002\u5F53\u5728\u79FB\u52A8\u7AEF\u4E0A\u542F\u7528\u8BE5\u9009\u9879\u624D\u4F1A\u751F\u6548",
  "Show Time When Copy Results": "\u5F53\u590D\u5236\u68C0\u7D22\u7ED3\u679C\u65F6\u9644\u5E26\u65F6\u95F4",
  "Show time when you copy results, like 12:00. Copy time by default.": "\u5728\u590D\u5236\u68C0\u7D22\u7ED3\u679C\u65F6\u9644\u5E26\u5176\u65F6\u95F4\uFF0C\u4F8B\u5982 12:00 \u3002\u9ED8\u8BA4\u5F00\u542F",
  "Show Date When Copy Results": "\u5F53\u590D\u5236\u68C0\u7D22\u7ED3\u679C\u65F6\u9644\u5E26\u65E5\u671F",
  "Show date when you copy results, like [[2022-01-01]]. Copy date by default.": "\u5728\u590D\u5236\u68C0\u7D22\u7ED3\u679C\u65F6\u9644\u5E26\u5176\u65E5\u671F\uFF0C\u4F8B\u5982 [[2022-01-01]]\u3002\u9ED8\u8BA4\u5F00\u542F",
  "Add Blank Line Between Different Date": "\u5728\u590D\u5236\u65E5\u671F\u7684\u65F6\u5019\u52A0\u4E0A\u7A7A\u884C",
  "Add blank line when copy result with date. No blank line by default.": "\u5728\u590D\u5236\u65E5\u671F\u7684\u65F6\u5019\u5728\u76F8\u90BB\u7684\u65E5\u671F\u4E4B\u95F4\u52A0\u4E0A\u7A7A\u884C\u3002\u9ED8\u8BA4\u65E0\u7A7A\u884C",
  "Share Options": "\u5206\u4EAB\u9009\u9879",
  "Share Memos Image Footer Start": "\u5206\u4EAB memo \u56FE\u7247\u7684\u5DE6\u8FB9\u9875\u811A",
  "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default": "\u4F60\u53EF\u4EE5\u5728\u8FD9\u91CC\u8BBE\u7F6E\u4F60\u60F3\u8981\u7684\u4EFB\u610F\u6587\u672C\uFF0C\u7528 {MemosNum} \u6765\u5C55\u793A\u4F60\u8BB0\u5F55\u7684 memo \u6570\u91CF\uFF0C{UsedDay} \u6765\u5C55\u793A\u4F7F\u7528\u65E5\u671F\u3002\u9ED8\u8BA4\u4E3A'{MemosNum} Memos {UsedDay} Days'",
  "Share Memos Image Footer End": "\u5206\u4EAB memo \u56FE\u7247\u7684\u53F3\u8FB9\u9875\u811A",
  "Set anything you want here, use {UserName} as your username. '\u270D\uFE0F By {UserName}' By default": "\u4F60\u53EF\u4EE5\u5728\u8FD9\u91CC\u8BBE\u7F6E\u4F60\u60F3\u8981\u7684\u4EFB\u610F\u6587\u672C\uFF0C\u7528 {UserName} \u6765\u5C55\u793A\u4F60\u7684\u7528\u6237\u540D\u3002\u9ED8\u8BA4\u4E3A '\u270D\uFE0F By {UserName}'",
  "Save Shared Image To Folder For Mobile": "\u5F53\u5728\u79FB\u52A8\u7AEF\u4E0A\u65F6\u4FDD\u5B58\u56FE\u7247\u5230\u6587\u4EF6\u5939",
  "Save image to folder for mobile. False by Default": "\u5F53\u5728\u79FB\u52A8\u7AEF\u4E0A\u65F6\uFF0C\u4FDD\u5B58\u751F\u6210\u7684\u56FE\u7247\u5230\u6587\u4EF6\u5939",
  "Say Thank You": "\u611F\u8C22\u5F00\u53D1",
  Donate: "\u6350\u8D60",
  "If you like this plugin, consider donating to support continued development:": "\u5982\u679C\u4F60\u559C\u6B22\u8FD9\u4E2A\u63D2\u4EF6\uFF0C\u800C\u4E14\u4E5F\u5E0C\u671B\u7ED9\u6211\u4E70\u9E21\u817F\uFF0C\u90A3\u4E48\u53EF\u4EE5\u8003\u8651 Github \u9875\u9762\u53F3\u8FB9\u7684 Sponsor~",
  "File Name of Recycle Bin": "\u56DE\u6536\u7AD9\u7684\u6587\u4EF6\u540D",
  "Set the filename for recycle bin. 'delete' By default": "\u7ED9\u56DE\u6536\u7AD9\u8BBE\u7F6E\u4E00\u4E2A\u6587\u4EF6\u540D\u3002\u9ED8\u8BA4\u4E3A'delete'",
  "File Name of Query File": "\u68C0\u7D22\u6587\u4EF6\u7684\u6587\u4EF6\u540D",
  "Set the filename for query file. 'query' By default": "\u8BBE\u7F6E\u5B58\u653E\u68C0\u7D22\u5F0F\u7684\u6587\u4EF6\u7684\u6587\u4EF6\u540D\u3002\u9ED8\u8BA4\u4E3A'query'",
  "Use Tags In Vault": "\u4F7F\u7528\u5728\u5E93\u5185\u7684\u6240\u6709\u6807\u7B7E",
  "Use tags in vault rather than only in Memos. False by default.": "\u4F7F\u7528\u5728\u5E93\u5185\u7684\u800C\u4E0D\u662F Memos \u5185\u7684\u6807\u7B7E\u3002\u9ED8\u8BA4\u5173\u95ED",
  "Hide Memos With References In List": "\u5728\u4E3B\u5217\u8868\u9690\u85CF\u5F15\u7528\u5361",
  "Hide referenced memos in the main list (they are shown under the memo they reference). They still appear when searching/filtering. True by default.": "\u4E3B\u5217\u8868\u4E0D\u663E\u793A\u5F15\u7528\u5361\uFF08\u5B83\u4EEC\u663E\u793A\u5728\u88AB\u5F15\u7528 memo \u7684\u805A\u5408\u533A\uFF09\u3002\u641C\u7D22/\u7B5B\u9009\u65F6\u4ECD\u53EF\u89C1\u3002\u9ED8\u8BA4\u5F00\u542F",
  REFS: "\u5F15\u7528",
  "Reference target deleted": "\u5F15\u7528\u76EE\u6807\u5DF2\u5220\u9664",
  Reply: "\u56DE\u590D",
  "Reply to this memo": "\u56DE\u590D\u8FD9\u6761 memo",
  "Reply to": "\u56DE\u590D",
  "Reference a memo": "\u5F15\u7528\u4E00\u6761 memo",
  "Search memos...": "\u641C\u7D22 memo...",
  "No memos found": "\u6CA1\u6709\u5339\u914D\u7684 memo",
  Cancel: "\u53D6\u6D88",
  "Don't support web image yet, please input image path in vault": "\u6682\u4E0D\u652F\u6301\u7F51\u7EDC\u56FE\u7247\uFF0C\u8BF7\u4F7F\u7528\u672C\u5730\u56FE\u7247",
  "Ready to convert image into background": "\u6B63\u5728\u5C06\u56FE\u7247\u8F6C\u6362\u4E3A\u80CC\u666F\u56FE",
  List: "\u5217\u8868",
  Task: "\u4EFB\u52A1",
  Top: "\u9876\u90E8",
  Bottom: "\u5E95\u90E8",
  TAG: "\u6807\u7B7E",
  MEMO: "MEMO",
  DAY: "\u5929",
  QUERY: "\u7B5B\u9009",
  EDIT: "\u7F16\u8F91",
  PIN: "\u7F6E\u9876",
  UNPIN: "\u53D6\u6D88\u7F6E\u9876",
  DELETE: "\u5220\u9664",
  "CONFIRM\uFF01": "\u786E\u5B9A\u5220\u9664",
  "CREATE FILTER": "\u521B\u5EFA\u7B5B\u9009",
  Settings: "\u8BBE\u7F6E",
  "Recycle bin": "\u56DE\u6536\u7AD9",
  "Enable Recycle Bin": "\u542F\u7528\u56DE\u6536\u7AD9",
  "Memo": "Memo \u8BB0\u5F55",
  "List & Sidebar": "\u5217\u8868\u4E0E\u4FA7\u680F",
  "Startup & Opening": "\u542F\u52A8\u4E0E\u6253\u5F00",
  "Memo heading": "Memo \u533A\u6807\u9898",
  "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo": "\u65B0\u95EA\u5FF5\u5199\u5165\u8BE5\u6807\u9898\u4E0B\uFF0C\u4E14\u53EA\u8BFB\u53D6\u8BE5\u6807\u9898\u4E0B\u7684\u5185\u5BB9\uFF1B\u6807\u9898\u4E0D\u5B58\u5728\u65F6\u4F1A\u81EA\u52A8\u521B\u5EFA\u3002\u9ED8\u8BA4\uFF1A## Memo",
  "Show Heat Map": "\u663E\u793A\u70ED\u529B\u56FE",
  "Whether to show the usage heat map in the sidebar. True by default.": "\u662F\u5426\u5728\u4FA7\u680F\u663E\u793A\u6D3B\u8DC3\u70ED\u529B\u56FE\u3002\u9ED8\u8BA4\u5F00\u542F\u3002",
  "Start day of week": "\u5468\u8D77\u59CB\u65E5",
  "The first day of each column in the heat map. Sunday by default.": "\u70ED\u529B\u56FE\u6BCF\u5217\u4EE5\u5468\u51E0\u5F00\u59CB\u3002\u9ED8\u8BA4\u5468\u65E5\u3002",
  "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled.": "\u5173\u95ED\u540E\uFF0C\u5220\u9664\u95EA\u5FF5\u4F1A\u76F4\u63A5\u6C38\u4E45\u79FB\u9664\uFF0C\u4E0D\u518D\u79FB\u5165\u56DE\u6536\u7AD9\u3002\u5DF2\u5728\u56DE\u6536\u7AD9\u4E2D\u7684\u95EA\u5FF5\u4F1A\u4FDD\u7559\uFF0C\u91CD\u65B0\u6253\u5F00\u6B64\u5F00\u5173\u540E\u6062\u590D\u3002",
  "DELETE FOREVER?": "\u6C38\u4E45\u5220\u9664?",
  "Delete memo": "\u5220\u9664 memo",
  "This memo has {count} references.": "\u8FD9\u6761 memo \u6709 {count} \u6761\u5F15\u7528\uFF08\u8BC4\u8BBA\uFF09\u3002",
  "If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.": "\u53EA\u5220\u9664\u6B64\u6761\u65F6\uFF0C\u5F15\u7528\u5B83\u7684\u8BC4\u8BBA\u4F1A\u7559\u5728\u65E5\u8BB0\u91CC\uFF0C\u4F46\u4E0D\u518D\u51FA\u73B0\u5728\u5217\u8868\u4E2D\uFF1B\u4E00\u5E76\u5220\u9664\u5219\u4F1A\u628A\u8BC4\u8BBA\u4E00\u8D77\u79FB\u9664\u3002",
  "Delete memo + {count} references": "\u540C\u65F6\u5220\u9664 {count} \u6761\u5F15\u7528",
  "Delete only this memo": "\u4EC5\u5220\u9664\u6B64\u6761",
  "Deleted memos can be restored from the recycle bin.": "\u5DF2\u5220\u9664\u7684 memo \u53EF\u5728\u56DE\u6536\u7AD9\u4E2D\u6062\u590D\u3002",
  "Recycle bin is off: this cannot be undone.": "\u56DE\u6536\u7AD9\u5DF2\u5173\u95ED\uFF0C\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\u3002",
  "Audit data": "\u6570\u636E\u4F53\u68C0",
  "About Me": "\u5173\u4E8E",
  "Fetching data...": "\u83B7\u53D6\u6570\u636E\u4E2D...",
  "Here is No Zettels.": "\u6CA1\u6709\u627E\u5230 memo",
  "Frequently Used Tags": "\u5E38\u7528\u6807\u7B7E",
  "Flat view": "\u5E73\u94FA\u89C6\u56FE",
  "Tree view": "\u6811\u72B6\u89C6\u56FE",
  "What do you think now...": "\u4F60\u73B0\u5728\u5728\u60F3\u4EC0\u4E48\uFF1F",
  READ: "\u9605\u8BFB",
  MARK: "\u5F15\u7528",
  SHARE: "\u5206\u4EAB",
  SOURCE: "\u6765\u6E90",
  RESTORE: "\u6062\u590D",
  "Mark as done": "\u6807\u8BB0\u4E3A\u5DF2\u5B8C\u6210",
  "Mark as todo": "\u6807\u8BB0\u4E3A\u672A\u5B8C\u6210",
  "TURN INTO TASK": "\u8BBE\u4E3A\u4EFB\u52A1\u5361",
  "TURN INTO MEMO": "\u53D6\u6D88\u4EFB\u52A1\u5361",
  "DELETE AT": "\u5220\u9664\u4E8E",
  "Noooop!": "\u5565\u90FD\u6CA1\u6709\uFF01",
  "All Data is Loaded \u{1F389}": "\u5C31\u8FD9\u4E9B\u5566 \u{1F389}",
  "Quick filter": "\u5FEB\u901F\u7B5B\u9009",
  "Open mode": "\u6253\u5F00\u65B9\u5F0F",
  "Filter list": "\u7B5B\u9009\u5217\u8868",
  "Random mode": "\u968F\u673A\u65B9\u5F0F",
  "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo.": "\u6D17\u724C\uFF1A\u62BD\u8FC7\u7684\u4E0D\u518D\u51FA\u73B0\uFF0C\u62BD\u5B8C\u4E00\u8F6E\u81EA\u52A8\u91CD\u6D17\uFF1B\u771F\u968F\u673A\uFF1A\u6BCF\u6B21\u72EC\u7ACB\u62BD\u53D6\uFF0C\u53EF\u80FD\u91CD\u590D\u3002",
  Shuffle: "\u6D17\u724C\u968F\u673A",
  "True random": "\u771F\u968F\u673A",
  "Random sound": "\u968F\u673A\u97F3\u6548",
  "Play a dice sound when drawing a random memo.": "\u62BD\u53D6\u968F\u673A memo \u65F6\u64AD\u653E\u9AB0\u5B50\u97F3\u6548\u3002",
  "Task & switch sounds": "\u4EFB\u52A1\u4E0E\u5207\u6362\u97F3\u6548",
  "Play sounds when checking tasks and switching between list and task mode.": "\u4EFB\u52A1\u52FE\u9009/\u53D6\u6D88\u52FE\u9009\u4E0E\u300C\u5217\u8868/\u4EFB\u52A1\u300D\u5207\u6362\u65F6\u64AD\u653E\u97F3\u6548\u3002",
  "Task sound volume": "\u4EFB\u52A1\u97F3\u6548\u97F3\u91CF",
  "Volume of the task check and uncheck sounds.": "\u52FE\u9009/\u53D6\u6D88\u52FE\u9009\u4EFB\u52A1\u65F6\u7684\u97F3\u6548\u97F3\u91CF\u3002",
  "Switch sound volume": "\u5207\u6362\u97F3\u6548\u97F3\u91CF",
  "Volume of the sound when switching between list and task mode.": "\u300C\u5217\u8868/\u4EFB\u52A1\u300D\u5207\u6362\u65F6\u7684\u97F3\u6548\u97F3\u91CF\u3002",
  AND: "\u5E76\u4E14",
  OR: "\u6216\u8005",
  Calendar: "\u65E5\u5386",
  "Display in": "\u663E\u793A\u4F4D\u7F6E",
  Sidebar: "\u4FA7\u680F",
  "No quick filters yet": "\u6682\u65E0\u5FEB\u901F\u7B5B\u9009",
  "Has references": "\u6709\u5F15\u7528",
  "Has images": "\u6709\u56FE\u7247",
  "Has links": "\u6709\u94FE\u63A5",
  "Has wiki links": "\u6709\u53CC\u94FE",
  "No tags": "\u65E0\u6807\u7B7E",
  "Open tasks": "\u672A\u5B8C\u6210\u4EFB\u52A1",
  "Done tasks": "\u5DF2\u5B8C\u6210\u4EFB\u52A1",
  "Date range": "\u533A\u95F4",
  Today: "\u4ECA\u5929",
  "Last 7 days": "\u6700\u8FD1 7 \u5929",
  "This month": "\u672C\u6708",
  "Filter this month": "\u7B5B\u9009\u6574\u6708",
  "Filter this year": "\u7B5B\u9009\u6574\u5E74",
  TYPE: "\u7C7B\u578B",
  LINKED: "\u94FE\u63A5",
  SORT_DESC: "\u5012\u5E8F",
  SORT_ASC: "\u6B63\u5E8F",
  "NO TAGS": "\u65E0\u6807\u7B7E",
  "HAS LINKS": "\u6709\u8D85\u94FE\u63A5",
  "HAS IMAGES": "\u6709\u56FE\u7247",
  INCLUDE: "\u5305\u62EC",
  EXCLUDE: "\u6392\u9664",
  TEXT: "\u6587\u672C",
  IS: "\u662F",
  ISNOT: "\u4E0D\u662F",
  SELECT: "\u9009\u62E9",
  "ADD FILTER TERMS": "\u6DFB\u52A0\u7B5B\u9009\u6761\u4EF6",
  FILTER: "\u7B5B\u9009\u6761\u4EF6",
  TITLE: "\u6807\u9898",
  "CREATE QUERY": "\u65B0\u5EFA\u7B5B\u9009",
  "EDIT QUERY": "\u7F16\u8F91\u7B5B\u9009",
  MATCH: "\u5339\u914D",
  TIMES: "\u6B21",
  "Share Memo Image": "\u5206\u4EAB Memo \u56FE\u7247",
  "\u2197Click the button to save": "\u2197\u70B9\u51FB\u53F3\u4E0A\u89D2\u7684\u6309\u94AE\u6765\u4FDD\u5B58",
  "Image is generating...": "\u56FE\u7247\u6B63\u5728\u751F\u6210\u4E2D...",
  "Image is loading...": "\u56FE\u7247\u6B63\u5728\u52A0\u8F7D\u4E2D...",
  "\u{1F61F} Cannot load image, image link maybe broken": "\u{1F61F} \u65E0\u6CD5\u52A0\u8F7D\u56FE\u7247\uFF0C\u56FE\u7247\u94FE\u63A5\u4E5F\u8BB8\u4E0D\u5B58\u5728",
  "CANCEL EDIT": "\u53D6\u6D88\u7F16\u8F91",
  "Write to date": "\u8BBE\u7F6E\u5199\u5165\u65E5\u671F",
  "Write on": "\u5199\u5165",
  "Back to now": "\u6062\u590D\u73B0\u5728",
  Home: "\u4E3B\u9875",
  "Random memo": "\u968F\u673A\u8BBF\u95EE",
  "Draw another": "\u518D\u62BD\u4E00\u5F20",
  "Open the daily note": "\u6253\u5F00\u5F53\u5929\u65E5\u8BB0",
  "No memo found": "\u6CA1\u6709\u627E\u5230 memo",
  "Data tools": "\u6570\u636E\u5DE5\u5177",
  "Data Audit": "\u6570\u636E\u5BA1\u8BA1",
  "Open the audit page to inspect and migrate memo data in daily notes.": "\u6253\u5F00\u5BA1\u8BA1\u9875\u68C0\u67E5\u4E0E\u8FC1\u79FB\u65E5\u8BB0\u4E2D\u7684 memo \u6570\u636E\u3002",
  Today: "\u4ECA\u5929",
  Time: "\u65F6\u95F4",
  "LINK TO THE": "\u94FE\u63A5\u5230",
  "Mobile Options": "\u79FB\u52A8\u7AEF\u9009\u9879",
  "Experimental Options": "\u5B9E\u9A8C\u6027\u9009\u9879",
  "Background Image in Dark Theme": "\u6DF1\u8272\u4E3B\u9898\u7684\u80CC\u666F\u56FE",
  "Background Image in Light Theme": "\u6D45\u8272\u4E3B\u9898\u7684\u80CC\u666F\u56FE",
  'Set background image in dark theme. Set something like "Daily/one.png"': '\u8BBE\u7F6E\u6DF1\u8272\u4E3B\u9898\u7684\u80CC\u666F\u56FE\u3002\u8BF7\u8BBE\u7F6E\u7C7B\u4F3C"Daily/one.png"\u7684\u8DEF\u5F84',
  'Set background image in light theme. Set something like "Daily/one.png"': '\u8BBE\u7F6E\u6D45\u8272\u4E3B\u9898\u7684\u80CC\u666F\u56FE\u3002\u8BF7\u8BBE\u7F6E\u7C7B\u4F3C"Daily/one.png"\u7684\u8DEF\u5F84',
  'Set default memo composition, you should use {TIME} as "HH:mm" and {CONTENT} as content. "{TIME} {CONTENT}" by default': '\u8BBE\u7F6E\u9ED8\u8BA4 Memo \u7EC4\u6210\uFF0C\u4F60\u5FC5\u987B\u8981\u4F7F\u7528 {TIME} \u4F5C\u4E3A "HH:mm" \u800C\u4E14\u8981\u8BBE\u7F6E {CONTENT} \u4F5C\u4E3A\u5185\u5BB9\u8BC6\u522B\u3002\u9ED8\u8BA4\u60C5\u51B5\u4E0B\uFF0C Memo \u57FA\u4E8E "{TIME} {CONTENT}" \u8BC6\u522B',
  "Default Memo Composition": "\u9ED8\u8BA4 Memo \u7EC4\u6210",
  "Show tasks label near the time text. False by default": "\u5728 Memo \u7684\u65F6\u95F4\u65C1\u5C55\u793A\u4EFB\u52A1\u6807\u7B7E\u3002\u9ED8\u8BA4\u60C5\u51B5\u4E0B\u4E0D\u5C55\u793A",
  "Please Open Memos First": "\u8BF7\u5148\u6253\u5F00 Memos",
  DATE: "\u65E5\u671F",
  OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED: "Obsidian Natrual DATES language \u63D2\u4EF6\u6CA1\u542F\u52A8",
  BEFORE: "\u5728\u4E4B\u524D",
  AFTER: "\u5728\u4E4B\u540E",
  "You can comment on memos. False by default": "\u4F60\u53EF\u4EE5\u5728 Memos \u70B9\u51FB\u56FE\u6807\u8FDB\u884C\u8BC4\u8BBA\u4E86\u3002\u9ED8\u8BA4\u4E0D\u5F00\u542F",
  Import: "\u5BFC\u5165",
  "TITLE CANNOT BE NULL!": "\u6807\u9898\u4E0D\u53EF\u4EE5\u4E3A\u7A7A\uFF01",
  "FILTER CANNOT BE NULL!": "\u7B5B\u9009\u5668\u4E0D\u53EF\u4EE5\u4E3A\u7A7A\uFF01",
  "You should install Dataview Plugin ver 0.5.9 or later to use this feature.": "\u4F60\u9700\u8981\u5B89\u88C5 0.5.9 \u7248\u672C\u4EE5\u4E0A\u7684 Dataview \u63D2\u4EF6\u6765\u4F7F\u7528\u8BE5\u529F\u80FD",
  "Fetch Error": "\u{1F62D} Memos \u83B7\u53D6\u5931\u8D25",
  "Copied to clipboard Successfully": "\u590D\u5236\u6210\u529F",
  "Check if you opened Daily Notes Plugin Or Periodic Notes Plugin": "\u8BF7\u68C0\u67E5\u4F60\u6709\u6CA1\u6709\u5F00\u542F\u65E5\u8BB0\u63D2\u4EF6\u6216\u8005 Periodic Notes \u63D2\u4EF6\u4E14\u542F\u7528\u4E86\u65E5\u8BB0\u6A21\u5F0F",
  "Please finish the last filter setting first": "\u5148\u5B8C\u5584\u4E0A\u4E00\u4E2A\u8FC7\u6EE4\u5668\u5427",
  "Close Memos Successfully": "\u6210\u529F\u5173\u95ED Memos ",
  "Insert as Memo": "\u63D2\u5165\u5185\u5BB9\u4E3A Memo",
  "Insert file as memo content": "\u63D2\u5165\u6587\u4EF6\u4E3A Memo",
  "Image load failed": "\u6709\u4E2A\u56FE\u7247\u52A0\u8F7D\u5931\u8D25\u4E86\u{1F61F}",
  "Content cannot be empty": "\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u5440",
  "Unable to create new file.": "\u65E0\u6CD5\u65B0\u5EFA\u6587\u4EF6",
  "Failed to fetch deleted memos: ": "\u65E0\u6CD5\u83B7\u53D6\u5DF2\u5220\u9664\u7684 Memos \uFF1A",
  "RESTORE SUCCEED": "\u6210\u529F\u6062\u590D Memo",
  "Save Memo button icon": "\u4FDD\u5B58\u6309\u94AE\u4E0A\u7684\u56FE\u6807",
  "The icon shown on the save Memo button in the UI.": "\u4F60\u53EF\u4EE5\u8BBE\u7F6E\u4FDD\u5B58\u6309\u94AE\u4E0A\u7684\u56FE\u6807",
  "Fetch Memos From Particular Notes": "\u4ECE\u6307\u5B9A\u7684\u6587\u4EF6\u4E2D\u83B7\u53D6 Memos",
  'You can set any Dataview Query for memos to fetch it. All memos in those notes will show on list. "#memo" by default': '\u4F60\u53EF\u4EE5\u7ED9\u7B14\u8BB0\u8BBE\u7F6E\u6307\u5B9A\u68C0\u7D22\u5F0F\u6765\u8BA9 Memos \u53EF\u4EE5\u7D22\u5F15\u5230\u5B83\u3002\u9ED8\u8BA4\u4E3A "#memo" ',
  "Allow Memos to Fetch Memo from Notes": "\u5141\u8BB8 Memos \u4ECE\u7B14\u8BB0\u4E2D\u83B7\u53D6 Memo",
  "Use Memos to manage all memos in your notes, not only in daily notes. False by default": "\u4F7F\u7528 Memos \u6765\u7BA1\u7406\u4F60\u7B14\u8BB0\u4E2D\u7684 Memos\uFF0C\u4E0D\u5355\u53EA DailyNotes \u4E2D\u7684\u5185\u5BB9\u3002\u9ED8\u8BA4\u4E3A\u5173\u95ED",
  "Always show memo comments on memos. False by default": "\u5F53\u5F00\u542F\u540E\u8BC4\u8BBA\u603B\u662F\u4F1A\u5728 Memo \u7684\u4E0B\u65B9\u5C55\u793A\u3002\u9ED8\u8BA4\u4E3A\u5173\u95ED",
  "You didn't set folder for daily notes in both periodic-notes and daily-notes plugins.": "\u4F60\u5728 Periodic Notes \u63D2\u4EF6\u548C\u65E5\u8BB0\u63D2\u4EF6\u90FD\u6CA1\u8BBE\u7F6E\u65E5\u8BB0\u7684\u6240\u5728\u6587\u4EF6\u5939",
  "Please check your daily note plugin OR periodic notes plugin settings": "\u8BF7\u68C0\u67E5\u4F60\u7684\u65E5\u8BB0\u63D2\u4EF6\u548C/\u6216 Periodic Notes \u63D2\u4EF6\u7684\u8BBE\u7F6E",
  "Use Which Plugin's Default Configuration": "\u4F7F\u7528\u54EA\u4E2A\u63D2\u4EF6\u7684\u9ED8\u8BA4\u65E5\u8BB0\u914D\u7F6E",
  "Memos use the plugin's default configuration to fetch memos from daily, 'Daily' by default.": "Memos \u91C7\u7528\u6307\u5B9A\u63D2\u4EF6\u7684\u9ED8\u8BA4\u914D\u7F6E\u6765\u83B7\u53D6 Memos\u3002\u9ED8\u8BA4\u4E3A\u65E5\u8BB0\u63D2\u4EF6\u3002",
  Daily: "\u65E5\u8BB0\u63D2\u4EF6",
  "Always Show Leaf Sidebar on PC": "\u5728 PC \u4E0A\u603B\u662F\u5C55\u793A\u5DE6\u4FA7\u680F",
  "Show left sidebar on PC even when the leaf width is less than 875px. False by default.": "\u5728 PC \u4E0A\u5373\u4F7F\u9875\u9762\u5BBD\u5EA6\u5C0F\u4E8E 875px \u65F6\u90FD\u5C55\u793A\u5DE6\u4FA7\u680F\u3002\u9ED8\u8BA4\u4E3A\u5173\u95ED",
  "You didn't set format for daily notes in both periodic-notes and daily-notes plugins.": "\u4F60\u5728 Periodic Notes \u63D2\u4EF6\u548C\u65E5\u8BB0\u63D2\u4EF6\u90FD\u6CA1\u8BBE\u7F6E\u65E5\u8BB0\u7684\u683C\u5F0F",
  "Previous page": "\u4E0A\u4E00\u9875",
  "Next page": "\u4E0B\u4E00\u9875",
  "Type Here": "\u8F93\u5165\u4EE5\u8FC7\u6EE4",
  TagTipFirst: "\u8F93\u5165 ",
  TagTipSecond: "\u5373\u53EF\u521B\u5EFA\u4E00\u4E2A\u6807\u7B7E",
  "Failed to save: ": "\u4FDD\u5B58\u5931\u8D25\uFF1A",
  "Auto-clean Recycle Bin": "\u81EA\u52A8\u6E05\u7406\u56DE\u6536\u7AD9",
  "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone.": "\u8D85\u8FC7\u4FDD\u7559\u671F\u7684\u5DF2\u5220\u5361\u4F1A\u88AB\u6574\u5757\u6C38\u4E45\u5220\u9664\uFF0C\u4E0D\u53EF\u6062\u590D\u3002",
  "Never delete": "\u6C38\u4E0D\u5220\u9664",
  "7 days": "7 \u5929",
  "30 days": "30 \u5929",
  "90 days": "90 \u5929",
  "180 days": "180 \u5929",
  "Auto-cleaned {N} expired memos from the recycle bin": "\u56DE\u6536\u7AD9\u81EA\u52A8\u6E05\u7406\uFF1A\u5DF2\u6C38\u4E45\u5220\u9664 {N} \u6761\u8FC7\u671F\u5361",
  "Send sound": "\u53D1\u9001\u97F3\u6548",
  "Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.": "\u53D1\u51FA\u4E00\u6761\u65B0\u95EA\u5FF5\u65F6\u64AD\u653E\u97F3\u6548\u3002\u53EF\u9009\u63D2\u4EF6\u81EA\u5E26\u7684\u53D1\u724C\u58F0\uFF0C\u6216\u4F60\u81EA\u5DF1\u7684\u97F3\u9891\u6587\u4EF6\u3002",
  "Built-in (card deal)": "\u5185\u7F6E\xB7\u53D1\u724C\u58F0",
  "Custom path": "\u81EA\u5B9A\u4E49\u8DEF\u5F84",
  "Not played": "\u4E0D\u64AD\u653E",
  "Sound file path": "\u97F3\u6548\u6587\u4EF6\u8DEF\u5F84",
  "Enter a vault-relative path (e.g. assets/send.mp3).": "\u586B\u5E93\u5185\u76F8\u5BF9\u8DEF\u5F84\uFF08\u5982 assets/send.mp3\uFF09\u3002",
  Preview: "\u8BD5\u542C",
  "Failed to play the sound: ": "\u97F3\u6548\u64AD\u653E\u5931\u8D25\uFF1A",
  "Tag position": "\u6807\u7B7E\u4F4D\u7F6E",
  "Show tags at the bottom of the card, or keep them where they appear in the text.": "\u6807\u7B7E\u62BD\u5230\u5361\u7247\u6B63\u6587\u672B\u5C3E\uFF0C\u8FD8\u662F\u4FDD\u7559\u5728\u53E5\u5B50\u91CC\u539F\u6765\u7684\u4F4D\u7F6E\u3002",
  "In place": "\u539F\u4F4D",
  "What needs doing...": "\u8981\u505A\u4EC0\u4E48\uFF1F\u5199\u4E0B\u6765\u2026",
  Afdian: "\u7231\u53D1\u7535",
  "Data health check": "\u{1FA7A} \u6570\u636E\u4F53\u68C0",
  "Scans your daily notes for structural problems and for memos written by the old Memos plugin. Files are backed up before anything is written.": "\u68C0\u6D4B\u65E5\u8BB0\u6587\u4EF6\u4E2D\u7684\u6570\u636E\u7ED3\u6784\u95EE\u9898\uFF0C\u4EE5\u53CA\u65E7\u7248 Memos \u63D2\u4EF6\u5199\u4E0B\u7684 memo\u3002\u4FEE\u590D\u524D\u4F1A\u81EA\u52A8\u5907\u4EFD\u5230 .rememo-backup/\uFF0C\u53EF\u653E\u5FC3\u64CD\u4F5C\u3002",
  "Recently fixed": "\u2705 \u6700\u8FD1\u4FEE\u590D",
  Clear: "\u6E05\u7A7A",
  "Re-scan": "\u91CD\u65B0\u4F53\u68C0",
  "Migrate all legacy files ({n})": "\u4E00\u952E\u8FC1\u79FB\u5168\u90E8\u65E7\u6587\u4EF6\uFF08{n} \u4E2A\uFF09",
  "Auto-fix all ({n})": "\u4E00\u952E\u4FEE\u590D\u5168\u90E8\uFF08{n} \u6761\uFF09",
  "{files} files \xB7 {lines} memos \xB7 {issues} issues": "\u6709\u95EE\u9898\u6587\u4EF6 {files} \xB7 memo {lines} \u6761 \xB7 \u95EE\u9898 {issues} \u4E2A",
  " (incl. {n} legacy-format files)": "\uFF08\u542B\u65E7\u683C\u5F0F\u6587\u4EF6 {n} \u4E2A\uFF09",
  " ({n} auto-fixable)": "\uFF08\u53EF\u4FEE {n} \u6761\uFF09",
  "Scanning\u2026 {done}/{total}": "\u626B\u63CF\u4E2D\u2026 {done}/{total}",
  "Working\u2026": "\u5904\u7406\u4E2D\u2026",
  "No problems found \u{1F389}": "\u6CA1\u53D1\u73B0\u95EE\u9898 \u{1F389}",
  "{n} errors": "{n} \u5904\u9519\u8BEF",
  "{n} memos": "{n} \u6761 memo",
  "Migrate file": "\u6574\u6587\u4EF6\u8FC1\u79FB",
  "Migrating\u2026": "\u8FC1\u79FB\u4E2D\u2026",
  "Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards.": "\u628A\u672C\u6587\u4EF6\u7684\u65E7\u683C\u5F0F\u884C\u6574\u4F53\u8FC1\u79FB\u4E3A\u65B0\u5361\u7247\u5757\uFF08\u81EA\u52A8\u5907\u4EFD\uFF09\uFF0C\u8FC1\u79FB\u540E\u65E7\u6570\u636E\u6062\u590D\u6E32\u67D3\u3002",
  "{rule} \u2014 fix to:": "\u300C{rule}\u300D\u4FEE\u590D\u4E3A\uFF1A",
  "Fix this line": "\u4FEE\u590D\u8FD9\u6761",
  View: "\u67E5\u770B",
  Ignore: "\u5FFD\u7565",
  "Fix all": "\u4E00\u952E\u4FEE\u590D",
  "Scan failed: ": "\u626B\u63CF\u5931\u8D25\uFF1A",
  "Migration failed: ": "\u8FC1\u79FB\u5931\u8D25\uFF1A",
  "no auto-fixable issues": "\u6CA1\u6709\u53EF\u81EA\u52A8\u4FEE\u590D\u7684\u95EE\u9898",
  "cannot auto-fix further \u2014 the remaining issues need manual work or a migration": "\u65E0\u6CD5\u7EE7\u7EED\u81EA\u52A8\u4FEE\u590D\uFF08\u5269\u4F59\u95EE\u9898\u9700\u4EBA\u5DE5\u5904\u7406\u6216\u8FC1\u79FB\uFF09",
  "fix-round limit reached; re-scan to check what is left": "\u5DF2\u8FBE\u4FEE\u590D\u8F6E\u6B21\u4E0A\u9650\uFF0C\u8BF7\u518D\u70B9\u300C\u91CD\u65B0\u4F53\u68C0\u300D\u786E\u8BA4\u5269\u4F59\u9879",
  "Migration done: {n} entries converted": "\u8FC1\u79FB\u5B8C\u6210\uFF1A\u8F6C\u6362 {n} \u4E2A\u65E7\u5355\u4F4D",
  "Migrated all: {files} files \xB7 {n} entries converted": "\u5168\u90E8\u8FC1\u79FB\u5B8C\u6210\uFF1A{files} \u4E2A\u6587\u4EF6 \xB7 \u8F6C\u6362 {n} \u4E2A\u65E7\u5355\u4F4D",
  ", {n} cross-day comments moved to their daily notes": "\uFF0C{n} \u6761\u8DE8\u5929\u8BC4\u8BBA\u5DF2\u843D\u5230\u5BF9\u5E94\u65E5\u8BB0",
  ", {n} deleted comments dropped": "\uFF0C\u4E22\u5F03\u5DF2\u5220\u8BC4\u8BBA {n} \u884C",
  ", {n} entries kept as-is (could not be mapped)": "\uFF0C{n} \u4E2A\u5355\u4F4D\u65E0\u6CD5\u6620\u5C04\u5DF2\u539F\u6837\u4FDD\u7559",
  ", failed: {list}": "\uFF0C\u5931\u8D25\uFF1A{list}",
  ". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks.": "\u3002\u5907\u4EFD\u5728 .rememo-backup/migrate-*\uFF0C\u65E7\u6570\u636E\u5DF2\u6062\u590D\u4E3A\u65B0\u5361\u7247\u5757\u3002",
  ". Backups are in .rememo-backup/migrate-*.": "\u3002\u5907\u4EFD\u5728 .rememo-backup/migrate-*\u3002",
  "Nothing to migrate ({n} lines lack a time and need manual work).": "\u6CA1\u6709\u53EF\u8FC1\u79FB\u7684\u65E7\u5355\u4F4D\uFF08{n} \u884C\u7F3A\u65F6\u95F4\u7B49\uFF0C\u9700\u4EBA\u5DE5\u5904\u7406\uFF09\u3002",
  "This file has no legacy-format lines \u2014 no migration needed.": "\u8FD9\u4E2A\u6587\u4EF6\u6CA1\u6709\u65E7\u683C\u5F0F\u884C\uFF0C\u65E0\u9700\u8FC1\u79FB\u3002",
  "Legacy <br> line breaks": "\u65E7 <br> \u6362\u884C\u7F16\u7801",
  "Duplicate ^id": "\u91CD\u590D ^id",
  "Legacy format row": "\u65E7\u683C\u5F0F\u884C",
  "Legacy 14-digit timestamp": "\u65E7 14 \u4F4D\u65F6\u95F4\u6233",
  "Missing ^id": "\u7F3A\u5C11 ^id",
  "This line contains the legacy <br> line-break encoding. The old single-line format is retired: <br> cannot express block-level Markdown, and it reads badly in the file itself. The fix is not line-by-line \u2014 migrate the whole file to the new card-block format.": "\u884C\u5185\u5B58\u5728\u65E7\u7248\u6362\u884C\u7F16\u7801 <br>\u3002\u65E7\u5355\u884C\u683C\u5F0F\u5DF2\u5F03\u7528\uFF1A<br> \u65E0\u6CD5\u8868\u8FBE\u5757\u7EA7 markdown\uFF08\u5217\u8868/\u4EE3\u7801\u5757\u9700\u8981\u771F\u5B9E\u6362\u884C\uFF09\uFF0C\u539F\u6587\u4EF6\u89C2\u611F\u4E5F\u5DEE\u3002\u5904\u7406\u65B9\u5F0F\u4E0D\u662F\u9010\u884C\u4FEE\u8865\u2014\u2014\u542B <br> \u7684\u6587\u4EF6\u5E94\u6574\u4F53\u8FC1\u79FB\u5230\u65B0\u5361\u7247\u5757\u683C\u5F0F\u3002",
  "This top-level line is not a card heading (an old single-line memo, or text written by hand), so Rememo does not render it. Fix: use the migrate button on this file to convert everything at once \u2014 a backup is taken automatically and old comments fold into their parent card.": "\u9876\u5C42\u884C\u4E0D\u662F\u65B0\u683C\u5F0F\u7684\u7EAF\u6807\u8BC6\u5934\uFF08\u65E7\u5355\u884C\u6570\u636E/\u624B\u5199\u6DF7\u5165\uFF09\uFF0C\u8BFB\u53D6\u7AEF\u4E0D\u6E32\u67D3\u5B83\u3002\u4FEE\u590D\uFF1A\u70B9\u672C\u6587\u4EF6\u7684\u300C\u6574\u6587\u4EF6\u8FC1\u79FB\u300D\u7EDF\u4E00\u8F6C\u6362\uFF08\u81EA\u52A8\u5907\u4EFD\uFF0C\u65E7\u8BC4\u8BBA\u5B50\u6811\u4F1A\u6298\u53E0\u8FDB\u7236\u5361\u6B63\u6587\uFF09\u3002",
  "The same ^id appears more than once in this file. ^id is the persistent key of a memo or comment: duplicates make comments, the recycle bin and references ambiguous. Fix: keep the first occurrence and give later duplicates a fresh random ^id.": "\u540C\u4E00\u6587\u4EF6\u91CC\u51FA\u73B0\u91CD\u590D\u7684 ^id\u3002^id \u662F memo/\u8BC4\u8BBA\u7684\u6301\u4E45\u4E3B\u952E\uFF0C\u91CD\u590D\u4F1A\u4F7F\u8BC4\u8BBA\u5F52\u5C5E\u3001\u56DE\u6536\u7AD9\u3001\u5F15\u7528\u5168\u90E8\u6B67\u4E49\u3002\u4FEE\u590D\uFF1A\u4FDD\u7559\u7B2C\u4E00\u4E2A\u51FA\u73B0\u7684 id\uFF0C\u540E\u7EED\u91CD\u590D\u884C\u6362\u6210\u4E00\u4E2A\u65B0\u7684\u968F\u673A ^id\u3002",
  "The line starts with a legacy 14-digit timestamp (YYYYMMDDHHmmss). Times are stored as HH:mm:ss \u2014 the old reader keeps asking to rewrite it. Fix: replace only the timestamp, keeping the content and the ^id.": "\u884C\u9996\u662F\u65E7\u7248 14 \u4F4D\u65F6\u95F4\u6233\uFF08YYYYMMDDHHmmss\uFF09\u3002\u65F6\u95F4\u5E94\u7EDF\u4E00\u4E3A HH:mm:ss\uFF08\u5E26\u79D2\uFF09\u3002\u4FEE\u590D\uFF1A\u53EA\u66FF\u6362\u65F6\u95F4\u4F4D\u4E3A HH:mm:ss\uFF0C\u5185\u5BB9\u4E0E ^id \u4E0D\u52A8\u3002",
  "This list line has no trailing ^id. Without a persistent block id, a line cannot be edited, commented on, recycled or referenced once its line number changes. Fix: append a 6-character ^id.": "\u5217\u8868\u884C\uFF08memo/\u8BC4\u8BBA\uFF09\u6CA1\u6709\u884C\u5C3E ^id\u3002\u6CA1\u6709\u6301\u4E45\u5757 id \u7684\u884C\uFF0C\u4E00\u65E6\u884C\u53F7\u53D8\u5316\u5C31\u65E0\u6CD5\u88AB\u7F16\u8F91\u3001\u8BC4\u8BBA\u3001\u56DE\u6536\u6216\u5F15\u7528\u3002\u4FEE\u590D\uFF1A\u884C\u5C3E\u8865\u4E00\u4E2A 6 \u4F4D\u968F\u673A ^id\u3002",
  "contains {n} <br>; {m} lines affected in this file \u2014 migrate the whole file": "\u8BE5\u884C\u542B {n} \u5904 <br>\uFF1B\u672C\u6587\u4EF6\u5171 {m} \u884C\u53D7\u5F71\u54CD\uFF0C\u5EFA\u8BAE\u6574\u4F53\u8FC1\u79FB",
  "legacy-format row: a whole-file migration converts it into a card block": "\u65E7\u683C\u5F0F\u884C\uFF1A\u6574\u6587\u4EF6\u8FC1\u79FB\u53EF\u5C06\u5176\u8F6C\u6210\u65B0\u683C\u5F0F\u5361\u7247\u5757",
  "first seen at line {n}": "\u9996\u6B21\u51FA\u73B0\u5728\u7B2C {n} \u884C",
  "Your old memos are still here": "\u4F60\u7684\u65E7 memo \u8FD8\u5728",
  "This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.": "\u5E93\u91CC\u68C0\u6D4B\u5230 {n} \u884C\u65E7\u7248 Memos \u683C\u5F0F\u7684 memo\uFF0CRememo \u76EE\u524D\u4E0D\u6E32\u67D3\u5B83\u4EEC\u3002\u6570\u636E\u6CA1\u6709\u4E22\u2014\u2014\u8DD1\u4E00\u6B21\u300C\u6570\u636E\u4F53\u68C0\u300D\u5373\u53EF\u628A\u5B83\u4EEC\u8F6C\u6210\u5361\u7247\u5757\u3002",
  "Open data health check": "\u6253\u5F00\u6570\u636E\u4F53\u68C0"
};
var zhTW = {};
const localeMap = {
  ar,
  cs: cz,
  da: da$1,
  de: de$1,
  en,
  "en-gb": enGB,
  es,
  fr,
  hi: hi$1,
  id: id$1,
  it,
  ja: ja$1,
  ko,
  nl,
  nn: no,
  pl,
  pt,
  "pt-br": ptBR,
  ro,
  ru,
  tr,
  "zh-cn": zhCN,
  "zh-tw": zhTW
};
const locale = localeMap[require$$0.moment.locale()];
function t$1(str) {
  return locale && locale[str] || en[str] || str;
}
function tf$1(str, vars) {
  const template = t$1(str);
  return typeof template === "string" ? template.replace(/\{(\w+)\}/g, (_, k) => {
    var _a;
    return String((_a = vars[k]) != null ? _a : "");
  }) : String(str);
}
function extractDeletedAt(content) {
  const m2 = /(?:^|\s)deletedAt:\s*(.+?)\s*$/.exec(content);
  if (m2) {
    const value = m2[1].trim();
    if (/^\d{14}$/.test(value) || /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
      return {
        isDeleted: true,
        deletedAt: value,
        rest: content.slice(0, m2.index).trimEnd()
      };
    }
  }
  return { isDeleted: false, deletedAt: "", rest: content };
}
function parseDeletedAtMs(value) {
  const m2 = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value) || /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(value);
  if (!m2)
    return null;
  const y2 = Number(m2[1]);
  const mo = Number(m2[2]);
  const d = Number(m2[3]);
  const h2 = Number(m2[4]);
  const mi2 = Number(m2[5]);
  const s = Number(m2[6]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h2 > 23 || mi2 > 59 || s > 59)
    return null;
  const t2 = new Date(y2, mo - 1, d, h2, mi2, s).getTime();
  return Number.isNaN(t2) ? null : t2;
}
function extractMemoTaskTypeFromLine(line) {
  const match = /^[\s-*]*\[(.{1})\]/.exec(line);
  return match ? match[1] : "";
}
const getTaskType = (memoTaskType) => {
  if (memoTaskType === " ")
    return "TASK-TODO";
  if (memoTaskType === "x" || memoTaskType === "X")
    return "TASK-DONE";
  return "TASK-" + memoTaskType;
};
function extractMemoTime(rawContent) {
  const t2 = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(rawContent);
  if (t2) {
    return {
      time: t2[3] ? `${t2[1]}:${t2[2]}:${t2[3]}` : `${t2[1]}:${t2[2]}`,
      isOld: !t2[3],
      rest: rawContent.slice(t2[0].length).replace(/^ /, "")
    };
  }
  const ts = /^(\d{14})\s?(.*)$/.exec(rawContent);
  if (ts) {
    const hh2 = ts[1].slice(8, 10);
    const mm = ts[1].slice(10, 12);
    const ss = ts[1].slice(12, 14);
    return { time: `${hh2}:${mm}:${ss}`, isOld: true, rest: ts[2].trim() };
  }
  return { time: "", isOld: false, rest: rawContent.trim() };
}
const INDENT_UNIT = 4;
function getIndentWidth(line) {
  let width = 0;
  for (const ch2 of line) {
    if (ch2 === " ")
      width += 1;
    else if (ch2 === "	")
      width += INDENT_UNIT;
    else
      break;
  }
  return width;
}
function unindentContentLine(line) {
  return line.length >= 4 ? line.slice(4) : line;
}
const TIME_TEXT = String.raw`(?:\d{1,2}:\d{2}(?::\d{2})?|\d{14})`;
const DELETED_AT_VALUE = String.raw`(?:\d{14}|\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})`;
const PURE_HEADER_LINE = new RegExp(
  String.raw`^[-*]\s(\[[^\]]{1}\]\s?)?${TIME_TEXT}(\s+deletedAt:\s*${DELETED_AT_VALUE})?\s*(\^[A-Za-z0-9]{6})?\s*$`
);
const TOP_BULLET_LINE = /^[-*]\s/;
function classifyMemoRow(line) {
  if (!TOP_BULLET_LINE.test(line))
    return "other";
  return PURE_HEADER_LINE.test(line) ? "pure-header" : "old-top-row";
}
function detectFileEra(lines) {
  for (const line of lines) {
    if (TOP_BULLET_LINE.test(line)) {
      return PURE_HEADER_LINE.test(line) ? "new" : "old";
    }
  }
  return "unknown";
}
class DailyNotesFolderMissingError extends Error {
}
async function getMemosFromDailyNote(dailyNote, allMemos, onLegacyCount) {
  if (!dailyNote) {
    return [];
  }
  const { vault } = appStore.getState().dailyNotesState.app;
  let fileContents = await vault.read(dailyNote);
  let fileLines = getAllLinesFromFile(fileContents);
  const baseDate = getDateFromFile_1(dailyNote, "day");
  parseMemosFromNote(fileLines, dailyNote, allMemos, baseDate, onLegacyCount);
  return allMemos;
}
function parseMemosFromNote(fileLines, dailyNote, allMemos, baseDate, onLegacyCount) {
  const rule = getMemoSectionRule(MemoHeading);
  let active = false;
  let current = null;
  let pendingBlanks = 0;
  let legacyRows = 0;
  const flush = () => {
    if (!current) {
      pendingBlanks = 0;
      return;
    }
    const memoDate = require$$0.moment(baseDate);
    if (current.time) {
      const [h2, m2, s] = current.time.split(":").map((x2) => parseInt(x2));
      memoDate.hours(h2).minutes(m2);
      if (!isNaN(s))
        memoDate.seconds(s);
    }
    const content = current.body.join("\n");
    allMemos.push({
      id: memoDate.format("YYYYMMDDHHmmss") + current.idx,
      content,
      user_id: 1,
      createdAt: memoDate.format("YYYY/MM/DD HH:mm:ss"),
      updatedAt: memoDate.format("YYYY/MM/DD HH:mm:ss"),
      memoType: current.memoType,
      hasId: current.hasId,
      linkId: "",
      isDeleted: current.isDeleted,
      deletedAt: current.deletedAt,
      path: dailyNote.path,
      blockStart: current.idx,
      blockEnd: current.bodyEnd
    });
    current = null;
    pendingBlanks = 0;
  };
  const parseHeader = (line, i) => {
    const memoType = /^[-*]\s\[(.{1})\]\s?/.test(line) ? getTaskType(extractMemoTaskTypeFromLine(line)) : "JOURNAL";
    const stripped = line.replace(/^[-*]\s(\[[^\]]{1}\]\s?)?/, "");
    const { time, rest } = extractMemoTime(stripped);
    let content = rest;
    let hasId;
    const idMatch = /\^([A-Za-z0-9]{6})\s*$/.exec(content);
    if (idMatch) {
      hasId = idMatch[1];
      content = content.slice(0, idMatch.index).trimEnd();
    } else {
      hasId = Math.random().toString(36).slice(-6);
    }
    const delMatch = extractDeletedAt(content);
    let isDeleted = false;
    let deletedAt = "";
    if (delMatch.isDeleted) {
      isDeleted = true;
      deletedAt = delMatch.deletedAt;
    }
    return {
      idx: i,
      hasId,
      time: time || "",
      deletedAt,
      isDeleted,
      memoType,
      body: [],
      bodyEnd: i
    };
  };
  for (let i = 0; i < fileLines.length; i++) {
    const line = fileLines[i];
    if (isMemoHeadingLine(line, rule)) {
      flush();
      active = true;
      continue;
    }
    if (active && isMemoSectionBoundary(line, rule)) {
      active = false;
      flush();
      continue;
    }
    if (!active)
      continue;
    const cls = classifyMemoRow(line);
    if (cls === "pure-header") {
      flush();
      current = parseHeader(line, i);
      continue;
    }
    if (cls === "old-top-row") {
      legacyRows++;
      flush();
      continue;
    }
    if (!current) {
      continue;
    }
    if (line.trim() === "") {
      pendingBlanks++;
      continue;
    }
    if (getIndentWidth(line) >= 4) {
      if (pendingBlanks > 0) {
        for (let b = 0; b < pendingBlanks; b++)
          current.body.push("");
        pendingBlanks = 0;
      }
      current.body.push(unindentContentLine(line));
      current.bodyEnd = i;
      continue;
    }
    flush();
  }
  flush();
  if (onLegacyCount) {
    onLegacyCount(dailyNote.path, legacyRows);
  } else {
    legacySignal.report(dailyNote.path, legacyRows);
  }
}
async function getMemos(onBatch) {
  const memos = [];
  const { vault } = appStore.getState().dailyNotesState.app;
  const folder = getDailyNotePath();
  if (folder === "" || folder === void 0) {
    new require$$0.Notice(t$1("Please check your daily note plugin OR periodic notes plugin settings"));
    return memos;
  }
  const dailyNotesFolder = vault.getAbstractFileByPath(require$$0.normalizePath(folder));
  if (!(dailyNotesFolder instanceof require$$0.TFolder)) {
    throw new DailyNotesFolderMissingError("Failed to find daily notes folder");
  }
  const dailyNotes = getAllDailyNotes_1();
  const files = Object.entries(dailyNotes).filter(([, f2]) => f2 instanceof require$$0.TFile && f2.extension === "md").sort((a, b) => b[0].localeCompare(a[0]));
  const legacyCounts = /* @__PURE__ */ new Map();
  const BATCH_SIZE = 5;
  for (let i = 0; i < files.length; i++) {
    await getMemosFromDailyNote(files[i][1], memos, (path, count) => legacyCounts.set(path, count));
    if (onBatch && (i + 1) % BATCH_SIZE === 0) {
      await onBatch([...memos]);
    }
  }
  legacySignal.replaceAll(legacyCounts);
  if (onBatch && files.length > 0) {
    await onBatch([...memos]);
  }
  return memos;
}
const getAllLinesFromFile = (cache) => cache.split(/\r?\n/);
class MemoService {
  constructor() {
    this.initialized = false;
    this.autoCleaning = false;
  }
  getState() {
    return appStore.getState().memoState;
  }
  get isInitialized() {
    return this.initialized;
  }
  invalidate() {
    this.initialized = false;
  }
  async fetchAllMemos(options) {
    const accumulatedMemos = [];
    await getMemos(async (batchMemos) => {
      accumulatedMemos.push(...batchMemos);
      if (!(options == null ? void 0 : options.silent)) {
        this.updateMemoStore(accumulatedMemos);
      }
    });
    if (options == null ? void 0 : options.silent) {
      this.updateMemoStore(accumulatedMemos);
    }
    if (!this.initialized) {
      this.initialized = true;
    }
    await this.autoCleanRecycleBin();
    return accumulatedMemos;
  }
  async fetchMemosFromFile(file) {
    const memos = [];
    await getMemosFromDailyNote(file, memos);
    const { memoState } = appStore.getState();
    const others = memoState.memos.filter((m2) => m2.path !== file.path);
    this.updateMemoStore([...others, ...memos]);
  }
  async fetchDeletedMemos() {
    const deletedMemos = this.getState().memos.filter((m2) => m2.isDeleted);
    return deletedMemos.sort(
      (a, b) => new Date(b.deletedAt || "").getTime() - new Date(a.deletedAt || "").getTime()
    );
  }
  async autoCleanRecycleBin() {
    if (this.autoCleaning)
      return;
    this.autoCleaning = true;
    try {
      const { settings } = appStore.getState().settingsState;
      if (!settings.EnableRecycleBin || settings.RecycleBinRetention === "never")
        return;
      const days = Number(settings.RecycleBinRetention);
      if (!Number.isFinite(days) || days <= 0)
        return;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1e3;
      const expired = this.getState().memos.filter((m2) => {
        if (!m2.isDeleted)
          return false;
        const deletedAtMs = parseDeletedAtMs(m2.deletedAt);
        return deletedAtMs !== null && deletedAtMs <= cutoff;
      });
      if (expired.length === 0)
        return;
      let cleaned = 0;
      for (const memo2 of expired) {
        try {
          await this.deleteMemoById(memo2.id, memo2.hasId, memo2.path);
          cleaned += 1;
        } catch (error) {
          console.error("[rememo] auto-clean failed:", memo2.id, error);
        }
      }
      if (cleaned > 0) {
        new require$$0.Notice(
          t$1("Auto-cleaned {N} expired memos from the recycle bin").replace("{N}", String(cleaned)),
          8e3
        );
      }
    } catch (error) {
      console.error("[rememo] auto-clean error:", error);
    } finally {
      this.autoCleaning = false;
    }
  }
  pushMemo(memo2) {
    appStore.dispatch({
      type: "INSERT_MEMO",
      payload: { memo: { ...memo2 } }
    });
  }
  pushCommentMemo(memo2) {
    appStore.dispatch({
      type: "INSERT_MEMO",
      payload: { memo: { ...memo2 } }
    });
  }
  getMemoById(id2) {
    return this.getState().memos.find((m2) => m2.id === id2) || null;
  }
  getMemoByLinkTarget(target) {
    const parsed = parseLinkTarget(target);
    if (!parsed)
      return null;
    if (!parsed.isLegacy && parsed.fileName) {
      return this.getState().memos.find(
        (m2) => m2.hasId === parsed.id && (m2.path === parsed.fileName || m2.path.endsWith("/" + parsed.fileName))
      ) || null;
    }
    return this.getMemoById(parsed.id) || null;
  }
  async hideMemoById(id2, hasId, path) {
    const file = await obHideMemo(id2, hasId, path);
    if (file) {
      await this.fetchMemosFromFile(file);
    }
  }
  async restoreMemoById(id2, hasId, path) {
    const file = await restoreMemo(id2, hasId, path);
    if (file) {
      await this.fetchMemosFromFile(file);
    }
  }
  async deleteMemoById(id2, hasId, path) {
    const file = await deleteMemo(id2, hasId, path);
    if (file) {
      await this.fetchMemosFromFile(file);
    }
  }
  async toggleMemoTask(memo2) {
    const file = await toggleMemoTask(memo2.id, memo2.hasId, memo2.path);
    if (file) {
      await this.fetchMemosFromFile(file);
    }
  }
  async toggleMemoTaskType(memo2) {
    const file = await toggleMemoTaskType(memo2.id, memo2.hasId, memo2.path);
    if (file) {
      await this.fetchMemosFromFile(file);
    }
  }
  editMemo(memo2) {
    appStore.dispatch({
      type: "EDIT_MEMO",
      payload: memo2
    });
  }
  updateTagsState() {
    const { memos } = this.getState();
    const uniqueTags = /* @__PURE__ */ new Set();
    const tagCounts = {};
    memos.filter((memo2) => !memo2.isDeleted).forEach((memo2) => {
      const tags = this.extractTagsFromContent(memo2.content);
      tags.forEach((tag) => {
        uniqueTags.add(tag);
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    appStore.dispatch({
      type: "SET_TAGS",
      payload: {
        tags: Array.from(uniqueTags),
        tagsNum: tagCounts
      }
    });
  }
  clearMemos() {
    appStore.dispatch({
      type: "SET_MEMOS",
      payload: { memos: [] }
    });
  }
  getLinkedMemos(memo2) {
    var _a;
    const fileName = (_a = memo2.path.split("/").pop()) != null ? _a : memo2.path;
    const targets = memo2.hasId ? [`${fileName}#^${memo2.hasId}`] : [];
    return this.getState().memos.filter(
      (m2) => m2.id !== memo2.id && !m2.isDeleted && (targets.some((t2) => m2.content.includes(t2)) || m2.content.includes(memo2.id))
    );
  }
  async createMemo(text, isTask, date) {
    return await waitForInsert(text, isTask, date);
  }
  async importMemos(text, isList2, date) {
    return await waitForInsert(text, isList2, date);
  }
  async updateMemo(params) {
    return await changeMemo(
      params.memoId,
      params.text,
      params.type,
      params.path,
      params.hasId
    );
  }
  extractTagsFromContent(content) {
    const tags = /* @__PURE__ */ new Set();
    const matches = [
      ...content.match(TAG_REG) || [],
      ...content.match(NOP_FIRST_TAG_REG) || [],
      ...content.match(FIRST_TAG_REG) || []
    ];
    matches.forEach((match) => {
      if (TAG_REG.test(match)) {
        tags.add(match.replace(TAG_REG, "$1").trim());
      } else if (NOP_FIRST_TAG_REG.test(match)) {
        tags.add(match.replace(NOP_FIRST_TAG_REG, "$1").trim());
      } else if (FIRST_TAG_REG.test(match)) {
        tags.add(match.replace(FIRST_TAG_REG, "$2").trim());
      }
    });
    return Array.from(tags).filter((tag) => !tag.endsWith("/") && !tag.startsWith("/"));
  }
  updateMemoStore(memos) {
    appStore.dispatch({
      type: "SET_MEMOS",
      payload: { memos }
    });
  }
}
const memoService = new MemoService();
class LocationService {
  constructor() {
    this.updateStateWithLocation = () => {
      var _a, _b, _c, _d, _e, _f;
      const { pathname, search, hash: hash2 } = window.location;
      const urlParams = new URLSearchParams(search);
      const state = {
        pathname: "/",
        hash: "",
        query: {
          tag: "",
          duration: null,
          text: "",
          type: "",
          filter: ""
        }
      };
      state.query.tag = (_a = urlParams.get("tag")) != null ? _a : "";
      state.query.type = (_b = urlParams.get("type")) != null ? _b : "";
      state.query.text = (_c = urlParams.get("text")) != null ? _c : "";
      state.query.filter = (_d = urlParams.get("filter")) != null ? _d : "";
      const from = parseInt((_e = urlParams.get("from")) != null ? _e : "0");
      const to = parseInt((_f = urlParams.get("to")) != null ? _f : "0");
      if (to > from && to !== 0) {
        state.query.duration = {
          from,
          to
        };
      }
      state.hash = hash2;
      state.pathname = this.getValidPathname(pathname);
      appStore.dispatch({
        type: "SET_LOCATION",
        payload: state
      });
    };
    this.getState = () => {
      return appStore.getState().locationState;
    };
    this.clearQuery = () => {
      appStore.dispatch({
        type: "SET_QUERY",
        payload: {
          tag: "",
          duration: null,
          text: "",
          type: "",
          filter: ""
        }
      });
    };
    this.setQuery = (query) => {
      appStore.dispatch({
        type: "SET_QUERY",
        payload: query
      });
    };
    this.setHash = (hash2) => {
      appStore.dispatch({
        type: "SET_HASH",
        payload: {
          hash: hash2
        }
      });
    };
    this.setPathname = (pathname) => {
      appStore.dispatch({
        type: "SET_PATHNAME",
        payload: {
          pathname
        }
      });
    };
    this.pushHistory = (pathname) => {
      appStore.dispatch({
        type: "SET_PATHNAME",
        payload: {
          pathname
        }
      });
    };
    this.replaceHistory = (pathname) => {
      appStore.dispatch({
        type: "SET_PATHNAME",
        payload: {
          pathname
        }
      });
    };
    this.setMemoTypeQuery = (type = "") => {
      appStore.dispatch({
        type: "SET_TYPE",
        payload: {
          type
        }
      });
    };
    this.setMemoFilter = (filterId) => {
      appStore.dispatch({
        type: "SET_QUERY_FILTER",
        payload: filterId
      });
    };
    this.setTextQuery = (text) => {
      appStore.dispatch({
        type: "SET_TEXT",
        payload: {
          text
        }
      });
    };
    this.setTimeQuery = (duration) => {
      appStore.dispatch({
        type: "SET_DURATION_QUERY",
        payload: {
          duration
        }
      });
    };
    this.setTagQuery = (tag) => {
      appStore.dispatch({
        type: "SET_TAG_QUERY",
        payload: {
          tag
        }
      });
    };
    this.setFromAndToQuery = (from, to) => {
      appStore.dispatch({
        type: "SET_DURATION_QUERY",
        payload: {
          duration: { from, to }
        }
      });
    };
    this.getValidPathname = (pathname) => {
      if (["/", "/homeboard", "/recycle", "/audit"].includes(pathname)) {
        return pathname;
      } else {
        return "/";
      }
    };
    this.updateStateWithLocation();
    window.onpopstate = () => {
      this.updateStateWithLocation();
    };
  }
}
const locationService = new LocationService();
var storage;
((storage2) => {
  function get(keys) {
    const data = {};
    for (const key of keys) {
      try {
        const stringifyValue = localStorage.getItem(key);
        if (stringifyValue !== null) {
          const val = JSON.parse(stringifyValue);
          data[key] = val;
        }
      } catch (error) {
        console.error("Get storage failed in ", key, error);
      }
    }
    return data;
  }
  storage2.get = get;
  function set(data) {
    for (const key in data) {
      try {
        const stringifyValue = JSON.stringify(data[key]);
        localStorage.setItem(key, stringifyValue);
      } catch (error) {
        console.error("Save storage failed in ", key, error);
      }
    }
  }
  storage2.set = set;
  function remove(keys) {
    for (const key of keys) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.error("Remove storage failed in ", key, error);
      }
    }
  }
  storage2.remove = remove;
  function removeRaw(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error("Remove storage failed in ", key, error);
    }
  }
  storage2.removeRaw = removeRaw;
})(storage || (storage = {}));
class GlobalStateService {
  constructor() {
    var _a, _b, _c;
    this.getState = () => {
      return appStore.getState().globalState;
    };
    this.setEditMemoId = (editMemoId) => {
      appStore.dispatch({
        type: "SET_EDIT_MEMO_ID",
        payload: {
          editMemoId
        }
      });
    };
    this.setMarkMemoId = (markMemoId) => {
      appStore.dispatch({
        type: "SET_MARK_MEMO_ID",
        payload: {
          markMemoId
        }
      });
    };
    this.setIsMobileView = (isMobileView) => {
      appStore.dispatch({
        type: "SET_MOBILE_VIEW",
        payload: {
          isMobileView
        }
      });
    };
    this.setShowSiderbarInMobileView = (showSiderbarInMobileView) => {
      appStore.dispatch({
        type: "SET_SHOW_SIDEBAR_IN_MOBILE_VIEW",
        payload: {
          showSiderbarInMobileView
        }
      });
    };
    this.setAppSetting = (appSetting) => {
      appStore.dispatch({
        type: "SET_APP_SETTING",
        payload: appSetting
      });
      storage.set(appSetting);
    };
    const cachedSetting = storage.get([
      "shouldSplitMemoWord",
      "shouldHideImageUrl",
      "shouldUseMarkdownParser"
    ]);
    const defaultAppSetting = {
      shouldSplitMemoWord: (_a = cachedSetting.shouldSplitMemoWord) != null ? _a : true,
      shouldHideImageUrl: (_b = cachedSetting.shouldHideImageUrl) != null ? _b : true,
      shouldUseMarkdownParser: (_c = cachedSetting.shouldUseMarkdownParser) != null ? _c : true
    };
    storage.removeRaw("useTinyUndoHistoryCache");
    storage.removeRaw("tinyUndoActionsCache");
    storage.removeRaw("tinyUndoIndexCache");
    this.setAppSetting(defaultAppSetting);
  }
}
const globalStateService = new GlobalStateService();
const PLUGIN_ID = "rememo";
const FILTERS_JSON_NAME = "filters.json";
const LEGACY_QUERY_JSON_NAME = "query.json";
const PRESETS_VERSION = 2;
const nowString = () => require$$0.moment().format("YYYY/MM/DD HH:mm:ss");
const getPluginDir = (app2) => {
  var _a, _b, _c;
  const plugins = app2.plugins;
  const dir = (_c = (_b = (_a = plugins == null ? void 0 : plugins.plugins) == null ? void 0 : _a[PLUGIN_ID]) == null ? void 0 : _b.manifest) == null ? void 0 : _c.dir;
  return dir ? require$$0.normalizePath(dir) : require$$0.normalizePath(`${app2.vault.configDir}/plugins/obsidian-rememo`);
};
const getFiltersJsonPath = (app2) => require$$0.normalizePath(`${getPluginDir(app2)}/${FILTERS_JSON_NAME}`);
const getLegacyQueryJsonPath = (app2) => require$$0.normalizePath(`${getPluginDir(app2)}/${LEGACY_QUERY_JSON_NAME}`);
const sanitize = (raw) => {
  if (!Array.isArray(raw))
    return [];
  return raw.filter((q2) => {
    return !!q2 && typeof q2 === "object" && typeof q2.id === "string" && typeof q2.title === "string" && typeof q2.querystring === "string";
  });
};
const readJsonState = async (app2) => {
  const adapter = app2.vault.adapter;
  const path = getFiltersJsonPath(app2);
  const legacyPath = getLegacyQueryJsonPath(app2);
  let readPath = path;
  if (!await adapter.exists(path)) {
    if (!await adapter.exists(legacyPath))
      return null;
    readPath = legacyPath;
  }
  try {
    const raw = await adapter.read(readPath);
    const parsed = JSON.parse(raw);
    let state;
    if (Array.isArray(parsed)) {
      state = { version: 1, queries: sanitize(parsed) };
    } else if (parsed && typeof parsed === "object") {
      const obj = parsed;
      state = {
        version: typeof obj.version === "number" ? obj.version : 1,
        queries: sanitize(obj.queries)
      };
    } else {
      state = { version: 0, queries: [] };
    }
    if (readPath === legacyPath) {
      try {
        await adapter.write(path, raw);
        await adapter.remove(legacyPath);
      } catch (migrationError) {
        console.error("[rememo] failed to migrate query.json \u2192 filters.json", migrationError);
      }
    }
    return state;
  } catch (e) {
    console.error("[rememo] failed to read filters.json", e);
    return { version: 0, queries: [] };
  }
};
const readQueries = async (app2) => {
  var _a, _b;
  return (_b = (_a = await readJsonState(app2)) == null ? void 0 : _a.queries) != null ? _b : [];
};
const writeQueries = async (app2, queries) => {
  const state = { version: PRESETS_VERSION, queries };
  await app2.vault.adapter.write(getFiltersJsonPath(app2), JSON.stringify(state, null, 2));
};
const parseLegacyLine = (line) => {
  const m2 = /^(\d{14})(\d+)\s(.+)\s(\[[\s\S]*\])(?:\spinnedAt:\s(\d{14,}))?\s*$/.exec(line.trim());
  if (!m2)
    return null;
  const [, dateStr, idTail, title, querystring, pinnedRaw] = m2;
  const createdAt = require$$0.moment(dateStr, "YYYYMMDDHHmmss").format("YYYY/MM/DD HH:mm:ss");
  return {
    id: dateStr + idTail,
    title: title.trim(),
    querystring,
    pinnedAt: pinnedRaw ? require$$0.moment(pinnedRaw.slice(0, 14), "YYYYMMDDHHmmss").format("YYYY/MM/DD HH:mm:ss") : "",
    createdAt,
    updatedAt: createdAt,
    showIn: "sidebar"
  };
};
const readLegacyQueries = async (app2) => {
  const folder = getDailyNotePath();
  if (!folder)
    return [];
  const path = require$$0.normalizePath(`${folder}/${QUERY_FILE_NAME}.md`);
  const adapter = app2.vault.adapter;
  if (!await adapter.exists(path))
    return [];
  try {
    const raw = await adapter.read(path);
    return raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(parseLegacyLine).filter((q2) => q2 !== null);
  } catch (e) {
    console.error("[rememo] failed to migrate legacy query.md", e);
    return [];
  }
};
const basePreset = (id2, title, querystring) => ({
  id: id2,
  title,
  querystring,
  pinnedAt: "",
  createdAt: nowString(),
  updatedAt: nowString(),
  showIn: "quick"
});
const preset = (id2, title, typeValue) => basePreset(
  id2,
  title,
  JSON.stringify([{ type: "TYPE", value: { operator: "IS", value: typeValue }, relation: "AND" }])
);
const datePreset = (id2, title, operator) => basePreset(id2, title, JSON.stringify([{ type: "DATE", value: { operator, value: "" }, relation: "AND" }]));
const buildPresets = () => [
  preset("q-preset-references", t$1("Has references"), "CONNECTED"),
  preset("q-preset-images", t$1("Has images"), "IMAGED"),
  preset("q-preset-links", t$1("Has links"), "LINKED"),
  preset("q-preset-wikilinks", t$1("Has wiki links"), "WIKI_LINKED"),
  preset("q-preset-untagged", t$1("No tags"), "NOT_TAGGED"),
  preset("q-preset-open-tasks", t$1("Open tasks"), "TASK_TODO"),
  datePreset("q-preset-last-7", t$1("Last 7 days"), "LAST_7")
];
const loadQueries = async (app2) => {
  const state = await readJsonState(app2);
  if (state === null) {
    const migrated = await readLegacyQueries(app2);
    const presets = buildPresets().filter((p2) => !migrated.some((q2) => q2.id === p2.id));
    const queries = [...presets, ...migrated];
    await writeQueries(app2, queries);
    return queries;
  }
  if (state.version < PRESETS_VERSION) {
    const missing = buildPresets().filter((p2) => !state.queries.some((q2) => q2.id === p2.id));
    if (missing.length > 0) {
      const queries = [...missing, ...state.queries];
      await writeQueries(app2, queries);
      return queries;
    }
    await writeQueries(app2, state.queries);
  }
  return state.queries;
};
const addQuery = async (app2, title, querystring, showIn, random = false) => {
  const queries = await readQueries(app2);
  const now = nowString();
  const query = {
    id: require$$0.moment().format("YYYYMMDDHHmmss") + String(queries.length + 1),
    title,
    querystring,
    pinnedAt: "",
    createdAt: now,
    updatedAt: now,
    showIn,
    random
  };
  await writeQueries(app2, [...queries, query]);
  return query;
};
const updateQuery = async (app2, id2, patch) => {
  const queries = await readQueries(app2);
  const index = queries.findIndex((q2) => q2.id === id2);
  if (index < 0)
    throw new Error("Query not found");
  const updated = { ...queries[index], ...patch, updatedAt: nowString() };
  queries[index] = updated;
  await writeQueries(app2, queries);
  return updated;
};
const setQueryPinned = async (app2, id2, pinned) => {
  const queries = await readQueries(app2);
  const index = queries.findIndex((q2) => q2.id === id2);
  if (index < 0)
    return "";
  const pinnedAt = pinned ? nowString() : "";
  queries[index] = { ...queries[index], pinnedAt };
  await writeQueries(app2, queries);
  return pinnedAt;
};
const deleteQuery = async (app2, id2) => {
  const queries = await readQueries(app2);
  await writeQueries(
    app2,
    queries.filter((q2) => q2.id !== id2)
  );
};
class QueryService {
  getState() {
    return appStore.getState().queryState;
  }
  get app() {
    return appStore.getState().dailyNotesState.app;
  }
  async getMyAllQueries() {
    const data = await loadQueries(this.app);
    appStore.dispatch({
      type: "SET_QUERIES",
      payload: {
        queries: data
      }
    });
    return data;
  }
  getQueryById(id2) {
    for (const q2 of this.getState().queries) {
      if (q2.id === id2) {
        return q2;
      }
    }
  }
  pushQuery(query) {
    appStore.dispatch({
      type: "INSERT_QUERY",
      payload: {
        query: {
          ...query
        }
      }
    });
  }
  editQuery(query) {
    appStore.dispatch({
      type: "UPDATE_QUERY",
      payload: query
    });
  }
  async deleteQuery(queryId) {
    await deleteQuery(this.app, queryId);
    appStore.dispatch({
      type: "DELETE_QUERY_BY_ID",
      payload: {
        id: queryId
      }
    });
  }
  async createQuery(title, querystring, showIn = "sidebar", random = false) {
    return addQuery(this.app, title, querystring, showIn, random);
  }
  async updateQuery(queryId, title, querystring, showIn, random) {
    return updateQuery(this.app, queryId, { title, querystring, showIn, random });
  }
  async pinQuery(queryId) {
    return setQueryPinned(this.app, queryId, true);
  }
  async unpinQuery(queryId) {
    return setQueryPinned(this.app, queryId, false);
  }
}
const queryService = new QueryService();
class ResourceService {
  async upload(file) {
    const { vault, fileManager } = appStore.getState().dailyNotesState.app;
    const fileArray = await file.arrayBuffer();
    const ext = getExt(file.type);
    const dailyNotes = getAllDailyNotes_1();
    const date = require$$0.moment();
    const existingFile = getDailyNote_1(date, dailyNotes);
    let newFile;
    if (!existingFile) {
      const dailyFile = await createDailyNote_1(date);
      newFile = await vault.createBinary(
        await vault.getAvailablePathForAttachments(`Pasted Image ${require$$0.moment().format("YYYYMMDDHHmmss")}`, ext, dailyFile),
        fileArray
      );
    } else if (existingFile instanceof require$$0.TFile) {
      newFile = await vault.createBinary(
        await vault.getAvailablePathForAttachments(
          `Pasted Image ${require$$0.moment().format("YYYYMMDDHHmmss")}`,
          ext,
          existingFile
        ),
        fileArray
      );
    }
    return fileManager.generateMarkdownLink(newFile, newFile.path, "", "");
  }
}
const getExt = (line) => {
  var _a;
  return (_a = /^image\/(.+)$/.exec(line)) == null ? void 0 : _a[1];
};
const resourceService = new ResourceService();
function errorMessage(e) {
  var _a;
  if (e instanceof Error)
    return e.message;
  if (typeof e === "string")
    return e;
  if (typeof e === "number" || typeof e === "boolean")
    return String(e);
  try {
    return (_a = JSON.stringify(e)) != null ? _a : "Unknown error";
  } catch {
    return "Unknown error";
  }
}
const BUILTIN_SEND_SOUND_URI = "data:audio/wav;base64,UklGRjQrAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YRArAABc/w8JsfOz45kQjv+MBOMvQdb13Ik5Xv8l4Jj93g18EX7de/0qC8vxsgNeDyL8sgCIDejyn+tvD1gSkvKv9a8IFgMU+LwOl/st9scNkviP+kYJ4vvh97cG7QjE8owCYgor9m8GGgR99OMEAgZl+NEAHgM7/p0CfP7N/wACff4C/88BgAIJALD/TP1H/1UC4Pyw/zUD6v5f/kP/7/+k/wwA3/4N/+oANP9w/9YAmACg/yQA7ABdAMP+7v2q/kf/z/6O/gL/hP/E/7z/yv8cAEoALAAAADMAkwBvAOv/df8t/2H/CADCANQAxv/v/mr/UwC5AHcAJQAuACEAAwDl/yYAVQFxAcr/Nv8WAPMAHQFgAKgAKgJwAi0BUP8V/7gAMgAF/1QAnABt/z3/4P8eAasA//6h/2UAFwD0/3H/rwCUAcP+8v1xAEUBBgB7/isATAMqAYX+BQEJA3kBHv+r/38CsAGB/6ABhwNUAb/9y/xwAN0CW/+C/Pz+rgFWAOj9l/6/AKkAPf/q/qH/7QCoAff/iv5WAJoBhABY/xr+nP4eAYkBaQCI/wL/d//t/uz+twAO/+j8wf62/0f/wf5A/sX/a/9q/kgB8QDt/Vz/HAG5AGf/tv7+ALQAdv5mAPgA0P9zABv/d/80AtkAsf4S/9wAHAILAIT/DwEf/9r+3gBT/4H9mv0j/+AAQP8A/qz/cgABALH++P68ATEBwf6r/qz/jwFdAVH/3P8zAJgAjQJrAT3/YP9XARoENwKm/uv/LAHWASkCyP4n/zUEUgTU/xr9NwA9A1X/R/67AfX/FP4i/xT/4f+P/4T+nf8j/+j+j/8R/kT/EQH1/n3+mf93AIABIf9E/kgCfwKD/6f/pwBFACr/6v4NAIX/Bf4p/zIB+wDh/ub93/9bAUYA3P+y/2T+DP/K/0r+7P4YAL7+8P5kAJEBSAHh/C39FgMjAPT6yv7JAboAAwCz/9MA5ADJALoBpf8wAMICgf/Z/vgAaP+QAekCCACoAncDS//BAHQDqQIuAb7/6AC6AQsBPwJFAKX9kQB3Aav/UwDe/zH+wv7uAXIDsf95/usBYAE9AJ0BBgBL/q/+IgBrBNkCIfWN7wwBgQo57/bZKvIFEV8MZPg78Hv6mgvZCn3+3wAUCPgBYfwNAVYDZ//l/cP+iv0c/pEC9QMRAf8ApgOYBM4EyQN4Ad4CKAUtApsAvQSABWsBRgHNA8sCzgGnAhAB9//JAYgBEAAEAI//qQDtAT3/L//RA74DHQAlAHIBXwH9AIgAEAGRAWQAf/82/+z+Xf+y//AA3QHv/pT+lwJnAaf/kQKx/8T6CP1K/kf99f05+wL5vPpk+3D/6QLa+/n3bP3R/5kBkgCw97H5IgQwAQL9k//M+zL8kQR/AiD8O/67AAEAT/8d/6sAfgEFAIr/4wB3A+MDzf9s/8wDggJc/w0BuwBg/zsBNgCD/tj/Xf7e/bMACv+V/osCUgD5/Lz/TABw/xgB5v/8/qUBmwDp/HX+CAIjADL8df06AbMBH/8G/OL7Rf8fAY7/tf3d/lQCpAHr/f3+EwE6AK4AGABF/joAWQG8/2QAYQCi/k3/LQC/AEsCGQA5/egAGATdAfwA1gDs/+kBOgEU/iYBngKb/ZL9LwGWAKX+L/41AM8BXP+1/lYAJACJARgBO/6MAXQDtv7j/lEBqv9cAIEBMwC8AEQAmP6sAPUBzP+I/10AEwAzAd0B2QD+Aa0CgACeAJsBmQATAQcBHQCbAez/e/xl/4YC7QDe/gr99/0nAbX/9fxV/tz/1f9M/03+7P42ABr/MP4jAMwAtf4B/6wA4f/s/4MAYv8NAJsADP8IADYBlv8t/0wARAHwAAT/oP9tASAAe/+hAJoAAABB//H/egEjAFP/uwANAKr/qACU/0v/oAAmAFD/dv8WABEBJgCS/sz/7f+Q/ef+wQAq/lP/cwIA/tv8vgO/Ayz/Yv9IAPQB1wKc/6H/YgGj/3EASQHy/9sC+AJb/d/95QHlABr/a//h/zUANwCe/9z+aP+uAPr/2P6U/0MA9v/e/ygAPAAEAPf/0//W/4YAcwDG/wUAGQDb/94ADwI7AEb9NgB0BEUAhvw/AN4B5QAOAA/9U//qBCIC6v12/x0BkAEcACX+VgDZABf9T/1kAOP/wP32/cb/8f/S/tL+Kf+9/40A2v+S/ygBpgGRAEQAVQHvAZwAuP+ZAfYCQQB5/bP/qAIsAjgBpP/w/QIA7wHsAKQAeQD5/3T/t/44AZwBNvxW/UoCAf/+/PT/rf6p/eb/5v9K/2b/J/8yAAoBGAAk/+b+ef+pAJQAC//O/xMDYAIL/rv9SgBiAJX/3f+P/5T+mf/xAMT9N/sF/xwB6/3x/Ef/YgH8AZIAPv8PAIIBVQEvAJ0AEgEvAMkAdgGlANz/9f2z/hAD7wGp/nsA6gAZACYBGABEALAB1/9zAF0Ckv/u/ZX/QgEJAlD/1/0nAdcA5f5vAbAA7/2SABoAw/vB/iEC+f3F/Dv/lv5yALYC9f48/cX+4P6RASYCpP0j/QD+M/4uA7MDvP0s/mACGAKm/iv9TALGBPz9D/2lA90D1wCo/67+9f+nAGz/gv8D/08AZANfAO39ugJpAo38sf7iBMoD/P6Y/pgAhADGAJ8Ai/wu/AAC4AAl+83+aAKE/IL7WwE8AeH+Gv8v/ikA+gJp/7H9bQGhAT0AlQGzAcwAIQHwAZoCEgKAAOT+W/9XA6gDif4q/2wCMf+G/sEBRQBk/53/Ff3R/wMDqf7n/sUCj/8T/rP/oP3S/pMB3/9r/xn+evyAAXYCKP1z/zgCSP7V/rwBFADF/04AQ/4A/5YBWf+//Hn/cQAf/cf99wDxACoAxf4i/iYBSACf+7z+pwQvArD9//5QAcv/3v0O//QAigCW/if+PQAxAiECcf+n/M//fwT8AST+mf5HAEkCugG6/50BqwFY/60BJgIy/wYBHgI//k/9lwDCAiQB4/zt+jL+WAKTApkBSAAj/bb/DQUVAUL+fQGx/Wj8sgOrAy7/0v1c/VgBWALo/Pf++gOHAQX+l/2xAO0CnP+U/mL/fP1KAFMDgwArAMYAOP8mAWcDrQHA/sH9JAC0AmoClf9a/XgADwK7/U7/2AIZ/1YASQRv/qX7cQJHBFz/jv6OAjwCQv5kAO4Dsv/c+1f/IgLK/5n+FADV/lL9Xv/Q/xX/agEpAWD8SfzoAr8DDfxf/OICov73+08DZwBR+VP/cgIa/j0BCwMl/V7+RQNw/+X9vANIA63+0P4v/20APwKc/qr+owSIAcv67f3MAYP/FQAuA63+cvlU/94DQQBoAlMDBvu9/AkFGgGW/fYAGf5q/FYCQQMaALf/Z/36+wUAwAIKAbP8Jfps/6ADXf+B/mYBD/+e/VcAYgIBAk7/v/56APQAuAHp/r78dQPeAwz9Uf93AAT/YAOt/5z7CwIgAF39RQSpAAn7hQJqA5b8NQBqBW//xvvAAr8D+/wv/jkC0gH7AX4ANv9SAccBxADA/fP87QLlAJ76oAApA2z+gf8n/Sr8PATYAjH7Cf0lAfQBTAFqAOz/wf1g/rkBkwBu/sX94/9rBfMBRPuEAKgDBwC///r8mvz2As0BAv6iABYAwf0CAdIDav9S+qUAvggzAjn7NQBhAnH+/f8LBB8A4fkb/5YGhACx+6oCaAMK/jQByAMS//r9LAAs/7X+WwG6AhP/1vvk/ywDSwBy/4X+V/zZAHYCOv39/moBb/78AK8CWP67/iMBPgAR/2H9SP64ASEBXP56/Q7/HAI8ATP9Q/3OAJoB6v5x/+sCpACV/fkAigHw/KL8LQEHAxn/hv2oAfMAnf3/ABoDBAEmAm4BFfzT/G0DUwNs/rD+cf8N/lIArAGiAMIAMf3R+z4CVwMO/mT9xgEQBXv/mvjp/kgGhgJk/QD9MwGtA0//+/7SAc39Pf2oARr/t/w+AUgCk/0G/hUEGQS7/mL9vf9rAmQBoPyy/Y0C7wHb/xL/PP7v/ygDdAMO/sr6RACJAYv+LgPCAlL7u/zgACsBZgA3/5UBkf9G+jABUgQC/aYBIgYU/nb72/2tAOAEpQAv/IoBLAKU+5X8vwQSBWf+pv97AXn8S//sART7Vf/9BuH93fjxAnIGV/4v+r79XAAnA6YFeP5k+20FLARP+8b/BwOqATUE0f7P/N0G5AJJ+8kEPQP69mr+5AYe/xn9fQGZ/24AoQSgAMv6TP40BCgDiv0Q+1UAkAIT+wb+pAe3/sT4aAEC/uX9hAfq/qX6QQM6/F382gezAHz6Dv5d/2MGOgPE9z7+cgMEAKcBTv0t/IYBqv3A/00CvfhV/e0FKP6b/KsBaQIUAv38Vf6rBNn+I/5NA/L82v5cBcf7HvvSBt0Dnf3i/9v/jgEaBbgCXQHt/xT8CwF2A5b7eQADCO/9NPvMAg3/9/v6AMcDXAHu+o7+3gZN/HP29QWkCGP8kvks/pgC5AFN/vP/cAGiAD4Aff5eADkBU/1DAQ8EJvxi/bUF/gBK+u8A3AU8/Vv6gQPkAtn8YQALATb9uP7J/yr/OAHVA64BC/sM/oEHgAOG+xv7GP2ZBToIEvws+l8C/wK6Ab/9Lvx2BPkAhPfRAFkG9vyP/MIBlgEo/7z7CAIWC5MAGPfL/7kA/fu5AtMEpf2h+Av5mQIYCXIC0/3o/C78EQJ0BBABu//4+y39DAL8/DD+OQciA2n9K/8aAfUEagGb+a3/iwTL/bn9DQPNAb/9bP70A2wDE/ss+2ED/AOaANwBuQA//LT77v79A7kBuPnQAxcM+PeI9dkGuvuk+BwLzgCa9R4CeQMcAewAAvoe/q0Bb/39AyQFUvyq+rH9QQYLCLP9+v9jApz5HP4+BL8C8gQF/On14QUCCSv6TvujBeECkfxW/+j/8f7xB+oFkviZ/icF4PvY+yoA0f6+/p38zgDPA633Wvl3Bm4C/wCmA9j7Ov92BYr+xwA/BHv7yPxDA/7/gv/K/2/8dgAeBNMAcgCi/0L+TQJjAez+7QOLAHT4rf39AQ78DPkL/VEEmweoBNkAb/p0+CwBHQXMAtoA+flA+74GOwQ9+8L+HQQGAp/9Yv57A9ABgPx0/i0BYP9hAYwHBAQ597/4CQdwBgr+EwE4Abv6l/4+BRcDbABc/f36cALTBGj7H/zRAGD9nv/w/wP8qwNfBMn7wABtAm38dAGoAyX+bf3V/q4AAgFAAb4A6feT+z4LAQIV91QE/gV6+2X8FQJrBygD5Pcv/OEGEgZD/CvzjPz7CnkBu/ZkACUF3/pa+zoKpQbX+I0EwArr+B/7/Qax/zT7bvoU+RQBLQLs/Tr/Tvlv+3kMGgi+9Uv8KAq2ADf4NgM5BJr5nf6kBYgAS/1y/ToBDAZNAK38dgNjAw/9yf4QBv4D6fmL/OkD5PyG+9MEagCb9zf+uAgRBnn8yfywAXoC8gSf/0v3+gFYCF37MfpeAnoBQgI4A4H+K/26/wMD6QOhATgCUf3j85H+Ewxy+7nvewMhC+D7aPwvCHwFFP5PAGkGSwUN/Nj2f/yTA9z/HvgE//QI5v9y95j/ZQTU/278nfxM/1MBUwH0/E34vgFYC3oA7Pac/7AKPghz/NP+UAes/YH9pQiN+xD1egayBqP8T/xB+mP7zQFIBhoFA/rN+C8GYwZ3//D9mfks/S4F6gCG/isDhAJA/4f7G/wqByoI4/aX9FIE0QRxAOQGOwGr+nsCdf5M+/oGygHF91z9Wv/xAVsE8fxG/O37//q5CP8IIPqn+9sA+QM/CHf9WPb7/vYAwv/b/9P7hv/MBewAaPtWAeMJNQNh9xz71gDn/00BSwA/Ai4HHf4r9mj/0giBB3v8FffPBPYKqv4U/L3/efxIAWUHzP5b+Uv/hv+O/Hz/iwCf/2P98vZQ+/YFAf/9+LUDrANx+10C8QVG+yL96goKB/P47Pt5BjwGxgDt/BD+hwMhAwX/WwCsAND7+/sPBEIFg/ka9bcBHgk3/8L4LgEDAqn5JASHDWf8lPbyAWf/0wE1CTH9kPrFB+4EwP30/SH6nftaA2EDU/9s/BH6J/xYATAESAIV+mX1HwJBD1YGHftv/owAe/9jBDYIBwDe8QP4uQxWCj/+UwC9/Sf9IwYHAQv5Iv1aAZcFdQJP+Tr9sAFGAKYD5v6a9xb8EgBaAsMCgP/YA24C5/iQAGYIJf/S+/H+df64AKgBC/70+9oAzAtsCYX2qPKoAuQIPACJ+v78VgAp/m/6hv9KBwwDdPpc+Zn9EwYCB3v4QvQ3AoQJjAZE/lD04vrqCFQF2fyV/nQAoP/UAO8BYQCK/iH/f/6y/McAWAbeA/z9ev74A3wDj/yl/NIC0AKH/03+5/zD/cb/gP7X/i0Bj/55+yX+wgCC/zr+If+xAcYCEv/z+k39+APeBskCev0E/ukBcQKMAFwAhwHuAdkAIQATAn0D8P9h+3j81AF/BA0BdPwB/pwDkwTP/2z8DP79AHkB/QDsAdgCjQEG/2T+pQB2ApkA6vxA/L3/lwJmAbP/hAA9ASQAKP/T/xABOgC7/VX+JgMyBjkDpv18+/v91wBsAIb+lf5bAHsBeAGDAX0B5v+L/a39kAD/AUr/afto+7D/6wIrAZj9cP1xAD4CwQBw/oz+XQCZANz+5P3v/kgAVQDs/6MAHAKHAjMBd//K/tT+Y/6U/cr9Vv92ANH/mf7S/oIAQQFx/yj9nv2OAHICDAEs/j79I/+NAQsC4QAKAHgAZAHHAaoBTwFXAE3/mv8kAR8CVwHm/9v/RgFnAtsBFADl/jj/WgAqARIBbwCR/+v+i//XAA4BGQAm/1f/SQBUAHz/Ff+c/4UABQFTAbwBUwHh/6z+3f4WABQBTgFaAL3+av4B/9D+Y/6r/l7/u//d/1gAWADC/87/CwBf/+/9OP0Y/gz/GgDgAc4Bxf/g/jr/Bv88/kX+J/8KAF4BpQJ1An4AYf4O/9wATQFuAuEBPv68/ff/xv9d/gv/kgHDAX3/Wv9sAIwAIACp/18A8P/H/h4A5P98/qz/GAGTA4AELQAL/RT9wP5cAUEBfAGoAUv/uQHIBHsC7gHNAHn9y/5KAez/QP3I/a8BHgRIBNkC9ABb/gb5IfzLBUUCP/wT/pT8Jf6hAHr8yv5fAgIAwgDo/mb77/4VAxwDkv3p9/j7KwK3AXP9r/vNAPoEyQEf/Hz6VwH9B0YFgP4N+rD+0QMK/X37yQAk/60A2v8y+SP+kgPyA1QHcf6W8yz86QW6BHABRP9V/m39cP0/ADADHgEc+279FAWaA9n/4f1m+8YAuQWIApYAPv7D/G8BLQYbBxQBPftr/rP+9/7UBOT/svoeArsDX//8/34ClAIR/RH8kAOGAXb6GAAUBmb8bfQxA7QO0v5k9NL8zv8bAq8I9AWc/QL5NfuAAaYEvwRBARX6T/ktA6gKCQNM+uT94//YAsUM3Amh/iH5+PVd/EgDJfsI9kP9qwORAE76KwARBjX+8/80D70POfs76SrydgkYDtr9PPWI//gHSQWOAND5+/wnCIUBO/s/A8n/kfc/9N/vbfUnAXcNQhOf+1zfue2oF18qYQ0N6zny+vx666vtnxT0HPPw1dZm5Wv7Yhd9FXfuJOvwBpIFKPrkBGQUrwkV8xj3Hf+Z/aoOXhXv/RvuY/ZDDZAXrgGr7wX/IBU5EYf7a/Y0B+YSKAgW/M0PSx07Arn3pwtcCdr5AfrpB6sL3/Qh6r/42wDTBooC/e5J9w0Lpf+b9vkDQgMC9db7xQWa+Z74uwP8/vYA1gj9AI3/EAhEB5ACxQeECl73GPvMHccNDO/KAkMHlQF/DXz2Hu+9F9oXHfdc9gUJVAc1+KIEUhMUA8D67PYQ8p4Fuwho/JIF+//j8qD8FQIw/eT8PwV9A9j0CwFtCSf4NQQxB6TzRAVTBLHvqQRmA13r9vcFBp4C7PbV8qMBzf5q/lwLJPVh9XgXaQE05+z+0AgS/137IPu9/kr8Xvqw/VT8CAN2CBr7JvWN/qH9GPi1BNcKCvY69TsI5PtX9C0J/ARk9zoHww7T+UfvxQAmCn/+UQEKCycB1/le+Zz1wQJND/b+Y/qVDBoAE+gc9v4HugetBff5RPb4ALj9bf0GAoD7d/7I/XH6fwjKA976RAQE/BMALQ4P+UT2tQOl+M4FExTP+/jywP+HAh358vNvBU0Fp+36+qINq/qt7in6m/7a70D2fBah/QfZ0xS+Ozj2zNMBESoZy+mODmExCt/ly3cx3UOgJaobOM1UxJJEpkNYvkPs63H7J6+VUtq8NDr5HvZPK4Pmkqr61uv5agu+LMQpWxDnCgMQ9v5R71YKOy+AI7QEAP8G96bYp9hf82vwWuRaBiwlyRRc9OPQAMgS7YAN3uYoz+gDjit5Cp/hE+S6/SP7lt3N90ZBYzlJDisgLSkB3pbFvfYUAqf4BRHcCVDlm+GC5hfduN0R64IDNSGGId4N0w1gEs4EMRAdJiQXuRc2MB8ZKfvfGjUpChJnGXoiog6yDBQGVtop29QE4fLoxUrbbPYZ0sO5Wc5F2ojP7NoX7PLKBqqfvqPikt0S3IoDQQkb7XD9ERrIDQwEABEeF9EZPxbGB9cQOB1y/Gzo/wjpEaoGDCIJJT74RfUDGOMOAv6fB/oFcgp0IRwYiAGBEGEc7BBZGoYkdRPeDfYRP/rh6lL8LQI7+OH+ighMAGz1uvpTCWEC7eV/56QGGgWN6ZDtd/1i9v/10gnnEFUDBvjm/gMMRQR69ksGhBUUAm71IQGq/rD1GPi97ljqpwKjCb3z1PWfAJfyffDd+7vyOfI7Ak/18Obp/i4J3vOp91sJ+gG/ABYPYwnP/KD/Uf6w+aYAKgRaAuMJgwsuAXMFVBHJBz780whzFY8MXgI4CrEURhEzDXwPWArbAwsJqAkx/9UBJhIgFIoJUAdrCWUHQgasBJECMAVwCPYIDgryCCUCK/9+BisK2gNPAHEC4AX/CCgFO/3w/fgF/QdUAIb7MP9pAaP+kPr1+cv/3AKA/TX5Gf7iBp8E2PqN++EDVQmbBfj5s/ofBz8JkgEc+qD+7wvsCAr9VvsS/owFEgjd/FT4GP4MAsoAPfnb9mT8gf4G/qP9/P7k/uT4VfpVA5MEQf+Y+Hn3Wv1LACT/rvrK+mgF5gbh/an55vYc9WD1X/1kClAADvB0+/MHmQCK8rby9QbHA1Tnqe8ZCzkDafG79sv8hvXZ+GEI0wnn/8j66/6CBGr3WuXa75sNTx2ZDo/vY+Hs9/sR4vFXxP7n9in5I5ACLPZK9VPvI+Wr+I8Z+Ax39Mn78Q2OEvgHfwMICbYGzwYgDesNFAoQAoX/wwVgCS8Hzfs29gYCrAWQ/aP86QQYCYv9EP94EOsGA/3mCCoFhvhO7qvsNgPOCRn5n/s6BLoIjweP+Yz7aQIR9sTyb/d6+Bf/yP9K/KQA7gawBnr6APQt/Lb+cwEBCNsDMgHYAFf3+/Mn+mn5hfU5//4HU/sY9Y/7E/Im8ZgBEwCh+Sf5xPJb+A0At/gX+icElQbLA0H/7/44/pX65v8zBaQEvgRu/p392QbzAiH92AE2AVIAngHW/uMATwB0+vr/eQYbAMf5F/0YBeAGMwG8/5cDRwReAbIBhQa1Bev/ZgE/BEoApP6cAfYAlf0H/1gBHvyN+bf/0v9o+r76sPw0/n3/zf34/hoCrv9Z/D/+iQPuAzT8hPpgAzAIQgXX/zz+/gO8BLn+JP8RANf9FAHdA9UCwgHC/X37Ov8WA10DXQDNAOIFygQp/0T90/9UBY0EZv/bAgAFlv9I/48C+QPUAuX9Jf26AAICYAJ2/6z9DwE5//H91gJqAav+AQBn/0gCUwRnAAAB3wKsAX0BYP4i/i8F7gYgAHP5R/3kBkkC3vtaB18LpvyI9jH/mAM4/Wv8CAj6CT7/fP0EAr0AjP6hAEIDtwDA/kkC1gDn/UEDQQXWAE7+0/zB/jwBDP2/+u//dASiAAb5OfwlA5T97Po2A7QDuvyw+70AWwK3+xn7EAShA679kf8UAaj/UACTAMH+Rv0eAfUEcQBh/ksBqf4F/sMBSwDf/qQBowI7/8z7n//8Agz+Pf4WA/H+nfpo/zUE5gAh/JAAugSo/vr7kADGAQYAY/7c/q0A7P4F/pX/8f4AAP8BvAE9AVn9bvu5AIgAXfuC/RwCXgFa/Sr98QDs/rT8UgNvBQT/of1bAsMDXv6P+3kAcAGg/jcAbP9r/bQAagPkAkL/wPtY/ov/kf0ZAMIAJ/44/pD94P3j//f/awIHBN//8/xr/WL/GQFdAMgAFgAW/cv/mQKZ/6X+tf9PAEkAVP8fA3oEIf36/DUCE//D/MP/SQG1AGf+7/7nAX0ARAAIA3AB0v6f/z4CowNzAYb/Ev71+2z+AAFcAOUB+AAX/6oBp/87/Dj/KgGGAl8D9/5p/Zz+yfzb/fb/7P4k/zUAVgB9/5T+zP+8AH4BmQG6/XD9OAHkAIMBxQFP/r//7ACm/qgAoP+5/LMABALT/1cAK/9q/o//ev+BAHMBNwEzAXoA6P+E/iH/aAMgAjf/gwCZ/Z79fgM2AyIDQQN//RX++wB2/1YDZwRj/0QA3gDR/ZH+HwHnAdwAUAEcAmj+sP3DAJIAuQHdAIb9XgHVAZ383P4SAbIAHAP8ALD+IgF9AOf+qf5X/vsAvwFL/nn9G//4/ygBywLeAS3+if3H/wgBAwPfAeP9FQCLAUz+t/8u/kX6wgKkCIMCDQKCAkv8Rvw1AfgC7gDl/Ev+7AHI/9z7hfn6/V4FUAIb/sv9LPySAvoDaPrQ/jgF6QB6AXD///zI/yD9XAP7CG38tPsQATr8jwPpBhf+jf+6/rn9GgStAHr+bADW/GT/WgAt/igA/frB/SIH4P7p+rz/v/10AiIDQPyyABoCXf4//x/90v8gAzv9yftu/uICLAbp/CD6pAP1An//hwH9AboB5/8VAQACFfwa/wwGGQEH/8YAnvxb/BoAIQJXA7cAJP4gAToBuPs8/TQDvQCx/zwCJPwH+/YCIAKM/Kr7TABLAzn8gPzxAkf8AP6MB6MAr/wK/9H70QANBoIDIwBB+NP5FQTDAVr/BgC1+hv9MwG2/00BN/+G/30ELv3O+R8EaAVqAAkARAEUA87+NfvHAj8Fzf7J/UEBqQQvA2j9xP96BK4BQwJlBF3+Y/zGAxMEHvz2/CsEzQN5ACf/Gf1x/zsD1f/L/Q8DlgSL/iD62/v/ArgIjwAo+MgBpgPe9/n9QAes/7D7Cf1V/0EGAgNA+bf89AJC+9v2igXRB+722fuuA035ogEXBlX1dAFHEHv8t/VZAwYFqf9E/P391gBe/NX7DAKeAN/6nfzDAAsAQADpAMX+KALbBDr+T/zVA/gHOwD4+ZUFRAmO/IEAhwTO+jkBnwZc/ur+f/4PADoGS/sN+dgFkP2i+KYFHgFW+OQAagQB/7T+tv8N/2IA5QDfAAUCBv8n/On/1ANlA9z9/vyRBg0C/vb3Ao8GHvfu+oAEDQCD/Wv/iwIe/g73hgPeCf758vkWBXkAE/uA//4CkP+x/rsDov/c+tsBCwN3/wgAnvuF+5kEewRH/Aj93AKC/yL+XQZLAhP6HgJEA5/7CQG+A679gv9eAMH7XgG6B7r/pPxwA/kA1ACUBRX9RPsrBA8A9/5CBBr+A/5+BbMB5/wTAGwEzwP//Z792wFIAIn/8QEU/qf7fALtA778Vv04A1oC7P5P/gMANwCp/Tf+av4k/UwBEAHr+6z9Z/6A/+0Evf+p+Z4AHgR8AFQAewBP/p3+twBY/yL+ZgBnABYALABs/vQBGgNJ/af/yQEM/QkAGgLD/vMAsQC2/T//MQCbAcwCsQAz/z3+IwAqAzcBPwBq/7j9dAKaAgT9XABJA7X/Kv8sAeECDAAN/CQBjwS//4b+gACFAA7+sPxMAWgCvf7a/mT9lP8iBZr+I/vzAAv+dP4hBNr+NPxDAe8CEAIW/ZH6NQGTBAYB0Pz/+wMAcAAi/mf//v7J/wICCf99/ukAgQFEA8IAl/1yAdsC/gHbAdz++gB5Ayn+p/6AA70BZwA3AFn+UABCAvj+cv2tAfQC0P2k/WoDQgL8+wX8nAI2BnUAS/s//0IB7/4XAF/+LPxbAh8D0/vp/AkA+P0BAcED0/3v+lUBbgQK/tH7vQFTAmP/iP8I/rP+cAP0Ak77VvfeAVAK1P3D9R4AHAQQ/9D/kARyAcT2Svq9Bz8DFvpKAOwGSAIy+QH76gQ8A1L/jQS4AQT5ZP4xCpgFGvpWAPYFvPw+/+wFHP7l/N8AWfxf/vIEUQEM/DH+AwKOAYT+jf7RAcL/b/pCACEGPvyH+coDxgBq+oUBFQQrAWgD/PsO9B0Eyw0o/fD5OgTQ/uf5SP91A9wDOf7O/m0IxwBN78r48BGrC8vxDvgXCU/+xvkZBmMDWfZ095gI7AkV9Vj4aQuyAzT45QD+CWoEXvyBAEkAXvxuBigEMPc6AN4GYPr290sFVgaT9GH5ARG7BJzvI/7/C2MEB/tA+Tz/EgWaBGr9AfgG/i0B6v2jAqgHGwT++hb4zgXxC/37ovaSCOQLKPSr8+0PIArp7gj20QnxBm732/hLCg4GQvad/r8ID/5C+WEKmwpe87z74gn59l7/KxG4+cLv1P60BcwGlPtS9CcClg0CAgPt2P1mF37+xPIuA6X53QLDEFj4GvTxApABjwAO/w0Hrwll7gHyhxiUB0zd4QNPKdLg29K1MNcgFsAf8S9ClQYJxmn58TT4FITiMPSCE48D2vSO9pv20P77/XTtg/FwBTsD7uzl71gO8QoM68P4aBJTBWv5sfrmBr0Rnfeb7PoNBhFB+OX5GgzQB3v7Cw2pB7rtuA0cFq30zgIrB3D8cRDvBa763wYyC/0SMPnh64kWQRFH/6r8+e4oFAMSuuhwIcIidNAw4K9C+js08PG2QeKNOQDwG83I50gfqhZD727+D94K3forriQd+Pjv4dt97n4wAhgn7L7iU/2vExYELQVA8rTlfxACBTnuzBCQ+Invjg3q+YIBmgpA66DyVwi7EQoB3eeCAC8AfPO6GgwKQuSZ+3oHQhAICbzk1/oVFugAXv4E/qP3sALiA0T5svqvDYYHKuq9/WUTIvwN/3UF2vXN/q8DMAA5CNH8OPIF/24M8Ar69bnvXgVTBu3+IAka+ODmdAV2HpQDhOyL9uIAKQzZDOD6mPFp/K0J1QpC+gLx4gBBDcQCBPaf9k7+MQhRClb7dvCV/sAMWgPl9VD8hgZY/3n9qASN/9sABAUs+SH8lAhRApX+9v66+z4DqQeqAQz9c/g1/pAMTwe99qL5jwibBHT2a/2+Cp4CCfhw/3QH3v85+KsAGggkAb366/xVA3MFV/0E+yYC5AAeALwEwP4O+6oBPgAw/vsCdwBH/eUA+P+2/SkC6QRq/3/5VP01BRUFh/9b/Er9uQBkA5wC9/0M+4MA2QUDAeT6W/15AooBz/4bAKH+5PyUArECFvzS/lgCcf8SAYQBx/xW/pUCigE3ACoAzf6v/mEBwgK0ADf/N/+O/gUABQNpAZz9i/5RAY0AUv9OAIYAl/8d/xP/OABIAUUA6v58/nH/pgFWAd3+3v73/yEAvQB5AHP/DgA9ABr/wv9NAc0Adf8Q/2L//f+JAKMA8P/9/kH/NgB5AIAAHgBb/7n/VQAxAKIA3gDz/6j/SwCpALUAmgA4AMj/7/9/AJgAeAAtAGD/UP83AKIAWgC3/yj/a/8OAEYAGgC+/3P/g//d//r/9/9NABIARf9s/x8AeQCGAOj/Uf+B/+n/bwCcAOr/R/9P/+f/cQA6AMz/aP8V/7r/pgB/AM3/e/+r//P/KQB+AG8A5f+l/wAAtADDABYA6/8TAAcARAB9AGsALwDl//7/IQADAC4AXAAkALT/gP/4/18ANgANALH/Uv/R/5IAagCz/4X/zv8GAFMAQwDA/9H/+f/M/x0AOgC0/6H/4P/b/+7/IQD9/6L/mf/Q//7/HgD3/9r/IAAPAKv/4v9JADMAFwDs/6P/HQCZAPb/uv8iAOH/+P9nAPv/xP8YABwA8P/T/woALwDM/9P/IgALAAcA8P/G/+z/JAAvAO3/7P85AOT/5/9wAAwAz/8UANP/FQB7APf/rf/i/x0AQADg/6r/OQBoAMT/j/8VAE8APwAMAKP/9/92APn/yP8mACQABQDi/wEAUAAWAND/3/8CADQADgDj/wAA7v8CABYAFAAbAJz/sv9xABMAx/8eANf/7f9LAAgA2P/Z/x0ARADR/+z/OwDw//r/AgDk/yEA9P/d/yoA3P+o/woANQAQAMj/wP8SAA8Axv/K/xEAIADa/8L/7v8JAAoA6P/E/9X/AQAeAP3/zf/r/xEABAD1//b/CAAMAPn/+P8FAA0ABAANACsAAADh/xQAEgAQACwA+P/t/yQAGAALABAAAAACAAYADwAUAPH/8f8TAAwA+f/6/wIA+f/o/wIAGgD9/+v/8/8DABIA+P/j//v/BAD8/wYA/P/s//n/BAAAAAEA+v/0//3/BgAEAAAA+//8/wQABgAHAPv/8v8BAAkAAQD8//3/AwAEAPf/+v8IAAEA+f/+//7/AAACAP3/+/8AAP7//f8AAP7/+//+/wAA/v/9//7/AAAAAP3/AQABAPz//v8CAAAA/f8AAAAAAAAAAP7/AAAAAAAAAAAAAAAA/v/+/wAAAAAAAP7//v8AAAAA/v8AAA==";
const AUDIO_MIME = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  webm: "audio/webm"
};
const AUDIO_EXT = new Set(Object.keys(AUDIO_MIME));
const isAudioPath = (p2) => {
  var _a, _b;
  return AUDIO_EXT.has((_b = (_a = p2.split(".").pop()) == null ? void 0 : _a.toLowerCase()) != null ? _b : "");
};
const AbstractInputSuggestCtor = require$$0.AbstractInputSuggest;
function attachAudioPathSuggest(app2, inputEl, onPick) {
  if (!AbstractInputSuggestCtor)
    return;
  class AudioPathSuggest extends AbstractInputSuggestCtor {
    constructor() {
      super(app2, inputEl);
    }
    getSuggestions(query) {
      const q2 = (query != null ? query : "").trim().toLowerCase();
      const files = app2.vault.getFiles().filter((f2) => isAudioPath(f2.path));
      const matched = q2 ? files.filter((f2) => f2.path.toLowerCase().includes(q2)) : files;
      return matched.sort((a, b) => a.path.localeCompare(b.path)).slice(0, 50);
    }
    renderSuggestion(file, el) {
      el.setText(file.path);
    }
    selectSuggestion(file) {
      onPick(file.path);
      this.close();
    }
  }
  new AudioPathSuggest();
}
function targetOf(settings) {
  var _a;
  if (settings.SendSoundSource === "builtin") {
    return { key: "__builtin__", uri: BUILTIN_SEND_SOUND_URI };
  }
  if (settings.SendSoundSource === "custom") {
    const path = ((_a = settings.SendSoundPath) != null ? _a : "").trim();
    return path ? { key: path, vaultPath: path } : null;
  }
  return null;
}
let cachedKey = "";
let cachedBlobUrl = "";
let cachedAudio$1 = null;
let warnedKey = "";
async function ensureAudio$1(target) {
  var _a, _b, _c;
  if (cachedKey === target.key && cachedAudio$1)
    return cachedAudio$1;
  let url = (_a = target.uri) != null ? _a : "";
  if (!url && target.vaultPath) {
    const { app: app2 } = dailyNotesService.getState();
    const buffer = await app2.vault.adapter.readBinary(target.vaultPath);
    const ext = (_c = (_b = target.vaultPath.split(".").pop()) == null ? void 0 : _b.toLowerCase()) != null ? _c : "";
    const mime = AUDIO_MIME[ext];
    if (cachedBlobUrl)
      URL.revokeObjectURL(cachedBlobUrl);
    cachedBlobUrl = URL.createObjectURL(
      new Blob([new Uint8Array(buffer)], mime ? { type: mime } : void 0)
    );
    url = cachedBlobUrl;
  }
  const audio = new Audio(url);
  audio.preload = "auto";
  audio.load();
  cachedKey = target.key;
  cachedAudio$1 = audio;
  return audio;
}
function preloadSendSound(settings) {
  const target = targetOf(settings);
  if (!target)
    return;
  void ensureAudio$1(target).catch((error) => {
    console.error("[rememo] send sound preload failed:", target.key, error);
  });
}
async function playSendSound(settings, options) {
  const target = targetOf(settings);
  if (!target)
    return false;
  try {
    const audio = await ensureAudio$1(target);
    const volume = settings.SendSoundVolume;
    audio.volume = Math.max(0, Math.min(1, (typeof volume === "number" ? volume : 100) / 100));
    if (audio.readyState > 0)
      audio.currentTime = 0;
    await audio.play();
    return true;
  } catch (error) {
    if ((options == null ? void 0 : options.manual) || warnedKey !== target.key) {
      new require$$0.Notice(t$1("Failed to play the sound: ") + errorMessage(error), 8e3);
      warnedKey = target.key;
    }
    console.error("[rememo] send sound failed:", target.key, error);
    return false;
  }
}
const TIME_FORMAT_OPTIONS = [
  { value: "HH:mm", label: "HH:mm" },
  { value: "HH:mm:ss", label: "HH:mm:ss" }
];
const DONATE_AFDIAN_URL = "";
const DONATE_KOFI_URL = "https://ko-fi.com/lynx3x";
const DEFAULT_SETTINGS = {
  MemoHeading: "## Memo",
  ShareFooterStart: "{MemosNum} Memos {UsedDay} Day",
  ShareFooterEnd: "\u270D\uFE0F Rememo",
  DefaultPrefix: "List",
  DefaultEditorLocation: "Top",
  UseButtonToShowEditor: false,
  FocusOnEditor: true,
  HideDoneTasks: false,
  HideRefMemosInList: true,
  RandomMode: "shuffle",
  RandomSound: true,
  RandomSoundVolume: 25,
  UiSound: true,
  TaskSoundVolume: 25,
  ModeSoundVolume: 25,
  EnableRecycleBin: true,
  RecycleBinRetention: "never",
  TagListView: "flat",
  TagRenderPosition: "bottom",
  HeatMapStartDay: "sunday",
  ShowHeatMap: true,
  EnterToSend: false,
  SendSoundSource: "builtin",
  SendSoundPath: "",
  SendSoundVolume: 25,
  OpenMemosAutomatically: false,
  AutoSaveWhenOnMobile: false,
  DefaultLightBackgroundImage: "",
  DefaultDarkBackgroundImage: "",
  ShowLeftSideBar: false,
  TimeFormat: "HH:mm",
  ContentFontSize: "16"
};
function applyContentFontSize(settings) {
  const els = document.querySelectorAll(`div[data-type='${MEMOS_VIEW_TYPE}']`);
  els.forEach((el) => {
    if (settings.ContentFontSize) {
      el.style.setProperty("--memo-content-font-size", `${settings.ContentFontSize}px`);
    } else {
      el.style.removeProperty("--memo-content-font-size");
    }
  });
}
class MemosSettingTab extends require$$0.PluginSettingTab {
  constructor(app2, plugin) {
    super(app2, plugin);
    this.applyDebounceTimer = 0;
    this.plugin = plugin;
  }
  applySettingsUpdate() {
    window.clearTimeout(this.applyDebounceTimer);
    const plugin = this.plugin;
    this.applyDebounceTimer = window.setTimeout(() => {
      void plugin.saveSettings();
    }, 100);
    memoService.updateTagsState();
  }
  async display() {
    await this.plugin.loadSettings();
    const { containerEl } = this;
    this.containerEl.empty();
    new require$$0.Setting(containerEl).setName(t$1("Memo")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Memo heading")).setDesc(
      t$1(
        "New memos are written below this heading, and only entries below it are read. If the heading is missing, it will be created automatically. Default: ## Memo"
      )
    ).addText(
      (text) => text.setPlaceholder(DEFAULT_SETTINGS.MemoHeading).setValue(this.plugin.settings.MemoHeading).onChange(async (value) => {
        this.plugin.settings.MemoHeading = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Default prefix")).setDesc(t$1("Set the default prefix when create memo, 'List' by default.")).addDropdown(async (d) => {
      d.addOption("List", t$1("List"));
      d.addOption("Task", t$1("Task"));
      d.setValue(this.plugin.settings.DefaultPrefix).onChange(async (value) => {
        this.plugin.settings.DefaultPrefix = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Time display format")).setDesc(t$1("Time display format description")).addDropdown(async (d) => {
      for (const opt of TIME_FORMAT_OPTIONS)
        d.addOption(opt.value, opt.label);
      d.setValue(this.plugin.settings.TimeFormat).onChange(async (value) => {
        this.plugin.settings.TimeFormat = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Content font size")).setDesc(t$1("Font size of memo content inside Rememo only. Does not affect your notes.")).addDropdown(async (d) => {
      d.addOption("", t$1("Follow Obsidian"));
      for (const size of ["14", "15", "16", "17", "18", "20"]) {
        d.addOption(size, `${size}px`);
      }
      d.setValue(this.plugin.settings.ContentFontSize).onChange(async (value) => {
        this.plugin.settings.ContentFontSize = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Send memo by Enter key")).setDesc(t$1("When enabled, pressing Enter sends the memo and Ctrl/Cmd+Enter inserts a new line. Off by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.EnterToSend).onChange(async (value) => {
        this.plugin.settings.EnterToSend = value;
        this.applySettingsUpdate();
      })
    );
    const sendSoundRow = new require$$0.Setting(containerEl).setName(t$1("Send sound")).setDesc(t$1("Play a sound when a new memo is sent. Choose the bundled sound or your own audio file.")).addDropdown((d) => {
      d.addOption("builtin", t$1("Built-in (card deal)"));
      d.addOption("custom", t$1("Custom path"));
      d.addOption("none", t$1("Not played"));
      d.setValue(this.plugin.settings.SendSoundSource).onChange(
        async (value) => {
          this.plugin.settings.SendSoundSource = value;
          await this.plugin.saveSettings();
          void this.display();
        }
      );
    });
    if (this.plugin.settings.SendSoundSource !== "none") {
      sendSoundRow.addSlider(
        (slider) => slider.setLimits(0, 100, 5).setValue(this.plugin.settings.SendSoundVolume).setDynamicTooltip().onChange(async (value) => {
          this.plugin.settings.SendSoundVolume = value;
          this.applySettingsUpdate();
        })
      );
    }
    if (this.plugin.settings.SendSoundSource === "custom") {
      new require$$0.Setting(containerEl).setName(t$1("Sound file path")).setDesc(t$1("Enter a vault-relative path (e.g. assets/send.mp3).")).addText((text) => {
        text.setPlaceholder("assets/send.mp3").setValue(this.plugin.settings.SendSoundPath).onChange(async (value) => {
          this.plugin.settings.SendSoundPath = value;
          this.applySettingsUpdate();
        });
        attachAudioPathSuggest(this.app, text.inputEl, (picked) => {
          text.setValue(picked);
          this.plugin.settings.SendSoundPath = picked;
          this.applySettingsUpdate();
        });
      }).addExtraButton(
        (button) => button.setIcon("play").setTooltip(t$1("Preview")).onClick(async () => {
          await playSendSound(this.plugin.settings, { manual: true });
        })
      );
    }
    new require$$0.Setting(containerEl).setName(t$1("Focus on editor when open memos")).setDesc(t$1("Focus on editor when open memos. Focus by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.FocusOnEditor).onChange(async (value) => {
        this.plugin.settings.FocusOnEditor = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("List & Sidebar")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Tag position")).setDesc(t$1("Show tags at the bottom of the card, or keep them where they appear in the text.")).addDropdown((d) => {
      d.addOption("bottom", t$1("Bottom"));
      d.addOption("inline", t$1("In place"));
      d.setValue(this.plugin.settings.TagRenderPosition).onChange(
        async (value) => {
          this.plugin.settings.TagRenderPosition = value;
          this.applySettingsUpdate();
        }
      );
    });
    new require$$0.Setting(containerEl).setName(t$1("Hide done tasks in Memo list")).setDesc(t$1("Hide all done tasks in Memo list. Show done tasks by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.HideDoneTasks).onChange(async (value) => {
        this.plugin.settings.HideDoneTasks = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Hide Memos With References In List")).setDesc(
      t$1(
        "Hide referenced memos in the main list (they are shown under the memo they reference). They still appear when searching/filtering. True by default."
      )
    ).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.HideRefMemosInList).onChange(async (value) => {
        this.plugin.settings.HideRefMemosInList = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Random mode")).setDesc(
      t$1(
        "Shuffle draws without repeats until the pool is exhausted, then reshuffles. True random may repeat the same memo."
      )
    ).addDropdown((d) => {
      d.addOption("shuffle", t$1("Shuffle"));
      d.addOption("random", t$1("True random"));
      d.setValue(this.plugin.settings.RandomMode).onChange(async (value) => {
        this.plugin.settings.RandomMode = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Random sound")).setDesc(t$1("Play a dice sound when drawing a random memo.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.RandomSound).onChange(async (value) => {
        this.plugin.settings.RandomSound = value;
        this.applySettingsUpdate();
      })
    ).addSlider(
      (slider) => slider.setLimits(0, 100, 5).setValue(this.plugin.settings.RandomSoundVolume).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.RandomSoundVolume = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Task & switch sounds")).setDesc(t$1("Play sounds when checking tasks and switching between list and task mode.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.UiSound).onChange(async (value) => {
        this.plugin.settings.UiSound = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Task sound volume")).setDesc(t$1("Volume of the task check and uncheck sounds.")).addSlider(
      (slider) => slider.setLimits(0, 100, 5).setValue(this.plugin.settings.TaskSoundVolume).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.TaskSoundVolume = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Switch sound volume")).setDesc(t$1("Volume of the sound when switching between list and task mode.")).addSlider(
      (slider) => slider.setLimits(0, 100, 5).setValue(this.plugin.settings.ModeSoundVolume).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.ModeSoundVolume = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Show Heat Map")).setDesc(t$1("Whether to show the usage heat map in the sidebar. True by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.ShowHeatMap).onChange(async (value) => {
        this.plugin.settings.ShowHeatMap = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Start day of week")).setDesc(t$1("The first day of each column in the heat map. Sunday by default.")).addDropdown(async (d) => {
      d.addOption("sunday", t$1("weekDays")[0]);
      d.addOption("monday", t$1("weekDays")[1]);
      d.setValue(this.plugin.settings.HeatMapStartDay).onChange(async (value) => {
        this.plugin.settings.HeatMapStartDay = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Always Show Leaf Sidebar on PC")).setDesc(t$1("Show left sidebar on PC even when the leaf width is less than 875px. False by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.ShowLeftSideBar).onChange(async (value) => {
        this.plugin.settings.ShowLeftSideBar = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Recycle bin")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Enable Recycle Bin")).setDesc(
      t$1(
        "When turned off, deleting a memo removes it permanently instead of moving it to the recycle bin. Memos already in the recycle bin are kept and come back when this is re-enabled."
      )
    ).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.EnableRecycleBin).onChange(async (value) => {
        this.plugin.settings.EnableRecycleBin = value;
        await this.plugin.saveSettings();
        void this.display();
      })
    );
    if (this.plugin.settings.EnableRecycleBin) {
      new require$$0.Setting(containerEl).setName(t$1("Auto-clean Recycle Bin")).setDesc(
        t$1(
          "Permanently deletes memos that have been in the recycle bin longer than the retention period. This cannot be undone."
        )
      ).addDropdown(async (d) => {
        d.addOption("never", t$1("Never delete"));
        d.addOption("7", t$1("7 days"));
        d.addOption("30", t$1("30 days"));
        d.addOption("90", t$1("90 days"));
        d.addOption("180", t$1("180 days"));
        d.setValue(this.plugin.settings.RecycleBinRetention).onChange(
          async (value) => {
            this.plugin.settings.RecycleBinRetention = value;
            this.applySettingsUpdate();
          }
        );
      });
    }
    new require$$0.Setting(containerEl).setName(t$1("Startup & Opening")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Open Memos when obsidian opens")).setDesc(t$1("When enable this, Memos will open when Obsidian opens. False by default.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.OpenMemosAutomatically).onChange(async (value) => {
        this.plugin.settings.OpenMemosAutomatically = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Share Options")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Share Memos Image Footer Start")).setDesc(
      t$1(
        "Set anything you want here, use {MemosNum} to display Number of memos, {UsedDay} for days. '{MemosNum} Memos {UsedDay} Days' By default"
      )
    ).addText(
      (text) => text.setPlaceholder(DEFAULT_SETTINGS.ShareFooterStart).setValue(this.plugin.settings.ShareFooterStart).onChange(async (value) => {
        this.plugin.settings.ShareFooterStart = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Share Memos Image Footer End")).setDesc(t$1("Set anything you want here. '\u270D\uFE0F Rememo' By default")).addText(
      (text) => text.setPlaceholder(DEFAULT_SETTINGS.ShareFooterEnd).setValue(this.plugin.settings.ShareFooterEnd).onChange(async (value) => {
        this.plugin.settings.ShareFooterEnd = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Background Image in Light Theme")).setDesc(t$1('Set background image in light theme. Set something like "Daily/one.png"')).addText(
      (text) => text.setPlaceholder(DEFAULT_SETTINGS.DefaultLightBackgroundImage).setValue(this.plugin.settings.DefaultLightBackgroundImage).onChange(async (value) => {
        this.plugin.settings.DefaultLightBackgroundImage = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Background Image in Dark Theme")).setDesc(t$1('Set background image in dark theme. Set something like "Daily/one.png"')).addText(
      (text) => text.setPlaceholder(DEFAULT_SETTINGS.DefaultDarkBackgroundImage).setValue(this.plugin.settings.DefaultDarkBackgroundImage).onChange(async (value) => {
        this.plugin.settings.DefaultDarkBackgroundImage = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Mobile Options")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Default editor position on mobile")).setDesc(t$1("Set the default editor position on Mobile, 'Top' by default.")).addDropdown(async (d) => {
      d.addOption("Top", t$1("Top"));
      d.addOption("Bottom", t$1("Bottom"));
      d.setValue(this.plugin.settings.DefaultEditorLocation).onChange(async (value) => {
        this.plugin.settings.DefaultEditorLocation = value;
        this.applySettingsUpdate();
      });
    });
    new require$$0.Setting(containerEl).setName(t$1("Use button to show editor on mobile")).setDesc(t$1("Set a float button to call editor on mobile. Only when editor located at the bottom works.")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.UseButtonToShowEditor).onChange(async (value) => {
        this.plugin.settings.UseButtonToShowEditor = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Save Shared Image To Folder For Mobile")).setDesc(t$1("Save image to folder for mobile. False by Default")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.AutoSaveWhenOnMobile).onChange(async (value) => {
        this.plugin.settings.AutoSaveWhenOnMobile = value;
        this.applySettingsUpdate();
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Data tools")).setHeading();
    new require$$0.Setting(containerEl).setName(t$1("Data Audit")).setDesc(t$1("Open the audit page to inspect and migrate memo data in daily notes.")).addButton(
      (bt) => bt.setButtonText(t$1("Audit data")).onClick(async () => {
        const leaves = this.app.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
        if (leaves.length === 0) {
          await this.plugin.openMemos();
        } else {
          this.app.workspace.setActiveLeaf(leaves[0]);
        }
        locationService.pushHistory("/audit");
      })
    );
    new require$$0.Setting(containerEl).setName(t$1("Say Thank You")).setHeading();
    const donateLinks = [
      [t$1("Afdian"), DONATE_AFDIAN_URL],
      ["Ko-fi", DONATE_KOFI_URL]
    ].filter(([, url]) => url !== "");
    if (donateLinks.length > 0) {
      const donateSetting = new require$$0.Setting(containerEl).setName(t$1("Donate")).setDesc(t$1("If you like this plugin, consider donating to support continued development:"));
      for (const [label2, url] of donateLinks) {
        donateSetting.addButton((bt) => bt.setButtonText(label2).onClick(() => window.open(url, "_blank")));
      }
    }
  }
}
var react = { exports: {} };
var react_production_min = {};
/*
object-assign
(c) Sindre Sorhus
@license MIT
*/
var getOwnPropertySymbols = Object.getOwnPropertySymbols;
var hasOwnProperty = Object.prototype.hasOwnProperty;
var propIsEnumerable = Object.prototype.propertyIsEnumerable;
function toObject(val) {
  if (val === null || val === void 0) {
    throw new TypeError("Object.assign cannot be called with null or undefined");
  }
  return Object(val);
}
function shouldUseNative() {
  try {
    if (!Object.assign) {
      return false;
    }
    var test1 = new String("abc");
    test1[5] = "de";
    if (Object.getOwnPropertyNames(test1)[0] === "5") {
      return false;
    }
    var test2 = {};
    for (var i = 0; i < 10; i++) {
      test2["_" + String.fromCharCode(i)] = i;
    }
    var order2 = Object.getOwnPropertyNames(test2).map(function(n2) {
      return test2[n2];
    });
    if (order2.join("") !== "0123456789") {
      return false;
    }
    var test3 = {};
    "abcdefghijklmnopqrst".split("").forEach(function(letter) {
      test3[letter] = letter;
    });
    if (Object.keys(Object.assign({}, test3)).join("") !== "abcdefghijklmnopqrst") {
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}
var objectAssign = shouldUseNative() ? Object.assign : function(target, source) {
  var from;
  var to = toObject(target);
  var symbols;
  for (var s = 1; s < arguments.length; s++) {
    from = Object(arguments[s]);
    for (var key in from) {
      if (hasOwnProperty.call(from, key)) {
        to[key] = from[key];
      }
    }
    if (getOwnPropertySymbols) {
      symbols = getOwnPropertySymbols(from);
      for (var i = 0; i < symbols.length; i++) {
        if (propIsEnumerable.call(from, symbols[i])) {
          to[symbols[i]] = from[symbols[i]];
        }
      }
    }
  }
  return to;
};
/** @license React v17.0.2
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var l = objectAssign, n$1 = 60103, p$1 = 60106;
react_production_min.Fragment = 60107;
react_production_min.StrictMode = 60108;
react_production_min.Profiler = 60114;
var q$1 = 60109, r$1 = 60110, t = 60112;
react_production_min.Suspense = 60113;
var u = 60115, v = 60116;
if ("function" === typeof Symbol && Symbol.for) {
  var w = Symbol.for;
  n$1 = w("react.element");
  p$1 = w("react.portal");
  react_production_min.Fragment = w("react.fragment");
  react_production_min.StrictMode = w("react.strict_mode");
  react_production_min.Profiler = w("react.profiler");
  q$1 = w("react.provider");
  r$1 = w("react.context");
  t = w("react.forward_ref");
  react_production_min.Suspense = w("react.suspense");
  u = w("react.memo");
  v = w("react.lazy");
}
var x = "function" === typeof Symbol && Symbol.iterator;
function y$1(a) {
  if (null === a || "object" !== typeof a)
    return null;
  a = x && a[x] || a["@@iterator"];
  return "function" === typeof a ? a : null;
}
function z(a) {
  for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++)
    b += "&args[]=" + encodeURIComponent(arguments[c]);
  return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
}
var A = { isMounted: function() {
  return false;
}, enqueueForceUpdate: function() {
}, enqueueReplaceState: function() {
}, enqueueSetState: function() {
} }, B$1 = {};
function C(a, b, c) {
  this.props = a;
  this.context = b;
  this.refs = B$1;
  this.updater = c || A;
}
C.prototype.isReactComponent = {};
C.prototype.setState = function(a, b) {
  if ("object" !== typeof a && "function" !== typeof a && null != a)
    throw Error(z(85));
  this.updater.enqueueSetState(this, a, b, "setState");
};
C.prototype.forceUpdate = function(a) {
  this.updater.enqueueForceUpdate(this, a, "forceUpdate");
};
function D$1() {
}
D$1.prototype = C.prototype;
function E$1(a, b, c) {
  this.props = a;
  this.context = b;
  this.refs = B$1;
  this.updater = c || A;
}
var F$1 = E$1.prototype = new D$1();
F$1.constructor = E$1;
l(F$1, C.prototype);
F$1.isPureReactComponent = true;
var G$1 = { current: null }, H$1 = Object.prototype.hasOwnProperty, I$1 = { key: true, ref: true, __self: true, __source: true };
function J(a, b, c) {
  var e, d = {}, k = null, h2 = null;
  if (null != b)
    for (e in void 0 !== b.ref && (h2 = b.ref), void 0 !== b.key && (k = "" + b.key), b)
      H$1.call(b, e) && !I$1.hasOwnProperty(e) && (d[e] = b[e]);
  var g2 = arguments.length - 2;
  if (1 === g2)
    d.children = c;
  else if (1 < g2) {
    for (var f2 = Array(g2), m2 = 0; m2 < g2; m2++)
      f2[m2] = arguments[m2 + 2];
    d.children = f2;
  }
  if (a && a.defaultProps)
    for (e in g2 = a.defaultProps, g2)
      void 0 === d[e] && (d[e] = g2[e]);
  return { $$typeof: n$1, type: a, key: k, ref: h2, props: d, _owner: G$1.current };
}
function K(a, b) {
  return { $$typeof: n$1, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
}
function L(a) {
  return "object" === typeof a && null !== a && a.$$typeof === n$1;
}
function escape(a) {
  var b = { "=": "=0", ":": "=2" };
  return "$" + a.replace(/[=:]/g, function(a2) {
    return b[a2];
  });
}
var M$1 = /\/+/g;
function N$1(a, b) {
  return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
}
function O$1(a, b, c, e, d) {
  var k = typeof a;
  if ("undefined" === k || "boolean" === k)
    a = null;
  var h2 = false;
  if (null === a)
    h2 = true;
  else
    switch (k) {
      case "string":
      case "number":
        h2 = true;
        break;
      case "object":
        switch (a.$$typeof) {
          case n$1:
          case p$1:
            h2 = true;
        }
    }
  if (h2)
    return h2 = a, d = d(h2), a = "" === e ? "." + N$1(h2, 0) : e, Array.isArray(d) ? (c = "", null != a && (c = a.replace(M$1, "$&/") + "/"), O$1(d, b, c, "", function(a2) {
      return a2;
    })) : null != d && (L(d) && (d = K(d, c + (!d.key || h2 && h2.key === d.key ? "" : ("" + d.key).replace(M$1, "$&/") + "/") + a)), b.push(d)), 1;
  h2 = 0;
  e = "" === e ? "." : e + ":";
  if (Array.isArray(a))
    for (var g2 = 0; g2 < a.length; g2++) {
      k = a[g2];
      var f2 = e + N$1(k, g2);
      h2 += O$1(k, b, c, f2, d);
    }
  else if (f2 = y$1(a), "function" === typeof f2)
    for (a = f2.call(a), g2 = 0; !(k = a.next()).done; )
      k = k.value, f2 = e + N$1(k, g2++), h2 += O$1(k, b, c, f2, d);
  else if ("object" === k)
    throw b = "" + a, Error(z(31, "[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b));
  return h2;
}
function P$1(a, b, c) {
  if (null == a)
    return a;
  var e = [], d = 0;
  O$1(a, e, "", "", function(a2) {
    return b.call(c, a2, d++);
  });
  return e;
}
function Q(a) {
  if (-1 === a._status) {
    var b = a._result;
    b = b();
    a._status = 0;
    a._result = b;
    b.then(function(b2) {
      0 === a._status && (b2 = b2.default, a._status = 1, a._result = b2);
    }, function(b2) {
      0 === a._status && (a._status = 2, a._result = b2);
    });
  }
  if (1 === a._status)
    return a._result;
  throw a._result;
}
var R$1 = { current: null };
function S$1() {
  var a = R$1.current;
  if (null === a)
    throw Error(z(321));
  return a;
}
var T$1 = { ReactCurrentDispatcher: R$1, ReactCurrentBatchConfig: { transition: 0 }, ReactCurrentOwner: G$1, IsSomeRendererActing: { current: false }, assign: l };
react_production_min.Children = { map: P$1, forEach: function(a, b, c) {
  P$1(a, function() {
    b.apply(this, arguments);
  }, c);
}, count: function(a) {
  var b = 0;
  P$1(a, function() {
    b++;
  });
  return b;
}, toArray: function(a) {
  return P$1(a, function(a2) {
    return a2;
  }) || [];
}, only: function(a) {
  if (!L(a))
    throw Error(z(143));
  return a;
} };
react_production_min.Component = C;
react_production_min.PureComponent = E$1;
react_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = T$1;
react_production_min.cloneElement = function(a, b, c) {
  if (null === a || void 0 === a)
    throw Error(z(267, a));
  var e = l({}, a.props), d = a.key, k = a.ref, h2 = a._owner;
  if (null != b) {
    void 0 !== b.ref && (k = b.ref, h2 = G$1.current);
    void 0 !== b.key && (d = "" + b.key);
    if (a.type && a.type.defaultProps)
      var g2 = a.type.defaultProps;
    for (f2 in b)
      H$1.call(b, f2) && !I$1.hasOwnProperty(f2) && (e[f2] = void 0 === b[f2] && void 0 !== g2 ? g2[f2] : b[f2]);
  }
  var f2 = arguments.length - 2;
  if (1 === f2)
    e.children = c;
  else if (1 < f2) {
    g2 = Array(f2);
    for (var m2 = 0; m2 < f2; m2++)
      g2[m2] = arguments[m2 + 2];
    e.children = g2;
  }
  return {
    $$typeof: n$1,
    type: a.type,
    key: d,
    ref: k,
    props: e,
    _owner: h2
  };
};
react_production_min.createContext = function(a, b) {
  void 0 === b && (b = null);
  a = { $$typeof: r$1, _calculateChangedBits: b, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null };
  a.Provider = { $$typeof: q$1, _context: a };
  return a.Consumer = a;
};
react_production_min.createElement = J;
react_production_min.createFactory = function(a) {
  var b = J.bind(null, a);
  b.type = a;
  return b;
};
react_production_min.createRef = function() {
  return { current: null };
};
react_production_min.forwardRef = function(a) {
  return { $$typeof: t, render: a };
};
react_production_min.isValidElement = L;
react_production_min.lazy = function(a) {
  return { $$typeof: v, _payload: { _status: -1, _result: a }, _init: Q };
};
react_production_min.memo = function(a, b) {
  return { $$typeof: u, type: a, compare: void 0 === b ? null : b };
};
react_production_min.useCallback = function(a, b) {
  return S$1().useCallback(a, b);
};
react_production_min.useContext = function(a, b) {
  return S$1().useContext(a, b);
};
react_production_min.useDebugValue = function() {
};
react_production_min.useEffect = function(a, b) {
  return S$1().useEffect(a, b);
};
react_production_min.useImperativeHandle = function(a, b, c) {
  return S$1().useImperativeHandle(a, b, c);
};
react_production_min.useLayoutEffect = function(a, b) {
  return S$1().useLayoutEffect(a, b);
};
react_production_min.useMemo = function(a, b) {
  return S$1().useMemo(a, b);
};
react_production_min.useReducer = function(a, b, c) {
  return S$1().useReducer(a, b, c);
};
react_production_min.useRef = function(a) {
  return S$1().useRef(a);
};
react_production_min.useState = function(a) {
  return S$1().useState(a);
};
react_production_min.version = "17.0.2";
{
  react.exports = react_production_min;
}
var React = react.exports;
var reactDom = { exports: {} };
var reactDom_production_min = {};
var scheduler = { exports: {} };
var scheduler_production_min = {};
/** @license React v0.20.2
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
(function(exports) {
  var f2, g2, h2, k;
  if ("object" === typeof performance && "function" === typeof performance.now) {
    var l2 = performance;
    exports.unstable_now = function() {
      return l2.now();
    };
  } else {
    var p2 = Date, q2 = p2.now();
    exports.unstable_now = function() {
      return p2.now() - q2;
    };
  }
  if ("undefined" === typeof window || "function" !== typeof MessageChannel) {
    var t2 = null, u2 = null, w2 = function() {
      if (null !== t2)
        try {
          var a = exports.unstable_now();
          t2(true, a);
          t2 = null;
        } catch (b) {
          throw setTimeout(w2, 0), b;
        }
    };
    f2 = function(a) {
      null !== t2 ? setTimeout(f2, 0, a) : (t2 = a, setTimeout(w2, 0));
    };
    g2 = function(a, b) {
      u2 = setTimeout(a, b);
    };
    h2 = function() {
      clearTimeout(u2);
    };
    exports.unstable_shouldYield = function() {
      return false;
    };
    k = exports.unstable_forceFrameRate = function() {
    };
  } else {
    var x2 = window.setTimeout, y2 = window.clearTimeout;
    if ("undefined" !== typeof console) {
      var z2 = window.cancelAnimationFrame;
      "function" !== typeof window.requestAnimationFrame && console.error("This browser doesn't support requestAnimationFrame. Make sure that you load a polyfill in older browsers. https://reactjs.org/link/react-polyfills");
      "function" !== typeof z2 && console.error("This browser doesn't support cancelAnimationFrame. Make sure that you load a polyfill in older browsers. https://reactjs.org/link/react-polyfills");
    }
    var A2 = false, B2 = null, C2 = -1, D2 = 5, E2 = 0;
    exports.unstable_shouldYield = function() {
      return exports.unstable_now() >= E2;
    };
    k = function() {
    };
    exports.unstable_forceFrameRate = function(a) {
      0 > a || 125 < a ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : D2 = 0 < a ? Math.floor(1e3 / a) : 5;
    };
    var F2 = new MessageChannel(), G2 = F2.port2;
    F2.port1.onmessage = function() {
      if (null !== B2) {
        var a = exports.unstable_now();
        E2 = a + D2;
        try {
          B2(true, a) ? G2.postMessage(null) : (A2 = false, B2 = null);
        } catch (b) {
          throw G2.postMessage(null), b;
        }
      } else
        A2 = false;
    };
    f2 = function(a) {
      B2 = a;
      A2 || (A2 = true, G2.postMessage(null));
    };
    g2 = function(a, b) {
      C2 = x2(function() {
        a(exports.unstable_now());
      }, b);
    };
    h2 = function() {
      y2(C2);
      C2 = -1;
    };
  }
  function H2(a, b) {
    var c = a.length;
    a.push(b);
    a:
      for (; ; ) {
        var d = c - 1 >>> 1, e = a[d];
        if (void 0 !== e && 0 < I2(e, b))
          a[d] = b, a[c] = e, c = d;
        else
          break a;
      }
  }
  function J2(a) {
    a = a[0];
    return void 0 === a ? null : a;
  }
  function K2(a) {
    var b = a[0];
    if (void 0 !== b) {
      var c = a.pop();
      if (c !== b) {
        a[0] = c;
        a:
          for (var d = 0, e = a.length; d < e; ) {
            var m2 = 2 * (d + 1) - 1, n2 = a[m2], v2 = m2 + 1, r2 = a[v2];
            if (void 0 !== n2 && 0 > I2(n2, c))
              void 0 !== r2 && 0 > I2(r2, n2) ? (a[d] = r2, a[v2] = c, d = v2) : (a[d] = n2, a[m2] = c, d = m2);
            else if (void 0 !== r2 && 0 > I2(r2, c))
              a[d] = r2, a[v2] = c, d = v2;
            else
              break a;
          }
      }
      return b;
    }
    return null;
  }
  function I2(a, b) {
    var c = a.sortIndex - b.sortIndex;
    return 0 !== c ? c : a.id - b.id;
  }
  var L2 = [], M2 = [], N2 = 1, O2 = null, P2 = 3, Q2 = false, R2 = false, S2 = false;
  function T2(a) {
    for (var b = J2(M2); null !== b; ) {
      if (null === b.callback)
        K2(M2);
      else if (b.startTime <= a)
        K2(M2), b.sortIndex = b.expirationTime, H2(L2, b);
      else
        break;
      b = J2(M2);
    }
  }
  function U2(a) {
    S2 = false;
    T2(a);
    if (!R2)
      if (null !== J2(L2))
        R2 = true, f2(V2);
      else {
        var b = J2(M2);
        null !== b && g2(U2, b.startTime - a);
      }
  }
  function V2(a, b) {
    R2 = false;
    S2 && (S2 = false, h2());
    Q2 = true;
    var c = P2;
    try {
      T2(b);
      for (O2 = J2(L2); null !== O2 && (!(O2.expirationTime > b) || a && !exports.unstable_shouldYield()); ) {
        var d = O2.callback;
        if ("function" === typeof d) {
          O2.callback = null;
          P2 = O2.priorityLevel;
          var e = d(O2.expirationTime <= b);
          b = exports.unstable_now();
          "function" === typeof e ? O2.callback = e : O2 === J2(L2) && K2(L2);
          T2(b);
        } else
          K2(L2);
        O2 = J2(L2);
      }
      if (null !== O2)
        var m2 = true;
      else {
        var n2 = J2(M2);
        null !== n2 && g2(U2, n2.startTime - b);
        m2 = false;
      }
      return m2;
    } finally {
      O2 = null, P2 = c, Q2 = false;
    }
  }
  var W2 = k;
  exports.unstable_IdlePriority = 5;
  exports.unstable_ImmediatePriority = 1;
  exports.unstable_LowPriority = 4;
  exports.unstable_NormalPriority = 3;
  exports.unstable_Profiling = null;
  exports.unstable_UserBlockingPriority = 2;
  exports.unstable_cancelCallback = function(a) {
    a.callback = null;
  };
  exports.unstable_continueExecution = function() {
    R2 || Q2 || (R2 = true, f2(V2));
  };
  exports.unstable_getCurrentPriorityLevel = function() {
    return P2;
  };
  exports.unstable_getFirstCallbackNode = function() {
    return J2(L2);
  };
  exports.unstable_next = function(a) {
    switch (P2) {
      case 1:
      case 2:
      case 3:
        var b = 3;
        break;
      default:
        b = P2;
    }
    var c = P2;
    P2 = b;
    try {
      return a();
    } finally {
      P2 = c;
    }
  };
  exports.unstable_pauseExecution = function() {
  };
  exports.unstable_requestPaint = W2;
  exports.unstable_runWithPriority = function(a, b) {
    switch (a) {
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
        break;
      default:
        a = 3;
    }
    var c = P2;
    P2 = a;
    try {
      return b();
    } finally {
      P2 = c;
    }
  };
  exports.unstable_scheduleCallback = function(a, b, c) {
    var d = exports.unstable_now();
    "object" === typeof c && null !== c ? (c = c.delay, c = "number" === typeof c && 0 < c ? d + c : d) : c = d;
    switch (a) {
      case 1:
        var e = -1;
        break;
      case 2:
        e = 250;
        break;
      case 5:
        e = 1073741823;
        break;
      case 4:
        e = 1e4;
        break;
      default:
        e = 5e3;
    }
    e = c + e;
    a = { id: N2++, callback: b, priorityLevel: a, startTime: c, expirationTime: e, sortIndex: -1 };
    c > d ? (a.sortIndex = c, H2(M2, a), null === J2(L2) && a === J2(M2) && (S2 ? h2() : S2 = true, g2(U2, c - d))) : (a.sortIndex = e, H2(L2, a), R2 || Q2 || (R2 = true, f2(V2)));
    return a;
  };
  exports.unstable_wrapCallback = function(a) {
    var b = P2;
    return function() {
      var c = P2;
      P2 = b;
      try {
        return a.apply(this, arguments);
      } finally {
        P2 = c;
      }
    };
  };
})(scheduler_production_min);
{
  scheduler.exports = scheduler_production_min;
}
/** @license React v17.0.2
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var aa = react.exports, m$1 = objectAssign, r = scheduler.exports;
function y(a) {
  for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++)
    b += "&args[]=" + encodeURIComponent(arguments[c]);
  return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
}
if (!aa)
  throw Error(y(227));
var ba = /* @__PURE__ */ new Set(), ca = {};
function da(a, b) {
  ea(a, b);
  ea(a + "Capture", b);
}
function ea(a, b) {
  ca[a] = b;
  for (a = 0; a < b.length; a++)
    ba.add(b[a]);
}
var fa = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement), ha = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, ia = Object.prototype.hasOwnProperty, ja = {}, ka = {};
function la(a) {
  if (ia.call(ka, a))
    return true;
  if (ia.call(ja, a))
    return false;
  if (ha.test(a))
    return ka[a] = true;
  ja[a] = true;
  return false;
}
function ma(a, b, c, d) {
  if (null !== c && 0 === c.type)
    return false;
  switch (typeof b) {
    case "function":
    case "symbol":
      return true;
    case "boolean":
      if (d)
        return false;
      if (null !== c)
        return !c.acceptsBooleans;
      a = a.toLowerCase().slice(0, 5);
      return "data-" !== a && "aria-" !== a;
    default:
      return false;
  }
}
function na(a, b, c, d) {
  if (null === b || "undefined" === typeof b || ma(a, b, c, d))
    return true;
  if (d)
    return false;
  if (null !== c)
    switch (c.type) {
      case 3:
        return !b;
      case 4:
        return false === b;
      case 5:
        return isNaN(b);
      case 6:
        return isNaN(b) || 1 > b;
    }
  return false;
}
function B(a, b, c, d, e, f2, g2) {
  this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
  this.attributeName = d;
  this.attributeNamespace = e;
  this.mustUseProperty = c;
  this.propertyName = a;
  this.type = b;
  this.sanitizeURL = f2;
  this.removeEmptyString = g2;
}
var D = {};
"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
  D[a] = new B(a, 0, false, a, null, false, false);
});
[["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
  var b = a[0];
  D[b] = new B(b, 1, false, a[1], null, false, false);
});
["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
  D[a] = new B(a, 2, false, a.toLowerCase(), null, false, false);
});
["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
  D[a] = new B(a, 2, false, a, null, false, false);
});
"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
  D[a] = new B(a, 3, false, a.toLowerCase(), null, false, false);
});
["checked", "multiple", "muted", "selected"].forEach(function(a) {
  D[a] = new B(a, 3, true, a, null, false, false);
});
["capture", "download"].forEach(function(a) {
  D[a] = new B(a, 4, false, a, null, false, false);
});
["cols", "rows", "size", "span"].forEach(function(a) {
  D[a] = new B(a, 6, false, a, null, false, false);
});
["rowSpan", "start"].forEach(function(a) {
  D[a] = new B(a, 5, false, a.toLowerCase(), null, false, false);
});
var oa = /[\-:]([a-z])/g;
function pa(a) {
  return a[1].toUpperCase();
}
"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
  var b = a.replace(
    oa,
    pa
  );
  D[b] = new B(b, 1, false, a, null, false, false);
});
"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
  var b = a.replace(oa, pa);
  D[b] = new B(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
});
["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
  var b = a.replace(oa, pa);
  D[b] = new B(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
});
["tabIndex", "crossOrigin"].forEach(function(a) {
  D[a] = new B(a, 1, false, a.toLowerCase(), null, false, false);
});
D.xlinkHref = new B("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
["src", "href", "action", "formAction"].forEach(function(a) {
  D[a] = new B(a, 1, false, a.toLowerCase(), null, true, true);
});
function qa(a, b, c, d) {
  var e = D.hasOwnProperty(b) ? D[b] : null;
  var f2 = null !== e ? 0 === e.type : d ? false : !(2 < b.length) || "o" !== b[0] && "O" !== b[0] || "n" !== b[1] && "N" !== b[1] ? false : true;
  f2 || (na(b, c, e, d) && (c = null), d || null === e ? la(b) && (null === c ? a.removeAttribute(b) : a.setAttribute(b, "" + c)) : e.mustUseProperty ? a[e.propertyName] = null === c ? 3 === e.type ? false : "" : c : (b = e.attributeName, d = e.attributeNamespace, null === c ? a.removeAttribute(b) : (e = e.type, c = 3 === e || 4 === e && true === c ? "" : "" + c, d ? a.setAttributeNS(d, b, c) : a.setAttribute(b, c))));
}
var ra = aa.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, sa = 60103, ta = 60106, ua = 60107, wa = 60108, xa = 60114, ya = 60109, za = 60110, Aa = 60112, Ba = 60113, Ca = 60120, Da = 60115, Ea = 60116, Fa = 60121, Ga = 60128, Ha = 60129, Ia = 60130, Ja = 60131;
if ("function" === typeof Symbol && Symbol.for) {
  var E = Symbol.for;
  sa = E("react.element");
  ta = E("react.portal");
  ua = E("react.fragment");
  wa = E("react.strict_mode");
  xa = E("react.profiler");
  ya = E("react.provider");
  za = E("react.context");
  Aa = E("react.forward_ref");
  Ba = E("react.suspense");
  Ca = E("react.suspense_list");
  Da = E("react.memo");
  Ea = E("react.lazy");
  Fa = E("react.block");
  E("react.scope");
  Ga = E("react.opaque.id");
  Ha = E("react.debug_trace_mode");
  Ia = E("react.offscreen");
  Ja = E("react.legacy_hidden");
}
var Ka = "function" === typeof Symbol && Symbol.iterator;
function La(a) {
  if (null === a || "object" !== typeof a)
    return null;
  a = Ka && a[Ka] || a["@@iterator"];
  return "function" === typeof a ? a : null;
}
var Ma;
function Na(a) {
  if (void 0 === Ma)
    try {
      throw Error();
    } catch (c) {
      var b = c.stack.trim().match(/\n( *(at )?)/);
      Ma = b && b[1] || "";
    }
  return "\n" + Ma + a;
}
var Oa = false;
function Pa(a, b) {
  if (!a || Oa)
    return "";
  Oa = true;
  var c = Error.prepareStackTrace;
  Error.prepareStackTrace = void 0;
  try {
    if (b)
      if (b = function() {
        throw Error();
      }, Object.defineProperty(b.prototype, "props", { set: function() {
        throw Error();
      } }), "object" === typeof Reflect && Reflect.construct) {
        try {
          Reflect.construct(b, []);
        } catch (k) {
          var d = k;
        }
        Reflect.construct(a, [], b);
      } else {
        try {
          b.call();
        } catch (k) {
          d = k;
        }
        a.call(b.prototype);
      }
    else {
      try {
        throw Error();
      } catch (k) {
        d = k;
      }
      a();
    }
  } catch (k) {
    if (k && d && "string" === typeof k.stack) {
      for (var e = k.stack.split("\n"), f2 = d.stack.split("\n"), g2 = e.length - 1, h2 = f2.length - 1; 1 <= g2 && 0 <= h2 && e[g2] !== f2[h2]; )
        h2--;
      for (; 1 <= g2 && 0 <= h2; g2--, h2--)
        if (e[g2] !== f2[h2]) {
          if (1 !== g2 || 1 !== h2) {
            do
              if (g2--, h2--, 0 > h2 || e[g2] !== f2[h2])
                return "\n" + e[g2].replace(" at new ", " at ");
            while (1 <= g2 && 0 <= h2);
          }
          break;
        }
    }
  } finally {
    Oa = false, Error.prepareStackTrace = c;
  }
  return (a = a ? a.displayName || a.name : "") ? Na(a) : "";
}
function Qa(a) {
  switch (a.tag) {
    case 5:
      return Na(a.type);
    case 16:
      return Na("Lazy");
    case 13:
      return Na("Suspense");
    case 19:
      return Na("SuspenseList");
    case 0:
    case 2:
    case 15:
      return a = Pa(a.type, false), a;
    case 11:
      return a = Pa(a.type.render, false), a;
    case 22:
      return a = Pa(a.type._render, false), a;
    case 1:
      return a = Pa(a.type, true), a;
    default:
      return "";
  }
}
function Ra(a) {
  if (null == a)
    return null;
  if ("function" === typeof a)
    return a.displayName || a.name || null;
  if ("string" === typeof a)
    return a;
  switch (a) {
    case ua:
      return "Fragment";
    case ta:
      return "Portal";
    case xa:
      return "Profiler";
    case wa:
      return "StrictMode";
    case Ba:
      return "Suspense";
    case Ca:
      return "SuspenseList";
  }
  if ("object" === typeof a)
    switch (a.$$typeof) {
      case za:
        return (a.displayName || "Context") + ".Consumer";
      case ya:
        return (a._context.displayName || "Context") + ".Provider";
      case Aa:
        var b = a.render;
        b = b.displayName || b.name || "";
        return a.displayName || ("" !== b ? "ForwardRef(" + b + ")" : "ForwardRef");
      case Da:
        return Ra(a.type);
      case Fa:
        return Ra(a._render);
      case Ea:
        b = a._payload;
        a = a._init;
        try {
          return Ra(a(b));
        } catch (c) {
        }
    }
  return null;
}
function Sa(a) {
  switch (typeof a) {
    case "boolean":
    case "number":
    case "object":
    case "string":
    case "undefined":
      return a;
    default:
      return "";
  }
}
function Ta(a) {
  var b = a.type;
  return (a = a.nodeName) && "input" === a.toLowerCase() && ("checkbox" === b || "radio" === b);
}
function Ua(a) {
  var b = Ta(a) ? "checked" : "value", c = Object.getOwnPropertyDescriptor(a.constructor.prototype, b), d = "" + a[b];
  if (!a.hasOwnProperty(b) && "undefined" !== typeof c && "function" === typeof c.get && "function" === typeof c.set) {
    var e = c.get, f2 = c.set;
    Object.defineProperty(a, b, { configurable: true, get: function() {
      return e.call(this);
    }, set: function(a2) {
      d = "" + a2;
      f2.call(this, a2);
    } });
    Object.defineProperty(a, b, { enumerable: c.enumerable });
    return { getValue: function() {
      return d;
    }, setValue: function(a2) {
      d = "" + a2;
    }, stopTracking: function() {
      a._valueTracker = null;
      delete a[b];
    } };
  }
}
function Va(a) {
  a._valueTracker || (a._valueTracker = Ua(a));
}
function Wa(a) {
  if (!a)
    return false;
  var b = a._valueTracker;
  if (!b)
    return true;
  var c = b.getValue();
  var d = "";
  a && (d = Ta(a) ? a.checked ? "true" : "false" : a.value);
  a = d;
  return a !== c ? (b.setValue(a), true) : false;
}
function Xa(a) {
  a = a || ("undefined" !== typeof document ? document : void 0);
  if ("undefined" === typeof a)
    return null;
  try {
    return a.activeElement || a.body;
  } catch (b) {
    return a.body;
  }
}
function Ya(a, b) {
  var c = b.checked;
  return m$1({}, b, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: null != c ? c : a._wrapperState.initialChecked });
}
function Za(a, b) {
  var c = null == b.defaultValue ? "" : b.defaultValue, d = null != b.checked ? b.checked : b.defaultChecked;
  c = Sa(null != b.value ? b.value : c);
  a._wrapperState = { initialChecked: d, initialValue: c, controlled: "checkbox" === b.type || "radio" === b.type ? null != b.checked : null != b.value };
}
function $a(a, b) {
  b = b.checked;
  null != b && qa(a, "checked", b, false);
}
function ab(a, b) {
  $a(a, b);
  var c = Sa(b.value), d = b.type;
  if (null != c)
    if ("number" === d) {
      if (0 === c && "" === a.value || a.value != c)
        a.value = "" + c;
    } else
      a.value !== "" + c && (a.value = "" + c);
  else if ("submit" === d || "reset" === d) {
    a.removeAttribute("value");
    return;
  }
  b.hasOwnProperty("value") ? bb(a, b.type, c) : b.hasOwnProperty("defaultValue") && bb(a, b.type, Sa(b.defaultValue));
  null == b.checked && null != b.defaultChecked && (a.defaultChecked = !!b.defaultChecked);
}
function cb(a, b, c) {
  if (b.hasOwnProperty("value") || b.hasOwnProperty("defaultValue")) {
    var d = b.type;
    if (!("submit" !== d && "reset" !== d || void 0 !== b.value && null !== b.value))
      return;
    b = "" + a._wrapperState.initialValue;
    c || b === a.value || (a.value = b);
    a.defaultValue = b;
  }
  c = a.name;
  "" !== c && (a.name = "");
  a.defaultChecked = !!a._wrapperState.initialChecked;
  "" !== c && (a.name = c);
}
function bb(a, b, c) {
  if ("number" !== b || Xa(a.ownerDocument) !== a)
    null == c ? a.defaultValue = "" + a._wrapperState.initialValue : a.defaultValue !== "" + c && (a.defaultValue = "" + c);
}
function db(a) {
  var b = "";
  aa.Children.forEach(a, function(a2) {
    null != a2 && (b += a2);
  });
  return b;
}
function eb(a, b) {
  a = m$1({ children: void 0 }, b);
  if (b = db(b.children))
    a.children = b;
  return a;
}
function fb(a, b, c, d) {
  a = a.options;
  if (b) {
    b = {};
    for (var e = 0; e < c.length; e++)
      b["$" + c[e]] = true;
    for (c = 0; c < a.length; c++)
      e = b.hasOwnProperty("$" + a[c].value), a[c].selected !== e && (a[c].selected = e), e && d && (a[c].defaultSelected = true);
  } else {
    c = "" + Sa(c);
    b = null;
    for (e = 0; e < a.length; e++) {
      if (a[e].value === c) {
        a[e].selected = true;
        d && (a[e].defaultSelected = true);
        return;
      }
      null !== b || a[e].disabled || (b = a[e]);
    }
    null !== b && (b.selected = true);
  }
}
function gb(a, b) {
  if (null != b.dangerouslySetInnerHTML)
    throw Error(y(91));
  return m$1({}, b, { value: void 0, defaultValue: void 0, children: "" + a._wrapperState.initialValue });
}
function hb(a, b) {
  var c = b.value;
  if (null == c) {
    c = b.children;
    b = b.defaultValue;
    if (null != c) {
      if (null != b)
        throw Error(y(92));
      if (Array.isArray(c)) {
        if (!(1 >= c.length))
          throw Error(y(93));
        c = c[0];
      }
      b = c;
    }
    null == b && (b = "");
    c = b;
  }
  a._wrapperState = { initialValue: Sa(c) };
}
function ib(a, b) {
  var c = Sa(b.value), d = Sa(b.defaultValue);
  null != c && (c = "" + c, c !== a.value && (a.value = c), null == b.defaultValue && a.defaultValue !== c && (a.defaultValue = c));
  null != d && (a.defaultValue = "" + d);
}
function jb(a) {
  var b = a.textContent;
  b === a._wrapperState.initialValue && "" !== b && null !== b && (a.value = b);
}
var kb = { html: "http://www.w3.org/1999/xhtml", mathml: "http://www.w3.org/1998/Math/MathML", svg: "http://www.w3.org/2000/svg" };
function lb(a) {
  switch (a) {
    case "svg":
      return "http://www.w3.org/2000/svg";
    case "math":
      return "http://www.w3.org/1998/Math/MathML";
    default:
      return "http://www.w3.org/1999/xhtml";
  }
}
function mb(a, b) {
  return null == a || "http://www.w3.org/1999/xhtml" === a ? lb(b) : "http://www.w3.org/2000/svg" === a && "foreignObject" === b ? "http://www.w3.org/1999/xhtml" : a;
}
var nb, ob = function(a) {
  return "undefined" !== typeof MSApp && MSApp.execUnsafeLocalFunction ? function(b, c, d, e) {
    MSApp.execUnsafeLocalFunction(function() {
      return a(b, c, d, e);
    });
  } : a;
}(function(a, b) {
  if (a.namespaceURI !== kb.svg || "innerHTML" in a)
    a.innerHTML = b;
  else {
    nb = nb || document.createElement("div");
    nb.innerHTML = "<svg>" + b.valueOf().toString() + "</svg>";
    for (b = nb.firstChild; a.firstChild; )
      a.removeChild(a.firstChild);
    for (; b.firstChild; )
      a.appendChild(b.firstChild);
  }
});
function pb(a, b) {
  if (b) {
    var c = a.firstChild;
    if (c && c === a.lastChild && 3 === c.nodeType) {
      c.nodeValue = b;
      return;
    }
  }
  a.textContent = b;
}
var qb = {
  animationIterationCount: true,
  borderImageOutset: true,
  borderImageSlice: true,
  borderImageWidth: true,
  boxFlex: true,
  boxFlexGroup: true,
  boxOrdinalGroup: true,
  columnCount: true,
  columns: true,
  flex: true,
  flexGrow: true,
  flexPositive: true,
  flexShrink: true,
  flexNegative: true,
  flexOrder: true,
  gridArea: true,
  gridRow: true,
  gridRowEnd: true,
  gridRowSpan: true,
  gridRowStart: true,
  gridColumn: true,
  gridColumnEnd: true,
  gridColumnSpan: true,
  gridColumnStart: true,
  fontWeight: true,
  lineClamp: true,
  lineHeight: true,
  opacity: true,
  order: true,
  orphans: true,
  tabSize: true,
  widows: true,
  zIndex: true,
  zoom: true,
  fillOpacity: true,
  floodOpacity: true,
  stopOpacity: true,
  strokeDasharray: true,
  strokeDashoffset: true,
  strokeMiterlimit: true,
  strokeOpacity: true,
  strokeWidth: true
}, rb = ["Webkit", "ms", "Moz", "O"];
Object.keys(qb).forEach(function(a) {
  rb.forEach(function(b) {
    b = b + a.charAt(0).toUpperCase() + a.substring(1);
    qb[b] = qb[a];
  });
});
function sb(a, b, c) {
  return null == b || "boolean" === typeof b || "" === b ? "" : c || "number" !== typeof b || 0 === b || qb.hasOwnProperty(a) && qb[a] ? ("" + b).trim() : b + "px";
}
function tb(a, b) {
  a = a.style;
  for (var c in b)
    if (b.hasOwnProperty(c)) {
      var d = 0 === c.indexOf("--"), e = sb(c, b[c], d);
      "float" === c && (c = "cssFloat");
      d ? a.setProperty(c, e) : a[c] = e;
    }
}
var ub = m$1({ menuitem: true }, { area: true, base: true, br: true, col: true, embed: true, hr: true, img: true, input: true, keygen: true, link: true, meta: true, param: true, source: true, track: true, wbr: true });
function vb(a, b) {
  if (b) {
    if (ub[a] && (null != b.children || null != b.dangerouslySetInnerHTML))
      throw Error(y(137, a));
    if (null != b.dangerouslySetInnerHTML) {
      if (null != b.children)
        throw Error(y(60));
      if (!("object" === typeof b.dangerouslySetInnerHTML && "__html" in b.dangerouslySetInnerHTML))
        throw Error(y(61));
    }
    if (null != b.style && "object" !== typeof b.style)
      throw Error(y(62));
  }
}
function wb(a, b) {
  if (-1 === a.indexOf("-"))
    return "string" === typeof b.is;
  switch (a) {
    case "annotation-xml":
    case "color-profile":
    case "font-face":
    case "font-face-src":
    case "font-face-uri":
    case "font-face-format":
    case "font-face-name":
    case "missing-glyph":
      return false;
    default:
      return true;
  }
}
function xb(a) {
  a = a.target || a.srcElement || window;
  a.correspondingUseElement && (a = a.correspondingUseElement);
  return 3 === a.nodeType ? a.parentNode : a;
}
var yb = null, zb = null, Ab = null;
function Bb(a) {
  if (a = Cb(a)) {
    if ("function" !== typeof yb)
      throw Error(y(280));
    var b = a.stateNode;
    b && (b = Db(b), yb(a.stateNode, a.type, b));
  }
}
function Eb(a) {
  zb ? Ab ? Ab.push(a) : Ab = [a] : zb = a;
}
function Fb() {
  if (zb) {
    var a = zb, b = Ab;
    Ab = zb = null;
    Bb(a);
    if (b)
      for (a = 0; a < b.length; a++)
        Bb(b[a]);
  }
}
function Gb(a, b) {
  return a(b);
}
function Hb(a, b, c, d, e) {
  return a(b, c, d, e);
}
function Ib() {
}
var Jb = Gb, Kb = false, Lb = false;
function Mb() {
  if (null !== zb || null !== Ab)
    Ib(), Fb();
}
function Nb(a, b, c) {
  if (Lb)
    return a(b, c);
  Lb = true;
  try {
    return Jb(a, b, c);
  } finally {
    Lb = false, Mb();
  }
}
function Ob(a, b) {
  var c = a.stateNode;
  if (null === c)
    return null;
  var d = Db(c);
  if (null === d)
    return null;
  c = d[b];
  a:
    switch (b) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (d = !d.disabled) || (a = a.type, d = !("button" === a || "input" === a || "select" === a || "textarea" === a));
        a = !d;
        break a;
      default:
        a = false;
    }
  if (a)
    return null;
  if (c && "function" !== typeof c)
    throw Error(y(231, b, typeof c));
  return c;
}
var Pb = false;
if (fa)
  try {
    var Qb = {};
    Object.defineProperty(Qb, "passive", { get: function() {
      Pb = true;
    } });
    window.addEventListener("test", Qb, Qb);
    window.removeEventListener("test", Qb, Qb);
  } catch (a) {
    Pb = false;
  }
function Rb(a, b, c, d, e, f2, g2, h2, k) {
  var l2 = Array.prototype.slice.call(arguments, 3);
  try {
    b.apply(c, l2);
  } catch (n2) {
    this.onError(n2);
  }
}
var Sb = false, Tb = null, Ub = false, Vb = null, Wb = { onError: function(a) {
  Sb = true;
  Tb = a;
} };
function Xb(a, b, c, d, e, f2, g2, h2, k) {
  Sb = false;
  Tb = null;
  Rb.apply(Wb, arguments);
}
function Yb(a, b, c, d, e, f2, g2, h2, k) {
  Xb.apply(this, arguments);
  if (Sb) {
    if (Sb) {
      var l2 = Tb;
      Sb = false;
      Tb = null;
    } else
      throw Error(y(198));
    Ub || (Ub = true, Vb = l2);
  }
}
function Zb(a) {
  var b = a, c = a;
  if (a.alternate)
    for (; b.return; )
      b = b.return;
  else {
    a = b;
    do
      b = a, 0 !== (b.flags & 1026) && (c = b.return), a = b.return;
    while (a);
  }
  return 3 === b.tag ? c : null;
}
function $b(a) {
  if (13 === a.tag) {
    var b = a.memoizedState;
    null === b && (a = a.alternate, null !== a && (b = a.memoizedState));
    if (null !== b)
      return b.dehydrated;
  }
  return null;
}
function ac(a) {
  if (Zb(a) !== a)
    throw Error(y(188));
}
function bc(a) {
  var b = a.alternate;
  if (!b) {
    b = Zb(a);
    if (null === b)
      throw Error(y(188));
    return b !== a ? null : a;
  }
  for (var c = a, d = b; ; ) {
    var e = c.return;
    if (null === e)
      break;
    var f2 = e.alternate;
    if (null === f2) {
      d = e.return;
      if (null !== d) {
        c = d;
        continue;
      }
      break;
    }
    if (e.child === f2.child) {
      for (f2 = e.child; f2; ) {
        if (f2 === c)
          return ac(e), a;
        if (f2 === d)
          return ac(e), b;
        f2 = f2.sibling;
      }
      throw Error(y(188));
    }
    if (c.return !== d.return)
      c = e, d = f2;
    else {
      for (var g2 = false, h2 = e.child; h2; ) {
        if (h2 === c) {
          g2 = true;
          c = e;
          d = f2;
          break;
        }
        if (h2 === d) {
          g2 = true;
          d = e;
          c = f2;
          break;
        }
        h2 = h2.sibling;
      }
      if (!g2) {
        for (h2 = f2.child; h2; ) {
          if (h2 === c) {
            g2 = true;
            c = f2;
            d = e;
            break;
          }
          if (h2 === d) {
            g2 = true;
            d = f2;
            c = e;
            break;
          }
          h2 = h2.sibling;
        }
        if (!g2)
          throw Error(y(189));
      }
    }
    if (c.alternate !== d)
      throw Error(y(190));
  }
  if (3 !== c.tag)
    throw Error(y(188));
  return c.stateNode.current === c ? a : b;
}
function cc(a) {
  a = bc(a);
  if (!a)
    return null;
  for (var b = a; ; ) {
    if (5 === b.tag || 6 === b.tag)
      return b;
    if (b.child)
      b.child.return = b, b = b.child;
    else {
      if (b === a)
        break;
      for (; !b.sibling; ) {
        if (!b.return || b.return === a)
          return null;
        b = b.return;
      }
      b.sibling.return = b.return;
      b = b.sibling;
    }
  }
  return null;
}
function dc(a, b) {
  for (var c = a.alternate; null !== b; ) {
    if (b === a || b === c)
      return true;
    b = b.return;
  }
  return false;
}
var ec, fc, gc, hc, ic = false, jc = [], kc = null, lc = null, mc = null, nc = /* @__PURE__ */ new Map(), oc = /* @__PURE__ */ new Map(), pc = [], qc = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
function rc(a, b, c, d, e) {
  return { blockedOn: a, domEventName: b, eventSystemFlags: c | 16, nativeEvent: e, targetContainers: [d] };
}
function sc(a, b) {
  switch (a) {
    case "focusin":
    case "focusout":
      kc = null;
      break;
    case "dragenter":
    case "dragleave":
      lc = null;
      break;
    case "mouseover":
    case "mouseout":
      mc = null;
      break;
    case "pointerover":
    case "pointerout":
      nc.delete(b.pointerId);
      break;
    case "gotpointercapture":
    case "lostpointercapture":
      oc.delete(b.pointerId);
  }
}
function tc(a, b, c, d, e, f2) {
  if (null === a || a.nativeEvent !== f2)
    return a = rc(b, c, d, e, f2), null !== b && (b = Cb(b), null !== b && fc(b)), a;
  a.eventSystemFlags |= d;
  b = a.targetContainers;
  null !== e && -1 === b.indexOf(e) && b.push(e);
  return a;
}
function uc(a, b, c, d, e) {
  switch (b) {
    case "focusin":
      return kc = tc(kc, a, b, c, d, e), true;
    case "dragenter":
      return lc = tc(lc, a, b, c, d, e), true;
    case "mouseover":
      return mc = tc(mc, a, b, c, d, e), true;
    case "pointerover":
      var f2 = e.pointerId;
      nc.set(f2, tc(nc.get(f2) || null, a, b, c, d, e));
      return true;
    case "gotpointercapture":
      return f2 = e.pointerId, oc.set(f2, tc(oc.get(f2) || null, a, b, c, d, e)), true;
  }
  return false;
}
function vc(a) {
  var b = wc(a.target);
  if (null !== b) {
    var c = Zb(b);
    if (null !== c) {
      if (b = c.tag, 13 === b) {
        if (b = $b(c), null !== b) {
          a.blockedOn = b;
          hc(a.lanePriority, function() {
            r.unstable_runWithPriority(a.priority, function() {
              gc(c);
            });
          });
          return;
        }
      } else if (3 === b && c.stateNode.hydrate) {
        a.blockedOn = 3 === c.tag ? c.stateNode.containerInfo : null;
        return;
      }
    }
  }
  a.blockedOn = null;
}
function xc(a) {
  if (null !== a.blockedOn)
    return false;
  for (var b = a.targetContainers; 0 < b.length; ) {
    var c = yc(a.domEventName, a.eventSystemFlags, b[0], a.nativeEvent);
    if (null !== c)
      return b = Cb(c), null !== b && fc(b), a.blockedOn = c, false;
    b.shift();
  }
  return true;
}
function zc(a, b, c) {
  xc(a) && c.delete(b);
}
function Ac() {
  for (ic = false; 0 < jc.length; ) {
    var a = jc[0];
    if (null !== a.blockedOn) {
      a = Cb(a.blockedOn);
      null !== a && ec(a);
      break;
    }
    for (var b = a.targetContainers; 0 < b.length; ) {
      var c = yc(a.domEventName, a.eventSystemFlags, b[0], a.nativeEvent);
      if (null !== c) {
        a.blockedOn = c;
        break;
      }
      b.shift();
    }
    null === a.blockedOn && jc.shift();
  }
  null !== kc && xc(kc) && (kc = null);
  null !== lc && xc(lc) && (lc = null);
  null !== mc && xc(mc) && (mc = null);
  nc.forEach(zc);
  oc.forEach(zc);
}
function Bc(a, b) {
  a.blockedOn === b && (a.blockedOn = null, ic || (ic = true, r.unstable_scheduleCallback(r.unstable_NormalPriority, Ac)));
}
function Cc(a) {
  function b(b2) {
    return Bc(b2, a);
  }
  if (0 < jc.length) {
    Bc(jc[0], a);
    for (var c = 1; c < jc.length; c++) {
      var d = jc[c];
      d.blockedOn === a && (d.blockedOn = null);
    }
  }
  null !== kc && Bc(kc, a);
  null !== lc && Bc(lc, a);
  null !== mc && Bc(mc, a);
  nc.forEach(b);
  oc.forEach(b);
  for (c = 0; c < pc.length; c++)
    d = pc[c], d.blockedOn === a && (d.blockedOn = null);
  for (; 0 < pc.length && (c = pc[0], null === c.blockedOn); )
    vc(c), null === c.blockedOn && pc.shift();
}
function Dc(a, b) {
  var c = {};
  c[a.toLowerCase()] = b.toLowerCase();
  c["Webkit" + a] = "webkit" + b;
  c["Moz" + a] = "moz" + b;
  return c;
}
var Ec = { animationend: Dc("Animation", "AnimationEnd"), animationiteration: Dc("Animation", "AnimationIteration"), animationstart: Dc("Animation", "AnimationStart"), transitionend: Dc("Transition", "TransitionEnd") }, Fc = {}, Gc = {};
fa && (Gc = document.createElement("div").style, "AnimationEvent" in window || (delete Ec.animationend.animation, delete Ec.animationiteration.animation, delete Ec.animationstart.animation), "TransitionEvent" in window || delete Ec.transitionend.transition);
function Hc(a) {
  if (Fc[a])
    return Fc[a];
  if (!Ec[a])
    return a;
  var b = Ec[a], c;
  for (c in b)
    if (b.hasOwnProperty(c) && c in Gc)
      return Fc[a] = b[c];
  return a;
}
var Ic = Hc("animationend"), Jc = Hc("animationiteration"), Kc = Hc("animationstart"), Lc = Hc("transitionend"), Mc = /* @__PURE__ */ new Map(), Nc = /* @__PURE__ */ new Map(), Oc = [
  "abort",
  "abort",
  Ic,
  "animationEnd",
  Jc,
  "animationIteration",
  Kc,
  "animationStart",
  "canplay",
  "canPlay",
  "canplaythrough",
  "canPlayThrough",
  "durationchange",
  "durationChange",
  "emptied",
  "emptied",
  "encrypted",
  "encrypted",
  "ended",
  "ended",
  "error",
  "error",
  "gotpointercapture",
  "gotPointerCapture",
  "load",
  "load",
  "loadeddata",
  "loadedData",
  "loadedmetadata",
  "loadedMetadata",
  "loadstart",
  "loadStart",
  "lostpointercapture",
  "lostPointerCapture",
  "playing",
  "playing",
  "progress",
  "progress",
  "seeking",
  "seeking",
  "stalled",
  "stalled",
  "suspend",
  "suspend",
  "timeupdate",
  "timeUpdate",
  Lc,
  "transitionEnd",
  "waiting",
  "waiting"
];
function Pc(a, b) {
  for (var c = 0; c < a.length; c += 2) {
    var d = a[c], e = a[c + 1];
    e = "on" + (e[0].toUpperCase() + e.slice(1));
    Nc.set(d, b);
    Mc.set(d, e);
    da(e, [d]);
  }
}
var Qc = r.unstable_now;
Qc();
var F = 8;
function Rc(a) {
  if (0 !== (1 & a))
    return F = 15, 1;
  if (0 !== (2 & a))
    return F = 14, 2;
  if (0 !== (4 & a))
    return F = 13, 4;
  var b = 24 & a;
  if (0 !== b)
    return F = 12, b;
  if (0 !== (a & 32))
    return F = 11, 32;
  b = 192 & a;
  if (0 !== b)
    return F = 10, b;
  if (0 !== (a & 256))
    return F = 9, 256;
  b = 3584 & a;
  if (0 !== b)
    return F = 8, b;
  if (0 !== (a & 4096))
    return F = 7, 4096;
  b = 4186112 & a;
  if (0 !== b)
    return F = 6, b;
  b = 62914560 & a;
  if (0 !== b)
    return F = 5, b;
  if (a & 67108864)
    return F = 4, 67108864;
  if (0 !== (a & 134217728))
    return F = 3, 134217728;
  b = 805306368 & a;
  if (0 !== b)
    return F = 2, b;
  if (0 !== (1073741824 & a))
    return F = 1, 1073741824;
  F = 8;
  return a;
}
function Sc(a) {
  switch (a) {
    case 99:
      return 15;
    case 98:
      return 10;
    case 97:
    case 96:
      return 8;
    case 95:
      return 2;
    default:
      return 0;
  }
}
function Tc(a) {
  switch (a) {
    case 15:
    case 14:
      return 99;
    case 13:
    case 12:
    case 11:
    case 10:
      return 98;
    case 9:
    case 8:
    case 7:
    case 6:
    case 4:
    case 5:
      return 97;
    case 3:
    case 2:
    case 1:
      return 95;
    case 0:
      return 90;
    default:
      throw Error(y(358, a));
  }
}
function Uc(a, b) {
  var c = a.pendingLanes;
  if (0 === c)
    return F = 0;
  var d = 0, e = 0, f2 = a.expiredLanes, g2 = a.suspendedLanes, h2 = a.pingedLanes;
  if (0 !== f2)
    d = f2, e = F = 15;
  else if (f2 = c & 134217727, 0 !== f2) {
    var k = f2 & ~g2;
    0 !== k ? (d = Rc(k), e = F) : (h2 &= f2, 0 !== h2 && (d = Rc(h2), e = F));
  } else
    f2 = c & ~g2, 0 !== f2 ? (d = Rc(f2), e = F) : 0 !== h2 && (d = Rc(h2), e = F);
  if (0 === d)
    return 0;
  d = 31 - Vc(d);
  d = c & ((0 > d ? 0 : 1 << d) << 1) - 1;
  if (0 !== b && b !== d && 0 === (b & g2)) {
    Rc(b);
    if (e <= F)
      return b;
    F = e;
  }
  b = a.entangledLanes;
  if (0 !== b)
    for (a = a.entanglements, b &= d; 0 < b; )
      c = 31 - Vc(b), e = 1 << c, d |= a[c], b &= ~e;
  return d;
}
function Wc(a) {
  a = a.pendingLanes & -1073741825;
  return 0 !== a ? a : a & 1073741824 ? 1073741824 : 0;
}
function Xc(a, b) {
  switch (a) {
    case 15:
      return 1;
    case 14:
      return 2;
    case 12:
      return a = Yc(24 & ~b), 0 === a ? Xc(10, b) : a;
    case 10:
      return a = Yc(192 & ~b), 0 === a ? Xc(8, b) : a;
    case 8:
      return a = Yc(3584 & ~b), 0 === a && (a = Yc(4186112 & ~b), 0 === a && (a = 512)), a;
    case 2:
      return b = Yc(805306368 & ~b), 0 === b && (b = 268435456), b;
  }
  throw Error(y(358, a));
}
function Yc(a) {
  return a & -a;
}
function Zc(a) {
  for (var b = [], c = 0; 31 > c; c++)
    b.push(a);
  return b;
}
function $c(a, b, c) {
  a.pendingLanes |= b;
  var d = b - 1;
  a.suspendedLanes &= d;
  a.pingedLanes &= d;
  a = a.eventTimes;
  b = 31 - Vc(b);
  a[b] = c;
}
var Vc = Math.clz32 ? Math.clz32 : ad, bd = Math.log, cd = Math.LN2;
function ad(a) {
  return 0 === a ? 32 : 31 - (bd(a) / cd | 0) | 0;
}
var dd = r.unstable_UserBlockingPriority, ed = r.unstable_runWithPriority, fd = true;
function gd(a, b, c, d) {
  Kb || Ib();
  var e = hd, f2 = Kb;
  Kb = true;
  try {
    Hb(e, a, b, c, d);
  } finally {
    (Kb = f2) || Mb();
  }
}
function id(a, b, c, d) {
  ed(dd, hd.bind(null, a, b, c, d));
}
function hd(a, b, c, d) {
  if (fd) {
    var e;
    if ((e = 0 === (b & 4)) && 0 < jc.length && -1 < qc.indexOf(a))
      a = rc(null, a, b, c, d), jc.push(a);
    else {
      var f2 = yc(a, b, c, d);
      if (null === f2)
        e && sc(a, d);
      else {
        if (e) {
          if (-1 < qc.indexOf(a)) {
            a = rc(f2, a, b, c, d);
            jc.push(a);
            return;
          }
          if (uc(f2, a, b, c, d))
            return;
          sc(a, d);
        }
        jd(a, b, d, null, c);
      }
    }
  }
}
function yc(a, b, c, d) {
  var e = xb(d);
  e = wc(e);
  if (null !== e) {
    var f2 = Zb(e);
    if (null === f2)
      e = null;
    else {
      var g2 = f2.tag;
      if (13 === g2) {
        e = $b(f2);
        if (null !== e)
          return e;
        e = null;
      } else if (3 === g2) {
        if (f2.stateNode.hydrate)
          return 3 === f2.tag ? f2.stateNode.containerInfo : null;
        e = null;
      } else
        f2 !== e && (e = null);
    }
  }
  jd(a, b, d, e, c);
  return null;
}
var kd = null, ld = null, md = null;
function nd() {
  if (md)
    return md;
  var a, b = ld, c = b.length, d, e = "value" in kd ? kd.value : kd.textContent, f2 = e.length;
  for (a = 0; a < c && b[a] === e[a]; a++)
    ;
  var g2 = c - a;
  for (d = 1; d <= g2 && b[c - d] === e[f2 - d]; d++)
    ;
  return md = e.slice(a, 1 < d ? 1 - d : void 0);
}
function od(a) {
  var b = a.keyCode;
  "charCode" in a ? (a = a.charCode, 0 === a && 13 === b && (a = 13)) : a = b;
  10 === a && (a = 13);
  return 32 <= a || 13 === a ? a : 0;
}
function pd() {
  return true;
}
function qd() {
  return false;
}
function rd(a) {
  function b(b2, d, e, f2, g2) {
    this._reactName = b2;
    this._targetInst = e;
    this.type = d;
    this.nativeEvent = f2;
    this.target = g2;
    this.currentTarget = null;
    for (var c in a)
      a.hasOwnProperty(c) && (b2 = a[c], this[c] = b2 ? b2(f2) : f2[c]);
    this.isDefaultPrevented = (null != f2.defaultPrevented ? f2.defaultPrevented : false === f2.returnValue) ? pd : qd;
    this.isPropagationStopped = qd;
    return this;
  }
  m$1(b.prototype, { preventDefault: function() {
    this.defaultPrevented = true;
    var a2 = this.nativeEvent;
    a2 && (a2.preventDefault ? a2.preventDefault() : "unknown" !== typeof a2.returnValue && (a2.returnValue = false), this.isDefaultPrevented = pd);
  }, stopPropagation: function() {
    var a2 = this.nativeEvent;
    a2 && (a2.stopPropagation ? a2.stopPropagation() : "unknown" !== typeof a2.cancelBubble && (a2.cancelBubble = true), this.isPropagationStopped = pd);
  }, persist: function() {
  }, isPersistent: pd });
  return b;
}
var sd = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(a) {
  return a.timeStamp || Date.now();
}, defaultPrevented: 0, isTrusted: 0 }, td = rd(sd), ud = m$1({}, sd, { view: 0, detail: 0 }), vd = rd(ud), wd, xd, yd, Ad = m$1({}, ud, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: zd, button: 0, buttons: 0, relatedTarget: function(a) {
  return void 0 === a.relatedTarget ? a.fromElement === a.srcElement ? a.toElement : a.fromElement : a.relatedTarget;
}, movementX: function(a) {
  if ("movementX" in a)
    return a.movementX;
  a !== yd && (yd && "mousemove" === a.type ? (wd = a.screenX - yd.screenX, xd = a.screenY - yd.screenY) : xd = wd = 0, yd = a);
  return wd;
}, movementY: function(a) {
  return "movementY" in a ? a.movementY : xd;
} }), Bd = rd(Ad), Cd = m$1({}, Ad, { dataTransfer: 0 }), Dd = rd(Cd), Ed = m$1({}, ud, { relatedTarget: 0 }), Fd = rd(Ed), Gd = m$1({}, sd, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }), Hd = rd(Gd), Id = m$1({}, sd, { clipboardData: function(a) {
  return "clipboardData" in a ? a.clipboardData : window.clipboardData;
} }), Jd = rd(Id), Kd = m$1({}, sd, { data: 0 }), Ld = rd(Kd), Md = {
  Esc: "Escape",
  Spacebar: " ",
  Left: "ArrowLeft",
  Up: "ArrowUp",
  Right: "ArrowRight",
  Down: "ArrowDown",
  Del: "Delete",
  Win: "OS",
  Menu: "ContextMenu",
  Apps: "ContextMenu",
  Scroll: "ScrollLock",
  MozPrintableKey: "Unidentified"
}, Nd = {
  8: "Backspace",
  9: "Tab",
  12: "Clear",
  13: "Enter",
  16: "Shift",
  17: "Control",
  18: "Alt",
  19: "Pause",
  20: "CapsLock",
  27: "Escape",
  32: " ",
  33: "PageUp",
  34: "PageDown",
  35: "End",
  36: "Home",
  37: "ArrowLeft",
  38: "ArrowUp",
  39: "ArrowRight",
  40: "ArrowDown",
  45: "Insert",
  46: "Delete",
  112: "F1",
  113: "F2",
  114: "F3",
  115: "F4",
  116: "F5",
  117: "F6",
  118: "F7",
  119: "F8",
  120: "F9",
  121: "F10",
  122: "F11",
  123: "F12",
  144: "NumLock",
  145: "ScrollLock",
  224: "Meta"
}, Od = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
function Pd(a) {
  var b = this.nativeEvent;
  return b.getModifierState ? b.getModifierState(a) : (a = Od[a]) ? !!b[a] : false;
}
function zd() {
  return Pd;
}
var Qd = m$1({}, ud, { key: function(a) {
  if (a.key) {
    var b = Md[a.key] || a.key;
    if ("Unidentified" !== b)
      return b;
  }
  return "keypress" === a.type ? (a = od(a), 13 === a ? "Enter" : String.fromCharCode(a)) : "keydown" === a.type || "keyup" === a.type ? Nd[a.keyCode] || "Unidentified" : "";
}, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: zd, charCode: function(a) {
  return "keypress" === a.type ? od(a) : 0;
}, keyCode: function(a) {
  return "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
}, which: function(a) {
  return "keypress" === a.type ? od(a) : "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
} }), Rd = rd(Qd), Sd = m$1({}, Ad, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 }), Td = rd(Sd), Ud = m$1({}, ud, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: zd }), Vd = rd(Ud), Wd = m$1({}, sd, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }), Xd = rd(Wd), Yd = m$1({}, Ad, {
  deltaX: function(a) {
    return "deltaX" in a ? a.deltaX : "wheelDeltaX" in a ? -a.wheelDeltaX : 0;
  },
  deltaY: function(a) {
    return "deltaY" in a ? a.deltaY : "wheelDeltaY" in a ? -a.wheelDeltaY : "wheelDelta" in a ? -a.wheelDelta : 0;
  },
  deltaZ: 0,
  deltaMode: 0
}), Zd = rd(Yd), $d = [9, 13, 27, 32], ae = fa && "CompositionEvent" in window, be = null;
fa && "documentMode" in document && (be = document.documentMode);
var ce = fa && "TextEvent" in window && !be, de = fa && (!ae || be && 8 < be && 11 >= be), ee = String.fromCharCode(32), fe = false;
function ge(a, b) {
  switch (a) {
    case "keyup":
      return -1 !== $d.indexOf(b.keyCode);
    case "keydown":
      return 229 !== b.keyCode;
    case "keypress":
    case "mousedown":
    case "focusout":
      return true;
    default:
      return false;
  }
}
function he(a) {
  a = a.detail;
  return "object" === typeof a && "data" in a ? a.data : null;
}
var ie = false;
function je(a, b) {
  switch (a) {
    case "compositionend":
      return he(b);
    case "keypress":
      if (32 !== b.which)
        return null;
      fe = true;
      return ee;
    case "textInput":
      return a = b.data, a === ee && fe ? null : a;
    default:
      return null;
  }
}
function ke(a, b) {
  if (ie)
    return "compositionend" === a || !ae && ge(a, b) ? (a = nd(), md = ld = kd = null, ie = false, a) : null;
  switch (a) {
    case "paste":
      return null;
    case "keypress":
      if (!(b.ctrlKey || b.altKey || b.metaKey) || b.ctrlKey && b.altKey) {
        if (b.char && 1 < b.char.length)
          return b.char;
        if (b.which)
          return String.fromCharCode(b.which);
      }
      return null;
    case "compositionend":
      return de && "ko" !== b.locale ? null : b.data;
    default:
      return null;
  }
}
var le = { color: true, date: true, datetime: true, "datetime-local": true, email: true, month: true, number: true, password: true, range: true, search: true, tel: true, text: true, time: true, url: true, week: true };
function me(a) {
  var b = a && a.nodeName && a.nodeName.toLowerCase();
  return "input" === b ? !!le[a.type] : "textarea" === b ? true : false;
}
function ne(a, b, c, d) {
  Eb(d);
  b = oe(b, "onChange");
  0 < b.length && (c = new td("onChange", "change", null, c, d), a.push({ event: c, listeners: b }));
}
var pe = null, qe = null;
function re(a) {
  se(a, 0);
}
function te(a) {
  var b = ue(a);
  if (Wa(b))
    return a;
}
function ve(a, b) {
  if ("change" === a)
    return b;
}
var we = false;
if (fa) {
  var xe;
  if (fa) {
    var ye = "oninput" in document;
    if (!ye) {
      var ze = document.createElement("div");
      ze.setAttribute("oninput", "return;");
      ye = "function" === typeof ze.oninput;
    }
    xe = ye;
  } else
    xe = false;
  we = xe && (!document.documentMode || 9 < document.documentMode);
}
function Ae() {
  pe && (pe.detachEvent("onpropertychange", Be), qe = pe = null);
}
function Be(a) {
  if ("value" === a.propertyName && te(qe)) {
    var b = [];
    ne(b, qe, a, xb(a));
    a = re;
    if (Kb)
      a(b);
    else {
      Kb = true;
      try {
        Gb(a, b);
      } finally {
        Kb = false, Mb();
      }
    }
  }
}
function Ce(a, b, c) {
  "focusin" === a ? (Ae(), pe = b, qe = c, pe.attachEvent("onpropertychange", Be)) : "focusout" === a && Ae();
}
function De(a) {
  if ("selectionchange" === a || "keyup" === a || "keydown" === a)
    return te(qe);
}
function Ee(a, b) {
  if ("click" === a)
    return te(b);
}
function Fe(a, b) {
  if ("input" === a || "change" === a)
    return te(b);
}
function Ge(a, b) {
  return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
}
var He = "function" === typeof Object.is ? Object.is : Ge, Ie = Object.prototype.hasOwnProperty;
function Je(a, b) {
  if (He(a, b))
    return true;
  if ("object" !== typeof a || null === a || "object" !== typeof b || null === b)
    return false;
  var c = Object.keys(a), d = Object.keys(b);
  if (c.length !== d.length)
    return false;
  for (d = 0; d < c.length; d++)
    if (!Ie.call(b, c[d]) || !He(a[c[d]], b[c[d]]))
      return false;
  return true;
}
function Ke(a) {
  for (; a && a.firstChild; )
    a = a.firstChild;
  return a;
}
function Le(a, b) {
  var c = Ke(a);
  a = 0;
  for (var d; c; ) {
    if (3 === c.nodeType) {
      d = a + c.textContent.length;
      if (a <= b && d >= b)
        return { node: c, offset: b - a };
      a = d;
    }
    a: {
      for (; c; ) {
        if (c.nextSibling) {
          c = c.nextSibling;
          break a;
        }
        c = c.parentNode;
      }
      c = void 0;
    }
    c = Ke(c);
  }
}
function Me(a, b) {
  return a && b ? a === b ? true : a && 3 === a.nodeType ? false : b && 3 === b.nodeType ? Me(a, b.parentNode) : "contains" in a ? a.contains(b) : a.compareDocumentPosition ? !!(a.compareDocumentPosition(b) & 16) : false : false;
}
function Ne() {
  for (var a = window, b = Xa(); b instanceof a.HTMLIFrameElement; ) {
    try {
      var c = "string" === typeof b.contentWindow.location.href;
    } catch (d) {
      c = false;
    }
    if (c)
      a = b.contentWindow;
    else
      break;
    b = Xa(a.document);
  }
  return b;
}
function Oe(a) {
  var b = a && a.nodeName && a.nodeName.toLowerCase();
  return b && ("input" === b && ("text" === a.type || "search" === a.type || "tel" === a.type || "url" === a.type || "password" === a.type) || "textarea" === b || "true" === a.contentEditable);
}
var Pe = fa && "documentMode" in document && 11 >= document.documentMode, Qe = null, Re = null, Se = null, Te = false;
function Ue(a, b, c) {
  var d = c.window === c ? c.document : 9 === c.nodeType ? c : c.ownerDocument;
  Te || null == Qe || Qe !== Xa(d) || (d = Qe, "selectionStart" in d && Oe(d) ? d = { start: d.selectionStart, end: d.selectionEnd } : (d = (d.ownerDocument && d.ownerDocument.defaultView || window).getSelection(), d = { anchorNode: d.anchorNode, anchorOffset: d.anchorOffset, focusNode: d.focusNode, focusOffset: d.focusOffset }), Se && Je(Se, d) || (Se = d, d = oe(Re, "onSelect"), 0 < d.length && (b = new td("onSelect", "select", null, b, c), a.push({ event: b, listeners: d }), b.target = Qe)));
}
Pc(
  "cancel cancel click click close close contextmenu contextMenu copy copy cut cut auxclick auxClick dblclick doubleClick dragend dragEnd dragstart dragStart drop drop focusin focus focusout blur input input invalid invalid keydown keyDown keypress keyPress keyup keyUp mousedown mouseDown mouseup mouseUp paste paste pause pause play play pointercancel pointerCancel pointerdown pointerDown pointerup pointerUp ratechange rateChange reset reset seeked seeked submit submit touchcancel touchCancel touchend touchEnd touchstart touchStart volumechange volumeChange".split(" "),
  0
);
Pc("drag drag dragenter dragEnter dragexit dragExit dragleave dragLeave dragover dragOver mousemove mouseMove mouseout mouseOut mouseover mouseOver pointermove pointerMove pointerout pointerOut pointerover pointerOver scroll scroll toggle toggle touchmove touchMove wheel wheel".split(" "), 1);
Pc(Oc, 2);
for (var Ve = "change selectionchange textInput compositionstart compositionend compositionupdate".split(" "), We = 0; We < Ve.length; We++)
  Nc.set(Ve[We], 0);
ea("onMouseEnter", ["mouseout", "mouseover"]);
ea("onMouseLeave", ["mouseout", "mouseover"]);
ea("onPointerEnter", ["pointerout", "pointerover"]);
ea("onPointerLeave", ["pointerout", "pointerover"]);
da("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
da("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
da("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]);
da("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
da("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
da("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
var Xe = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Ye = new Set("cancel close invalid load scroll toggle".split(" ").concat(Xe));
function Ze(a, b, c) {
  var d = a.type || "unknown-event";
  a.currentTarget = c;
  Yb(d, b, void 0, a);
  a.currentTarget = null;
}
function se(a, b) {
  b = 0 !== (b & 4);
  for (var c = 0; c < a.length; c++) {
    var d = a[c], e = d.event;
    d = d.listeners;
    a: {
      var f2 = void 0;
      if (b)
        for (var g2 = d.length - 1; 0 <= g2; g2--) {
          var h2 = d[g2], k = h2.instance, l2 = h2.currentTarget;
          h2 = h2.listener;
          if (k !== f2 && e.isPropagationStopped())
            break a;
          Ze(e, h2, l2);
          f2 = k;
        }
      else
        for (g2 = 0; g2 < d.length; g2++) {
          h2 = d[g2];
          k = h2.instance;
          l2 = h2.currentTarget;
          h2 = h2.listener;
          if (k !== f2 && e.isPropagationStopped())
            break a;
          Ze(e, h2, l2);
          f2 = k;
        }
    }
  }
  if (Ub)
    throw a = Vb, Ub = false, Vb = null, a;
}
function G(a, b) {
  var c = $e(b), d = a + "__bubble";
  c.has(d) || (af(b, a, 2, false), c.add(d));
}
var bf = "_reactListening" + Math.random().toString(36).slice(2);
function cf(a) {
  a[bf] || (a[bf] = true, ba.forEach(function(b) {
    Ye.has(b) || df(b, false, a, null);
    df(b, true, a, null);
  }));
}
function df(a, b, c, d) {
  var e = 4 < arguments.length && void 0 !== arguments[4] ? arguments[4] : 0, f2 = c;
  "selectionchange" === a && 9 !== c.nodeType && (f2 = c.ownerDocument);
  if (null !== d && !b && Ye.has(a)) {
    if ("scroll" !== a)
      return;
    e |= 2;
    f2 = d;
  }
  var g2 = $e(f2), h2 = a + "__" + (b ? "capture" : "bubble");
  g2.has(h2) || (b && (e |= 4), af(f2, a, e, b), g2.add(h2));
}
function af(a, b, c, d) {
  var e = Nc.get(b);
  switch (void 0 === e ? 2 : e) {
    case 0:
      e = gd;
      break;
    case 1:
      e = id;
      break;
    default:
      e = hd;
  }
  c = e.bind(null, b, c, a);
  e = void 0;
  !Pb || "touchstart" !== b && "touchmove" !== b && "wheel" !== b || (e = true);
  d ? void 0 !== e ? a.addEventListener(b, c, { capture: true, passive: e }) : a.addEventListener(b, c, true) : void 0 !== e ? a.addEventListener(b, c, { passive: e }) : a.addEventListener(b, c, false);
}
function jd(a, b, c, d, e) {
  var f2 = d;
  if (0 === (b & 1) && 0 === (b & 2) && null !== d)
    a:
      for (; ; ) {
        if (null === d)
          return;
        var g2 = d.tag;
        if (3 === g2 || 4 === g2) {
          var h2 = d.stateNode.containerInfo;
          if (h2 === e || 8 === h2.nodeType && h2.parentNode === e)
            break;
          if (4 === g2)
            for (g2 = d.return; null !== g2; ) {
              var k = g2.tag;
              if (3 === k || 4 === k) {
                if (k = g2.stateNode.containerInfo, k === e || 8 === k.nodeType && k.parentNode === e)
                  return;
              }
              g2 = g2.return;
            }
          for (; null !== h2; ) {
            g2 = wc(h2);
            if (null === g2)
              return;
            k = g2.tag;
            if (5 === k || 6 === k) {
              d = f2 = g2;
              continue a;
            }
            h2 = h2.parentNode;
          }
        }
        d = d.return;
      }
  Nb(function() {
    var d2 = f2, e2 = xb(c), g3 = [];
    a: {
      var h3 = Mc.get(a);
      if (void 0 !== h3) {
        var k2 = td, x2 = a;
        switch (a) {
          case "keypress":
            if (0 === od(c))
              break a;
          case "keydown":
          case "keyup":
            k2 = Rd;
            break;
          case "focusin":
            x2 = "focus";
            k2 = Fd;
            break;
          case "focusout":
            x2 = "blur";
            k2 = Fd;
            break;
          case "beforeblur":
          case "afterblur":
            k2 = Fd;
            break;
          case "click":
            if (2 === c.button)
              break a;
          case "auxclick":
          case "dblclick":
          case "mousedown":
          case "mousemove":
          case "mouseup":
          case "mouseout":
          case "mouseover":
          case "contextmenu":
            k2 = Bd;
            break;
          case "drag":
          case "dragend":
          case "dragenter":
          case "dragexit":
          case "dragleave":
          case "dragover":
          case "dragstart":
          case "drop":
            k2 = Dd;
            break;
          case "touchcancel":
          case "touchend":
          case "touchmove":
          case "touchstart":
            k2 = Vd;
            break;
          case Ic:
          case Jc:
          case Kc:
            k2 = Hd;
            break;
          case Lc:
            k2 = Xd;
            break;
          case "scroll":
            k2 = vd;
            break;
          case "wheel":
            k2 = Zd;
            break;
          case "copy":
          case "cut":
          case "paste":
            k2 = Jd;
            break;
          case "gotpointercapture":
          case "lostpointercapture":
          case "pointercancel":
          case "pointerdown":
          case "pointermove":
          case "pointerout":
          case "pointerover":
          case "pointerup":
            k2 = Td;
        }
        var w2 = 0 !== (b & 4), z2 = !w2 && "scroll" === a, u2 = w2 ? null !== h3 ? h3 + "Capture" : null : h3;
        w2 = [];
        for (var t2 = d2, q2; null !== t2; ) {
          q2 = t2;
          var v2 = q2.stateNode;
          5 === q2.tag && null !== v2 && (q2 = v2, null !== u2 && (v2 = Ob(t2, u2), null != v2 && w2.push(ef(t2, v2, q2))));
          if (z2)
            break;
          t2 = t2.return;
        }
        0 < w2.length && (h3 = new k2(h3, x2, null, c, e2), g3.push({ event: h3, listeners: w2 }));
      }
    }
    if (0 === (b & 7)) {
      a: {
        h3 = "mouseover" === a || "pointerover" === a;
        k2 = "mouseout" === a || "pointerout" === a;
        if (h3 && 0 === (b & 16) && (x2 = c.relatedTarget || c.fromElement) && (wc(x2) || x2[ff]))
          break a;
        if (k2 || h3) {
          h3 = e2.window === e2 ? e2 : (h3 = e2.ownerDocument) ? h3.defaultView || h3.parentWindow : window;
          if (k2) {
            if (x2 = c.relatedTarget || c.toElement, k2 = d2, x2 = x2 ? wc(x2) : null, null !== x2 && (z2 = Zb(x2), x2 !== z2 || 5 !== x2.tag && 6 !== x2.tag))
              x2 = null;
          } else
            k2 = null, x2 = d2;
          if (k2 !== x2) {
            w2 = Bd;
            v2 = "onMouseLeave";
            u2 = "onMouseEnter";
            t2 = "mouse";
            if ("pointerout" === a || "pointerover" === a)
              w2 = Td, v2 = "onPointerLeave", u2 = "onPointerEnter", t2 = "pointer";
            z2 = null == k2 ? h3 : ue(k2);
            q2 = null == x2 ? h3 : ue(x2);
            h3 = new w2(v2, t2 + "leave", k2, c, e2);
            h3.target = z2;
            h3.relatedTarget = q2;
            v2 = null;
            wc(e2) === d2 && (w2 = new w2(u2, t2 + "enter", x2, c, e2), w2.target = q2, w2.relatedTarget = z2, v2 = w2);
            z2 = v2;
            if (k2 && x2)
              b: {
                w2 = k2;
                u2 = x2;
                t2 = 0;
                for (q2 = w2; q2; q2 = gf(q2))
                  t2++;
                q2 = 0;
                for (v2 = u2; v2; v2 = gf(v2))
                  q2++;
                for (; 0 < t2 - q2; )
                  w2 = gf(w2), t2--;
                for (; 0 < q2 - t2; )
                  u2 = gf(u2), q2--;
                for (; t2--; ) {
                  if (w2 === u2 || null !== u2 && w2 === u2.alternate)
                    break b;
                  w2 = gf(w2);
                  u2 = gf(u2);
                }
                w2 = null;
              }
            else
              w2 = null;
            null !== k2 && hf(g3, h3, k2, w2, false);
            null !== x2 && null !== z2 && hf(g3, z2, x2, w2, true);
          }
        }
      }
      a: {
        h3 = d2 ? ue(d2) : window;
        k2 = h3.nodeName && h3.nodeName.toLowerCase();
        if ("select" === k2 || "input" === k2 && "file" === h3.type)
          var J2 = ve;
        else if (me(h3))
          if (we)
            J2 = Fe;
          else {
            J2 = De;
            var K2 = Ce;
          }
        else
          (k2 = h3.nodeName) && "input" === k2.toLowerCase() && ("checkbox" === h3.type || "radio" === h3.type) && (J2 = Ee);
        if (J2 && (J2 = J2(a, d2))) {
          ne(g3, J2, c, e2);
          break a;
        }
        K2 && K2(a, h3, d2);
        "focusout" === a && (K2 = h3._wrapperState) && K2.controlled && "number" === h3.type && bb(h3, "number", h3.value);
      }
      K2 = d2 ? ue(d2) : window;
      switch (a) {
        case "focusin":
          if (me(K2) || "true" === K2.contentEditable)
            Qe = K2, Re = d2, Se = null;
          break;
        case "focusout":
          Se = Re = Qe = null;
          break;
        case "mousedown":
          Te = true;
          break;
        case "contextmenu":
        case "mouseup":
        case "dragend":
          Te = false;
          Ue(g3, c, e2);
          break;
        case "selectionchange":
          if (Pe)
            break;
        case "keydown":
        case "keyup":
          Ue(g3, c, e2);
      }
      var Q2;
      if (ae)
        b: {
          switch (a) {
            case "compositionstart":
              var L2 = "onCompositionStart";
              break b;
            case "compositionend":
              L2 = "onCompositionEnd";
              break b;
            case "compositionupdate":
              L2 = "onCompositionUpdate";
              break b;
          }
          L2 = void 0;
        }
      else
        ie ? ge(a, c) && (L2 = "onCompositionEnd") : "keydown" === a && 229 === c.keyCode && (L2 = "onCompositionStart");
      L2 && (de && "ko" !== c.locale && (ie || "onCompositionStart" !== L2 ? "onCompositionEnd" === L2 && ie && (Q2 = nd()) : (kd = e2, ld = "value" in kd ? kd.value : kd.textContent, ie = true)), K2 = oe(d2, L2), 0 < K2.length && (L2 = new Ld(L2, a, null, c, e2), g3.push({ event: L2, listeners: K2 }), Q2 ? L2.data = Q2 : (Q2 = he(c), null !== Q2 && (L2.data = Q2))));
      if (Q2 = ce ? je(a, c) : ke(a, c))
        d2 = oe(d2, "onBeforeInput"), 0 < d2.length && (e2 = new Ld(
          "onBeforeInput",
          "beforeinput",
          null,
          c,
          e2
        ), g3.push({ event: e2, listeners: d2 }), e2.data = Q2);
    }
    se(g3, b);
  });
}
function ef(a, b, c) {
  return { instance: a, listener: b, currentTarget: c };
}
function oe(a, b) {
  for (var c = b + "Capture", d = []; null !== a; ) {
    var e = a, f2 = e.stateNode;
    5 === e.tag && null !== f2 && (e = f2, f2 = Ob(a, c), null != f2 && d.unshift(ef(a, f2, e)), f2 = Ob(a, b), null != f2 && d.push(ef(a, f2, e)));
    a = a.return;
  }
  return d;
}
function gf(a) {
  if (null === a)
    return null;
  do
    a = a.return;
  while (a && 5 !== a.tag);
  return a ? a : null;
}
function hf(a, b, c, d, e) {
  for (var f2 = b._reactName, g2 = []; null !== c && c !== d; ) {
    var h2 = c, k = h2.alternate, l2 = h2.stateNode;
    if (null !== k && k === d)
      break;
    5 === h2.tag && null !== l2 && (h2 = l2, e ? (k = Ob(c, f2), null != k && g2.unshift(ef(c, k, h2))) : e || (k = Ob(c, f2), null != k && g2.push(ef(c, k, h2))));
    c = c.return;
  }
  0 !== g2.length && a.push({ event: b, listeners: g2 });
}
function jf() {
}
var kf = null, lf = null;
function mf(a, b) {
  switch (a) {
    case "button":
    case "input":
    case "select":
    case "textarea":
      return !!b.autoFocus;
  }
  return false;
}
function nf(a, b) {
  return "textarea" === a || "option" === a || "noscript" === a || "string" === typeof b.children || "number" === typeof b.children || "object" === typeof b.dangerouslySetInnerHTML && null !== b.dangerouslySetInnerHTML && null != b.dangerouslySetInnerHTML.__html;
}
var of = "function" === typeof setTimeout ? setTimeout : void 0, pf = "function" === typeof clearTimeout ? clearTimeout : void 0;
function qf(a) {
  1 === a.nodeType ? a.textContent = "" : 9 === a.nodeType && (a = a.body, null != a && (a.textContent = ""));
}
function rf(a) {
  for (; null != a; a = a.nextSibling) {
    var b = a.nodeType;
    if (1 === b || 3 === b)
      break;
  }
  return a;
}
function sf(a) {
  a = a.previousSibling;
  for (var b = 0; a; ) {
    if (8 === a.nodeType) {
      var c = a.data;
      if ("$" === c || "$!" === c || "$?" === c) {
        if (0 === b)
          return a;
        b--;
      } else
        "/$" === c && b++;
    }
    a = a.previousSibling;
  }
  return null;
}
var tf = 0;
function uf(a) {
  return { $$typeof: Ga, toString: a, valueOf: a };
}
var vf = Math.random().toString(36).slice(2), wf = "__reactFiber$" + vf, xf = "__reactProps$" + vf, ff = "__reactContainer$" + vf, yf = "__reactEvents$" + vf;
function wc(a) {
  var b = a[wf];
  if (b)
    return b;
  for (var c = a.parentNode; c; ) {
    if (b = c[ff] || c[wf]) {
      c = b.alternate;
      if (null !== b.child || null !== c && null !== c.child)
        for (a = sf(a); null !== a; ) {
          if (c = a[wf])
            return c;
          a = sf(a);
        }
      return b;
    }
    a = c;
    c = a.parentNode;
  }
  return null;
}
function Cb(a) {
  a = a[wf] || a[ff];
  return !a || 5 !== a.tag && 6 !== a.tag && 13 !== a.tag && 3 !== a.tag ? null : a;
}
function ue(a) {
  if (5 === a.tag || 6 === a.tag)
    return a.stateNode;
  throw Error(y(33));
}
function Db(a) {
  return a[xf] || null;
}
function $e(a) {
  var b = a[yf];
  void 0 === b && (b = a[yf] = /* @__PURE__ */ new Set());
  return b;
}
var zf = [], Af = -1;
function Bf(a) {
  return { current: a };
}
function H(a) {
  0 > Af || (a.current = zf[Af], zf[Af] = null, Af--);
}
function I(a, b) {
  Af++;
  zf[Af] = a.current;
  a.current = b;
}
var Cf = {}, M = Bf(Cf), N = Bf(false), Df = Cf;
function Ef(a, b) {
  var c = a.type.contextTypes;
  if (!c)
    return Cf;
  var d = a.stateNode;
  if (d && d.__reactInternalMemoizedUnmaskedChildContext === b)
    return d.__reactInternalMemoizedMaskedChildContext;
  var e = {}, f2;
  for (f2 in c)
    e[f2] = b[f2];
  d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = b, a.__reactInternalMemoizedMaskedChildContext = e);
  return e;
}
function Ff(a) {
  a = a.childContextTypes;
  return null !== a && void 0 !== a;
}
function Gf() {
  H(N);
  H(M);
}
function Hf(a, b, c) {
  if (M.current !== Cf)
    throw Error(y(168));
  I(M, b);
  I(N, c);
}
function If(a, b, c) {
  var d = a.stateNode;
  a = b.childContextTypes;
  if ("function" !== typeof d.getChildContext)
    return c;
  d = d.getChildContext();
  for (var e in d)
    if (!(e in a))
      throw Error(y(108, Ra(b) || "Unknown", e));
  return m$1({}, c, d);
}
function Jf(a) {
  a = (a = a.stateNode) && a.__reactInternalMemoizedMergedChildContext || Cf;
  Df = M.current;
  I(M, a);
  I(N, N.current);
  return true;
}
function Kf(a, b, c) {
  var d = a.stateNode;
  if (!d)
    throw Error(y(169));
  c ? (a = If(a, b, Df), d.__reactInternalMemoizedMergedChildContext = a, H(N), H(M), I(M, a)) : H(N);
  I(N, c);
}
var Lf = null, Mf = null, Nf = r.unstable_runWithPriority, Of = r.unstable_scheduleCallback, Pf = r.unstable_cancelCallback, Qf = r.unstable_shouldYield, Rf = r.unstable_requestPaint, Sf = r.unstable_now, Tf = r.unstable_getCurrentPriorityLevel, Uf = r.unstable_ImmediatePriority, Vf = r.unstable_UserBlockingPriority, Wf = r.unstable_NormalPriority, Xf = r.unstable_LowPriority, Yf = r.unstable_IdlePriority, Zf = {}, $f = void 0 !== Rf ? Rf : function() {
}, ag = null, bg = null, cg = false, dg = Sf(), O = 1e4 > dg ? Sf : function() {
  return Sf() - dg;
};
function eg() {
  switch (Tf()) {
    case Uf:
      return 99;
    case Vf:
      return 98;
    case Wf:
      return 97;
    case Xf:
      return 96;
    case Yf:
      return 95;
    default:
      throw Error(y(332));
  }
}
function fg(a) {
  switch (a) {
    case 99:
      return Uf;
    case 98:
      return Vf;
    case 97:
      return Wf;
    case 96:
      return Xf;
    case 95:
      return Yf;
    default:
      throw Error(y(332));
  }
}
function gg(a, b) {
  a = fg(a);
  return Nf(a, b);
}
function hg(a, b, c) {
  a = fg(a);
  return Of(a, b, c);
}
function ig() {
  if (null !== bg) {
    var a = bg;
    bg = null;
    Pf(a);
  }
  jg();
}
function jg() {
  if (!cg && null !== ag) {
    cg = true;
    var a = 0;
    try {
      var b = ag;
      gg(99, function() {
        for (; a < b.length; a++) {
          var c = b[a];
          do
            c = c(true);
          while (null !== c);
        }
      });
      ag = null;
    } catch (c) {
      throw null !== ag && (ag = ag.slice(a + 1)), Of(Uf, ig), c;
    } finally {
      cg = false;
    }
  }
}
var kg = ra.ReactCurrentBatchConfig;
function lg(a, b) {
  if (a && a.defaultProps) {
    b = m$1({}, b);
    a = a.defaultProps;
    for (var c in a)
      void 0 === b[c] && (b[c] = a[c]);
    return b;
  }
  return b;
}
var mg = Bf(null), ng = null, og = null, pg = null;
function qg() {
  pg = og = ng = null;
}
function rg(a) {
  var b = mg.current;
  H(mg);
  a.type._context._currentValue = b;
}
function sg(a, b) {
  for (; null !== a; ) {
    var c = a.alternate;
    if ((a.childLanes & b) === b)
      if (null === c || (c.childLanes & b) === b)
        break;
      else
        c.childLanes |= b;
    else
      a.childLanes |= b, null !== c && (c.childLanes |= b);
    a = a.return;
  }
}
function tg(a, b) {
  ng = a;
  pg = og = null;
  a = a.dependencies;
  null !== a && null !== a.firstContext && (0 !== (a.lanes & b) && (ug = true), a.firstContext = null);
}
function vg(a, b) {
  if (pg !== a && false !== b && 0 !== b) {
    if ("number" !== typeof b || 1073741823 === b)
      pg = a, b = 1073741823;
    b = { context: a, observedBits: b, next: null };
    if (null === og) {
      if (null === ng)
        throw Error(y(308));
      og = b;
      ng.dependencies = { lanes: 0, firstContext: b, responders: null };
    } else
      og = og.next = b;
  }
  return a._currentValue;
}
var wg = false;
function xg(a) {
  a.updateQueue = { baseState: a.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null }, effects: null };
}
function yg(a, b) {
  a = a.updateQueue;
  b.updateQueue === a && (b.updateQueue = { baseState: a.baseState, firstBaseUpdate: a.firstBaseUpdate, lastBaseUpdate: a.lastBaseUpdate, shared: a.shared, effects: a.effects });
}
function zg(a, b) {
  return { eventTime: a, lane: b, tag: 0, payload: null, callback: null, next: null };
}
function Ag(a, b) {
  a = a.updateQueue;
  if (null !== a) {
    a = a.shared;
    var c = a.pending;
    null === c ? b.next = b : (b.next = c.next, c.next = b);
    a.pending = b;
  }
}
function Bg(a, b) {
  var c = a.updateQueue, d = a.alternate;
  if (null !== d && (d = d.updateQueue, c === d)) {
    var e = null, f2 = null;
    c = c.firstBaseUpdate;
    if (null !== c) {
      do {
        var g2 = { eventTime: c.eventTime, lane: c.lane, tag: c.tag, payload: c.payload, callback: c.callback, next: null };
        null === f2 ? e = f2 = g2 : f2 = f2.next = g2;
        c = c.next;
      } while (null !== c);
      null === f2 ? e = f2 = b : f2 = f2.next = b;
    } else
      e = f2 = b;
    c = { baseState: d.baseState, firstBaseUpdate: e, lastBaseUpdate: f2, shared: d.shared, effects: d.effects };
    a.updateQueue = c;
    return;
  }
  a = c.lastBaseUpdate;
  null === a ? c.firstBaseUpdate = b : a.next = b;
  c.lastBaseUpdate = b;
}
function Cg(a, b, c, d) {
  var e = a.updateQueue;
  wg = false;
  var f2 = e.firstBaseUpdate, g2 = e.lastBaseUpdate, h2 = e.shared.pending;
  if (null !== h2) {
    e.shared.pending = null;
    var k = h2, l2 = k.next;
    k.next = null;
    null === g2 ? f2 = l2 : g2.next = l2;
    g2 = k;
    var n2 = a.alternate;
    if (null !== n2) {
      n2 = n2.updateQueue;
      var A2 = n2.lastBaseUpdate;
      A2 !== g2 && (null === A2 ? n2.firstBaseUpdate = l2 : A2.next = l2, n2.lastBaseUpdate = k);
    }
  }
  if (null !== f2) {
    A2 = e.baseState;
    g2 = 0;
    n2 = l2 = k = null;
    do {
      h2 = f2.lane;
      var p2 = f2.eventTime;
      if ((d & h2) === h2) {
        null !== n2 && (n2 = n2.next = {
          eventTime: p2,
          lane: 0,
          tag: f2.tag,
          payload: f2.payload,
          callback: f2.callback,
          next: null
        });
        a: {
          var C2 = a, x2 = f2;
          h2 = b;
          p2 = c;
          switch (x2.tag) {
            case 1:
              C2 = x2.payload;
              if ("function" === typeof C2) {
                A2 = C2.call(p2, A2, h2);
                break a;
              }
              A2 = C2;
              break a;
            case 3:
              C2.flags = C2.flags & -4097 | 64;
            case 0:
              C2 = x2.payload;
              h2 = "function" === typeof C2 ? C2.call(p2, A2, h2) : C2;
              if (null === h2 || void 0 === h2)
                break a;
              A2 = m$1({}, A2, h2);
              break a;
            case 2:
              wg = true;
          }
        }
        null !== f2.callback && (a.flags |= 32, h2 = e.effects, null === h2 ? e.effects = [f2] : h2.push(f2));
      } else
        p2 = { eventTime: p2, lane: h2, tag: f2.tag, payload: f2.payload, callback: f2.callback, next: null }, null === n2 ? (l2 = n2 = p2, k = A2) : n2 = n2.next = p2, g2 |= h2;
      f2 = f2.next;
      if (null === f2)
        if (h2 = e.shared.pending, null === h2)
          break;
        else
          f2 = h2.next, h2.next = null, e.lastBaseUpdate = h2, e.shared.pending = null;
    } while (1);
    null === n2 && (k = A2);
    e.baseState = k;
    e.firstBaseUpdate = l2;
    e.lastBaseUpdate = n2;
    Dg |= g2;
    a.lanes = g2;
    a.memoizedState = A2;
  }
}
function Eg(a, b, c) {
  a = b.effects;
  b.effects = null;
  if (null !== a)
    for (b = 0; b < a.length; b++) {
      var d = a[b], e = d.callback;
      if (null !== e) {
        d.callback = null;
        d = c;
        if ("function" !== typeof e)
          throw Error(y(191, e));
        e.call(d);
      }
    }
}
var Fg = new aa.Component().refs;
function Gg(a, b, c, d) {
  b = a.memoizedState;
  c = c(d, b);
  c = null === c || void 0 === c ? b : m$1({}, b, c);
  a.memoizedState = c;
  0 === a.lanes && (a.updateQueue.baseState = c);
}
var Kg = { isMounted: function(a) {
  return (a = a._reactInternals) ? Zb(a) === a : false;
}, enqueueSetState: function(a, b, c) {
  a = a._reactInternals;
  var d = Hg(), e = Ig(a), f2 = zg(d, e);
  f2.payload = b;
  void 0 !== c && null !== c && (f2.callback = c);
  Ag(a, f2);
  Jg(a, e, d);
}, enqueueReplaceState: function(a, b, c) {
  a = a._reactInternals;
  var d = Hg(), e = Ig(a), f2 = zg(d, e);
  f2.tag = 1;
  f2.payload = b;
  void 0 !== c && null !== c && (f2.callback = c);
  Ag(a, f2);
  Jg(a, e, d);
}, enqueueForceUpdate: function(a, b) {
  a = a._reactInternals;
  var c = Hg(), d = Ig(a), e = zg(c, d);
  e.tag = 2;
  void 0 !== b && null !== b && (e.callback = b);
  Ag(a, e);
  Jg(a, d, c);
} };
function Lg(a, b, c, d, e, f2, g2) {
  a = a.stateNode;
  return "function" === typeof a.shouldComponentUpdate ? a.shouldComponentUpdate(d, f2, g2) : b.prototype && b.prototype.isPureReactComponent ? !Je(c, d) || !Je(e, f2) : true;
}
function Mg(a, b, c) {
  var d = false, e = Cf;
  var f2 = b.contextType;
  "object" === typeof f2 && null !== f2 ? f2 = vg(f2) : (e = Ff(b) ? Df : M.current, d = b.contextTypes, f2 = (d = null !== d && void 0 !== d) ? Ef(a, e) : Cf);
  b = new b(c, f2);
  a.memoizedState = null !== b.state && void 0 !== b.state ? b.state : null;
  b.updater = Kg;
  a.stateNode = b;
  b._reactInternals = a;
  d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = e, a.__reactInternalMemoizedMaskedChildContext = f2);
  return b;
}
function Ng(a, b, c, d) {
  a = b.state;
  "function" === typeof b.componentWillReceiveProps && b.componentWillReceiveProps(c, d);
  "function" === typeof b.UNSAFE_componentWillReceiveProps && b.UNSAFE_componentWillReceiveProps(c, d);
  b.state !== a && Kg.enqueueReplaceState(b, b.state, null);
}
function Og(a, b, c, d) {
  var e = a.stateNode;
  e.props = c;
  e.state = a.memoizedState;
  e.refs = Fg;
  xg(a);
  var f2 = b.contextType;
  "object" === typeof f2 && null !== f2 ? e.context = vg(f2) : (f2 = Ff(b) ? Df : M.current, e.context = Ef(a, f2));
  Cg(a, c, e, d);
  e.state = a.memoizedState;
  f2 = b.getDerivedStateFromProps;
  "function" === typeof f2 && (Gg(a, b, f2, c), e.state = a.memoizedState);
  "function" === typeof b.getDerivedStateFromProps || "function" === typeof e.getSnapshotBeforeUpdate || "function" !== typeof e.UNSAFE_componentWillMount && "function" !== typeof e.componentWillMount || (b = e.state, "function" === typeof e.componentWillMount && e.componentWillMount(), "function" === typeof e.UNSAFE_componentWillMount && e.UNSAFE_componentWillMount(), b !== e.state && Kg.enqueueReplaceState(e, e.state, null), Cg(a, c, e, d), e.state = a.memoizedState);
  "function" === typeof e.componentDidMount && (a.flags |= 4);
}
var Pg = Array.isArray;
function Qg(a, b, c) {
  a = c.ref;
  if (null !== a && "function" !== typeof a && "object" !== typeof a) {
    if (c._owner) {
      c = c._owner;
      if (c) {
        if (1 !== c.tag)
          throw Error(y(309));
        var d = c.stateNode;
      }
      if (!d)
        throw Error(y(147, a));
      var e = "" + a;
      if (null !== b && null !== b.ref && "function" === typeof b.ref && b.ref._stringRef === e)
        return b.ref;
      b = function(a2) {
        var b2 = d.refs;
        b2 === Fg && (b2 = d.refs = {});
        null === a2 ? delete b2[e] : b2[e] = a2;
      };
      b._stringRef = e;
      return b;
    }
    if ("string" !== typeof a)
      throw Error(y(284));
    if (!c._owner)
      throw Error(y(290, a));
  }
  return a;
}
function Rg(a, b) {
  if ("textarea" !== a.type)
    throw Error(y(31, "[object Object]" === Object.prototype.toString.call(b) ? "object with keys {" + Object.keys(b).join(", ") + "}" : b));
}
function Sg(a) {
  function b(b2, c2) {
    if (a) {
      var d2 = b2.lastEffect;
      null !== d2 ? (d2.nextEffect = c2, b2.lastEffect = c2) : b2.firstEffect = b2.lastEffect = c2;
      c2.nextEffect = null;
      c2.flags = 8;
    }
  }
  function c(c2, d2) {
    if (!a)
      return null;
    for (; null !== d2; )
      b(c2, d2), d2 = d2.sibling;
    return null;
  }
  function d(a2, b2) {
    for (a2 = /* @__PURE__ */ new Map(); null !== b2; )
      null !== b2.key ? a2.set(b2.key, b2) : a2.set(b2.index, b2), b2 = b2.sibling;
    return a2;
  }
  function e(a2, b2) {
    a2 = Tg(a2, b2);
    a2.index = 0;
    a2.sibling = null;
    return a2;
  }
  function f2(b2, c2, d2) {
    b2.index = d2;
    if (!a)
      return c2;
    d2 = b2.alternate;
    if (null !== d2)
      return d2 = d2.index, d2 < c2 ? (b2.flags = 2, c2) : d2;
    b2.flags = 2;
    return c2;
  }
  function g2(b2) {
    a && null === b2.alternate && (b2.flags = 2);
    return b2;
  }
  function h2(a2, b2, c2, d2) {
    if (null === b2 || 6 !== b2.tag)
      return b2 = Ug(c2, a2.mode, d2), b2.return = a2, b2;
    b2 = e(b2, c2);
    b2.return = a2;
    return b2;
  }
  function k(a2, b2, c2, d2) {
    if (null !== b2 && b2.elementType === c2.type)
      return d2 = e(b2, c2.props), d2.ref = Qg(a2, b2, c2), d2.return = a2, d2;
    d2 = Vg(c2.type, c2.key, c2.props, null, a2.mode, d2);
    d2.ref = Qg(a2, b2, c2);
    d2.return = a2;
    return d2;
  }
  function l2(a2, b2, c2, d2) {
    if (null === b2 || 4 !== b2.tag || b2.stateNode.containerInfo !== c2.containerInfo || b2.stateNode.implementation !== c2.implementation)
      return b2 = Wg(c2, a2.mode, d2), b2.return = a2, b2;
    b2 = e(b2, c2.children || []);
    b2.return = a2;
    return b2;
  }
  function n2(a2, b2, c2, d2, f3) {
    if (null === b2 || 7 !== b2.tag)
      return b2 = Xg(c2, a2.mode, d2, f3), b2.return = a2, b2;
    b2 = e(b2, c2);
    b2.return = a2;
    return b2;
  }
  function A2(a2, b2, c2) {
    if ("string" === typeof b2 || "number" === typeof b2)
      return b2 = Ug("" + b2, a2.mode, c2), b2.return = a2, b2;
    if ("object" === typeof b2 && null !== b2) {
      switch (b2.$$typeof) {
        case sa:
          return c2 = Vg(b2.type, b2.key, b2.props, null, a2.mode, c2), c2.ref = Qg(a2, null, b2), c2.return = a2, c2;
        case ta:
          return b2 = Wg(b2, a2.mode, c2), b2.return = a2, b2;
      }
      if (Pg(b2) || La(b2))
        return b2 = Xg(
          b2,
          a2.mode,
          c2,
          null
        ), b2.return = a2, b2;
      Rg(a2, b2);
    }
    return null;
  }
  function p2(a2, b2, c2, d2) {
    var e2 = null !== b2 ? b2.key : null;
    if ("string" === typeof c2 || "number" === typeof c2)
      return null !== e2 ? null : h2(a2, b2, "" + c2, d2);
    if ("object" === typeof c2 && null !== c2) {
      switch (c2.$$typeof) {
        case sa:
          return c2.key === e2 ? c2.type === ua ? n2(a2, b2, c2.props.children, d2, e2) : k(a2, b2, c2, d2) : null;
        case ta:
          return c2.key === e2 ? l2(a2, b2, c2, d2) : null;
      }
      if (Pg(c2) || La(c2))
        return null !== e2 ? null : n2(a2, b2, c2, d2, null);
      Rg(a2, c2);
    }
    return null;
  }
  function C2(a2, b2, c2, d2, e2) {
    if ("string" === typeof d2 || "number" === typeof d2)
      return a2 = a2.get(c2) || null, h2(b2, a2, "" + d2, e2);
    if ("object" === typeof d2 && null !== d2) {
      switch (d2.$$typeof) {
        case sa:
          return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, d2.type === ua ? n2(b2, a2, d2.props.children, e2, d2.key) : k(b2, a2, d2, e2);
        case ta:
          return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, l2(b2, a2, d2, e2);
      }
      if (Pg(d2) || La(d2))
        return a2 = a2.get(c2) || null, n2(b2, a2, d2, e2, null);
      Rg(b2, d2);
    }
    return null;
  }
  function x2(e2, g3, h3, k2) {
    for (var l3 = null, t2 = null, u2 = g3, z2 = g3 = 0, q2 = null; null !== u2 && z2 < h3.length; z2++) {
      u2.index > z2 ? (q2 = u2, u2 = null) : q2 = u2.sibling;
      var n3 = p2(e2, u2, h3[z2], k2);
      if (null === n3) {
        null === u2 && (u2 = q2);
        break;
      }
      a && u2 && null === n3.alternate && b(e2, u2);
      g3 = f2(n3, g3, z2);
      null === t2 ? l3 = n3 : t2.sibling = n3;
      t2 = n3;
      u2 = q2;
    }
    if (z2 === h3.length)
      return c(e2, u2), l3;
    if (null === u2) {
      for (; z2 < h3.length; z2++)
        u2 = A2(e2, h3[z2], k2), null !== u2 && (g3 = f2(u2, g3, z2), null === t2 ? l3 = u2 : t2.sibling = u2, t2 = u2);
      return l3;
    }
    for (u2 = d(e2, u2); z2 < h3.length; z2++)
      q2 = C2(u2, e2, z2, h3[z2], k2), null !== q2 && (a && null !== q2.alternate && u2.delete(null === q2.key ? z2 : q2.key), g3 = f2(q2, g3, z2), null === t2 ? l3 = q2 : t2.sibling = q2, t2 = q2);
    a && u2.forEach(function(a2) {
      return b(e2, a2);
    });
    return l3;
  }
  function w2(e2, g3, h3, k2) {
    var l3 = La(h3);
    if ("function" !== typeof l3)
      throw Error(y(150));
    h3 = l3.call(h3);
    if (null == h3)
      throw Error(y(151));
    for (var t2 = l3 = null, u2 = g3, z2 = g3 = 0, q2 = null, n3 = h3.next(); null !== u2 && !n3.done; z2++, n3 = h3.next()) {
      u2.index > z2 ? (q2 = u2, u2 = null) : q2 = u2.sibling;
      var w3 = p2(e2, u2, n3.value, k2);
      if (null === w3) {
        null === u2 && (u2 = q2);
        break;
      }
      a && u2 && null === w3.alternate && b(e2, u2);
      g3 = f2(w3, g3, z2);
      null === t2 ? l3 = w3 : t2.sibling = w3;
      t2 = w3;
      u2 = q2;
    }
    if (n3.done)
      return c(e2, u2), l3;
    if (null === u2) {
      for (; !n3.done; z2++, n3 = h3.next())
        n3 = A2(e2, n3.value, k2), null !== n3 && (g3 = f2(n3, g3, z2), null === t2 ? l3 = n3 : t2.sibling = n3, t2 = n3);
      return l3;
    }
    for (u2 = d(e2, u2); !n3.done; z2++, n3 = h3.next())
      n3 = C2(u2, e2, z2, n3.value, k2), null !== n3 && (a && null !== n3.alternate && u2.delete(null === n3.key ? z2 : n3.key), g3 = f2(n3, g3, z2), null === t2 ? l3 = n3 : t2.sibling = n3, t2 = n3);
    a && u2.forEach(function(a2) {
      return b(e2, a2);
    });
    return l3;
  }
  return function(a2, d2, f3, h3) {
    var k2 = "object" === typeof f3 && null !== f3 && f3.type === ua && null === f3.key;
    k2 && (f3 = f3.props.children);
    var l3 = "object" === typeof f3 && null !== f3;
    if (l3)
      switch (f3.$$typeof) {
        case sa:
          a: {
            l3 = f3.key;
            for (k2 = d2; null !== k2; ) {
              if (k2.key === l3) {
                switch (k2.tag) {
                  case 7:
                    if (f3.type === ua) {
                      c(a2, k2.sibling);
                      d2 = e(k2, f3.props.children);
                      d2.return = a2;
                      a2 = d2;
                      break a;
                    }
                    break;
                  default:
                    if (k2.elementType === f3.type) {
                      c(a2, k2.sibling);
                      d2 = e(k2, f3.props);
                      d2.ref = Qg(a2, k2, f3);
                      d2.return = a2;
                      a2 = d2;
                      break a;
                    }
                }
                c(a2, k2);
                break;
              } else
                b(a2, k2);
              k2 = k2.sibling;
            }
            f3.type === ua ? (d2 = Xg(f3.props.children, a2.mode, h3, f3.key), d2.return = a2, a2 = d2) : (h3 = Vg(f3.type, f3.key, f3.props, null, a2.mode, h3), h3.ref = Qg(a2, d2, f3), h3.return = a2, a2 = h3);
          }
          return g2(a2);
        case ta:
          a: {
            for (k2 = f3.key; null !== d2; ) {
              if (d2.key === k2)
                if (4 === d2.tag && d2.stateNode.containerInfo === f3.containerInfo && d2.stateNode.implementation === f3.implementation) {
                  c(a2, d2.sibling);
                  d2 = e(d2, f3.children || []);
                  d2.return = a2;
                  a2 = d2;
                  break a;
                } else {
                  c(a2, d2);
                  break;
                }
              else
                b(a2, d2);
              d2 = d2.sibling;
            }
            d2 = Wg(f3, a2.mode, h3);
            d2.return = a2;
            a2 = d2;
          }
          return g2(a2);
      }
    if ("string" === typeof f3 || "number" === typeof f3)
      return f3 = "" + f3, null !== d2 && 6 === d2.tag ? (c(a2, d2.sibling), d2 = e(d2, f3), d2.return = a2, a2 = d2) : (c(a2, d2), d2 = Ug(f3, a2.mode, h3), d2.return = a2, a2 = d2), g2(a2);
    if (Pg(f3))
      return x2(a2, d2, f3, h3);
    if (La(f3))
      return w2(a2, d2, f3, h3);
    l3 && Rg(a2, f3);
    if ("undefined" === typeof f3 && !k2)
      switch (a2.tag) {
        case 1:
        case 22:
        case 0:
        case 11:
        case 15:
          throw Error(y(152, Ra(a2.type) || "Component"));
      }
    return c(a2, d2);
  };
}
var Yg = Sg(true), Zg = Sg(false), $g = {}, ah = Bf($g), bh = Bf($g), ch = Bf($g);
function dh(a) {
  if (a === $g)
    throw Error(y(174));
  return a;
}
function eh(a, b) {
  I(ch, b);
  I(bh, a);
  I(ah, $g);
  a = b.nodeType;
  switch (a) {
    case 9:
    case 11:
      b = (b = b.documentElement) ? b.namespaceURI : mb(null, "");
      break;
    default:
      a = 8 === a ? b.parentNode : b, b = a.namespaceURI || null, a = a.tagName, b = mb(b, a);
  }
  H(ah);
  I(ah, b);
}
function fh() {
  H(ah);
  H(bh);
  H(ch);
}
function gh(a) {
  dh(ch.current);
  var b = dh(ah.current);
  var c = mb(b, a.type);
  b !== c && (I(bh, a), I(ah, c));
}
function hh(a) {
  bh.current === a && (H(ah), H(bh));
}
var P = Bf(0);
function ih(a) {
  for (var b = a; null !== b; ) {
    if (13 === b.tag) {
      var c = b.memoizedState;
      if (null !== c && (c = c.dehydrated, null === c || "$?" === c.data || "$!" === c.data))
        return b;
    } else if (19 === b.tag && void 0 !== b.memoizedProps.revealOrder) {
      if (0 !== (b.flags & 64))
        return b;
    } else if (null !== b.child) {
      b.child.return = b;
      b = b.child;
      continue;
    }
    if (b === a)
      break;
    for (; null === b.sibling; ) {
      if (null === b.return || b.return === a)
        return null;
      b = b.return;
    }
    b.sibling.return = b.return;
    b = b.sibling;
  }
  return null;
}
var jh = null, kh = null, lh = false;
function mh(a, b) {
  var c = nh(5, null, null, 0);
  c.elementType = "DELETED";
  c.type = "DELETED";
  c.stateNode = b;
  c.return = a;
  c.flags = 8;
  null !== a.lastEffect ? (a.lastEffect.nextEffect = c, a.lastEffect = c) : a.firstEffect = a.lastEffect = c;
}
function oh(a, b) {
  switch (a.tag) {
    case 5:
      var c = a.type;
      b = 1 !== b.nodeType || c.toLowerCase() !== b.nodeName.toLowerCase() ? null : b;
      return null !== b ? (a.stateNode = b, true) : false;
    case 6:
      return b = "" === a.pendingProps || 3 !== b.nodeType ? null : b, null !== b ? (a.stateNode = b, true) : false;
    case 13:
      return false;
    default:
      return false;
  }
}
function ph(a) {
  if (lh) {
    var b = kh;
    if (b) {
      var c = b;
      if (!oh(a, b)) {
        b = rf(c.nextSibling);
        if (!b || !oh(a, b)) {
          a.flags = a.flags & -1025 | 2;
          lh = false;
          jh = a;
          return;
        }
        mh(jh, c);
      }
      jh = a;
      kh = rf(b.firstChild);
    } else
      a.flags = a.flags & -1025 | 2, lh = false, jh = a;
  }
}
function qh(a) {
  for (a = a.return; null !== a && 5 !== a.tag && 3 !== a.tag && 13 !== a.tag; )
    a = a.return;
  jh = a;
}
function rh(a) {
  if (a !== jh)
    return false;
  if (!lh)
    return qh(a), lh = true, false;
  var b = a.type;
  if (5 !== a.tag || "head" !== b && "body" !== b && !nf(b, a.memoizedProps))
    for (b = kh; b; )
      mh(a, b), b = rf(b.nextSibling);
  qh(a);
  if (13 === a.tag) {
    a = a.memoizedState;
    a = null !== a ? a.dehydrated : null;
    if (!a)
      throw Error(y(317));
    a: {
      a = a.nextSibling;
      for (b = 0; a; ) {
        if (8 === a.nodeType) {
          var c = a.data;
          if ("/$" === c) {
            if (0 === b) {
              kh = rf(a.nextSibling);
              break a;
            }
            b--;
          } else
            "$" !== c && "$!" !== c && "$?" !== c || b++;
        }
        a = a.nextSibling;
      }
      kh = null;
    }
  } else
    kh = jh ? rf(a.stateNode.nextSibling) : null;
  return true;
}
function sh() {
  kh = jh = null;
  lh = false;
}
var th = [];
function uh() {
  for (var a = 0; a < th.length; a++)
    th[a]._workInProgressVersionPrimary = null;
  th.length = 0;
}
var vh = ra.ReactCurrentDispatcher, wh = ra.ReactCurrentBatchConfig, xh = 0, R = null, S = null, T = null, yh = false, zh = false;
function Ah() {
  throw Error(y(321));
}
function Bh(a, b) {
  if (null === b)
    return false;
  for (var c = 0; c < b.length && c < a.length; c++)
    if (!He(a[c], b[c]))
      return false;
  return true;
}
function Ch(a, b, c, d, e, f2) {
  xh = f2;
  R = b;
  b.memoizedState = null;
  b.updateQueue = null;
  b.lanes = 0;
  vh.current = null === a || null === a.memoizedState ? Dh : Eh;
  a = c(d, e);
  if (zh) {
    f2 = 0;
    do {
      zh = false;
      if (!(25 > f2))
        throw Error(y(301));
      f2 += 1;
      T = S = null;
      b.updateQueue = null;
      vh.current = Fh;
      a = c(d, e);
    } while (zh);
  }
  vh.current = Gh;
  b = null !== S && null !== S.next;
  xh = 0;
  T = S = R = null;
  yh = false;
  if (b)
    throw Error(y(300));
  return a;
}
function Hh() {
  var a = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
  null === T ? R.memoizedState = T = a : T = T.next = a;
  return T;
}
function Ih() {
  if (null === S) {
    var a = R.alternate;
    a = null !== a ? a.memoizedState : null;
  } else
    a = S.next;
  var b = null === T ? R.memoizedState : T.next;
  if (null !== b)
    T = b, S = a;
  else {
    if (null === a)
      throw Error(y(310));
    S = a;
    a = { memoizedState: S.memoizedState, baseState: S.baseState, baseQueue: S.baseQueue, queue: S.queue, next: null };
    null === T ? R.memoizedState = T = a : T = T.next = a;
  }
  return T;
}
function Jh(a, b) {
  return "function" === typeof b ? b(a) : b;
}
function Kh(a) {
  var b = Ih(), c = b.queue;
  if (null === c)
    throw Error(y(311));
  c.lastRenderedReducer = a;
  var d = S, e = d.baseQueue, f2 = c.pending;
  if (null !== f2) {
    if (null !== e) {
      var g2 = e.next;
      e.next = f2.next;
      f2.next = g2;
    }
    d.baseQueue = e = f2;
    c.pending = null;
  }
  if (null !== e) {
    e = e.next;
    d = d.baseState;
    var h2 = g2 = f2 = null, k = e;
    do {
      var l2 = k.lane;
      if ((xh & l2) === l2)
        null !== h2 && (h2 = h2.next = { lane: 0, action: k.action, eagerReducer: k.eagerReducer, eagerState: k.eagerState, next: null }), d = k.eagerReducer === a ? k.eagerState : a(d, k.action);
      else {
        var n2 = {
          lane: l2,
          action: k.action,
          eagerReducer: k.eagerReducer,
          eagerState: k.eagerState,
          next: null
        };
        null === h2 ? (g2 = h2 = n2, f2 = d) : h2 = h2.next = n2;
        R.lanes |= l2;
        Dg |= l2;
      }
      k = k.next;
    } while (null !== k && k !== e);
    null === h2 ? f2 = d : h2.next = g2;
    He(d, b.memoizedState) || (ug = true);
    b.memoizedState = d;
    b.baseState = f2;
    b.baseQueue = h2;
    c.lastRenderedState = d;
  }
  return [b.memoizedState, c.dispatch];
}
function Lh(a) {
  var b = Ih(), c = b.queue;
  if (null === c)
    throw Error(y(311));
  c.lastRenderedReducer = a;
  var d = c.dispatch, e = c.pending, f2 = b.memoizedState;
  if (null !== e) {
    c.pending = null;
    var g2 = e = e.next;
    do
      f2 = a(f2, g2.action), g2 = g2.next;
    while (g2 !== e);
    He(f2, b.memoizedState) || (ug = true);
    b.memoizedState = f2;
    null === b.baseQueue && (b.baseState = f2);
    c.lastRenderedState = f2;
  }
  return [f2, d];
}
function Mh(a, b, c) {
  var d = b._getVersion;
  d = d(b._source);
  var e = b._workInProgressVersionPrimary;
  if (null !== e)
    a = e === d;
  else if (a = a.mutableReadLanes, a = (xh & a) === a)
    b._workInProgressVersionPrimary = d, th.push(b);
  if (a)
    return c(b._source);
  th.push(b);
  throw Error(y(350));
}
function Nh(a, b, c, d) {
  var e = U;
  if (null === e)
    throw Error(y(349));
  var f2 = b._getVersion, g2 = f2(b._source), h2 = vh.current, k = h2.useState(function() {
    return Mh(e, b, c);
  }), l2 = k[1], n2 = k[0];
  k = T;
  var A2 = a.memoizedState, p2 = A2.refs, C2 = p2.getSnapshot, x2 = A2.source;
  A2 = A2.subscribe;
  var w2 = R;
  a.memoizedState = { refs: p2, source: b, subscribe: d };
  h2.useEffect(function() {
    p2.getSnapshot = c;
    p2.setSnapshot = l2;
    var a2 = f2(b._source);
    if (!He(g2, a2)) {
      a2 = c(b._source);
      He(n2, a2) || (l2(a2), a2 = Ig(w2), e.mutableReadLanes |= a2 & e.pendingLanes);
      a2 = e.mutableReadLanes;
      e.entangledLanes |= a2;
      for (var d2 = e.entanglements, h3 = a2; 0 < h3; ) {
        var k2 = 31 - Vc(h3), v2 = 1 << k2;
        d2[k2] |= a2;
        h3 &= ~v2;
      }
    }
  }, [c, b, d]);
  h2.useEffect(function() {
    return d(b._source, function() {
      var a2 = p2.getSnapshot, c2 = p2.setSnapshot;
      try {
        c2(a2(b._source));
        var d2 = Ig(w2);
        e.mutableReadLanes |= d2 & e.pendingLanes;
      } catch (q2) {
        c2(function() {
          throw q2;
        });
      }
    });
  }, [b, d]);
  He(C2, c) && He(x2, b) && He(A2, d) || (a = { pending: null, dispatch: null, lastRenderedReducer: Jh, lastRenderedState: n2 }, a.dispatch = l2 = Oh.bind(null, R, a), k.queue = a, k.baseQueue = null, n2 = Mh(e, b, c), k.memoizedState = k.baseState = n2);
  return n2;
}
function Ph(a, b, c) {
  var d = Ih();
  return Nh(d, a, b, c);
}
function Qh(a) {
  var b = Hh();
  "function" === typeof a && (a = a());
  b.memoizedState = b.baseState = a;
  a = b.queue = { pending: null, dispatch: null, lastRenderedReducer: Jh, lastRenderedState: a };
  a = a.dispatch = Oh.bind(null, R, a);
  return [b.memoizedState, a];
}
function Rh(a, b, c, d) {
  a = { tag: a, create: b, destroy: c, deps: d, next: null };
  b = R.updateQueue;
  null === b ? (b = { lastEffect: null }, R.updateQueue = b, b.lastEffect = a.next = a) : (c = b.lastEffect, null === c ? b.lastEffect = a.next = a : (d = c.next, c.next = a, a.next = d, b.lastEffect = a));
  return a;
}
function Sh(a) {
  var b = Hh();
  a = { current: a };
  return b.memoizedState = a;
}
function Th() {
  return Ih().memoizedState;
}
function Uh(a, b, c, d) {
  var e = Hh();
  R.flags |= a;
  e.memoizedState = Rh(1 | b, c, void 0, void 0 === d ? null : d);
}
function Vh(a, b, c, d) {
  var e = Ih();
  d = void 0 === d ? null : d;
  var f2 = void 0;
  if (null !== S) {
    var g2 = S.memoizedState;
    f2 = g2.destroy;
    if (null !== d && Bh(d, g2.deps)) {
      Rh(b, c, f2, d);
      return;
    }
  }
  R.flags |= a;
  e.memoizedState = Rh(1 | b, c, f2, d);
}
function Wh(a, b) {
  return Uh(516, 4, a, b);
}
function Xh(a, b) {
  return Vh(516, 4, a, b);
}
function Yh(a, b) {
  return Vh(4, 2, a, b);
}
function Zh(a, b) {
  if ("function" === typeof b)
    return a = a(), b(a), function() {
      b(null);
    };
  if (null !== b && void 0 !== b)
    return a = a(), b.current = a, function() {
      b.current = null;
    };
}
function $h(a, b, c) {
  c = null !== c && void 0 !== c ? c.concat([a]) : null;
  return Vh(4, 2, Zh.bind(null, b, a), c);
}
function ai() {
}
function bi(a, b) {
  var c = Ih();
  b = void 0 === b ? null : b;
  var d = c.memoizedState;
  if (null !== d && null !== b && Bh(b, d[1]))
    return d[0];
  c.memoizedState = [a, b];
  return a;
}
function ci(a, b) {
  var c = Ih();
  b = void 0 === b ? null : b;
  var d = c.memoizedState;
  if (null !== d && null !== b && Bh(b, d[1]))
    return d[0];
  a = a();
  c.memoizedState = [a, b];
  return a;
}
function di(a, b) {
  var c = eg();
  gg(98 > c ? 98 : c, function() {
    a(true);
  });
  gg(97 < c ? 97 : c, function() {
    var c2 = wh.transition;
    wh.transition = 1;
    try {
      a(false), b();
    } finally {
      wh.transition = c2;
    }
  });
}
function Oh(a, b, c) {
  var d = Hg(), e = Ig(a), f2 = { lane: e, action: c, eagerReducer: null, eagerState: null, next: null }, g2 = b.pending;
  null === g2 ? f2.next = f2 : (f2.next = g2.next, g2.next = f2);
  b.pending = f2;
  g2 = a.alternate;
  if (a === R || null !== g2 && g2 === R)
    zh = yh = true;
  else {
    if (0 === a.lanes && (null === g2 || 0 === g2.lanes) && (g2 = b.lastRenderedReducer, null !== g2))
      try {
        var h2 = b.lastRenderedState, k = g2(h2, c);
        f2.eagerReducer = g2;
        f2.eagerState = k;
        if (He(k, h2))
          return;
      } catch (l2) {
      } finally {
      }
    Jg(a, e, d);
  }
}
var Gh = { readContext: vg, useCallback: Ah, useContext: Ah, useEffect: Ah, useImperativeHandle: Ah, useLayoutEffect: Ah, useMemo: Ah, useReducer: Ah, useRef: Ah, useState: Ah, useDebugValue: Ah, useDeferredValue: Ah, useTransition: Ah, useMutableSource: Ah, useOpaqueIdentifier: Ah, unstable_isNewReconciler: false }, Dh = { readContext: vg, useCallback: function(a, b) {
  Hh().memoizedState = [a, void 0 === b ? null : b];
  return a;
}, useContext: vg, useEffect: Wh, useImperativeHandle: function(a, b, c) {
  c = null !== c && void 0 !== c ? c.concat([a]) : null;
  return Uh(4, 2, Zh.bind(
    null,
    b,
    a
  ), c);
}, useLayoutEffect: function(a, b) {
  return Uh(4, 2, a, b);
}, useMemo: function(a, b) {
  var c = Hh();
  b = void 0 === b ? null : b;
  a = a();
  c.memoizedState = [a, b];
  return a;
}, useReducer: function(a, b, c) {
  var d = Hh();
  b = void 0 !== c ? c(b) : b;
  d.memoizedState = d.baseState = b;
  a = d.queue = { pending: null, dispatch: null, lastRenderedReducer: a, lastRenderedState: b };
  a = a.dispatch = Oh.bind(null, R, a);
  return [d.memoizedState, a];
}, useRef: Sh, useState: Qh, useDebugValue: ai, useDeferredValue: function(a) {
  var b = Qh(a), c = b[0], d = b[1];
  Wh(function() {
    var b2 = wh.transition;
    wh.transition = 1;
    try {
      d(a);
    } finally {
      wh.transition = b2;
    }
  }, [a]);
  return c;
}, useTransition: function() {
  var a = Qh(false), b = a[0];
  a = di.bind(null, a[1]);
  Sh(a);
  return [a, b];
}, useMutableSource: function(a, b, c) {
  var d = Hh();
  d.memoizedState = { refs: { getSnapshot: b, setSnapshot: null }, source: a, subscribe: c };
  return Nh(d, a, b, c);
}, useOpaqueIdentifier: function() {
  if (lh) {
    var a = false, b = uf(function() {
      a || (a = true, c("r:" + (tf++).toString(36)));
      throw Error(y(355));
    }), c = Qh(b)[1];
    0 === (R.mode & 2) && (R.flags |= 516, Rh(
      5,
      function() {
        c("r:" + (tf++).toString(36));
      },
      void 0,
      null
    ));
    return b;
  }
  b = "r:" + (tf++).toString(36);
  Qh(b);
  return b;
}, unstable_isNewReconciler: false }, Eh = { readContext: vg, useCallback: bi, useContext: vg, useEffect: Xh, useImperativeHandle: $h, useLayoutEffect: Yh, useMemo: ci, useReducer: Kh, useRef: Th, useState: function() {
  return Kh(Jh);
}, useDebugValue: ai, useDeferredValue: function(a) {
  var b = Kh(Jh), c = b[0], d = b[1];
  Xh(function() {
    var b2 = wh.transition;
    wh.transition = 1;
    try {
      d(a);
    } finally {
      wh.transition = b2;
    }
  }, [a]);
  return c;
}, useTransition: function() {
  var a = Kh(Jh)[0];
  return [
    Th().current,
    a
  ];
}, useMutableSource: Ph, useOpaqueIdentifier: function() {
  return Kh(Jh)[0];
}, unstable_isNewReconciler: false }, Fh = { readContext: vg, useCallback: bi, useContext: vg, useEffect: Xh, useImperativeHandle: $h, useLayoutEffect: Yh, useMemo: ci, useReducer: Lh, useRef: Th, useState: function() {
  return Lh(Jh);
}, useDebugValue: ai, useDeferredValue: function(a) {
  var b = Lh(Jh), c = b[0], d = b[1];
  Xh(function() {
    var b2 = wh.transition;
    wh.transition = 1;
    try {
      d(a);
    } finally {
      wh.transition = b2;
    }
  }, [a]);
  return c;
}, useTransition: function() {
  var a = Lh(Jh)[0];
  return [
    Th().current,
    a
  ];
}, useMutableSource: Ph, useOpaqueIdentifier: function() {
  return Lh(Jh)[0];
}, unstable_isNewReconciler: false }, ei = ra.ReactCurrentOwner, ug = false;
function fi(a, b, c, d) {
  b.child = null === a ? Zg(b, null, c, d) : Yg(b, a.child, c, d);
}
function gi(a, b, c, d, e) {
  c = c.render;
  var f2 = b.ref;
  tg(b, e);
  d = Ch(a, b, c, d, f2, e);
  if (null !== a && !ug)
    return b.updateQueue = a.updateQueue, b.flags &= -517, a.lanes &= ~e, hi(a, b, e);
  b.flags |= 1;
  fi(a, b, d, e);
  return b.child;
}
function ii(a, b, c, d, e, f2) {
  if (null === a) {
    var g2 = c.type;
    if ("function" === typeof g2 && !ji(g2) && void 0 === g2.defaultProps && null === c.compare && void 0 === c.defaultProps)
      return b.tag = 15, b.type = g2, ki(a, b, g2, d, e, f2);
    a = Vg(c.type, null, d, b, b.mode, f2);
    a.ref = b.ref;
    a.return = b;
    return b.child = a;
  }
  g2 = a.child;
  if (0 === (e & f2) && (e = g2.memoizedProps, c = c.compare, c = null !== c ? c : Je, c(e, d) && a.ref === b.ref))
    return hi(a, b, f2);
  b.flags |= 1;
  a = Tg(g2, d);
  a.ref = b.ref;
  a.return = b;
  return b.child = a;
}
function ki(a, b, c, d, e, f2) {
  if (null !== a && Je(a.memoizedProps, d) && a.ref === b.ref)
    if (ug = false, 0 !== (f2 & e))
      0 !== (a.flags & 16384) && (ug = true);
    else
      return b.lanes = a.lanes, hi(a, b, f2);
  return li(a, b, c, d, f2);
}
function mi(a, b, c) {
  var d = b.pendingProps, e = d.children, f2 = null !== a ? a.memoizedState : null;
  if ("hidden" === d.mode || "unstable-defer-without-hiding" === d.mode)
    if (0 === (b.mode & 4))
      b.memoizedState = { baseLanes: 0 }, ni(b, c);
    else if (0 !== (c & 1073741824))
      b.memoizedState = { baseLanes: 0 }, ni(b, null !== f2 ? f2.baseLanes : c);
    else
      return a = null !== f2 ? f2.baseLanes | c : c, b.lanes = b.childLanes = 1073741824, b.memoizedState = { baseLanes: a }, ni(b, a), null;
  else
    null !== f2 ? (d = f2.baseLanes | c, b.memoizedState = null) : d = c, ni(b, d);
  fi(a, b, e, c);
  return b.child;
}
function oi(a, b) {
  var c = b.ref;
  if (null === a && null !== c || null !== a && a.ref !== c)
    b.flags |= 128;
}
function li(a, b, c, d, e) {
  var f2 = Ff(c) ? Df : M.current;
  f2 = Ef(b, f2);
  tg(b, e);
  c = Ch(a, b, c, d, f2, e);
  if (null !== a && !ug)
    return b.updateQueue = a.updateQueue, b.flags &= -517, a.lanes &= ~e, hi(a, b, e);
  b.flags |= 1;
  fi(a, b, c, e);
  return b.child;
}
function pi(a, b, c, d, e) {
  if (Ff(c)) {
    var f2 = true;
    Jf(b);
  } else
    f2 = false;
  tg(b, e);
  if (null === b.stateNode)
    null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2), Mg(b, c, d), Og(b, c, d, e), d = true;
  else if (null === a) {
    var g2 = b.stateNode, h2 = b.memoizedProps;
    g2.props = h2;
    var k = g2.context, l2 = c.contextType;
    "object" === typeof l2 && null !== l2 ? l2 = vg(l2) : (l2 = Ff(c) ? Df : M.current, l2 = Ef(b, l2));
    var n2 = c.getDerivedStateFromProps, A2 = "function" === typeof n2 || "function" === typeof g2.getSnapshotBeforeUpdate;
    A2 || "function" !== typeof g2.UNSAFE_componentWillReceiveProps && "function" !== typeof g2.componentWillReceiveProps || (h2 !== d || k !== l2) && Ng(b, g2, d, l2);
    wg = false;
    var p2 = b.memoizedState;
    g2.state = p2;
    Cg(b, d, g2, e);
    k = b.memoizedState;
    h2 !== d || p2 !== k || N.current || wg ? ("function" === typeof n2 && (Gg(b, c, n2, d), k = b.memoizedState), (h2 = wg || Lg(b, c, h2, d, p2, k, l2)) ? (A2 || "function" !== typeof g2.UNSAFE_componentWillMount && "function" !== typeof g2.componentWillMount || ("function" === typeof g2.componentWillMount && g2.componentWillMount(), "function" === typeof g2.UNSAFE_componentWillMount && g2.UNSAFE_componentWillMount()), "function" === typeof g2.componentDidMount && (b.flags |= 4)) : ("function" === typeof g2.componentDidMount && (b.flags |= 4), b.memoizedProps = d, b.memoizedState = k), g2.props = d, g2.state = k, g2.context = l2, d = h2) : ("function" === typeof g2.componentDidMount && (b.flags |= 4), d = false);
  } else {
    g2 = b.stateNode;
    yg(a, b);
    h2 = b.memoizedProps;
    l2 = b.type === b.elementType ? h2 : lg(b.type, h2);
    g2.props = l2;
    A2 = b.pendingProps;
    p2 = g2.context;
    k = c.contextType;
    "object" === typeof k && null !== k ? k = vg(k) : (k = Ff(c) ? Df : M.current, k = Ef(b, k));
    var C2 = c.getDerivedStateFromProps;
    (n2 = "function" === typeof C2 || "function" === typeof g2.getSnapshotBeforeUpdate) || "function" !== typeof g2.UNSAFE_componentWillReceiveProps && "function" !== typeof g2.componentWillReceiveProps || (h2 !== A2 || p2 !== k) && Ng(b, g2, d, k);
    wg = false;
    p2 = b.memoizedState;
    g2.state = p2;
    Cg(b, d, g2, e);
    var x2 = b.memoizedState;
    h2 !== A2 || p2 !== x2 || N.current || wg ? ("function" === typeof C2 && (Gg(b, c, C2, d), x2 = b.memoizedState), (l2 = wg || Lg(b, c, l2, d, p2, x2, k)) ? (n2 || "function" !== typeof g2.UNSAFE_componentWillUpdate && "function" !== typeof g2.componentWillUpdate || ("function" === typeof g2.componentWillUpdate && g2.componentWillUpdate(
      d,
      x2,
      k
    ), "function" === typeof g2.UNSAFE_componentWillUpdate && g2.UNSAFE_componentWillUpdate(d, x2, k)), "function" === typeof g2.componentDidUpdate && (b.flags |= 4), "function" === typeof g2.getSnapshotBeforeUpdate && (b.flags |= 256)) : ("function" !== typeof g2.componentDidUpdate || h2 === a.memoizedProps && p2 === a.memoizedState || (b.flags |= 4), "function" !== typeof g2.getSnapshotBeforeUpdate || h2 === a.memoizedProps && p2 === a.memoizedState || (b.flags |= 256), b.memoizedProps = d, b.memoizedState = x2), g2.props = d, g2.state = x2, g2.context = k, d = l2) : ("function" !== typeof g2.componentDidUpdate || h2 === a.memoizedProps && p2 === a.memoizedState || (b.flags |= 4), "function" !== typeof g2.getSnapshotBeforeUpdate || h2 === a.memoizedProps && p2 === a.memoizedState || (b.flags |= 256), d = false);
  }
  return qi(a, b, c, d, f2, e);
}
function qi(a, b, c, d, e, f2) {
  oi(a, b);
  var g2 = 0 !== (b.flags & 64);
  if (!d && !g2)
    return e && Kf(b, c, false), hi(a, b, f2);
  d = b.stateNode;
  ei.current = b;
  var h2 = g2 && "function" !== typeof c.getDerivedStateFromError ? null : d.render();
  b.flags |= 1;
  null !== a && g2 ? (b.child = Yg(b, a.child, null, f2), b.child = Yg(b, null, h2, f2)) : fi(a, b, h2, f2);
  b.memoizedState = d.state;
  e && Kf(b, c, true);
  return b.child;
}
function ri(a) {
  var b = a.stateNode;
  b.pendingContext ? Hf(a, b.pendingContext, b.pendingContext !== b.context) : b.context && Hf(a, b.context, false);
  eh(a, b.containerInfo);
}
var si = { dehydrated: null, retryLane: 0 };
function ti(a, b, c) {
  var d = b.pendingProps, e = P.current, f2 = false, g2;
  (g2 = 0 !== (b.flags & 64)) || (g2 = null !== a && null === a.memoizedState ? false : 0 !== (e & 2));
  g2 ? (f2 = true, b.flags &= -65) : null !== a && null === a.memoizedState || void 0 === d.fallback || true === d.unstable_avoidThisFallback || (e |= 1);
  I(P, e & 1);
  if (null === a) {
    void 0 !== d.fallback && ph(b);
    a = d.children;
    e = d.fallback;
    if (f2)
      return a = ui(b, a, e, c), b.child.memoizedState = { baseLanes: c }, b.memoizedState = si, a;
    if ("number" === typeof d.unstable_expectedLoadTime)
      return a = ui(b, a, e, c), b.child.memoizedState = { baseLanes: c }, b.memoizedState = si, b.lanes = 33554432, a;
    c = vi({ mode: "visible", children: a }, b.mode, c, null);
    c.return = b;
    return b.child = c;
  }
  if (null !== a.memoizedState) {
    if (f2)
      return d = wi(a, b, d.children, d.fallback, c), f2 = b.child, e = a.child.memoizedState, f2.memoizedState = null === e ? { baseLanes: c } : { baseLanes: e.baseLanes | c }, f2.childLanes = a.childLanes & ~c, b.memoizedState = si, d;
    c = xi(a, b, d.children, c);
    b.memoizedState = null;
    return c;
  }
  if (f2)
    return d = wi(a, b, d.children, d.fallback, c), f2 = b.child, e = a.child.memoizedState, f2.memoizedState = null === e ? { baseLanes: c } : { baseLanes: e.baseLanes | c }, f2.childLanes = a.childLanes & ~c, b.memoizedState = si, d;
  c = xi(a, b, d.children, c);
  b.memoizedState = null;
  return c;
}
function ui(a, b, c, d) {
  var e = a.mode, f2 = a.child;
  b = { mode: "hidden", children: b };
  0 === (e & 2) && null !== f2 ? (f2.childLanes = 0, f2.pendingProps = b) : f2 = vi(b, e, 0, null);
  c = Xg(c, e, d, null);
  f2.return = a;
  c.return = a;
  f2.sibling = c;
  a.child = f2;
  return c;
}
function xi(a, b, c, d) {
  var e = a.child;
  a = e.sibling;
  c = Tg(e, { mode: "visible", children: c });
  0 === (b.mode & 2) && (c.lanes = d);
  c.return = b;
  c.sibling = null;
  null !== a && (a.nextEffect = null, a.flags = 8, b.firstEffect = b.lastEffect = a);
  return b.child = c;
}
function wi(a, b, c, d, e) {
  var f2 = b.mode, g2 = a.child;
  a = g2.sibling;
  var h2 = { mode: "hidden", children: c };
  0 === (f2 & 2) && b.child !== g2 ? (c = b.child, c.childLanes = 0, c.pendingProps = h2, g2 = c.lastEffect, null !== g2 ? (b.firstEffect = c.firstEffect, b.lastEffect = g2, g2.nextEffect = null) : b.firstEffect = b.lastEffect = null) : c = Tg(g2, h2);
  null !== a ? d = Tg(a, d) : (d = Xg(d, f2, e, null), d.flags |= 2);
  d.return = b;
  c.return = b;
  c.sibling = d;
  b.child = c;
  return d;
}
function yi(a, b) {
  a.lanes |= b;
  var c = a.alternate;
  null !== c && (c.lanes |= b);
  sg(a.return, b);
}
function zi(a, b, c, d, e, f2) {
  var g2 = a.memoizedState;
  null === g2 ? a.memoizedState = { isBackwards: b, rendering: null, renderingStartTime: 0, last: d, tail: c, tailMode: e, lastEffect: f2 } : (g2.isBackwards = b, g2.rendering = null, g2.renderingStartTime = 0, g2.last = d, g2.tail = c, g2.tailMode = e, g2.lastEffect = f2);
}
function Ai(a, b, c) {
  var d = b.pendingProps, e = d.revealOrder, f2 = d.tail;
  fi(a, b, d.children, c);
  d = P.current;
  if (0 !== (d & 2))
    d = d & 1 | 2, b.flags |= 64;
  else {
    if (null !== a && 0 !== (a.flags & 64))
      a:
        for (a = b.child; null !== a; ) {
          if (13 === a.tag)
            null !== a.memoizedState && yi(a, c);
          else if (19 === a.tag)
            yi(a, c);
          else if (null !== a.child) {
            a.child.return = a;
            a = a.child;
            continue;
          }
          if (a === b)
            break a;
          for (; null === a.sibling; ) {
            if (null === a.return || a.return === b)
              break a;
            a = a.return;
          }
          a.sibling.return = a.return;
          a = a.sibling;
        }
    d &= 1;
  }
  I(P, d);
  if (0 === (b.mode & 2))
    b.memoizedState = null;
  else
    switch (e) {
      case "forwards":
        c = b.child;
        for (e = null; null !== c; )
          a = c.alternate, null !== a && null === ih(a) && (e = c), c = c.sibling;
        c = e;
        null === c ? (e = b.child, b.child = null) : (e = c.sibling, c.sibling = null);
        zi(b, false, e, c, f2, b.lastEffect);
        break;
      case "backwards":
        c = null;
        e = b.child;
        for (b.child = null; null !== e; ) {
          a = e.alternate;
          if (null !== a && null === ih(a)) {
            b.child = e;
            break;
          }
          a = e.sibling;
          e.sibling = c;
          c = e;
          e = a;
        }
        zi(b, true, c, null, f2, b.lastEffect);
        break;
      case "together":
        zi(b, false, null, null, void 0, b.lastEffect);
        break;
      default:
        b.memoizedState = null;
    }
  return b.child;
}
function hi(a, b, c) {
  null !== a && (b.dependencies = a.dependencies);
  Dg |= b.lanes;
  if (0 !== (c & b.childLanes)) {
    if (null !== a && b.child !== a.child)
      throw Error(y(153));
    if (null !== b.child) {
      a = b.child;
      c = Tg(a, a.pendingProps);
      b.child = c;
      for (c.return = b; null !== a.sibling; )
        a = a.sibling, c = c.sibling = Tg(a, a.pendingProps), c.return = b;
      c.sibling = null;
    }
    return b.child;
  }
  return null;
}
var Bi, Ci, Di, Ei;
Bi = function(a, b) {
  for (var c = b.child; null !== c; ) {
    if (5 === c.tag || 6 === c.tag)
      a.appendChild(c.stateNode);
    else if (4 !== c.tag && null !== c.child) {
      c.child.return = c;
      c = c.child;
      continue;
    }
    if (c === b)
      break;
    for (; null === c.sibling; ) {
      if (null === c.return || c.return === b)
        return;
      c = c.return;
    }
    c.sibling.return = c.return;
    c = c.sibling;
  }
};
Ci = function() {
};
Di = function(a, b, c, d) {
  var e = a.memoizedProps;
  if (e !== d) {
    a = b.stateNode;
    dh(ah.current);
    var f2 = null;
    switch (c) {
      case "input":
        e = Ya(a, e);
        d = Ya(a, d);
        f2 = [];
        break;
      case "option":
        e = eb(a, e);
        d = eb(a, d);
        f2 = [];
        break;
      case "select":
        e = m$1({}, e, { value: void 0 });
        d = m$1({}, d, { value: void 0 });
        f2 = [];
        break;
      case "textarea":
        e = gb(a, e);
        d = gb(a, d);
        f2 = [];
        break;
      default:
        "function" !== typeof e.onClick && "function" === typeof d.onClick && (a.onclick = jf);
    }
    vb(c, d);
    var g2;
    c = null;
    for (l2 in e)
      if (!d.hasOwnProperty(l2) && e.hasOwnProperty(l2) && null != e[l2])
        if ("style" === l2) {
          var h2 = e[l2];
          for (g2 in h2)
            h2.hasOwnProperty(g2) && (c || (c = {}), c[g2] = "");
        } else
          "dangerouslySetInnerHTML" !== l2 && "children" !== l2 && "suppressContentEditableWarning" !== l2 && "suppressHydrationWarning" !== l2 && "autoFocus" !== l2 && (ca.hasOwnProperty(l2) ? f2 || (f2 = []) : (f2 = f2 || []).push(l2, null));
    for (l2 in d) {
      var k = d[l2];
      h2 = null != e ? e[l2] : void 0;
      if (d.hasOwnProperty(l2) && k !== h2 && (null != k || null != h2))
        if ("style" === l2)
          if (h2) {
            for (g2 in h2)
              !h2.hasOwnProperty(g2) || k && k.hasOwnProperty(g2) || (c || (c = {}), c[g2] = "");
            for (g2 in k)
              k.hasOwnProperty(g2) && h2[g2] !== k[g2] && (c || (c = {}), c[g2] = k[g2]);
          } else
            c || (f2 || (f2 = []), f2.push(l2, c)), c = k;
        else
          "dangerouslySetInnerHTML" === l2 ? (k = k ? k.__html : void 0, h2 = h2 ? h2.__html : void 0, null != k && h2 !== k && (f2 = f2 || []).push(l2, k)) : "children" === l2 ? "string" !== typeof k && "number" !== typeof k || (f2 = f2 || []).push(l2, "" + k) : "suppressContentEditableWarning" !== l2 && "suppressHydrationWarning" !== l2 && (ca.hasOwnProperty(l2) ? (null != k && "onScroll" === l2 && G("scroll", a), f2 || h2 === k || (f2 = [])) : "object" === typeof k && null !== k && k.$$typeof === Ga ? k.toString() : (f2 = f2 || []).push(l2, k));
    }
    c && (f2 = f2 || []).push(
      "style",
      c
    );
    var l2 = f2;
    if (b.updateQueue = l2)
      b.flags |= 4;
  }
};
Ei = function(a, b, c, d) {
  c !== d && (b.flags |= 4);
};
function Fi(a, b) {
  if (!lh)
    switch (a.tailMode) {
      case "hidden":
        b = a.tail;
        for (var c = null; null !== b; )
          null !== b.alternate && (c = b), b = b.sibling;
        null === c ? a.tail = null : c.sibling = null;
        break;
      case "collapsed":
        c = a.tail;
        for (var d = null; null !== c; )
          null !== c.alternate && (d = c), c = c.sibling;
        null === d ? b || null === a.tail ? a.tail = null : a.tail.sibling = null : d.sibling = null;
    }
}
function Gi(a, b, c) {
  var d = b.pendingProps;
  switch (b.tag) {
    case 2:
    case 16:
    case 15:
    case 0:
    case 11:
    case 7:
    case 8:
    case 12:
    case 9:
    case 14:
      return null;
    case 1:
      return Ff(b.type) && Gf(), null;
    case 3:
      fh();
      H(N);
      H(M);
      uh();
      d = b.stateNode;
      d.pendingContext && (d.context = d.pendingContext, d.pendingContext = null);
      if (null === a || null === a.child)
        rh(b) ? b.flags |= 4 : d.hydrate || (b.flags |= 256);
      Ci(b);
      return null;
    case 5:
      hh(b);
      var e = dh(ch.current);
      c = b.type;
      if (null !== a && null != b.stateNode)
        Di(a, b, c, d, e), a.ref !== b.ref && (b.flags |= 128);
      else {
        if (!d) {
          if (null === b.stateNode)
            throw Error(y(166));
          return null;
        }
        a = dh(ah.current);
        if (rh(b)) {
          d = b.stateNode;
          c = b.type;
          var f2 = b.memoizedProps;
          d[wf] = b;
          d[xf] = f2;
          switch (c) {
            case "dialog":
              G("cancel", d);
              G("close", d);
              break;
            case "iframe":
            case "object":
            case "embed":
              G("load", d);
              break;
            case "video":
            case "audio":
              for (a = 0; a < Xe.length; a++)
                G(Xe[a], d);
              break;
            case "source":
              G("error", d);
              break;
            case "img":
            case "image":
            case "link":
              G("error", d);
              G("load", d);
              break;
            case "details":
              G("toggle", d);
              break;
            case "input":
              Za(d, f2);
              G("invalid", d);
              break;
            case "select":
              d._wrapperState = { wasMultiple: !!f2.multiple };
              G("invalid", d);
              break;
            case "textarea":
              hb(d, f2), G("invalid", d);
          }
          vb(c, f2);
          a = null;
          for (var g2 in f2)
            f2.hasOwnProperty(g2) && (e = f2[g2], "children" === g2 ? "string" === typeof e ? d.textContent !== e && (a = ["children", e]) : "number" === typeof e && d.textContent !== "" + e && (a = ["children", "" + e]) : ca.hasOwnProperty(g2) && null != e && "onScroll" === g2 && G("scroll", d));
          switch (c) {
            case "input":
              Va(d);
              cb(d, f2, true);
              break;
            case "textarea":
              Va(d);
              jb(d);
              break;
            case "select":
            case "option":
              break;
            default:
              "function" === typeof f2.onClick && (d.onclick = jf);
          }
          d = a;
          b.updateQueue = d;
          null !== d && (b.flags |= 4);
        } else {
          g2 = 9 === e.nodeType ? e : e.ownerDocument;
          a === kb.html && (a = lb(c));
          a === kb.html ? "script" === c ? (a = g2.createElement("div"), a.innerHTML = "<script><\/script>", a = a.removeChild(a.firstChild)) : "string" === typeof d.is ? a = g2.createElement(c, { is: d.is }) : (a = g2.createElement(c), "select" === c && (g2 = a, d.multiple ? g2.multiple = true : d.size && (g2.size = d.size))) : a = g2.createElementNS(a, c);
          a[wf] = b;
          a[xf] = d;
          Bi(a, b, false, false);
          b.stateNode = a;
          g2 = wb(c, d);
          switch (c) {
            case "dialog":
              G("cancel", a);
              G("close", a);
              e = d;
              break;
            case "iframe":
            case "object":
            case "embed":
              G("load", a);
              e = d;
              break;
            case "video":
            case "audio":
              for (e = 0; e < Xe.length; e++)
                G(Xe[e], a);
              e = d;
              break;
            case "source":
              G("error", a);
              e = d;
              break;
            case "img":
            case "image":
            case "link":
              G("error", a);
              G("load", a);
              e = d;
              break;
            case "details":
              G("toggle", a);
              e = d;
              break;
            case "input":
              Za(a, d);
              e = Ya(a, d);
              G("invalid", a);
              break;
            case "option":
              e = eb(a, d);
              break;
            case "select":
              a._wrapperState = { wasMultiple: !!d.multiple };
              e = m$1({}, d, { value: void 0 });
              G("invalid", a);
              break;
            case "textarea":
              hb(a, d);
              e = gb(a, d);
              G("invalid", a);
              break;
            default:
              e = d;
          }
          vb(c, e);
          var h2 = e;
          for (f2 in h2)
            if (h2.hasOwnProperty(f2)) {
              var k = h2[f2];
              "style" === f2 ? tb(a, k) : "dangerouslySetInnerHTML" === f2 ? (k = k ? k.__html : void 0, null != k && ob(a, k)) : "children" === f2 ? "string" === typeof k ? ("textarea" !== c || "" !== k) && pb(a, k) : "number" === typeof k && pb(a, "" + k) : "suppressContentEditableWarning" !== f2 && "suppressHydrationWarning" !== f2 && "autoFocus" !== f2 && (ca.hasOwnProperty(f2) ? null != k && "onScroll" === f2 && G("scroll", a) : null != k && qa(a, f2, k, g2));
            }
          switch (c) {
            case "input":
              Va(a);
              cb(a, d, false);
              break;
            case "textarea":
              Va(a);
              jb(a);
              break;
            case "option":
              null != d.value && a.setAttribute("value", "" + Sa(d.value));
              break;
            case "select":
              a.multiple = !!d.multiple;
              f2 = d.value;
              null != f2 ? fb(a, !!d.multiple, f2, false) : null != d.defaultValue && fb(a, !!d.multiple, d.defaultValue, true);
              break;
            default:
              "function" === typeof e.onClick && (a.onclick = jf);
          }
          mf(c, d) && (b.flags |= 4);
        }
        null !== b.ref && (b.flags |= 128);
      }
      return null;
    case 6:
      if (a && null != b.stateNode)
        Ei(a, b, a.memoizedProps, d);
      else {
        if ("string" !== typeof d && null === b.stateNode)
          throw Error(y(166));
        c = dh(ch.current);
        dh(ah.current);
        rh(b) ? (d = b.stateNode, c = b.memoizedProps, d[wf] = b, d.nodeValue !== c && (b.flags |= 4)) : (d = (9 === c.nodeType ? c : c.ownerDocument).createTextNode(d), d[wf] = b, b.stateNode = d);
      }
      return null;
    case 13:
      H(P);
      d = b.memoizedState;
      if (0 !== (b.flags & 64))
        return b.lanes = c, b;
      d = null !== d;
      c = false;
      null === a ? void 0 !== b.memoizedProps.fallback && rh(b) : c = null !== a.memoizedState;
      if (d && !c && 0 !== (b.mode & 2))
        if (null === a && true !== b.memoizedProps.unstable_avoidThisFallback || 0 !== (P.current & 1))
          0 === V && (V = 3);
        else {
          if (0 === V || 3 === V)
            V = 4;
          null === U || 0 === (Dg & 134217727) && 0 === (Hi & 134217727) || Ii(U, W);
        }
      if (d || c)
        b.flags |= 4;
      return null;
    case 4:
      return fh(), Ci(b), null === a && cf(b.stateNode.containerInfo), null;
    case 10:
      return rg(b), null;
    case 17:
      return Ff(b.type) && Gf(), null;
    case 19:
      H(P);
      d = b.memoizedState;
      if (null === d)
        return null;
      f2 = 0 !== (b.flags & 64);
      g2 = d.rendering;
      if (null === g2)
        if (f2)
          Fi(d, false);
        else {
          if (0 !== V || null !== a && 0 !== (a.flags & 64))
            for (a = b.child; null !== a; ) {
              g2 = ih(a);
              if (null !== g2) {
                b.flags |= 64;
                Fi(d, false);
                f2 = g2.updateQueue;
                null !== f2 && (b.updateQueue = f2, b.flags |= 4);
                null === d.lastEffect && (b.firstEffect = null);
                b.lastEffect = d.lastEffect;
                d = c;
                for (c = b.child; null !== c; )
                  f2 = c, a = d, f2.flags &= 2, f2.nextEffect = null, f2.firstEffect = null, f2.lastEffect = null, g2 = f2.alternate, null === g2 ? (f2.childLanes = 0, f2.lanes = a, f2.child = null, f2.memoizedProps = null, f2.memoizedState = null, f2.updateQueue = null, f2.dependencies = null, f2.stateNode = null) : (f2.childLanes = g2.childLanes, f2.lanes = g2.lanes, f2.child = g2.child, f2.memoizedProps = g2.memoizedProps, f2.memoizedState = g2.memoizedState, f2.updateQueue = g2.updateQueue, f2.type = g2.type, a = g2.dependencies, f2.dependencies = null === a ? null : { lanes: a.lanes, firstContext: a.firstContext }), c = c.sibling;
                I(P, P.current & 1 | 2);
                return b.child;
              }
              a = a.sibling;
            }
          null !== d.tail && O() > Ji && (b.flags |= 64, f2 = true, Fi(d, false), b.lanes = 33554432);
        }
      else {
        if (!f2)
          if (a = ih(g2), null !== a) {
            if (b.flags |= 64, f2 = true, c = a.updateQueue, null !== c && (b.updateQueue = c, b.flags |= 4), Fi(d, true), null === d.tail && "hidden" === d.tailMode && !g2.alternate && !lh)
              return b = b.lastEffect = d.lastEffect, null !== b && (b.nextEffect = null), null;
          } else
            2 * O() - d.renderingStartTime > Ji && 1073741824 !== c && (b.flags |= 64, f2 = true, Fi(d, false), b.lanes = 33554432);
        d.isBackwards ? (g2.sibling = b.child, b.child = g2) : (c = d.last, null !== c ? c.sibling = g2 : b.child = g2, d.last = g2);
      }
      return null !== d.tail ? (c = d.tail, d.rendering = c, d.tail = c.sibling, d.lastEffect = b.lastEffect, d.renderingStartTime = O(), c.sibling = null, b = P.current, I(P, f2 ? b & 1 | 2 : b & 1), c) : null;
    case 23:
    case 24:
      return Ki(), null !== a && null !== a.memoizedState !== (null !== b.memoizedState) && "unstable-defer-without-hiding" !== d.mode && (b.flags |= 4), null;
  }
  throw Error(y(156, b.tag));
}
function Li(a) {
  switch (a.tag) {
    case 1:
      Ff(a.type) && Gf();
      var b = a.flags;
      return b & 4096 ? (a.flags = b & -4097 | 64, a) : null;
    case 3:
      fh();
      H(N);
      H(M);
      uh();
      b = a.flags;
      if (0 !== (b & 64))
        throw Error(y(285));
      a.flags = b & -4097 | 64;
      return a;
    case 5:
      return hh(a), null;
    case 13:
      return H(P), b = a.flags, b & 4096 ? (a.flags = b & -4097 | 64, a) : null;
    case 19:
      return H(P), null;
    case 4:
      return fh(), null;
    case 10:
      return rg(a), null;
    case 23:
    case 24:
      return Ki(), null;
    default:
      return null;
  }
}
function Mi(a, b) {
  try {
    var c = "", d = b;
    do
      c += Qa(d), d = d.return;
    while (d);
    var e = c;
  } catch (f2) {
    e = "\nError generating stack: " + f2.message + "\n" + f2.stack;
  }
  return { value: a, source: b, stack: e };
}
function Ni(a, b) {
  try {
    console.error(b.value);
  } catch (c) {
    setTimeout(function() {
      throw c;
    });
  }
}
var Oi = "function" === typeof WeakMap ? WeakMap : Map;
function Pi(a, b, c) {
  c = zg(-1, c);
  c.tag = 3;
  c.payload = { element: null };
  var d = b.value;
  c.callback = function() {
    Qi || (Qi = true, Ri = d);
    Ni(a, b);
  };
  return c;
}
function Si(a, b, c) {
  c = zg(-1, c);
  c.tag = 3;
  var d = a.type.getDerivedStateFromError;
  if ("function" === typeof d) {
    var e = b.value;
    c.payload = function() {
      Ni(a, b);
      return d(e);
    };
  }
  var f2 = a.stateNode;
  null !== f2 && "function" === typeof f2.componentDidCatch && (c.callback = function() {
    "function" !== typeof d && (null === Ti ? Ti = /* @__PURE__ */ new Set([this]) : Ti.add(this), Ni(a, b));
    var c2 = b.stack;
    this.componentDidCatch(b.value, { componentStack: null !== c2 ? c2 : "" });
  });
  return c;
}
var Ui = "function" === typeof WeakSet ? WeakSet : Set;
function Vi(a) {
  var b = a.ref;
  if (null !== b)
    if ("function" === typeof b)
      try {
        b(null);
      } catch (c) {
        Wi(a, c);
      }
    else
      b.current = null;
}
function Xi(a, b) {
  switch (b.tag) {
    case 0:
    case 11:
    case 15:
    case 22:
      return;
    case 1:
      if (b.flags & 256 && null !== a) {
        var c = a.memoizedProps, d = a.memoizedState;
        a = b.stateNode;
        b = a.getSnapshotBeforeUpdate(b.elementType === b.type ? c : lg(b.type, c), d);
        a.__reactInternalSnapshotBeforeUpdate = b;
      }
      return;
    case 3:
      b.flags & 256 && qf(b.stateNode.containerInfo);
      return;
    case 5:
    case 6:
    case 4:
    case 17:
      return;
  }
  throw Error(y(163));
}
function Yi(a, b, c) {
  switch (c.tag) {
    case 0:
    case 11:
    case 15:
    case 22:
      b = c.updateQueue;
      b = null !== b ? b.lastEffect : null;
      if (null !== b) {
        a = b = b.next;
        do {
          if (3 === (a.tag & 3)) {
            var d = a.create;
            a.destroy = d();
          }
          a = a.next;
        } while (a !== b);
      }
      b = c.updateQueue;
      b = null !== b ? b.lastEffect : null;
      if (null !== b) {
        a = b = b.next;
        do {
          var e = a;
          d = e.next;
          e = e.tag;
          0 !== (e & 4) && 0 !== (e & 1) && (Zi(c, a), $i(c, a));
          a = d;
        } while (a !== b);
      }
      return;
    case 1:
      a = c.stateNode;
      c.flags & 4 && (null === b ? a.componentDidMount() : (d = c.elementType === c.type ? b.memoizedProps : lg(c.type, b.memoizedProps), a.componentDidUpdate(
        d,
        b.memoizedState,
        a.__reactInternalSnapshotBeforeUpdate
      )));
      b = c.updateQueue;
      null !== b && Eg(c, b, a);
      return;
    case 3:
      b = c.updateQueue;
      if (null !== b) {
        a = null;
        if (null !== c.child)
          switch (c.child.tag) {
            case 5:
              a = c.child.stateNode;
              break;
            case 1:
              a = c.child.stateNode;
          }
        Eg(c, b, a);
      }
      return;
    case 5:
      a = c.stateNode;
      null === b && c.flags & 4 && mf(c.type, c.memoizedProps) && a.focus();
      return;
    case 6:
      return;
    case 4:
      return;
    case 12:
      return;
    case 13:
      null === c.memoizedState && (c = c.alternate, null !== c && (c = c.memoizedState, null !== c && (c = c.dehydrated, null !== c && Cc(c))));
      return;
    case 19:
    case 17:
    case 20:
    case 21:
    case 23:
    case 24:
      return;
  }
  throw Error(y(163));
}
function aj(a, b) {
  for (var c = a; ; ) {
    if (5 === c.tag) {
      var d = c.stateNode;
      if (b)
        d = d.style, "function" === typeof d.setProperty ? d.setProperty("display", "none", "important") : d.display = "none";
      else {
        d = c.stateNode;
        var e = c.memoizedProps.style;
        e = void 0 !== e && null !== e && e.hasOwnProperty("display") ? e.display : null;
        d.style.display = sb("display", e);
      }
    } else if (6 === c.tag)
      c.stateNode.nodeValue = b ? "" : c.memoizedProps;
    else if ((23 !== c.tag && 24 !== c.tag || null === c.memoizedState || c === a) && null !== c.child) {
      c.child.return = c;
      c = c.child;
      continue;
    }
    if (c === a)
      break;
    for (; null === c.sibling; ) {
      if (null === c.return || c.return === a)
        return;
      c = c.return;
    }
    c.sibling.return = c.return;
    c = c.sibling;
  }
}
function bj(a, b) {
  if (Mf && "function" === typeof Mf.onCommitFiberUnmount)
    try {
      Mf.onCommitFiberUnmount(Lf, b);
    } catch (f2) {
    }
  switch (b.tag) {
    case 0:
    case 11:
    case 14:
    case 15:
    case 22:
      a = b.updateQueue;
      if (null !== a && (a = a.lastEffect, null !== a)) {
        var c = a = a.next;
        do {
          var d = c, e = d.destroy;
          d = d.tag;
          if (void 0 !== e)
            if (0 !== (d & 4))
              Zi(b, c);
            else {
              d = b;
              try {
                e();
              } catch (f2) {
                Wi(d, f2);
              }
            }
          c = c.next;
        } while (c !== a);
      }
      break;
    case 1:
      Vi(b);
      a = b.stateNode;
      if ("function" === typeof a.componentWillUnmount)
        try {
          a.props = b.memoizedProps, a.state = b.memoizedState, a.componentWillUnmount();
        } catch (f2) {
          Wi(
            b,
            f2
          );
        }
      break;
    case 5:
      Vi(b);
      break;
    case 4:
      cj(a, b);
  }
}
function dj(a) {
  a.alternate = null;
  a.child = null;
  a.dependencies = null;
  a.firstEffect = null;
  a.lastEffect = null;
  a.memoizedProps = null;
  a.memoizedState = null;
  a.pendingProps = null;
  a.return = null;
  a.updateQueue = null;
}
function ej(a) {
  return 5 === a.tag || 3 === a.tag || 4 === a.tag;
}
function fj(a) {
  a: {
    for (var b = a.return; null !== b; ) {
      if (ej(b))
        break a;
      b = b.return;
    }
    throw Error(y(160));
  }
  var c = b;
  b = c.stateNode;
  switch (c.tag) {
    case 5:
      var d = false;
      break;
    case 3:
      b = b.containerInfo;
      d = true;
      break;
    case 4:
      b = b.containerInfo;
      d = true;
      break;
    default:
      throw Error(y(161));
  }
  c.flags & 16 && (pb(b, ""), c.flags &= -17);
  a:
    b:
      for (c = a; ; ) {
        for (; null === c.sibling; ) {
          if (null === c.return || ej(c.return)) {
            c = null;
            break a;
          }
          c = c.return;
        }
        c.sibling.return = c.return;
        for (c = c.sibling; 5 !== c.tag && 6 !== c.tag && 18 !== c.tag; ) {
          if (c.flags & 2)
            continue b;
          if (null === c.child || 4 === c.tag)
            continue b;
          else
            c.child.return = c, c = c.child;
        }
        if (!(c.flags & 2)) {
          c = c.stateNode;
          break a;
        }
      }
  d ? gj(a, c, b) : hj(a, c, b);
}
function gj(a, b, c) {
  var d = a.tag, e = 5 === d || 6 === d;
  if (e)
    a = e ? a.stateNode : a.stateNode.instance, b ? 8 === c.nodeType ? c.parentNode.insertBefore(a, b) : c.insertBefore(a, b) : (8 === c.nodeType ? (b = c.parentNode, b.insertBefore(a, c)) : (b = c, b.appendChild(a)), c = c._reactRootContainer, null !== c && void 0 !== c || null !== b.onclick || (b.onclick = jf));
  else if (4 !== d && (a = a.child, null !== a))
    for (gj(a, b, c), a = a.sibling; null !== a; )
      gj(a, b, c), a = a.sibling;
}
function hj(a, b, c) {
  var d = a.tag, e = 5 === d || 6 === d;
  if (e)
    a = e ? a.stateNode : a.stateNode.instance, b ? c.insertBefore(a, b) : c.appendChild(a);
  else if (4 !== d && (a = a.child, null !== a))
    for (hj(a, b, c), a = a.sibling; null !== a; )
      hj(a, b, c), a = a.sibling;
}
function cj(a, b) {
  for (var c = b, d = false, e, f2; ; ) {
    if (!d) {
      d = c.return;
      a:
        for (; ; ) {
          if (null === d)
            throw Error(y(160));
          e = d.stateNode;
          switch (d.tag) {
            case 5:
              f2 = false;
              break a;
            case 3:
              e = e.containerInfo;
              f2 = true;
              break a;
            case 4:
              e = e.containerInfo;
              f2 = true;
              break a;
          }
          d = d.return;
        }
      d = true;
    }
    if (5 === c.tag || 6 === c.tag) {
      a:
        for (var g2 = a, h2 = c, k = h2; ; )
          if (bj(g2, k), null !== k.child && 4 !== k.tag)
            k.child.return = k, k = k.child;
          else {
            if (k === h2)
              break a;
            for (; null === k.sibling; ) {
              if (null === k.return || k.return === h2)
                break a;
              k = k.return;
            }
            k.sibling.return = k.return;
            k = k.sibling;
          }
      f2 ? (g2 = e, h2 = c.stateNode, 8 === g2.nodeType ? g2.parentNode.removeChild(h2) : g2.removeChild(h2)) : e.removeChild(c.stateNode);
    } else if (4 === c.tag) {
      if (null !== c.child) {
        e = c.stateNode.containerInfo;
        f2 = true;
        c.child.return = c;
        c = c.child;
        continue;
      }
    } else if (bj(a, c), null !== c.child) {
      c.child.return = c;
      c = c.child;
      continue;
    }
    if (c === b)
      break;
    for (; null === c.sibling; ) {
      if (null === c.return || c.return === b)
        return;
      c = c.return;
      4 === c.tag && (d = false);
    }
    c.sibling.return = c.return;
    c = c.sibling;
  }
}
function ij(a, b) {
  switch (b.tag) {
    case 0:
    case 11:
    case 14:
    case 15:
    case 22:
      var c = b.updateQueue;
      c = null !== c ? c.lastEffect : null;
      if (null !== c) {
        var d = c = c.next;
        do
          3 === (d.tag & 3) && (a = d.destroy, d.destroy = void 0, void 0 !== a && a()), d = d.next;
        while (d !== c);
      }
      return;
    case 1:
      return;
    case 5:
      c = b.stateNode;
      if (null != c) {
        d = b.memoizedProps;
        var e = null !== a ? a.memoizedProps : d;
        a = b.type;
        var f2 = b.updateQueue;
        b.updateQueue = null;
        if (null !== f2) {
          c[xf] = d;
          "input" === a && "radio" === d.type && null != d.name && $a(c, d);
          wb(a, e);
          b = wb(a, d);
          for (e = 0; e < f2.length; e += 2) {
            var g2 = f2[e], h2 = f2[e + 1];
            "style" === g2 ? tb(c, h2) : "dangerouslySetInnerHTML" === g2 ? ob(c, h2) : "children" === g2 ? pb(c, h2) : qa(c, g2, h2, b);
          }
          switch (a) {
            case "input":
              ab(c, d);
              break;
            case "textarea":
              ib(c, d);
              break;
            case "select":
              a = c._wrapperState.wasMultiple, c._wrapperState.wasMultiple = !!d.multiple, f2 = d.value, null != f2 ? fb(c, !!d.multiple, f2, false) : a !== !!d.multiple && (null != d.defaultValue ? fb(c, !!d.multiple, d.defaultValue, true) : fb(c, !!d.multiple, d.multiple ? [] : "", false));
          }
        }
      }
      return;
    case 6:
      if (null === b.stateNode)
        throw Error(y(162));
      b.stateNode.nodeValue = b.memoizedProps;
      return;
    case 3:
      c = b.stateNode;
      c.hydrate && (c.hydrate = false, Cc(c.containerInfo));
      return;
    case 12:
      return;
    case 13:
      null !== b.memoizedState && (jj = O(), aj(b.child, true));
      kj(b);
      return;
    case 19:
      kj(b);
      return;
    case 17:
      return;
    case 23:
    case 24:
      aj(b, null !== b.memoizedState);
      return;
  }
  throw Error(y(163));
}
function kj(a) {
  var b = a.updateQueue;
  if (null !== b) {
    a.updateQueue = null;
    var c = a.stateNode;
    null === c && (c = a.stateNode = new Ui());
    b.forEach(function(b2) {
      var d = lj.bind(null, a, b2);
      c.has(b2) || (c.add(b2), b2.then(d, d));
    });
  }
}
function mj(a, b) {
  return null !== a && (a = a.memoizedState, null === a || null !== a.dehydrated) ? (b = b.memoizedState, null !== b && null === b.dehydrated) : false;
}
var nj = Math.ceil, oj = ra.ReactCurrentDispatcher, pj = ra.ReactCurrentOwner, X = 0, U = null, Y = null, W = 0, qj = 0, rj = Bf(0), V = 0, sj = null, tj = 0, Dg = 0, Hi = 0, uj = 0, vj = null, jj = 0, Ji = Infinity;
function wj() {
  Ji = O() + 500;
}
var Z = null, Qi = false, Ri = null, Ti = null, xj = false, yj = null, zj = 90, Aj = [], Bj = [], Cj = null, Dj = 0, Ej = null, Fj = -1, Gj = 0, Hj = 0, Ij = null, Jj = false;
function Hg() {
  return 0 !== (X & 48) ? O() : -1 !== Fj ? Fj : Fj = O();
}
function Ig(a) {
  a = a.mode;
  if (0 === (a & 2))
    return 1;
  if (0 === (a & 4))
    return 99 === eg() ? 1 : 2;
  0 === Gj && (Gj = tj);
  if (0 !== kg.transition) {
    0 !== Hj && (Hj = null !== vj ? vj.pendingLanes : 0);
    a = Gj;
    var b = 4186112 & ~Hj;
    b &= -b;
    0 === b && (a = 4186112 & ~a, b = a & -a, 0 === b && (b = 8192));
    return b;
  }
  a = eg();
  0 !== (X & 4) && 98 === a ? a = Xc(12, Gj) : (a = Sc(a), a = Xc(a, Gj));
  return a;
}
function Jg(a, b, c) {
  if (50 < Dj)
    throw Dj = 0, Ej = null, Error(y(185));
  a = Kj(a, b);
  if (null === a)
    return null;
  $c(a, b, c);
  a === U && (Hi |= b, 4 === V && Ii(a, W));
  var d = eg();
  1 === b ? 0 !== (X & 8) && 0 === (X & 48) ? Lj(a) : (Mj(a, c), 0 === X && (wj(), ig())) : (0 === (X & 4) || 98 !== d && 99 !== d || (null === Cj ? Cj = /* @__PURE__ */ new Set([a]) : Cj.add(a)), Mj(a, c));
  vj = a;
}
function Kj(a, b) {
  a.lanes |= b;
  var c = a.alternate;
  null !== c && (c.lanes |= b);
  c = a;
  for (a = a.return; null !== a; )
    a.childLanes |= b, c = a.alternate, null !== c && (c.childLanes |= b), c = a, a = a.return;
  return 3 === c.tag ? c.stateNode : null;
}
function Mj(a, b) {
  for (var c = a.callbackNode, d = a.suspendedLanes, e = a.pingedLanes, f2 = a.expirationTimes, g2 = a.pendingLanes; 0 < g2; ) {
    var h2 = 31 - Vc(g2), k = 1 << h2, l2 = f2[h2];
    if (-1 === l2) {
      if (0 === (k & d) || 0 !== (k & e)) {
        l2 = b;
        Rc(k);
        var n2 = F;
        f2[h2] = 10 <= n2 ? l2 + 250 : 6 <= n2 ? l2 + 5e3 : -1;
      }
    } else
      l2 <= b && (a.expiredLanes |= k);
    g2 &= ~k;
  }
  d = Uc(a, a === U ? W : 0);
  b = F;
  if (0 === d)
    null !== c && (c !== Zf && Pf(c), a.callbackNode = null, a.callbackPriority = 0);
  else {
    if (null !== c) {
      if (a.callbackPriority === b)
        return;
      c !== Zf && Pf(c);
    }
    15 === b ? (c = Lj.bind(null, a), null === ag ? (ag = [c], bg = Of(Uf, jg)) : ag.push(c), c = Zf) : 14 === b ? c = hg(99, Lj.bind(null, a)) : (c = Tc(b), c = hg(c, Nj.bind(null, a)));
    a.callbackPriority = b;
    a.callbackNode = c;
  }
}
function Nj(a) {
  Fj = -1;
  Hj = Gj = 0;
  if (0 !== (X & 48))
    throw Error(y(327));
  var b = a.callbackNode;
  if (Oj() && a.callbackNode !== b)
    return null;
  var c = Uc(a, a === U ? W : 0);
  if (0 === c)
    return null;
  var d = c;
  var e = X;
  X |= 16;
  var f2 = Pj();
  if (U !== a || W !== d)
    wj(), Qj(a, d);
  do
    try {
      Rj();
      break;
    } catch (h2) {
      Sj(a, h2);
    }
  while (1);
  qg();
  oj.current = f2;
  X = e;
  null !== Y ? d = 0 : (U = null, W = 0, d = V);
  if (0 !== (tj & Hi))
    Qj(a, 0);
  else if (0 !== d) {
    2 === d && (X |= 64, a.hydrate && (a.hydrate = false, qf(a.containerInfo)), c = Wc(a), 0 !== c && (d = Tj(a, c)));
    if (1 === d)
      throw b = sj, Qj(a, 0), Ii(a, c), Mj(a, O()), b;
    a.finishedWork = a.current.alternate;
    a.finishedLanes = c;
    switch (d) {
      case 0:
      case 1:
        throw Error(y(345));
      case 2:
        Uj(a);
        break;
      case 3:
        Ii(a, c);
        if ((c & 62914560) === c && (d = jj + 500 - O(), 10 < d)) {
          if (0 !== Uc(a, 0))
            break;
          e = a.suspendedLanes;
          if ((e & c) !== c) {
            Hg();
            a.pingedLanes |= a.suspendedLanes & e;
            break;
          }
          a.timeoutHandle = of(Uj.bind(null, a), d);
          break;
        }
        Uj(a);
        break;
      case 4:
        Ii(a, c);
        if ((c & 4186112) === c)
          break;
        d = a.eventTimes;
        for (e = -1; 0 < c; ) {
          var g2 = 31 - Vc(c);
          f2 = 1 << g2;
          g2 = d[g2];
          g2 > e && (e = g2);
          c &= ~f2;
        }
        c = e;
        c = O() - c;
        c = (120 > c ? 120 : 480 > c ? 480 : 1080 > c ? 1080 : 1920 > c ? 1920 : 3e3 > c ? 3e3 : 4320 > c ? 4320 : 1960 * nj(c / 1960)) - c;
        if (10 < c) {
          a.timeoutHandle = of(Uj.bind(null, a), c);
          break;
        }
        Uj(a);
        break;
      case 5:
        Uj(a);
        break;
      default:
        throw Error(y(329));
    }
  }
  Mj(a, O());
  return a.callbackNode === b ? Nj.bind(null, a) : null;
}
function Ii(a, b) {
  b &= ~uj;
  b &= ~Hi;
  a.suspendedLanes |= b;
  a.pingedLanes &= ~b;
  for (a = a.expirationTimes; 0 < b; ) {
    var c = 31 - Vc(b), d = 1 << c;
    a[c] = -1;
    b &= ~d;
  }
}
function Lj(a) {
  if (0 !== (X & 48))
    throw Error(y(327));
  Oj();
  if (a === U && 0 !== (a.expiredLanes & W)) {
    var b = W;
    var c = Tj(a, b);
    0 !== (tj & Hi) && (b = Uc(a, b), c = Tj(a, b));
  } else
    b = Uc(a, 0), c = Tj(a, b);
  0 !== a.tag && 2 === c && (X |= 64, a.hydrate && (a.hydrate = false, qf(a.containerInfo)), b = Wc(a), 0 !== b && (c = Tj(a, b)));
  if (1 === c)
    throw c = sj, Qj(a, 0), Ii(a, b), Mj(a, O()), c;
  a.finishedWork = a.current.alternate;
  a.finishedLanes = b;
  Uj(a);
  Mj(a, O());
  return null;
}
function Vj() {
  if (null !== Cj) {
    var a = Cj;
    Cj = null;
    a.forEach(function(a2) {
      a2.expiredLanes |= 24 & a2.pendingLanes;
      Mj(a2, O());
    });
  }
  ig();
}
function Wj(a, b) {
  var c = X;
  X |= 1;
  try {
    return a(b);
  } finally {
    X = c, 0 === X && (wj(), ig());
  }
}
function Xj(a, b) {
  var c = X;
  X &= -2;
  X |= 8;
  try {
    return a(b);
  } finally {
    X = c, 0 === X && (wj(), ig());
  }
}
function ni(a, b) {
  I(rj, qj);
  qj |= b;
  tj |= b;
}
function Ki() {
  qj = rj.current;
  H(rj);
}
function Qj(a, b) {
  a.finishedWork = null;
  a.finishedLanes = 0;
  var c = a.timeoutHandle;
  -1 !== c && (a.timeoutHandle = -1, pf(c));
  if (null !== Y)
    for (c = Y.return; null !== c; ) {
      var d = c;
      switch (d.tag) {
        case 1:
          d = d.type.childContextTypes;
          null !== d && void 0 !== d && Gf();
          break;
        case 3:
          fh();
          H(N);
          H(M);
          uh();
          break;
        case 5:
          hh(d);
          break;
        case 4:
          fh();
          break;
        case 13:
          H(P);
          break;
        case 19:
          H(P);
          break;
        case 10:
          rg(d);
          break;
        case 23:
        case 24:
          Ki();
      }
      c = c.return;
    }
  U = a;
  Y = Tg(a.current, null);
  W = qj = tj = b;
  V = 0;
  sj = null;
  uj = Hi = Dg = 0;
}
function Sj(a, b) {
  do {
    var c = Y;
    try {
      qg();
      vh.current = Gh;
      if (yh) {
        for (var d = R.memoizedState; null !== d; ) {
          var e = d.queue;
          null !== e && (e.pending = null);
          d = d.next;
        }
        yh = false;
      }
      xh = 0;
      T = S = R = null;
      zh = false;
      pj.current = null;
      if (null === c || null === c.return) {
        V = 1;
        sj = b;
        Y = null;
        break;
      }
      a: {
        var f2 = a, g2 = c.return, h2 = c, k = b;
        b = W;
        h2.flags |= 2048;
        h2.firstEffect = h2.lastEffect = null;
        if (null !== k && "object" === typeof k && "function" === typeof k.then) {
          var l2 = k;
          if (0 === (h2.mode & 2)) {
            var n2 = h2.alternate;
            n2 ? (h2.updateQueue = n2.updateQueue, h2.memoizedState = n2.memoizedState, h2.lanes = n2.lanes) : (h2.updateQueue = null, h2.memoizedState = null);
          }
          var A2 = 0 !== (P.current & 1), p2 = g2;
          do {
            var C2;
            if (C2 = 13 === p2.tag) {
              var x2 = p2.memoizedState;
              if (null !== x2)
                C2 = null !== x2.dehydrated ? true : false;
              else {
                var w2 = p2.memoizedProps;
                C2 = void 0 === w2.fallback ? false : true !== w2.unstable_avoidThisFallback ? true : A2 ? false : true;
              }
            }
            if (C2) {
              var z2 = p2.updateQueue;
              if (null === z2) {
                var u2 = /* @__PURE__ */ new Set();
                u2.add(l2);
                p2.updateQueue = u2;
              } else
                z2.add(l2);
              if (0 === (p2.mode & 2)) {
                p2.flags |= 64;
                h2.flags |= 16384;
                h2.flags &= -2981;
                if (1 === h2.tag)
                  if (null === h2.alternate)
                    h2.tag = 17;
                  else {
                    var t2 = zg(-1, 1);
                    t2.tag = 2;
                    Ag(h2, t2);
                  }
                h2.lanes |= 1;
                break a;
              }
              k = void 0;
              h2 = b;
              var q2 = f2.pingCache;
              null === q2 ? (q2 = f2.pingCache = new Oi(), k = /* @__PURE__ */ new Set(), q2.set(l2, k)) : (k = q2.get(l2), void 0 === k && (k = /* @__PURE__ */ new Set(), q2.set(l2, k)));
              if (!k.has(h2)) {
                k.add(h2);
                var v2 = Yj.bind(null, f2, l2, h2);
                l2.then(v2, v2);
              }
              p2.flags |= 4096;
              p2.lanes = b;
              break a;
            }
            p2 = p2.return;
          } while (null !== p2);
          k = Error((Ra(h2.type) || "A React component") + " suspended while rendering, but no fallback UI was specified.\n\nAdd a <Suspense fallback=...> component higher in the tree to provide a loading indicator or placeholder to display.");
        }
        5 !== V && (V = 2);
        k = Mi(k, h2);
        p2 = g2;
        do {
          switch (p2.tag) {
            case 3:
              f2 = k;
              p2.flags |= 4096;
              b &= -b;
              p2.lanes |= b;
              var J2 = Pi(p2, f2, b);
              Bg(p2, J2);
              break a;
            case 1:
              f2 = k;
              var K2 = p2.type, Q2 = p2.stateNode;
              if (0 === (p2.flags & 64) && ("function" === typeof K2.getDerivedStateFromError || null !== Q2 && "function" === typeof Q2.componentDidCatch && (null === Ti || !Ti.has(Q2)))) {
                p2.flags |= 4096;
                b &= -b;
                p2.lanes |= b;
                var L2 = Si(p2, f2, b);
                Bg(p2, L2);
                break a;
              }
          }
          p2 = p2.return;
        } while (null !== p2);
      }
      Zj(c);
    } catch (va) {
      b = va;
      Y === c && null !== c && (Y = c = c.return);
      continue;
    }
    break;
  } while (1);
}
function Pj() {
  var a = oj.current;
  oj.current = Gh;
  return null === a ? Gh : a;
}
function Tj(a, b) {
  var c = X;
  X |= 16;
  var d = Pj();
  U === a && W === b || Qj(a, b);
  do
    try {
      ak();
      break;
    } catch (e) {
      Sj(a, e);
    }
  while (1);
  qg();
  X = c;
  oj.current = d;
  if (null !== Y)
    throw Error(y(261));
  U = null;
  W = 0;
  return V;
}
function ak() {
  for (; null !== Y; )
    bk(Y);
}
function Rj() {
  for (; null !== Y && !Qf(); )
    bk(Y);
}
function bk(a) {
  var b = ck(a.alternate, a, qj);
  a.memoizedProps = a.pendingProps;
  null === b ? Zj(a) : Y = b;
  pj.current = null;
}
function Zj(a) {
  var b = a;
  do {
    var c = b.alternate;
    a = b.return;
    if (0 === (b.flags & 2048)) {
      c = Gi(c, b, qj);
      if (null !== c) {
        Y = c;
        return;
      }
      c = b;
      if (24 !== c.tag && 23 !== c.tag || null === c.memoizedState || 0 !== (qj & 1073741824) || 0 === (c.mode & 4)) {
        for (var d = 0, e = c.child; null !== e; )
          d |= e.lanes | e.childLanes, e = e.sibling;
        c.childLanes = d;
      }
      null !== a && 0 === (a.flags & 2048) && (null === a.firstEffect && (a.firstEffect = b.firstEffect), null !== b.lastEffect && (null !== a.lastEffect && (a.lastEffect.nextEffect = b.firstEffect), a.lastEffect = b.lastEffect), 1 < b.flags && (null !== a.lastEffect ? a.lastEffect.nextEffect = b : a.firstEffect = b, a.lastEffect = b));
    } else {
      c = Li(b);
      if (null !== c) {
        c.flags &= 2047;
        Y = c;
        return;
      }
      null !== a && (a.firstEffect = a.lastEffect = null, a.flags |= 2048);
    }
    b = b.sibling;
    if (null !== b) {
      Y = b;
      return;
    }
    Y = b = a;
  } while (null !== b);
  0 === V && (V = 5);
}
function Uj(a) {
  var b = eg();
  gg(99, dk.bind(null, a, b));
  return null;
}
function dk(a, b) {
  do
    Oj();
  while (null !== yj);
  if (0 !== (X & 48))
    throw Error(y(327));
  var c = a.finishedWork;
  if (null === c)
    return null;
  a.finishedWork = null;
  a.finishedLanes = 0;
  if (c === a.current)
    throw Error(y(177));
  a.callbackNode = null;
  var d = c.lanes | c.childLanes, e = d, f2 = a.pendingLanes & ~e;
  a.pendingLanes = e;
  a.suspendedLanes = 0;
  a.pingedLanes = 0;
  a.expiredLanes &= e;
  a.mutableReadLanes &= e;
  a.entangledLanes &= e;
  e = a.entanglements;
  for (var g2 = a.eventTimes, h2 = a.expirationTimes; 0 < f2; ) {
    var k = 31 - Vc(f2), l2 = 1 << k;
    e[k] = 0;
    g2[k] = -1;
    h2[k] = -1;
    f2 &= ~l2;
  }
  null !== Cj && 0 === (d & 24) && Cj.has(a) && Cj.delete(a);
  a === U && (Y = U = null, W = 0);
  1 < c.flags ? null !== c.lastEffect ? (c.lastEffect.nextEffect = c, d = c.firstEffect) : d = c : d = c.firstEffect;
  if (null !== d) {
    e = X;
    X |= 32;
    pj.current = null;
    kf = fd;
    g2 = Ne();
    if (Oe(g2)) {
      if ("selectionStart" in g2)
        h2 = { start: g2.selectionStart, end: g2.selectionEnd };
      else
        a:
          if (h2 = (h2 = g2.ownerDocument) && h2.defaultView || window, (l2 = h2.getSelection && h2.getSelection()) && 0 !== l2.rangeCount) {
            h2 = l2.anchorNode;
            f2 = l2.anchorOffset;
            k = l2.focusNode;
            l2 = l2.focusOffset;
            try {
              h2.nodeType, k.nodeType;
            } catch (va) {
              h2 = null;
              break a;
            }
            var n2 = 0, A2 = -1, p2 = -1, C2 = 0, x2 = 0, w2 = g2, z2 = null;
            b:
              for (; ; ) {
                for (var u2; ; ) {
                  w2 !== h2 || 0 !== f2 && 3 !== w2.nodeType || (A2 = n2 + f2);
                  w2 !== k || 0 !== l2 && 3 !== w2.nodeType || (p2 = n2 + l2);
                  3 === w2.nodeType && (n2 += w2.nodeValue.length);
                  if (null === (u2 = w2.firstChild))
                    break;
                  z2 = w2;
                  w2 = u2;
                }
                for (; ; ) {
                  if (w2 === g2)
                    break b;
                  z2 === h2 && ++C2 === f2 && (A2 = n2);
                  z2 === k && ++x2 === l2 && (p2 = n2);
                  if (null !== (u2 = w2.nextSibling))
                    break;
                  w2 = z2;
                  z2 = w2.parentNode;
                }
                w2 = u2;
              }
            h2 = -1 === A2 || -1 === p2 ? null : { start: A2, end: p2 };
          } else
            h2 = null;
      h2 = h2 || { start: 0, end: 0 };
    } else
      h2 = null;
    lf = { focusedElem: g2, selectionRange: h2 };
    fd = false;
    Ij = null;
    Jj = false;
    Z = d;
    do
      try {
        ek();
      } catch (va) {
        if (null === Z)
          throw Error(y(330));
        Wi(Z, va);
        Z = Z.nextEffect;
      }
    while (null !== Z);
    Ij = null;
    Z = d;
    do
      try {
        for (g2 = a; null !== Z; ) {
          var t2 = Z.flags;
          t2 & 16 && pb(Z.stateNode, "");
          if (t2 & 128) {
            var q2 = Z.alternate;
            if (null !== q2) {
              var v2 = q2.ref;
              null !== v2 && ("function" === typeof v2 ? v2(null) : v2.current = null);
            }
          }
          switch (t2 & 1038) {
            case 2:
              fj(Z);
              Z.flags &= -3;
              break;
            case 6:
              fj(Z);
              Z.flags &= -3;
              ij(Z.alternate, Z);
              break;
            case 1024:
              Z.flags &= -1025;
              break;
            case 1028:
              Z.flags &= -1025;
              ij(Z.alternate, Z);
              break;
            case 4:
              ij(Z.alternate, Z);
              break;
            case 8:
              h2 = Z;
              cj(g2, h2);
              var J2 = h2.alternate;
              dj(h2);
              null !== J2 && dj(J2);
          }
          Z = Z.nextEffect;
        }
      } catch (va) {
        if (null === Z)
          throw Error(y(330));
        Wi(Z, va);
        Z = Z.nextEffect;
      }
    while (null !== Z);
    v2 = lf;
    q2 = Ne();
    t2 = v2.focusedElem;
    g2 = v2.selectionRange;
    if (q2 !== t2 && t2 && t2.ownerDocument && Me(t2.ownerDocument.documentElement, t2)) {
      null !== g2 && Oe(t2) && (q2 = g2.start, v2 = g2.end, void 0 === v2 && (v2 = q2), "selectionStart" in t2 ? (t2.selectionStart = q2, t2.selectionEnd = Math.min(v2, t2.value.length)) : (v2 = (q2 = t2.ownerDocument || document) && q2.defaultView || window, v2.getSelection && (v2 = v2.getSelection(), h2 = t2.textContent.length, J2 = Math.min(g2.start, h2), g2 = void 0 === g2.end ? J2 : Math.min(g2.end, h2), !v2.extend && J2 > g2 && (h2 = g2, g2 = J2, J2 = h2), h2 = Le(t2, J2), f2 = Le(t2, g2), h2 && f2 && (1 !== v2.rangeCount || v2.anchorNode !== h2.node || v2.anchorOffset !== h2.offset || v2.focusNode !== f2.node || v2.focusOffset !== f2.offset) && (q2 = q2.createRange(), q2.setStart(h2.node, h2.offset), v2.removeAllRanges(), J2 > g2 ? (v2.addRange(q2), v2.extend(f2.node, f2.offset)) : (q2.setEnd(f2.node, f2.offset), v2.addRange(q2))))));
      q2 = [];
      for (v2 = t2; v2 = v2.parentNode; )
        1 === v2.nodeType && q2.push({ element: v2, left: v2.scrollLeft, top: v2.scrollTop });
      "function" === typeof t2.focus && t2.focus();
      for (t2 = 0; t2 < q2.length; t2++)
        v2 = q2[t2], v2.element.scrollLeft = v2.left, v2.element.scrollTop = v2.top;
    }
    fd = !!kf;
    lf = kf = null;
    a.current = c;
    Z = d;
    do
      try {
        for (t2 = a; null !== Z; ) {
          var K2 = Z.flags;
          K2 & 36 && Yi(t2, Z.alternate, Z);
          if (K2 & 128) {
            q2 = void 0;
            var Q2 = Z.ref;
            if (null !== Q2) {
              var L2 = Z.stateNode;
              switch (Z.tag) {
                case 5:
                  q2 = L2;
                  break;
                default:
                  q2 = L2;
              }
              "function" === typeof Q2 ? Q2(q2) : Q2.current = q2;
            }
          }
          Z = Z.nextEffect;
        }
      } catch (va) {
        if (null === Z)
          throw Error(y(330));
        Wi(Z, va);
        Z = Z.nextEffect;
      }
    while (null !== Z);
    Z = null;
    $f();
    X = e;
  } else
    a.current = c;
  if (xj)
    xj = false, yj = a, zj = b;
  else
    for (Z = d; null !== Z; )
      b = Z.nextEffect, Z.nextEffect = null, Z.flags & 8 && (K2 = Z, K2.sibling = null, K2.stateNode = null), Z = b;
  d = a.pendingLanes;
  0 === d && (Ti = null);
  1 === d ? a === Ej ? Dj++ : (Dj = 0, Ej = a) : Dj = 0;
  c = c.stateNode;
  if (Mf && "function" === typeof Mf.onCommitFiberRoot)
    try {
      Mf.onCommitFiberRoot(Lf, c, void 0, 64 === (c.current.flags & 64));
    } catch (va) {
    }
  Mj(a, O());
  if (Qi)
    throw Qi = false, a = Ri, Ri = null, a;
  if (0 !== (X & 8))
    return null;
  ig();
  return null;
}
function ek() {
  for (; null !== Z; ) {
    var a = Z.alternate;
    Jj || null === Ij || (0 !== (Z.flags & 8) ? dc(Z, Ij) && (Jj = true) : 13 === Z.tag && mj(a, Z) && dc(Z, Ij) && (Jj = true));
    var b = Z.flags;
    0 !== (b & 256) && Xi(a, Z);
    0 === (b & 512) || xj || (xj = true, hg(97, function() {
      Oj();
      return null;
    }));
    Z = Z.nextEffect;
  }
}
function Oj() {
  if (90 !== zj) {
    var a = 97 < zj ? 97 : zj;
    zj = 90;
    return gg(a, fk);
  }
  return false;
}
function $i(a, b) {
  Aj.push(b, a);
  xj || (xj = true, hg(97, function() {
    Oj();
    return null;
  }));
}
function Zi(a, b) {
  Bj.push(b, a);
  xj || (xj = true, hg(97, function() {
    Oj();
    return null;
  }));
}
function fk() {
  if (null === yj)
    return false;
  var a = yj;
  yj = null;
  if (0 !== (X & 48))
    throw Error(y(331));
  var b = X;
  X |= 32;
  var c = Bj;
  Bj = [];
  for (var d = 0; d < c.length; d += 2) {
    var e = c[d], f2 = c[d + 1], g2 = e.destroy;
    e.destroy = void 0;
    if ("function" === typeof g2)
      try {
        g2();
      } catch (k) {
        if (null === f2)
          throw Error(y(330));
        Wi(f2, k);
      }
  }
  c = Aj;
  Aj = [];
  for (d = 0; d < c.length; d += 2) {
    e = c[d];
    f2 = c[d + 1];
    try {
      var h2 = e.create;
      e.destroy = h2();
    } catch (k) {
      if (null === f2)
        throw Error(y(330));
      Wi(f2, k);
    }
  }
  for (h2 = a.current.firstEffect; null !== h2; )
    a = h2.nextEffect, h2.nextEffect = null, h2.flags & 8 && (h2.sibling = null, h2.stateNode = null), h2 = a;
  X = b;
  ig();
  return true;
}
function gk(a, b, c) {
  b = Mi(c, b);
  b = Pi(a, b, 1);
  Ag(a, b);
  b = Hg();
  a = Kj(a, 1);
  null !== a && ($c(a, 1, b), Mj(a, b));
}
function Wi(a, b) {
  if (3 === a.tag)
    gk(a, a, b);
  else
    for (var c = a.return; null !== c; ) {
      if (3 === c.tag) {
        gk(c, a, b);
        break;
      } else if (1 === c.tag) {
        var d = c.stateNode;
        if ("function" === typeof c.type.getDerivedStateFromError || "function" === typeof d.componentDidCatch && (null === Ti || !Ti.has(d))) {
          a = Mi(b, a);
          var e = Si(c, a, 1);
          Ag(c, e);
          e = Hg();
          c = Kj(c, 1);
          if (null !== c)
            $c(c, 1, e), Mj(c, e);
          else if ("function" === typeof d.componentDidCatch && (null === Ti || !Ti.has(d)))
            try {
              d.componentDidCatch(b, a);
            } catch (f2) {
            }
          break;
        }
      }
      c = c.return;
    }
}
function Yj(a, b, c) {
  var d = a.pingCache;
  null !== d && d.delete(b);
  b = Hg();
  a.pingedLanes |= a.suspendedLanes & c;
  U === a && (W & c) === c && (4 === V || 3 === V && (W & 62914560) === W && 500 > O() - jj ? Qj(a, 0) : uj |= c);
  Mj(a, b);
}
function lj(a, b) {
  var c = a.stateNode;
  null !== c && c.delete(b);
  b = 0;
  0 === b && (b = a.mode, 0 === (b & 2) ? b = 1 : 0 === (b & 4) ? b = 99 === eg() ? 1 : 2 : (0 === Gj && (Gj = tj), b = Yc(62914560 & ~Gj), 0 === b && (b = 4194304)));
  c = Hg();
  a = Kj(a, b);
  null !== a && ($c(a, b, c), Mj(a, c));
}
var ck;
ck = function(a, b, c) {
  var d = b.lanes;
  if (null !== a)
    if (a.memoizedProps !== b.pendingProps || N.current)
      ug = true;
    else if (0 !== (c & d))
      ug = 0 !== (a.flags & 16384) ? true : false;
    else {
      ug = false;
      switch (b.tag) {
        case 3:
          ri(b);
          sh();
          break;
        case 5:
          gh(b);
          break;
        case 1:
          Ff(b.type) && Jf(b);
          break;
        case 4:
          eh(b, b.stateNode.containerInfo);
          break;
        case 10:
          d = b.memoizedProps.value;
          var e = b.type._context;
          I(mg, e._currentValue);
          e._currentValue = d;
          break;
        case 13:
          if (null !== b.memoizedState) {
            if (0 !== (c & b.child.childLanes))
              return ti(a, b, c);
            I(P, P.current & 1);
            b = hi(a, b, c);
            return null !== b ? b.sibling : null;
          }
          I(P, P.current & 1);
          break;
        case 19:
          d = 0 !== (c & b.childLanes);
          if (0 !== (a.flags & 64)) {
            if (d)
              return Ai(a, b, c);
            b.flags |= 64;
          }
          e = b.memoizedState;
          null !== e && (e.rendering = null, e.tail = null, e.lastEffect = null);
          I(P, P.current);
          if (d)
            break;
          else
            return null;
        case 23:
        case 24:
          return b.lanes = 0, mi(a, b, c);
      }
      return hi(a, b, c);
    }
  else
    ug = false;
  b.lanes = 0;
  switch (b.tag) {
    case 2:
      d = b.type;
      null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2);
      a = b.pendingProps;
      e = Ef(b, M.current);
      tg(b, c);
      e = Ch(null, b, d, a, e, c);
      b.flags |= 1;
      if ("object" === typeof e && null !== e && "function" === typeof e.render && void 0 === e.$$typeof) {
        b.tag = 1;
        b.memoizedState = null;
        b.updateQueue = null;
        if (Ff(d)) {
          var f2 = true;
          Jf(b);
        } else
          f2 = false;
        b.memoizedState = null !== e.state && void 0 !== e.state ? e.state : null;
        xg(b);
        var g2 = d.getDerivedStateFromProps;
        "function" === typeof g2 && Gg(b, d, g2, a);
        e.updater = Kg;
        b.stateNode = e;
        e._reactInternals = b;
        Og(b, d, a, c);
        b = qi(null, b, d, true, f2, c);
      } else
        b.tag = 0, fi(null, b, e, c), b = b.child;
      return b;
    case 16:
      e = b.elementType;
      a: {
        null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2);
        a = b.pendingProps;
        f2 = e._init;
        e = f2(e._payload);
        b.type = e;
        f2 = b.tag = hk(e);
        a = lg(e, a);
        switch (f2) {
          case 0:
            b = li(null, b, e, a, c);
            break a;
          case 1:
            b = pi(null, b, e, a, c);
            break a;
          case 11:
            b = gi(null, b, e, a, c);
            break a;
          case 14:
            b = ii(null, b, e, lg(e.type, a), d, c);
            break a;
        }
        throw Error(y(306, e, ""));
      }
      return b;
    case 0:
      return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : lg(d, e), li(a, b, d, e, c);
    case 1:
      return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : lg(d, e), pi(a, b, d, e, c);
    case 3:
      ri(b);
      d = b.updateQueue;
      if (null === a || null === d)
        throw Error(y(282));
      d = b.pendingProps;
      e = b.memoizedState;
      e = null !== e ? e.element : null;
      yg(a, b);
      Cg(b, d, null, c);
      d = b.memoizedState.element;
      if (d === e)
        sh(), b = hi(a, b, c);
      else {
        e = b.stateNode;
        if (f2 = e.hydrate)
          kh = rf(b.stateNode.containerInfo.firstChild), jh = b, f2 = lh = true;
        if (f2) {
          a = e.mutableSourceEagerHydrationData;
          if (null != a)
            for (e = 0; e < a.length; e += 2)
              f2 = a[e], f2._workInProgressVersionPrimary = a[e + 1], th.push(f2);
          c = Zg(b, null, d, c);
          for (b.child = c; c; )
            c.flags = c.flags & -3 | 1024, c = c.sibling;
        } else
          fi(a, b, d, c), sh();
        b = b.child;
      }
      return b;
    case 5:
      return gh(b), null === a && ph(b), d = b.type, e = b.pendingProps, f2 = null !== a ? a.memoizedProps : null, g2 = e.children, nf(d, e) ? g2 = null : null !== f2 && nf(d, f2) && (b.flags |= 16), oi(a, b), fi(a, b, g2, c), b.child;
    case 6:
      return null === a && ph(b), null;
    case 13:
      return ti(a, b, c);
    case 4:
      return eh(b, b.stateNode.containerInfo), d = b.pendingProps, null === a ? b.child = Yg(b, null, d, c) : fi(a, b, d, c), b.child;
    case 11:
      return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : lg(d, e), gi(a, b, d, e, c);
    case 7:
      return fi(a, b, b.pendingProps, c), b.child;
    case 8:
      return fi(
        a,
        b,
        b.pendingProps.children,
        c
      ), b.child;
    case 12:
      return fi(a, b, b.pendingProps.children, c), b.child;
    case 10:
      a: {
        d = b.type._context;
        e = b.pendingProps;
        g2 = b.memoizedProps;
        f2 = e.value;
        var h2 = b.type._context;
        I(mg, h2._currentValue);
        h2._currentValue = f2;
        if (null !== g2)
          if (h2 = g2.value, f2 = He(h2, f2) ? 0 : ("function" === typeof d._calculateChangedBits ? d._calculateChangedBits(h2, f2) : 1073741823) | 0, 0 === f2) {
            if (g2.children === e.children && !N.current) {
              b = hi(a, b, c);
              break a;
            }
          } else
            for (h2 = b.child, null !== h2 && (h2.return = b); null !== h2; ) {
              var k = h2.dependencies;
              if (null !== k) {
                g2 = h2.child;
                for (var l2 = k.firstContext; null !== l2; ) {
                  if (l2.context === d && 0 !== (l2.observedBits & f2)) {
                    1 === h2.tag && (l2 = zg(-1, c & -c), l2.tag = 2, Ag(h2, l2));
                    h2.lanes |= c;
                    l2 = h2.alternate;
                    null !== l2 && (l2.lanes |= c);
                    sg(h2.return, c);
                    k.lanes |= c;
                    break;
                  }
                  l2 = l2.next;
                }
              } else
                g2 = 10 === h2.tag ? h2.type === b.type ? null : h2.child : h2.child;
              if (null !== g2)
                g2.return = h2;
              else
                for (g2 = h2; null !== g2; ) {
                  if (g2 === b) {
                    g2 = null;
                    break;
                  }
                  h2 = g2.sibling;
                  if (null !== h2) {
                    h2.return = g2.return;
                    g2 = h2;
                    break;
                  }
                  g2 = g2.return;
                }
              h2 = g2;
            }
        fi(a, b, e.children, c);
        b = b.child;
      }
      return b;
    case 9:
      return e = b.type, f2 = b.pendingProps, d = f2.children, tg(b, c), e = vg(
        e,
        f2.unstable_observedBits
      ), d = d(e), b.flags |= 1, fi(a, b, d, c), b.child;
    case 14:
      return e = b.type, f2 = lg(e, b.pendingProps), f2 = lg(e.type, f2), ii(a, b, e, f2, d, c);
    case 15:
      return ki(a, b, b.type, b.pendingProps, d, c);
    case 17:
      return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : lg(d, e), null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2), b.tag = 1, Ff(d) ? (a = true, Jf(b)) : a = false, tg(b, c), Mg(b, d, e), Og(b, d, e, c), qi(null, b, d, true, a, c);
    case 19:
      return Ai(a, b, c);
    case 23:
      return mi(a, b, c);
    case 24:
      return mi(a, b, c);
  }
  throw Error(y(156, b.tag));
};
function ik(a, b, c, d) {
  this.tag = a;
  this.key = c;
  this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
  this.index = 0;
  this.ref = null;
  this.pendingProps = b;
  this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
  this.mode = d;
  this.flags = 0;
  this.lastEffect = this.firstEffect = this.nextEffect = null;
  this.childLanes = this.lanes = 0;
  this.alternate = null;
}
function nh(a, b, c, d) {
  return new ik(a, b, c, d);
}
function ji(a) {
  a = a.prototype;
  return !(!a || !a.isReactComponent);
}
function hk(a) {
  if ("function" === typeof a)
    return ji(a) ? 1 : 0;
  if (void 0 !== a && null !== a) {
    a = a.$$typeof;
    if (a === Aa)
      return 11;
    if (a === Da)
      return 14;
  }
  return 2;
}
function Tg(a, b) {
  var c = a.alternate;
  null === c ? (c = nh(a.tag, b, a.key, a.mode), c.elementType = a.elementType, c.type = a.type, c.stateNode = a.stateNode, c.alternate = a, a.alternate = c) : (c.pendingProps = b, c.type = a.type, c.flags = 0, c.nextEffect = null, c.firstEffect = null, c.lastEffect = null);
  c.childLanes = a.childLanes;
  c.lanes = a.lanes;
  c.child = a.child;
  c.memoizedProps = a.memoizedProps;
  c.memoizedState = a.memoizedState;
  c.updateQueue = a.updateQueue;
  b = a.dependencies;
  c.dependencies = null === b ? null : { lanes: b.lanes, firstContext: b.firstContext };
  c.sibling = a.sibling;
  c.index = a.index;
  c.ref = a.ref;
  return c;
}
function Vg(a, b, c, d, e, f2) {
  var g2 = 2;
  d = a;
  if ("function" === typeof a)
    ji(a) && (g2 = 1);
  else if ("string" === typeof a)
    g2 = 5;
  else
    a:
      switch (a) {
        case ua:
          return Xg(c.children, e, f2, b);
        case Ha:
          g2 = 8;
          e |= 16;
          break;
        case wa:
          g2 = 8;
          e |= 1;
          break;
        case xa:
          return a = nh(12, c, b, e | 8), a.elementType = xa, a.type = xa, a.lanes = f2, a;
        case Ba:
          return a = nh(13, c, b, e), a.type = Ba, a.elementType = Ba, a.lanes = f2, a;
        case Ca:
          return a = nh(19, c, b, e), a.elementType = Ca, a.lanes = f2, a;
        case Ia:
          return vi(c, e, f2, b);
        case Ja:
          return a = nh(24, c, b, e), a.elementType = Ja, a.lanes = f2, a;
        default:
          if ("object" === typeof a && null !== a)
            switch (a.$$typeof) {
              case ya:
                g2 = 10;
                break a;
              case za:
                g2 = 9;
                break a;
              case Aa:
                g2 = 11;
                break a;
              case Da:
                g2 = 14;
                break a;
              case Ea:
                g2 = 16;
                d = null;
                break a;
              case Fa:
                g2 = 22;
                break a;
            }
          throw Error(y(130, null == a ? a : typeof a, ""));
      }
  b = nh(g2, c, b, e);
  b.elementType = a;
  b.type = d;
  b.lanes = f2;
  return b;
}
function Xg(a, b, c, d) {
  a = nh(7, a, d, b);
  a.lanes = c;
  return a;
}
function vi(a, b, c, d) {
  a = nh(23, a, d, b);
  a.elementType = Ia;
  a.lanes = c;
  return a;
}
function Ug(a, b, c) {
  a = nh(6, a, null, b);
  a.lanes = c;
  return a;
}
function Wg(a, b, c) {
  b = nh(4, null !== a.children ? a.children : [], a.key, b);
  b.lanes = c;
  b.stateNode = { containerInfo: a.containerInfo, pendingChildren: null, implementation: a.implementation };
  return b;
}
function jk(a, b, c) {
  this.tag = b;
  this.containerInfo = a;
  this.finishedWork = this.pingCache = this.current = this.pendingChildren = null;
  this.timeoutHandle = -1;
  this.pendingContext = this.context = null;
  this.hydrate = c;
  this.callbackNode = null;
  this.callbackPriority = 0;
  this.eventTimes = Zc(0);
  this.expirationTimes = Zc(-1);
  this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
  this.entanglements = Zc(0);
  this.mutableSourceEagerHydrationData = null;
}
function kk(a, b, c) {
  var d = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
  return { $$typeof: ta, key: null == d ? null : "" + d, children: a, containerInfo: b, implementation: c };
}
function lk(a, b, c, d) {
  var e = b.current, f2 = Hg(), g2 = Ig(e);
  a:
    if (c) {
      c = c._reactInternals;
      b: {
        if (Zb(c) !== c || 1 !== c.tag)
          throw Error(y(170));
        var h2 = c;
        do {
          switch (h2.tag) {
            case 3:
              h2 = h2.stateNode.context;
              break b;
            case 1:
              if (Ff(h2.type)) {
                h2 = h2.stateNode.__reactInternalMemoizedMergedChildContext;
                break b;
              }
          }
          h2 = h2.return;
        } while (null !== h2);
        throw Error(y(171));
      }
      if (1 === c.tag) {
        var k = c.type;
        if (Ff(k)) {
          c = If(c, k, h2);
          break a;
        }
      }
      c = h2;
    } else
      c = Cf;
  null === b.context ? b.context = c : b.pendingContext = c;
  b = zg(f2, g2);
  b.payload = { element: a };
  d = void 0 === d ? null : d;
  null !== d && (b.callback = d);
  Ag(e, b);
  Jg(e, g2, f2);
  return g2;
}
function mk(a) {
  a = a.current;
  if (!a.child)
    return null;
  switch (a.child.tag) {
    case 5:
      return a.child.stateNode;
    default:
      return a.child.stateNode;
  }
}
function nk(a, b) {
  a = a.memoizedState;
  if (null !== a && null !== a.dehydrated) {
    var c = a.retryLane;
    a.retryLane = 0 !== c && c < b ? c : b;
  }
}
function ok(a, b) {
  nk(a, b);
  (a = a.alternate) && nk(a, b);
}
function pk() {
  return null;
}
function qk(a, b, c) {
  var d = null != c && null != c.hydrationOptions && c.hydrationOptions.mutableSources || null;
  c = new jk(a, b, null != c && true === c.hydrate);
  b = nh(3, null, null, 2 === b ? 7 : 1 === b ? 3 : 0);
  c.current = b;
  b.stateNode = c;
  xg(b);
  a[ff] = c.current;
  cf(8 === a.nodeType ? a.parentNode : a);
  if (d)
    for (a = 0; a < d.length; a++) {
      b = d[a];
      var e = b._getVersion;
      e = e(b._source);
      null == c.mutableSourceEagerHydrationData ? c.mutableSourceEagerHydrationData = [b, e] : c.mutableSourceEagerHydrationData.push(b, e);
    }
  this._internalRoot = c;
}
qk.prototype.render = function(a) {
  lk(a, this._internalRoot, null, null);
};
qk.prototype.unmount = function() {
  var a = this._internalRoot, b = a.containerInfo;
  lk(null, a, null, function() {
    b[ff] = null;
  });
};
function rk(a) {
  return !(!a || 1 !== a.nodeType && 9 !== a.nodeType && 11 !== a.nodeType && (8 !== a.nodeType || " react-mount-point-unstable " !== a.nodeValue));
}
function sk(a, b) {
  b || (b = a ? 9 === a.nodeType ? a.documentElement : a.firstChild : null, b = !(!b || 1 !== b.nodeType || !b.hasAttribute("data-reactroot")));
  if (!b)
    for (var c; c = a.lastChild; )
      a.removeChild(c);
  return new qk(a, 0, b ? { hydrate: true } : void 0);
}
function tk(a, b, c, d, e) {
  var f2 = c._reactRootContainer;
  if (f2) {
    var g2 = f2._internalRoot;
    if ("function" === typeof e) {
      var h2 = e;
      e = function() {
        var a2 = mk(g2);
        h2.call(a2);
      };
    }
    lk(b, g2, a, e);
  } else {
    f2 = c._reactRootContainer = sk(c, d);
    g2 = f2._internalRoot;
    if ("function" === typeof e) {
      var k = e;
      e = function() {
        var a2 = mk(g2);
        k.call(a2);
      };
    }
    Xj(function() {
      lk(b, g2, a, e);
    });
  }
  return mk(g2);
}
ec = function(a) {
  if (13 === a.tag) {
    var b = Hg();
    Jg(a, 4, b);
    ok(a, 4);
  }
};
fc = function(a) {
  if (13 === a.tag) {
    var b = Hg();
    Jg(a, 67108864, b);
    ok(a, 67108864);
  }
};
gc = function(a) {
  if (13 === a.tag) {
    var b = Hg(), c = Ig(a);
    Jg(a, c, b);
    ok(a, c);
  }
};
hc = function(a, b) {
  return b();
};
yb = function(a, b, c) {
  switch (b) {
    case "input":
      ab(a, c);
      b = c.name;
      if ("radio" === c.type && null != b) {
        for (c = a; c.parentNode; )
          c = c.parentNode;
        c = c.querySelectorAll("input[name=" + JSON.stringify("" + b) + '][type="radio"]');
        for (b = 0; b < c.length; b++) {
          var d = c[b];
          if (d !== a && d.form === a.form) {
            var e = Db(d);
            if (!e)
              throw Error(y(90));
            Wa(d);
            ab(d, e);
          }
        }
      }
      break;
    case "textarea":
      ib(a, c);
      break;
    case "select":
      b = c.value, null != b && fb(a, !!c.multiple, b, false);
  }
};
Gb = Wj;
Hb = function(a, b, c, d, e) {
  var f2 = X;
  X |= 4;
  try {
    return gg(98, a.bind(null, b, c, d, e));
  } finally {
    X = f2, 0 === X && (wj(), ig());
  }
};
Ib = function() {
  0 === (X & 49) && (Vj(), Oj());
};
Jb = function(a, b) {
  var c = X;
  X |= 2;
  try {
    return a(b);
  } finally {
    X = c, 0 === X && (wj(), ig());
  }
};
function uk(a, b) {
  var c = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
  if (!rk(b))
    throw Error(y(200));
  return kk(a, b, null, c);
}
var vk = { Events: [Cb, ue, Db, Eb, Fb, Oj, { current: false }] }, wk = { findFiberByHostInstance: wc, bundleType: 0, version: "17.0.2", rendererPackageName: "react-dom" };
var xk = { bundleType: wk.bundleType, version: wk.version, rendererPackageName: wk.rendererPackageName, rendererConfig: wk.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: ra.ReactCurrentDispatcher, findHostInstanceByFiber: function(a) {
  a = cc(a);
  return null === a ? null : a.stateNode;
}, findFiberByHostInstance: wk.findFiberByHostInstance || pk, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null };
if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
  var yk = __REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (!yk.isDisabled && yk.supportsFiber)
    try {
      Lf = yk.inject(xk), Mf = yk;
    } catch (a) {
    }
}
reactDom_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = vk;
reactDom_production_min.createPortal = uk;
reactDom_production_min.findDOMNode = function(a) {
  if (null == a)
    return null;
  if (1 === a.nodeType)
    return a;
  var b = a._reactInternals;
  if (void 0 === b) {
    if ("function" === typeof a.render)
      throw Error(y(188));
    throw Error(y(268, Object.keys(a)));
  }
  a = cc(b);
  a = null === a ? null : a.stateNode;
  return a;
};
reactDom_production_min.flushSync = function(a, b) {
  var c = X;
  if (0 !== (c & 48))
    return a(b);
  X |= 1;
  try {
    if (a)
      return gg(99, a.bind(null, b));
  } finally {
    X = c, ig();
  }
};
reactDom_production_min.hydrate = function(a, b, c) {
  if (!rk(b))
    throw Error(y(200));
  return tk(null, a, b, true, c);
};
reactDom_production_min.render = function(a, b, c) {
  if (!rk(b))
    throw Error(y(200));
  return tk(null, a, b, false, c);
};
reactDom_production_min.unmountComponentAtNode = function(a) {
  if (!rk(a))
    throw Error(y(40));
  return a._reactRootContainer ? (Xj(function() {
    tk(null, null, a, false, function() {
      a._reactRootContainer = null;
      a[ff] = null;
    });
  }), true) : false;
};
reactDom_production_min.unstable_batchedUpdates = Wj;
reactDom_production_min.unstable_createPortal = function(a, b) {
  return uk(a, b, 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null);
};
reactDom_production_min.unstable_renderSubtreeIntoContainer = function(a, b, c, d) {
  if (!rk(c))
    throw Error(y(200));
  if (null == a || void 0 === a._reactInternals)
    throw Error(y(38));
  return tk(a, b, c, false, d);
};
reactDom_production_min.version = "17.0.2";
function checkDCE() {
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") {
    return;
  }
  try {
    __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
  } catch (err) {
    console.error(err);
  }
}
{
  checkDCE();
  reactDom.exports = reactDom_production_min;
}
var ReactDOM = reactDom.exports;
var app = "";
var jsxRuntime = { exports: {} };
var reactJsxRuntime_production_min = {};
/** @license React v17.0.2
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var f = react.exports, g = 60103;
reactJsxRuntime_production_min.Fragment = 60107;
if ("function" === typeof Symbol && Symbol.for) {
  var h = Symbol.for;
  g = h("react.element");
  reactJsxRuntime_production_min.Fragment = h("react.fragment");
}
var m = f.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, n = Object.prototype.hasOwnProperty, p = { key: true, ref: true, __self: true, __source: true };
function q(c, a, k) {
  var b, d = {}, e = null, l2 = null;
  void 0 !== k && (e = "" + k);
  void 0 !== a.key && (e = "" + a.key);
  void 0 !== a.ref && (l2 = a.ref);
  for (b in a)
    n.call(a, b) && !p.hasOwnProperty(b) && (d[b] = a[b]);
  if (c && c.defaultProps)
    for (b in a = c.defaultProps, a)
      void 0 === d[b] && (d[b] = a[b]);
  return { $$typeof: g, type: c, key: e, ref: l2, props: d, _owner: m.current };
}
reactJsxRuntime_production_min.jsx = q;
reactJsxRuntime_production_min.jsxs = q;
{
  jsxRuntime.exports = reactJsxRuntime_production_min;
}
const jsx = jsxRuntime.exports.jsx;
const jsxs = jsxRuntime.exports.jsxs;
const Fragment = jsxRuntime.exports.Fragment;
const Provider = (props) => {
  const {
    children,
    store,
    context: Context
  } = props;
  const [appState, setAppState] = react.exports.useState(store.getState());
  react.exports.useEffect(() => {
    const unsubscribe = store.subscribe((ns) => {
      setAppState(ns);
    });
    return () => {
      unsubscribe();
    };
  }, []);
  return /* @__PURE__ */ jsx(Context.Provider, {
    value: appState,
    children
  });
};
const appContext = react.exports.createContext(appStore.getState());
(() => {
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function(str, newStr) {
      if (Object.prototype.toString.call(str).toLowerCase() === "[object regexp]") {
        return this.replace(str, newStr);
      }
      return this.replace(new RegExp(str, "g"), newStr);
    };
  }
})();
var global = "";
var userBanner = "";
const AnimatedNumber = ({
  value
}) => {
  const [display, setDisplay] = react.exports.useState(0);
  const prevRef = react.exports.useRef(0);
  const spanRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    var _a;
    const from = prevRef.current;
    const to = value;
    prevRef.current = to;
    if (from === to) {
      return;
    }
    if ((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches) {
      setDisplay(to);
      return;
    }
    const duration = 420;
    const start2 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p2 = Math.min(1, (now - start2) / duration);
      const eased = 1 - Math.pow(1 - p2, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (p2 < 1) {
        raf = window.requestAnimationFrame(tick);
      } else if (spanRef.current) {
        spanRef.current.animate([{
          transform: "translateY(0)"
        }, {
          transform: "translateY(-2px)"
        }, {
          transform: "translateY(0)"
        }], {
          duration: 160,
          easing: "ease-out"
        });
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return /* @__PURE__ */ jsx("span", {
    className: "amount-text",
    ref: spanRef,
    children: display
  });
};
const UserBanner = () => {
  const {
    memoState: {
      memos,
      tags
    }
  } = react.exports.useContext(appContext);
  const visibleMemos = memos.filter((m2) => !m2.isDeleted && !m2.linkId);
  let createdDays;
  if (visibleMemos.length) {
    createdDays = Math.ceil((Date.now() - utils$1.getTimeStampByDate(visibleMemos[visibleMemos.length - 1].createdAt)) / 1e3 / 3600 / 24) + 1;
  }
  return /* @__PURE__ */ jsx("div", {
    className: "user-banner-container",
    children: /* @__PURE__ */ jsxs("div", {
      className: "status-text-container",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "status-text memos-text",
        children: [/* @__PURE__ */ jsx(AnimatedNumber, {
          value: visibleMemos.length
        }), /* @__PURE__ */ jsx("span", {
          className: "type-text",
          children: t$1("MEMO")
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "status-text tags-text",
        children: [/* @__PURE__ */ jsx(AnimatedNumber, {
          value: tags.length
        }), /* @__PURE__ */ jsx("span", {
          className: "type-text",
          children: t$1("TAG")
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "status-text duration-text",
        children: [/* @__PURE__ */ jsx(AnimatedNumber, {
          value: createdDays != null ? createdDays : 0
        }), /* @__PURE__ */ jsx("span", {
          className: "type-text",
          children: t$1("DAY")
        })]
      })]
    })
  });
};
const relationConsts = [
  { text: t$1("AND"), value: "AND" },
  { text: t$1("OR"), value: "OR" }
];
const filterConsts = {
  TAG: {
    value: "TAG",
    text: t$1("TAG"),
    operators: [
      {
        text: t$1("INCLUDE"),
        value: "CONTAIN"
      },
      {
        text: t$1("EXCLUDE"),
        value: "NOT_CONTAIN"
      }
    ]
  },
  TYPE: {
    value: "TYPE",
    text: t$1("TYPE"),
    operators: [
      {
        value: "IS",
        text: t$1("IS")
      },
      {
        value: "IS_NOT",
        text: t$1("ISNOT")
      }
    ],
    values: [
      {
        value: "CONNECTED",
        text: t$1("Has references")
      },
      {
        value: "NOT_TAGGED",
        text: t$1("No tags")
      },
      {
        value: "LINKED",
        text: t$1("Has links")
      },
      {
        value: "WIKI_LINKED",
        text: t$1("Has wiki links")
      },
      {
        value: "IMAGED",
        text: t$1("Has images")
      },
      {
        value: "TASK_TODO",
        text: t$1("Open tasks")
      },
      {
        value: "TASK_DONE",
        text: t$1("Done tasks")
      }
    ]
  },
  TEXT: {
    value: "TEXT",
    text: t$1("TEXT"),
    operators: [
      {
        value: "CONTAIN",
        text: t$1("INCLUDE")
      },
      {
        value: "NOT_CONTAIN",
        text: t$1("EXCLUDE")
      }
    ]
  },
  DATE: {
    value: "DATE",
    text: t$1("DATE"),
    operators: [
      {
        value: "NOT_CONTAIN",
        text: t$1("BEFORE")
      },
      {
        value: "CONTAIN",
        text: t$1("AFTER")
      }
    ]
  }
};
const memoSpecialTypes = filterConsts["TYPE"].values;
const getTextWithMemoType = (type) => {
  for (const t2 of memoSpecialTypes) {
    if (t2.value === type) {
      return t2.text;
    }
  }
  return "";
};
const relativeDateModes = [
  { value: "RANGE", text: t$1("Date range") },
  { value: "TODAY", text: t$1("Today") },
  { value: "LAST_7", text: t$1("Last 7 days") },
  { value: "THIS_MONTH", text: t$1("This month") }
];
const hasUrlLink = (content) => {
  const withoutImages = content.replace(MARKDOWN_URL_REG, "").replace(WIKI_IMAGE_URL_REG, "");
  return /(?:https?|ftp):\/\/[^\s<>"')\]]+/i.test(withoutImages);
};
const hasWikiLink = (content) => /(^|[^!])\[\[[^\]]+\]\]/.test(content);
const getDefaultQueryTitle = (filters) => {
  const parts = [];
  filters.forEach((filter) => {
    var _a, _b;
    const { operator, value, from, to } = filter.value;
    let text = "";
    if (filter.type === "TAG") {
      if (!value)
        return;
      text = `${operator === "NOT_CONTAIN" ? `${t$1("EXCLUDE")} ` : ""}#${value}`;
    } else if (filter.type === "TYPE") {
      if (!value)
        return;
      text = `${operator === "IS_NOT" ? `${t$1("ISNOT")} ` : ""}${getTextWithMemoType(value)}`;
    } else if (filter.type === "TEXT") {
      if (!value)
        return;
      text = `${operator === "NOT_CONTAIN" ? `${t$1("EXCLUDE")} ` : ""}\u201C${value}\u201D`;
    } else if (filter.type === "DATE") {
      if (operator === "RANGE") {
        if (!from && !to)
          return;
        text = `${from || "\u2026"} ~ ${to || "\u2026"}`;
      } else if (relativeDateModes.some((m2) => m2.value === operator)) {
        text = (_b = (_a = relativeDateModes.find((m2) => m2.value === operator)) == null ? void 0 : _a.text) != null ? _b : "";
      } else {
        if (!value)
          return;
        text = value;
      }
    }
    if (parts.length === 0) {
      parts.push(text);
    } else {
      parts.push(`${filter.relation === "OR" ? t$1("OR") : t$1("AND")} ${text}`);
    }
  });
  return parts.join(" ");
};
const getDefaultFilter = () => {
  return {
    type: "TAG",
    value: {
      operator: "CONTAIN",
      value: ""
    },
    relation: "AND"
  };
};
const checkShouldShowMemoWithFilters = (memo2, filters) => {
  let shouldShow = true;
  for (const f2 of filters) {
    const { relation } = f2;
    const r2 = checkShouldShowMemo(memo2, f2);
    if (relation === "OR") {
      shouldShow = shouldShow || r2;
    } else {
      shouldShow = shouldShow && r2;
    }
  }
  return shouldShow;
};
const checkShouldShowMemo = (memo2, filter) => {
  var _a, _b;
  const {
    type,
    value: { operator, value, from, to }
  } = filter;
  const isRelativeDate = operator === "TODAY" || operator === "LAST_7" || operator === "THIS_MONTH";
  const isEmpty = type === "DATE" ? operator === "RANGE" ? !from && !to : !isRelativeDate && value === "" : value === "";
  if (isEmpty) {
    return true;
  }
  let shouldShow = true;
  if (type === "TAG") {
    let contained = true;
    const tagsSet = /* @__PURE__ */ new Set();
    for (const t2 of Array.from((_a = memo2.content.match(TAG_REG)) != null ? _a : [])) {
      const tag = t2.replace(TAG_REG, "$1").trim();
      const items = tag.split("/");
      let temp = "";
      for (const i of items) {
        temp += i;
        tagsSet.add(temp);
        temp += "/";
      }
    }
    for (const t2 of Array.from((_b = memo2.content.match(NOP_FIRST_TAG_REG)) != null ? _b : [])) {
      const tag = t2.replace(NOP_FIRST_TAG_REG, "$1").trim();
      const items = tag.split("/");
      let temp = "";
      for (const i of items) {
        temp += i;
        tagsSet.add(temp);
        temp += "/";
      }
    }
    if (!tagsSet.has(value)) {
      contained = false;
    }
    if (operator === "NOT_CONTAIN") {
      contained = !contained;
    }
    shouldShow = contained;
  } else if (type === "TYPE") {
    let matched = false;
    if (value === "NOT_TAGGED" && memo2.content.match(TAG_REG) === null) {
      matched = true;
    } else if (value === "LINKED" && hasUrlLink(memo2.content)) {
      matched = true;
    } else if (value === "WIKI_LINKED" && hasWikiLink(memo2.content)) {
      matched = true;
    } else if (value === "IMAGED" && memo2.content.match(IMAGE_URL_REG) !== null) {
      matched = true;
    } else if (value === "CONNECTED" && memo2.content.match(MEMO_LINK_REG) !== null) {
      matched = true;
    } else if (value === "TASK_TODO" && memo2.memoType === "TASK-TODO") {
      matched = true;
    } else if (value === "TASK_DONE" && memo2.memoType === "TASK-DONE") {
      matched = true;
    }
    if (operator === "IS_NOT") {
      matched = !matched;
    }
    shouldShow = matched;
  } else if (type === "TEXT") {
    let contained = memo2.content.toLowerCase().includes(value.toLowerCase());
    if (operator === "NOT_CONTAIN") {
      contained = !contained;
    }
    shouldShow = contained;
  } else if (type === "DATE") {
    if (operator === "RANGE" || operator === "TODAY" || operator === "LAST_7" || operator === "THIS_MONTH") {
      let from2 = -Infinity;
      let to2 = Infinity;
      if (operator === "RANGE") {
        from2 = filter.value.from ? require$$0.moment(filter.value.from).startOf("day").valueOf() : -Infinity;
        to2 = filter.value.to ? require$$0.moment(filter.value.to).endOf("day").valueOf() : Infinity;
      } else if (operator === "TODAY") {
        from2 = require$$0.moment().startOf("day").valueOf();
        to2 = require$$0.moment().endOf("day").valueOf();
      } else if (operator === "LAST_7") {
        from2 = require$$0.moment().subtract(6, "days").startOf("day").valueOf();
        to2 = require$$0.moment().endOf("day").valueOf();
      } else if (operator === "THIS_MONTH") {
        from2 = require$$0.moment().startOf("month").valueOf();
        to2 = require$$0.moment().endOf("month").valueOf();
      }
      const timestamp = utils$1.getTimeStampByDate(memo2.createdAt);
      shouldShow = timestamp >= from2 && timestamp <= to2;
    } else {
      const app2 = appStore.getState().dailyNotesState.app;
      if (!app2.plugins.enabledPlugins.has("nldates-obsidian")) {
        new require$$0.Notice(t$1("OBSIDIAN_NLDATES_PLUGIN_NOT_ENABLED"));
      } else {
        const nldatesPlugin = app2.plugins.getPlugin("nldates-obsidian");
        const parsedResult = nldatesPlugin.parseDate(value);
        let contained;
        if (parsedResult.date !== null) {
          contained = parsedResult.moment.isBefore(require$$0.moment(memo2.createdAt), "day");
        }
        if (operator === "NOT_CONTAIN") {
          contained = !contained;
        }
        shouldShow = contained;
      }
    }
  }
  shouldShow = memo2.linkId === "" ? shouldShow : false;
  return shouldShow;
};
const BUILTIN_DICE_SOUND_URI = "data:audio/wav;base64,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zv/P/8//0P/R/9H/0v/T/9T/1f/W/9f/2f/a/9v/3f/e/+D/4f/j/+T/5v/o/+n/6//t/+7/8P/y//T/9f/3//n/+//8//7/AAAAAAIAAwAFAAYACAAJAAoADAANAA4ADwAQABEAEgATABQAFAAVABYAFgAXABcAGAAYABgAGQAZABkAGQAZABkAGQAZABkAGQAYABgAGAAYABcAFwAXABYAFgAWABUAFQAUABQAFAATABMAEgASABEAEQAQABAADwAPAA8ADgAOAA0ADQANAAwADAALAAsACwAKAAoACgAJAAkACQAIAAgACAAIAAcABwAHAAYABgAGAAUABQAFAAQABAAEAAMAAwADAAIAAgACAAEAAQABAAAAAAAAAAAAAAD////////+//7//f/9//3//P/8//v/+//7//r/+v/6//n/+f/5//j/+P/4//j/9//3//f/9//3//b/9v/2//b/9v/2//b/9v/2//b/9v/2//b/9v/2//b/9v/3//f/9//3//f/+P/4//j/+P/5//n/+f/6//r/+v/7//v/+//8//z//P/9//3//f/9//7//v/+////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
let cachedAudio = null;
function ensureAudio() {
  if (!cachedAudio) {
    cachedAudio = new Audio(BUILTIN_DICE_SOUND_URI);
    cachedAudio.preload = "auto";
    cachedAudio.load();
  }
  return cachedAudio;
}
function preloadDiceSound() {
  ensureAudio();
}
async function playDiceSound(settings) {
  if (!settings.RandomSound)
    return false;
  try {
    const audio = ensureAudio();
    const volume = typeof settings.RandomSoundVolume === "number" ? settings.RandomSoundVolume : 25;
    audio.volume = Math.max(0, Math.min(1, volume / 100));
    if (audio.readyState > 0)
      audio.currentTime = 0;
    await audio.play();
    return true;
  } catch (error) {
    console.error("[rememo] dice sound failed:", error);
    return false;
  }
}
const MemoRefBar = ({
  content,
  currentPath,
  onOpenMemo
}) => {
  const refTargets = extractLinkTargets(content);
  if (refTargets.length === 0)
    return null;
  return /* @__PURE__ */ jsx("div", {
    className: "memo-ref-bar",
    children: refTargets.map((target) => {
      var _a;
      const tm = memoService.getMemoByLinkTarget(target);
      if (!tm) {
        return /* @__PURE__ */ jsxs("span", {
          className: "memo-ref-item missing",
          children: ["\u2197 ", t$1("Reference target deleted")]
        }, target);
      }
      const timeLabel = refTimeLabel((_a = tm.createdAt) != null ? _a : "", tm.path, currentPath);
      const preview = refPreview(tm.content);
      return /* @__PURE__ */ jsxs("span", {
        className: "memo-ref-item",
        title: refPreview(tm.content, 120) || timeLabel,
        onClick: () => onOpenMemo(tm),
        children: ["\u2197 ", timeLabel, "\xB7 ", preview]
      }, target);
    })
  });
};
var react_1 = react.exports;
var isFunction = function(setStateAction) {
  return typeof setStateAction === "function";
};
var useStateRef = function(initialState) {
  var _a = react_1.useState(initialState), state = _a[0], setState = _a[1];
  var ref = react_1.useRef(state);
  var dispatch = react_1.useCallback(function(setStateAction) {
    ref.current = isFunction(setStateAction) ? setStateAction(ref.current) : setStateAction;
    setState(ref.current);
  }, []);
  return [state, dispatch, ref];
};
var dist = useStateRef;
const BOLD_TEXT_REG = /\*\*(.+?)\*\*/g;
const MARK_TEXT_REG = /==([^=\n]+?)==/g;
const EM_TEXT_REG = /\*(.+?)\*/g;
const CODE_INLINE_REG = /(^|[^`])`([^`\n]+?)`([^`]|$)/g;
const INTERNAL_MD_REG = /\[\[([^\]]+)\]\]/g;
const EXRERNAL_MD_REG = /\[([^\]]+)\]\((([^\]]+).md)\)/g;
const PLACEHOLDER = "\0";
const parseCodePlaceholder = (line) => {
  const head = `${PLACEHOLDER}CODE`;
  if (!line.startsWith(head) || !line.endsWith(PLACEHOLDER))
    return null;
  const num = line.slice(head.length, line.length - PLACEHOLDER.length);
  return /^\d+$/.test(num) ? Number(num) : null;
};
const encodeHtml = (htmlStr) => {
  const t2 = createDiv();
  t2.textContent = htmlStr;
  return t2.innerHTML;
};
function renderMemoContentLines(src) {
  const text = src.replace(/<br\s*\/?>/gi, "\n").replace(/&lt;br\s*\/?&gt;/gi, "\n");
  const codeBlocks = [];
  const masked = text.replace(/```[ \t]*\w*[ \t]*\r?\n?([\s\S]*?)```/g, (m2, code) => {
    const langMatch = /^```(\w*)/.exec(m2);
    const lang = langMatch ? langMatch[1] : "";
    codeBlocks.push(`<pre lang='${lang}'>${encodeHtml(code.replace(/\n+$/, "").replace(/^\n/, ""))}</pre>`);
    return `${PLACEHOLDER}CODE${codeBlocks.length - 1}${PLACEHOLDER}`;
  });
  const out = [];
  let para = [];
  const flushPara = () => {
    if (para.length > 0) {
      out.push(`<p>${para.map((s) => encodeHtml(s)).join("<br>")}</p>`);
      para = [];
    }
  };
  let quoteRows = [];
  const buildQuoteHtml = (rows) => {
    let html = "";
    let depth = 0;
    let inP = false;
    const closeP = () => {
      if (inP) {
        html += "</p>";
        inP = false;
      }
    };
    for (const row of rows) {
      if (row.text === "") {
        closeP();
        continue;
      }
      while (depth < row.depth) {
        closeP();
        html += "<blockquote>";
        depth++;
      }
      while (depth > row.depth) {
        closeP();
        html += "</blockquote>";
        depth--;
      }
      if (!inP) {
        html += "<p>";
        inP = true;
      } else {
        html += "<br>";
      }
      html += encodeHtml(row.text);
    }
    closeP();
    while (depth > 0) {
      html += "</blockquote>";
      depth--;
    }
    return html;
  };
  const flushQuote = () => {
    if (quoteRows.length > 0) {
      out.push(buildQuoteHtml(quoteRows));
      quoteRows = [];
    }
  };
  const indentWidth = (line) => line.length - line.trimStart().length;
  for (const line of masked.split("\n")) {
    const codeIdx = parseCodePlaceholder(line);
    if (codeIdx !== null) {
      flushPara();
      flushQuote();
      out.push(codeBlocks[codeIdx]);
      continue;
    }
    if (line.trim() === "") {
      flushPara();
      flushQuote();
      continue;
    }
    const t2 = line.trim();
    const pad = indentWidth(line);
    if (t2.startsWith(">")) {
      flushPara();
      let rest = t2;
      let depth = 0;
      while (rest.startsWith(">")) {
        depth++;
        rest = rest.slice(1).trimStart();
      }
      quoteRows.push({ depth, text: rest });
      continue;
    }
    const task = /^[-*]\s\[(.)\]\s+/.exec(t2);
    const bullet = /^[-*]\s+/.exec(t2);
    const num = /^(\d+)[.)]\s+/.exec(t2);
    if (task || bullet || num) {
      flushQuote();
      flushPara();
      let prefix;
      let body;
      if (task) {
        const checked = /[xX]/.test(task[1]);
        prefix = `<span class='todo-block' data-type='${checked ? "done" : "todo"}'>${checked ? "\u2705" : "\u2B1C"}</span>`;
        body = t2.slice(task[0].length);
      } else if (bullet) {
        prefix = "<span class='counter-block'>\u2022</span>";
        body = t2.slice(bullet[0].length);
      } else {
        prefix = `<span class='counter-block'>${num[1]}.</span>`;
        body = t2.slice(num[0].length);
      }
      out.push(`<p class='memo-md-line' style='padding-left:${Math.min(pad * 9, 63)}px'>${prefix} ${encodeHtml(body)}</p>`);
      continue;
    }
    flushQuote();
    para.push(t2);
  }
  flushPara();
  flushQuote();
  return out.join("\n");
}
const parseMarkedToHtml = (htmlStr, memoid) => {
  var _a, _b;
  const pres = [];
  const masked = htmlStr.replace(/<pre[^>]*>[\s\S]*?<\/pre>/g, (m2) => {
    pres.push(m2);
    return `${PLACEHOLDER}PRE${pres.length - 1}${PLACEHOLDER}`;
  });
  let text = masked.replace(BOLD_TEXT_REG, "<strong>$1</strong>").replace(MARK_TEXT_REG, "<mark>$1</mark>").replace(EM_TEXT_REG, "<em>$1</em>").replace(CODE_INLINE_REG, "$1<code>$2</code>$3").replace(/&amp;/g, "&");
  if (memoid) {
    if (INTERNAL_MD_REG.test(text)) {
      const internalMD = text.match(INTERNAL_MD_REG);
      for (let i = 0; i < ((_a = internalMD == null ? void 0 : internalMD.length) != null ? _a : 0); i++) {
        const raw = internalMD[i];
        if (!/(jpeg|jpg|gif|png|svg|bmp|webp)/g.test(raw)) {
          const internalContent = getContentFromInternalLink(raw);
          if (/\|/g.test(internalContent)) {
            const [link, label2] = internalContent.split("|");
            text = text.replace(raw, replaceMd(link, label2));
          } else {
            text = text.replace(raw, replaceMd(internalContent, ""));
          }
        }
      }
    }
    if (EXRERNAL_MD_REG.test(text)) {
      const externalMD = text.match(EXRERNAL_MD_REG);
      for (let i = 0; i < ((_b = externalMD == null ? void 0 : externalMD.length) != null ? _b : 0); i++) {
        const raw = externalMD[i];
        if (!/(jpeg|jpg|gif|png|svg|bmp|webp)/g.test(raw)) {
          const link = getContentFromExternalLink(raw);
          const label2 = getLabelFromExternalLink(raw);
          text = text.replace(raw, replaceMd(link, label2));
        }
      }
    }
  }
  for (let i = 0; i < pres.length; i++) {
    text = text.replace(`${PLACEHOLDER}PRE${i}${PLACEHOLDER}`, pres[i]);
  }
  return text;
};
const replaceMd = (internalLink, label2) => {
  const { metadataCache } = appStore.getState().dailyNotesState.app;
  const file = metadataCache.getFirstLinkpathDest(decodeURIComponent(internalLink), "");
  if (file instanceof require$$0.TFile) {
    if (label2) {
      return `<a data-href="${internalLink}" data-type="link" data-filepath="${internalLink}" class="internal-link">${label2}</a>`;
    }
    return `<a data-href="${internalLink}" data-type="link" data-filepath="${internalLink}" class="internal-link">${internalLink}</a>`;
  } else if (label2) {
    return `<a data-href="${internalLink}" data-type="link" data-filepath="${internalLink}" class="internal-link is-unresolved">${label2}</a>`;
  }
  return `<a data-href="${internalLink}" data-type="link" data-filepath="${internalLink}" class="internal-link is-unresolved">${internalLink}</a>`;
};
const getContentFromInternalLink = (line) => {
  var _a;
  return (_a = /\[\[([^\]]+)\]\]/g.exec(line)) == null ? void 0 : _a[1];
};
const getLabelFromExternalLink = (line) => {
  var _a;
  return (_a = EXRERNAL_MD_REG.exec(line)) == null ? void 0 : _a[1];
};
const getContentFromExternalLink = (line) => {
  var _a;
  return (_a = /\[([^\]]+)\]\((([^\]]+).md)\)/g.exec(line)) == null ? void 0 : _a[3];
};
function useToggle(initialState = false) {
  const [state, setState] = react.exports.useState(initialState);
  const toggle = react.exports.useCallback((nextState) => {
    if (nextState !== void 0) {
      setState(nextState);
    } else {
      setState((state2) => !state2);
    }
  }, []);
  return [state, toggle];
}
var dialog = "";
const BaseDialog = (props) => {
  const {
    children,
    className,
    clickSpaceDestroy,
    destroy
  } = props;
  const handleSpaceClicked = () => {
    if (clickSpaceDestroy) {
      destroy();
    }
  };
  const handleEscClicked = (e) => {
    const {
      key
    } = e;
    if (key === "Escape") {
      destroy();
    }
  };
  return /* @__PURE__ */ jsx("div", {
    className: `dialog-wrapper ${className}`,
    onClick: handleSpaceClicked,
    onKeyDown: handleEscClicked,
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog-container",
      onClick: (e) => e.stopPropagation(),
      children
    })
  });
};
function showDialog(config, DialogComponent, props) {
  const tempDiv = createDiv();
  document.body.append(tempDiv);
  window.setTimeout(() => {
    var _a;
    (_a = tempDiv.firstElementChild) == null ? void 0 : _a.classList.add("showup");
  }, 0);
  const cbs = {
    destroy: () => {
      var _a, _b;
      (_a = tempDiv.firstElementChild) == null ? void 0 : _a.classList.remove("showup");
      (_b = tempDiv.firstElementChild) == null ? void 0 : _b.classList.add("showoff");
      window.setTimeout(() => {
        tempDiv.remove();
        ReactDOM.unmountComponentAtNode(tempDiv);
      }, ANIMATION_DURATION);
    }
  };
  const dialogProps = {
    ...props,
    destroy: cbs.destroy
  };
  let Fragment2 = /* @__PURE__ */ jsx(BaseDialog, {
    destroy: cbs.destroy,
    clickSpaceDestroy: true,
    ...config,
    children: /* @__PURE__ */ jsx(DialogComponent, {
      ...dialogProps
    })
  });
  if (config.useAppContext) {
    Fragment2 = /* @__PURE__ */ jsx(Provider, {
      store: appStore,
      context: appContext,
      children: Fragment2
    });
  }
  ReactDOM.render(Fragment2, tempDiv);
  return cbs;
}
var deleteMemoDialog = "";
function SvgClose(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    fill: "#37352f",
    viewBox: "0 0 24 24",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    fill: "none",
    d: "M0 0h24v24H0V0z"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"
  }));
}
function SvgDelete(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
  }));
}
const ARM_SECONDS = 3;
const DeleteMemoDialog = (props) => {
  const {
    memo: memo2,
    linkedMemos,
    destroy,
    onDeleted
  } = props;
  const recycleEnabled = appStore.getState().settingsState.settings.EnableRecycleBin;
  const [armSeconds, setArmSeconds] = react.exports.useState(ARM_SECONDS);
  const [busy, setBusy] = react.exports.useState(false);
  react.exports.useEffect(() => {
    if (armSeconds <= 0) {
      return;
    }
    const timer = window.setTimeout(() => setArmSeconds((seconds) => seconds - 1), 1e3);
    return () => window.clearTimeout(timer);
  }, [armSeconds]);
  react.exports.useEffect(() => {
    const {
      workspace
    } = appStore.getState().dailyNotesState.app;
    const handleActiveLeafChange = () => {
      var _a;
      const view = (_a = workspace.getMostRecentLeaf()) == null ? void 0 : _a.view;
      if (view && view.getViewType() !== MEMOS_VIEW_TYPE) {
        destroy();
      }
    };
    const ref = workspace.on("active-leaf-change", handleActiveLeafChange);
    return () => workspace.offref(ref);
  }, [destroy]);
  const handleDelete = react.exports.useCallback(async (withLinked) => {
    if (busy || armSeconds > 0) {
      return;
    }
    setBusy(true);
    try {
      if (withLinked) {
        for (const linked of linkedMemos) {
          if (recycleEnabled) {
            await memoService.hideMemoById(linked.id, linked.hasId, linked.path);
          } else {
            await memoService.deleteMemoById(linked.id, linked.hasId, linked.path);
          }
        }
      }
      if (recycleEnabled) {
        await memoService.hideMemoById(memo2.id, memo2.hasId, memo2.path);
      } else {
        await memoService.deleteMemoById(memo2.id, memo2.hasId, memo2.path);
      }
      destroy();
      onDeleted == null ? void 0 : onDeleted();
    } catch (error) {
      new require$$0.Notice(t$1("Failed to save: ") + (error instanceof Error ? error.message : "Unknown error"), 8e3);
      setBusy(false);
    }
  }, [busy, armSeconds, linkedMemos, recycleEnabled, memo2, destroy, onDeleted]);
  const locked = busy || armSeconds > 0;
  const countdown = armSeconds > 0 ? ` (${armSeconds})` : "";
  return /* @__PURE__ */ jsxs(Fragment, {
    children: [/* @__PURE__ */ jsxs("div", {
      className: "dialog-header-container",
      children: [/* @__PURE__ */ jsxs("p", {
        className: "title-text",
        children: [/* @__PURE__ */ jsx(SvgDelete, {
          className: "icon-img"
        }), t$1("Delete memo")]
      }), /* @__PURE__ */ jsx("button", {
        className: "btn close-btn",
        onClick: () => !busy && destroy(),
        children: /* @__PURE__ */ jsx(SvgClose, {
          className: "icon-img"
        })
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "dialog-content-container",
      children: [/* @__PURE__ */ jsx("p", {
        className: "danger-title",
        children: tf$1("This memo has {count} references.", {
          count: linkedMemos.length
        })
      }), /* @__PURE__ */ jsx("p", {
        className: "danger-desc",
        children: t$1("If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.")
      }), /* @__PURE__ */ jsx("p", {
        className: "danger-note",
        children: recycleEnabled ? t$1("Deleted memos can be restored from the recycle bin.") : t$1("Recycle bin is off: this cannot be undone.")
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "dialog-footer-container",
      children: [/* @__PURE__ */ jsxs("button", {
        className: "btn delete-with-refs-btn",
        disabled: locked,
        onClick: () => void handleDelete(true),
        children: [tf$1("Delete memo + {count} references", {
          count: linkedMemos.length
        }), countdown]
      }), /* @__PURE__ */ jsxs("button", {
        className: "btn delete-only-btn",
        disabled: locked,
        onClick: () => void handleDelete(false),
        children: [t$1("Delete only this memo"), countdown]
      }), /* @__PURE__ */ jsx("button", {
        className: "btn cancel-btn",
        disabled: busy,
        onClick: destroy,
        children: t$1("Cancel")
      })]
    })]
  });
};
function showDeleteMemoDialog(memo2, linkedMemos, onDeleted) {
  return showDialog({
    className: "delete-memo-dialog"
  }, DeleteMemoDialog, {
    memo: memo2,
    linkedMemos,
    onDeleted
  });
}
var memoCardDialog = "";
function SvgEdit(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M14.06 9.02l.92.92L5.92 19H5v-.92l9.06-9.06M17.66 3c-.25 0-.51.1-.7.29l-1.83 1.83 3.75 3.75 1.83-1.83c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.2-.2-.45-.29-.71-.29zm-3.6 3.19L3 17.25V21h3.75L17.81 9.94l-3.75-3.75z"
  }));
}
const getPathOfImage = (vault, image2) => vault.getResourcePath(image2);
const urlOnly = (raw) => {
  const at = raw.search(/https?:\/\//);
  return at >= 0 ? raw.slice(at) : raw.trim();
};
const resolveFilePath = (app2, rawName, altText) => {
  const file = app2.metadataCache.getFirstLinkpathDest(decodeURIComponent(rawName), "");
  if (file === null) {
    return null;
  }
  const asFile = file;
  return {
    linkText: rawName,
    altText: altText || "",
    path: getPathOfImage(app2.vault, asFile),
    filepath: asFile.path
  };
};
const resolveWikiInternalLink = (app2, linkText) => {
  const m2 = new RegExp(WIKI_IMAGE_URL_REG.source).exec(linkText);
  if (!m2) {
    return null;
  }
  return resolveFilePath(app2, m2[1] || "", m2[5] || "");
};
const resolveMDInternalLink = (app2, linkText) => {
  const m2 = new RegExp(MARKDOWN_URL_REG.source).exec(linkText);
  if (!m2) {
    return null;
  }
  return resolveFilePath(app2, m2[5] || "", m2[2] || "");
};
function parseMemoImages(content, app2) {
  const external = [];
  const internal = [];
  const webReg = new RegExp(MARKDOWN_WEB_URL_REG.source, "g");
  let webMatch;
  while ((webMatch = webReg.exec(content)) !== null) {
    const url = urlOnly(webMatch[0]);
    if (url && !external.includes(url)) {
      external.push(url);
    }
  }
  const mdReg = new RegExp(MARKDOWN_URL_REG.source, "g");
  let mdMatch;
  while ((mdMatch = mdReg.exec(content)) !== null) {
    const link = mdMatch[0];
    const target = mdMatch[5] || "";
    if (/^https?:\/\//.test(target.trim())) {
      if (!external.includes(target.trim())) {
        external.push(target.trim());
      }
    } else {
      const resolved = resolveMDInternalLink(app2, link);
      if (resolved) {
        internal.push(resolved);
      }
    }
  }
  const wikiReg = new RegExp(WIKI_IMAGE_URL_REG.source, "g");
  let wikiMatch;
  while ((wikiMatch = wikiReg.exec(content)) !== null) {
    const resolved = resolveWikiInternalLink(app2, wikiMatch[0]);
    if (resolved) {
      internal.push(resolved);
    }
  }
  const all = [
    ...external.map((src) => ({ src })),
    ...internal.map((l2) => ({ src: l2.path, filepath: l2.filepath }))
  ];
  return { external, internal, all };
}
const MODULE_CAROUSEL = "carousel";
const MODULE_CONTROLLER = "controller";
const MODULE_NAVIGATION = "navigation";
const MODULE_NO_SCROLL = "no-scroll";
const MODULE_PORTAL = "portal";
const MODULE_ROOT = "root";
const MODULE_TOOLBAR = "toolbar";
const PLUGIN_ZOOM = "zoom";
const SLIDE_STATUS_LOADING = "loading";
const SLIDE_STATUS_ERROR = "error";
const SLIDE_STATUS_COMPLETE = "complete";
const SLIDE_STATUS_PLACEHOLDER = "placeholder";
const activeSlideStatus = (status) => `active-slide-${status}`;
const CLASS_FULLSIZE = "fullsize";
const CLASS_FLEX_CENTER = "flex_center";
const CLASS_NO_SCROLL = "no_scroll";
const CLASS_NO_SCROLL_PADDING = "no_scroll_padding";
const CLASS_SLIDE_WRAPPER = "slide_wrapper";
const CLASS_SLIDE_WRAPPER_INTERACTIVE = "slide_wrapper_interactive";
const ACTION_PREV = "prev";
const ACTION_NEXT = "next";
const ACTION_SWIPE = "swipe";
const ACTION_CLOSE = "close";
const EVENT_ON_POINTER_DOWN = "onPointerDown";
const EVENT_ON_POINTER_MOVE = "onPointerMove";
const EVENT_ON_POINTER_UP = "onPointerUp";
const EVENT_ON_POINTER_LEAVE = "onPointerLeave";
const EVENT_ON_POINTER_CANCEL = "onPointerCancel";
const EVENT_ON_KEY_DOWN = "onKeyDown";
const EVENT_ON_KEY_UP = "onKeyUp";
const EVENT_ON_WHEEL = "onWheel";
const VK_ESCAPE = "Escape";
const VK_ARROW_LEFT = "ArrowLeft";
const VK_ARROW_RIGHT = "ArrowRight";
const ELEMENT_BUTTON = "button";
const ELEMENT_ICON = "icon";
const IMAGE_FIT_CONTAIN = "contain";
const IMAGE_FIT_COVER = "cover";
const UNKNOWN_ACTION_TYPE = "Unknown action type";
const cssPrefix$3 = "yarl__";
function clsx(...classes) {
  return [...classes].filter(Boolean).join(" ");
}
function cssClass(name) {
  return `${cssPrefix$3}${name}`;
}
function cssVar(name) {
  return `--${cssPrefix$3}${name}`;
}
function composePrefix(base, prefix) {
  return `${base}${prefix ? `_${prefix}` : ""}`;
}
function makeComposePrefix(base) {
  return (prefix) => composePrefix(base, prefix);
}
function label(labels, defaultLabel) {
  var _a;
  return (_a = labels === null || labels === void 0 ? void 0 : labels[defaultLabel]) !== null && _a !== void 0 ? _a : defaultLabel;
}
function cleanup(...cleaners) {
  return () => {
    cleaners.forEach((cleaner) => {
      cleaner();
    });
  };
}
function makeUseContext(name, contextName, context) {
  return () => {
    const ctx = react.exports.useContext(context);
    if (!ctx) {
      throw new Error(`${name} must be used within a ${contextName}.Provider`);
    }
    return ctx;
  };
}
function hasWindow() {
  return typeof window !== "undefined";
}
function round$1(value, decimals = 0) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
function isImageSlide(slide) {
  return slide.type === void 0 || slide.type === "image";
}
function isImageFitCover(image2, imageFit) {
  return image2.imageFit === IMAGE_FIT_COVER || image2.imageFit !== IMAGE_FIT_CONTAIN && imageFit === IMAGE_FIT_COVER;
}
function parseInt$1(value) {
  return typeof value === "string" ? Number.parseInt(value, 10) : value;
}
function parseLengthPercentage(input) {
  if (typeof input === "number") {
    return { pixel: input };
  }
  if (typeof input === "string") {
    const value = parseInt$1(input);
    return input.endsWith("%") ? { percent: value } : { pixel: value };
  }
  return { pixel: 0 };
}
function computeSlideRect(containerRect, padding) {
  const paddingValue = parseLengthPercentage(padding);
  const paddingPixels = paddingValue.percent !== void 0 ? containerRect.width / 100 * paddingValue.percent : paddingValue.pixel;
  return {
    width: Math.max(containerRect.width - 2 * paddingPixels, 0),
    height: Math.max(containerRect.height - 2 * paddingPixels, 0)
  };
}
function devicePixelRatio() {
  return (hasWindow() ? window === null || window === void 0 ? void 0 : window.devicePixelRatio : void 0) || 1;
}
function getSlideIndex(index, slidesCount) {
  return slidesCount > 0 ? (index % slidesCount + slidesCount) % slidesCount : 0;
}
function hasSlides(slides) {
  return slides.length > 0;
}
function getSlide(slides, index) {
  return slides[getSlideIndex(index, slides.length)];
}
function getSlideIfPresent(slides, index) {
  return hasSlides(slides) ? getSlide(slides, index) : void 0;
}
function getSlideKey(slide) {
  return isImageSlide(slide) ? slide.src : void 0;
}
function addToolbarButton(toolbar, key, button) {
  if (!button)
    return toolbar;
  const { buttons, ...restToolbar } = toolbar;
  const index = buttons.findIndex((item) => item === key);
  const buttonWithKey = react.exports.isValidElement(button) ? react.exports.cloneElement(button, { key }, null) : button;
  if (index >= 0) {
    const result = [...buttons];
    result.splice(index, 1, buttonWithKey);
    return { buttons: result, ...restToolbar };
  }
  return { buttons: [buttonWithKey, ...buttons], ...restToolbar };
}
function calculatePreload(carousel, slides, minimum = 0) {
  return Math.min(carousel.preload, Math.max(carousel.finite ? slides.length - 1 : Math.floor(slides.length / 2), minimum));
}
const isReact19 = Number(react.exports.version.split(".")[0]) >= 19;
function makeInertWhen(condition) {
  const legacyValue = condition ? "" : void 0;
  return { inert: isReact19 ? condition : legacyValue };
}
const LightboxDefaultProps = {
  open: false,
  close: () => {
  },
  index: 0,
  slides: [],
  render: {},
  plugins: [],
  toolbar: { buttons: [ACTION_CLOSE] },
  labels: {},
  animation: {
    fade: 250,
    swipe: 500,
    easing: {
      fade: "ease",
      swipe: "ease-out",
      navigation: "ease-in-out"
    }
  },
  carousel: {
    finite: false,
    preload: 2,
    padding: "16px",
    spacing: "30%",
    imageFit: IMAGE_FIT_CONTAIN,
    imageProps: {}
  },
  controller: {
    ref: null,
    focus: true,
    aria: false,
    touchAction: "none",
    closeOnPullUp: false,
    closeOnPullDown: false,
    closeOnBackdropClick: false,
    preventDefaultWheelX: true,
    preventDefaultWheelY: false
  },
  portal: {},
  noScroll: {
    disabled: false
  },
  on: {},
  styles: {},
  className: ""
};
function createModule(name, component) {
  return { name, component };
}
function createNode(module2, children) {
  return { module: module2, children };
}
function traverseNode(node, target, apply) {
  if (node.module.name === target) {
    return apply(node);
  }
  if (node.children) {
    return [
      createNode(node.module, node.children.flatMap((n2) => {
        var _a;
        return (_a = traverseNode(n2, target, apply)) !== null && _a !== void 0 ? _a : [];
      }))
    ];
  }
  return [node];
}
function traverse(nodes, target, apply) {
  return nodes.flatMap((node) => {
    var _a;
    return (_a = traverseNode(node, target, apply)) !== null && _a !== void 0 ? _a : [];
  });
}
function withPlugins(root, plugins = [], augmentations = []) {
  let config = root;
  const contains2 = (target) => {
    const nodes = [...config];
    while (nodes.length > 0) {
      const node = nodes.pop();
      if ((node === null || node === void 0 ? void 0 : node.module.name) === target)
        return true;
      if (node === null || node === void 0 ? void 0 : node.children)
        nodes.push(...node.children);
    }
    return false;
  };
  const addParent = (target, module2) => {
    if (target === "") {
      config = [createNode(module2, config)];
      return;
    }
    config = traverse(config, target, (node) => [createNode(module2, [node])]);
  };
  const append = (target, module2) => {
    config = traverse(config, target, (node) => [createNode(node.module, [createNode(module2, node.children)])]);
  };
  const addChild = (target, module2, precede) => {
    config = traverse(config, target, (node) => {
      var _a;
      return [
        createNode(node.module, [
          ...precede ? [createNode(module2)] : [],
          ...(_a = node.children) !== null && _a !== void 0 ? _a : [],
          ...!precede ? [createNode(module2)] : []
        ])
      ];
    });
  };
  const addSibling = (target, module2, precede) => {
    config = traverse(config, target, (node) => [
      ...precede ? [createNode(module2)] : [],
      node,
      ...!precede ? [createNode(module2)] : []
    ]);
  };
  const addModule = (module2) => {
    append(MODULE_CONTROLLER, module2);
  };
  const replace = (target, module2) => {
    config = traverse(config, target, (node) => [createNode(module2, node.children)]);
  };
  const remove = (target) => {
    config = traverse(config, target, (node) => node.children);
  };
  const augment = (augmentation) => {
    augmentations.push(augmentation);
  };
  plugins.forEach((plugin) => {
    plugin({
      contains: contains2,
      addParent,
      append,
      addChild,
      addSibling,
      addModule,
      replace,
      remove,
      augment
    });
  });
  return {
    config,
    augmentation: (props) => augmentations.reduce((acc, augmentation) => augmentation(acc), props)
  };
}
const DocumentContext = react.exports.createContext(null);
const useDocumentContext = makeUseContext("useDocument", "DocumentContext", DocumentContext);
function DocumentContextProvider({ nodeRef, children }) {
  const context = react.exports.useMemo(() => {
    const getOwnerDocument = (node) => {
      var _a;
      return ((_a = node || nodeRef.current) === null || _a === void 0 ? void 0 : _a.ownerDocument) || document;
    };
    const getOwnerWindow = (node) => {
      var _a;
      return ((_a = getOwnerDocument(node)) === null || _a === void 0 ? void 0 : _a.defaultView) || window;
    };
    return { getOwnerDocument, getOwnerWindow };
  }, [nodeRef]);
  return react.exports.createElement(DocumentContext.Provider, { value: context }, children);
}
const EventsContext = react.exports.createContext(null);
const useEvents = makeUseContext("useEvents", "EventsContext", EventsContext);
function EventsProvider({ children }) {
  const [subscriptions] = react.exports.useState({});
  react.exports.useEffect(() => () => {
    Object.keys(subscriptions).forEach((topic) => delete subscriptions[topic]);
  }, [subscriptions]);
  const context = react.exports.useMemo(() => {
    const unsubscribe = (topic, callback) => {
      var _a;
      (_a = subscriptions[topic]) === null || _a === void 0 ? void 0 : _a.splice(0, subscriptions[topic].length, ...subscriptions[topic].filter((cb2) => cb2 !== callback));
    };
    const subscribe = (topic, callback) => {
      if (!subscriptions[topic]) {
        subscriptions[topic] = [];
      }
      subscriptions[topic].push(callback);
      return () => unsubscribe(topic, callback);
    };
    const publish = (...[topic, event]) => {
      var _a;
      (_a = subscriptions[topic]) === null || _a === void 0 ? void 0 : _a.forEach((callback) => callback(event));
    };
    return { publish, subscribe, unsubscribe };
  }, [subscriptions]);
  return react.exports.createElement(EventsContext.Provider, { value: context }, children);
}
const LightboxPropsContext = react.exports.createContext(null);
const useLightboxProps = makeUseContext("useLightboxProps", "LightboxPropsContext", LightboxPropsContext);
function LightboxPropsProvider({ children, ...props }) {
  return react.exports.createElement(LightboxPropsContext.Provider, { value: props }, children);
}
const LightboxStateContext = react.exports.createContext(null);
const useLightboxState = makeUseContext("useLightboxState", "LightboxStateContext", LightboxStateContext);
const LightboxDispatchContext = react.exports.createContext(null);
const useLightboxDispatch = makeUseContext("useLightboxDispatch", "LightboxDispatchContext", LightboxDispatchContext);
function reducer$1(state, action) {
  switch (action.type) {
    case "swipe": {
      const { slides } = state;
      const increment = (action === null || action === void 0 ? void 0 : action.increment) || 0;
      const globalIndex = state.globalIndex + increment;
      const currentIndex = getSlideIndex(globalIndex, slides.length);
      const currentSlide = getSlideIfPresent(slides, currentIndex);
      const animation = increment || action.duration ? {
        increment,
        duration: action.duration,
        easing: action.easing
      } : void 0;
      return { slides, currentIndex, globalIndex, currentSlide, animation };
    }
    case "update":
      if (action.slides !== state.slides || action.index !== state.currentIndex) {
        return {
          slides: action.slides,
          currentIndex: action.index,
          globalIndex: action.index,
          currentSlide: getSlideIfPresent(action.slides, action.index)
        };
      }
      return state;
    default:
      throw new Error(UNKNOWN_ACTION_TYPE);
  }
}
function LightboxStateProvider({ slides, index, children }) {
  const [state, dispatch] = react.exports.useReducer(reducer$1, {
    slides,
    currentIndex: index,
    globalIndex: index,
    currentSlide: getSlideIfPresent(slides, index)
  });
  react.exports.useEffect(() => {
    dispatch({ type: "update", slides, index });
  }, [slides, index]);
  const context = react.exports.useMemo(() => ({ ...state, state, dispatch }), [state, dispatch]);
  return react.exports.createElement(
    LightboxDispatchContext.Provider,
    { value: dispatch },
    react.exports.createElement(LightboxStateContext.Provider, { value: context }, children)
  );
}
const TimeoutsContext = react.exports.createContext(null);
const useTimeouts = makeUseContext("useTimeouts", "TimeoutsContext", TimeoutsContext);
function TimeoutsProvider({ children }) {
  const [timeouts] = react.exports.useState([]);
  react.exports.useEffect(() => () => {
    timeouts.forEach((tid) => window.clearTimeout(tid));
    timeouts.splice(0, timeouts.length);
  }, [timeouts]);
  const context = react.exports.useMemo(() => {
    const removeTimeout = (id2) => {
      timeouts.splice(0, timeouts.length, ...timeouts.filter((tid) => tid !== id2));
    };
    const setTimeout2 = (fn2, delay) => {
      const id2 = window.setTimeout(() => {
        removeTimeout(id2);
        fn2();
      }, delay);
      timeouts.push(id2);
      return id2;
    };
    const clearTimeout2 = (id2) => {
      if (id2 !== void 0) {
        removeTimeout(id2);
        window.clearTimeout(id2);
      }
    };
    return { setTimeout: setTimeout2, clearTimeout: clearTimeout2 };
  }, [timeouts]);
  return react.exports.createElement(TimeoutsContext.Provider, { value: context }, children);
}
const IconButton = react.exports.forwardRef(function IconButton2({ label: label$1, className, icon: Icon, renderIcon, onClick, style, ...rest }, ref) {
  const { styles: styles2, labels } = useLightboxProps();
  const buttonLabel = label(labels, label$1);
  return react.exports.createElement("button", { ref, type: "button", title: buttonLabel, "aria-label": buttonLabel, className: clsx(cssClass(ELEMENT_BUTTON), className), onClick, style: { ...style, ...styles2.button }, ...rest }, renderIcon ? renderIcon() : react.exports.createElement(Icon, { className: cssClass(ELEMENT_ICON), style: styles2.icon }));
});
function svgIcon(name, children) {
  const icon = (props) => react.exports.createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: "24", height: "24", "aria-hidden": "true", focusable: "false", ...props }, children);
  icon.displayName = name;
  return icon;
}
function createIcon(name, glyph) {
  return svgIcon(name, react.exports.createElement(
    "g",
    { fill: "currentColor" },
    react.exports.createElement("path", { d: "M0 0h24v24H0z", fill: "none" }),
    glyph
  ));
}
const CloseIcon = createIcon("Close", react.exports.createElement("path", { d: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" }));
const PreviousIcon = createIcon("Previous", react.exports.createElement("path", { d: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" }));
const NextIcon = createIcon("Next", react.exports.createElement("path", { d: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" }));
const LoadingIcon = createIcon("Loading", react.exports.createElement(react.exports.Fragment, null, Array.from({ length: 8 }).map((_, index, array) => react.exports.createElement("line", { key: index, x1: "12", y1: "6.5", x2: "12", y2: "1.8", strokeLinecap: "round", strokeWidth: "2.6", stroke: "currentColor", strokeOpacity: 1 / array.length * (index + 1), transform: `rotate(${360 / array.length * index}, 12, 12)` }))));
const ErrorIcon = createIcon("Error", react.exports.createElement("path", { d: "M21.9,21.9l-8.49-8.49l0,0L3.59,3.59l0,0L2.1,2.1L0.69,3.51L3,5.83V19c0,1.1,0.9,2,2,2h13.17l2.31,2.31L21.9,21.9z M5,18 l3.5-4.5l2.5,3.01L12.17,15l3,3H5z M21,18.17L5.83,3H19c1.1,0,2,0.9,2,2V18.17z" }));
const useLayoutEffect = hasWindow() ? react.exports.useLayoutEffect : react.exports.useEffect;
function useMotionPreference() {
  const [reduceMotion, setReduceMotion] = react.exports.useState(false);
  react.exports.useEffect(() => {
    var _a, _b;
    const mediaQuery = (_a = window.matchMedia) === null || _a === void 0 ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)");
    setReduceMotion(mediaQuery === null || mediaQuery === void 0 ? void 0 : mediaQuery.matches);
    const listener = (event) => setReduceMotion(event.matches);
    (_b = mediaQuery === null || mediaQuery === void 0 ? void 0 : mediaQuery.addEventListener) === null || _b === void 0 ? void 0 : _b.call(mediaQuery, "change", listener);
    return () => {
      var _a2;
      return (_a2 = mediaQuery === null || mediaQuery === void 0 ? void 0 : mediaQuery.removeEventListener) === null || _a2 === void 0 ? void 0 : _a2.call(mediaQuery, "change", listener);
    };
  }, []);
  return reduceMotion;
}
function currentTransformation(node) {
  let x2 = 0;
  let y2 = 0;
  let z2 = 0;
  const matrix = window.getComputedStyle(node).transform;
  const matcher = matrix.match(/matrix.*\((.+)\)/);
  if (matcher) {
    const values = matcher[1].split(",").map(parseInt$1);
    if (values.length === 6) {
      x2 = values[4];
      y2 = values[5];
    } else if (values.length === 16) {
      x2 = values[12];
      y2 = values[13];
      z2 = values[14];
    }
  }
  return { x: x2, y: y2, z: z2 };
}
function useAnimation(nodeRef, computeAnimation) {
  const snapshot = react.exports.useRef();
  const animation = react.exports.useRef();
  const reduceMotion = useMotionPreference();
  useLayoutEffect(() => {
    var _a, _b, _c;
    if (nodeRef.current && snapshot.current !== void 0 && !reduceMotion) {
      const { keyframes, duration, easing, onfinish } = computeAnimation(snapshot.current, nodeRef.current.getBoundingClientRect(), currentTransformation(nodeRef.current)) || {};
      if (keyframes && duration) {
        (_a = animation.current) === null || _a === void 0 ? void 0 : _a.cancel();
        animation.current = void 0;
        try {
          animation.current = (_c = (_b = nodeRef.current).animate) === null || _c === void 0 ? void 0 : _c.call(_b, keyframes, { duration, easing });
        } catch (err) {
          console.error(err);
        }
        if (animation.current) {
          animation.current.onfinish = () => {
            animation.current = void 0;
            onfinish === null || onfinish === void 0 ? void 0 : onfinish();
          };
        }
      }
    }
    snapshot.current = void 0;
  });
  return {
    prepareAnimation: (currentSnapshot) => {
      snapshot.current = currentSnapshot;
    },
    isAnimationPlaying: () => {
      var _a;
      return ((_a = animation.current) === null || _a === void 0 ? void 0 : _a.playState) === "running";
    }
  };
}
function useContainerRect() {
  const containerRef = react.exports.useRef(null);
  const observerRef = react.exports.useRef();
  const [containerRect, setContainerRect] = react.exports.useState();
  const setContainerRef = react.exports.useCallback((node) => {
    containerRef.current = node;
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = void 0;
    }
    const updateContainerRect = () => {
      if (node) {
        const styles2 = window.getComputedStyle(node);
        const parse = (value) => parseFloat(value) || 0;
        setContainerRect({
          width: Math.round(node.clientWidth - parse(styles2.paddingLeft) - parse(styles2.paddingRight)),
          height: Math.round(node.clientHeight - parse(styles2.paddingTop) - parse(styles2.paddingBottom))
        });
      } else {
        setContainerRect(void 0);
      }
    };
    updateContainerRect();
    if (node && typeof ResizeObserver !== "undefined") {
      observerRef.current = new ResizeObserver(updateContainerRect);
      observerRef.current.observe(node);
    }
  }, []);
  return { setContainerRef, containerRef, containerRect };
}
function useDelay() {
  const timeoutId = react.exports.useRef();
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = useTimeouts();
  return react.exports.useCallback((callback, delay) => {
    clearTimeout2(timeoutId.current);
    timeoutId.current = setTimeout2(callback, delay > 0 ? delay : 0);
  }, [setTimeout2, clearTimeout2]);
}
function useEventCallback(fn2) {
  const ref = react.exports.useRef(fn2);
  useLayoutEffect(() => {
    ref.current = fn2;
  });
  return react.exports.useCallback((...args) => {
    var _a;
    return (_a = ref.current) === null || _a === void 0 ? void 0 : _a.call(ref, ...args);
  }, []);
}
function setRef(ref, value) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}
function useForkRef(refA, refB) {
  return react.exports.useMemo(() => refA == null && refB == null ? null : (refValue) => {
    setRef(refA, refValue);
    setRef(refB, refValue);
  }, [refA, refB]);
}
function useLoseFocus(focus, disabled = false) {
  const focused = react.exports.useRef();
  useLayoutEffect(() => {
    if (disabled && focused.current) {
      focused.current = false;
      focus();
    }
  }, [disabled, focus]);
  const onFocus = react.exports.useCallback(() => {
    focused.current = true;
  }, []);
  const onBlur = react.exports.useCallback(() => {
    focused.current = false;
  }, []);
  return { onFocus, onBlur };
}
function useRTL() {
  const [isRTL, setIsRTL] = react.exports.useState(false);
  useLayoutEffect(() => {
    setIsRTL(window.getComputedStyle(window.document.documentElement).direction === "rtl");
  }, []);
  return isRTL;
}
function useSensors() {
  const [subscribers] = react.exports.useState({});
  const notifySubscribers = react.exports.useCallback((type, event) => {
    var _a;
    (_a = subscribers[type]) === null || _a === void 0 ? void 0 : _a.forEach((listener) => {
      if (!event.isPropagationStopped())
        listener(event);
    });
  }, [subscribers]);
  const registerSensors = react.exports.useMemo(() => ({
    onPointerDown: (event) => notifySubscribers(EVENT_ON_POINTER_DOWN, event),
    onPointerMove: (event) => notifySubscribers(EVENT_ON_POINTER_MOVE, event),
    onPointerUp: (event) => notifySubscribers(EVENT_ON_POINTER_UP, event),
    onPointerLeave: (event) => notifySubscribers(EVENT_ON_POINTER_LEAVE, event),
    onPointerCancel: (event) => notifySubscribers(EVENT_ON_POINTER_CANCEL, event),
    onKeyDown: (event) => notifySubscribers(EVENT_ON_KEY_DOWN, event),
    onKeyUp: (event) => notifySubscribers(EVENT_ON_KEY_UP, event),
    onWheel: (event) => notifySubscribers(EVENT_ON_WHEEL, event)
  }), [notifySubscribers]);
  const subscribeSensors = react.exports.useCallback((type, callback) => {
    if (!subscribers[type]) {
      subscribers[type] = [];
    }
    subscribers[type].unshift(callback);
    return () => {
      const listeners2 = subscribers[type];
      if (listeners2) {
        listeners2.splice(0, listeners2.length, ...listeners2.filter((el) => el !== callback));
      }
    };
  }, [subscribers]);
  return { registerSensors, subscribeSensors };
}
function useThrottle(callback, delay) {
  const lastCallbackTime = react.exports.useRef(0);
  const delayCallback = useDelay();
  const executeCallback = useEventCallback((...args) => {
    lastCallbackTime.current = Date.now();
    callback(args);
  });
  return react.exports.useCallback((...args) => {
    delayCallback(() => {
      executeCallback(args);
    }, delay - (Date.now() - lastCallbackTime.current));
  }, [delay, executeCallback, delayCallback]);
}
const slidePrefix = makeComposePrefix("slide");
const slideImagePrefix = makeComposePrefix("slide_image");
function ImageSlide({ slide: image2, offset: offset2, render, rect, imageFit, imageProps, onClick, onLoad, onError, style }) {
  var _a, _b, _c, _d, _e, _f, _g;
  const [status, setStatus] = react.exports.useState(SLIDE_STATUS_LOADING);
  const { publish } = useEvents();
  const { setTimeout: setTimeout2 } = useTimeouts();
  const imageRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    if (offset2 === 0) {
      publish(activeSlideStatus(status));
    }
  }, [offset2, status, publish]);
  const handleLoading = useEventCallback((img) => {
    ("decode" in img ? img.decode() : Promise.resolve()).catch(() => {
    }).then(() => {
      if (!img.parentNode) {
        return;
      }
      setStatus(SLIDE_STATUS_COMPLETE);
      setTimeout2(() => {
        onLoad === null || onLoad === void 0 ? void 0 : onLoad(img);
      }, 0);
    });
  });
  const setImageRef = react.exports.useCallback((img) => {
    imageRef.current = img;
    if (img === null || img === void 0 ? void 0 : img.complete) {
      handleLoading(img);
    }
  }, [handleLoading]);
  const handleOnLoad = react.exports.useCallback((event) => {
    handleLoading(event.currentTarget);
  }, [handleLoading]);
  const handleOnError = useEventCallback(() => {
    setStatus(SLIDE_STATUS_ERROR);
    onError === null || onError === void 0 ? void 0 : onError();
  });
  const cover = isImageFitCover(image2, imageFit);
  const nonInfinite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const maxWidth = nonInfinite(Math.max(...((_b = (_a = image2.srcSet) === null || _a === void 0 ? void 0 : _a.map((x2) => x2.width)) !== null && _b !== void 0 ? _b : []).concat(image2.width ? [image2.width] : []).filter(Boolean)), ((_c = imageRef.current) === null || _c === void 0 ? void 0 : _c.naturalWidth) || 0);
  const maxHeight = nonInfinite(Math.max(...((_e = (_d = image2.srcSet) === null || _d === void 0 ? void 0 : _d.map((x2) => x2.height)) !== null && _e !== void 0 ? _e : []).concat(image2.height ? [image2.height] : []).filter(Boolean)), ((_f = imageRef.current) === null || _f === void 0 ? void 0 : _f.naturalHeight) || 0);
  const defaultStyle = maxWidth && maxHeight ? {
    maxWidth: `min(${maxWidth}px, 100%)`,
    maxHeight: `min(${maxHeight}px, 100%)`
  } : {
    maxWidth: "100%",
    maxHeight: "100%"
  };
  const srcSet = (_g = image2.srcSet) === null || _g === void 0 ? void 0 : _g.sort((a, b) => a.width - b.width).map((item) => `${item.src} ${item.width}w`).join(", ");
  const estimateActualWidth = () => rect && !cover && image2.width && image2.height ? rect.height / image2.height * image2.width : Number.MAX_VALUE;
  const sizes = srcSet && rect && hasWindow() ? `${Math.round(Math.min(estimateActualWidth(), rect.width))}px` : void 0;
  const { style: imagePropsStyle, className: imagePropsClassName, ...restImageProps } = imageProps || {};
  return react.exports.createElement(
    react.exports.Fragment,
    null,
    react.exports.createElement("img", { ref: setImageRef, onLoad: handleOnLoad, onError: handleOnError, onClick, draggable: false, className: clsx(cssClass(slideImagePrefix()), cover && cssClass(slideImagePrefix("cover")), status !== SLIDE_STATUS_COMPLETE && cssClass(slideImagePrefix("loading")), imagePropsClassName), style: { ...defaultStyle, ...style, ...imagePropsStyle }, ...restImageProps, alt: image2.alt, sizes, srcSet, src: image2.src }),
    status !== SLIDE_STATUS_COMPLETE && react.exports.createElement(
      "div",
      { className: cssClass(slidePrefix(SLIDE_STATUS_PLACEHOLDER)) },
      status === SLIDE_STATUS_LOADING && ((render === null || render === void 0 ? void 0 : render.iconLoading) ? render.iconLoading() : react.exports.createElement(LoadingIcon, { className: clsx(cssClass(ELEMENT_ICON), cssClass(slidePrefix(SLIDE_STATUS_LOADING))) })),
      status === SLIDE_STATUS_ERROR && ((render === null || render === void 0 ? void 0 : render.iconError) ? render.iconError() : react.exports.createElement(ErrorIcon, { className: clsx(cssClass(ELEMENT_ICON), cssClass(slidePrefix(SLIDE_STATUS_ERROR))) }))
    )
  );
}
const LightboxRoot = react.exports.forwardRef(function LightboxRoot2({ className, children, ...rest }, ref) {
  const nodeRef = react.exports.useRef(null);
  return react.exports.createElement(
    DocumentContextProvider,
    { nodeRef },
    react.exports.createElement("div", { ref: useForkRef(ref, nodeRef), className: clsx(cssClass("root"), className), ...rest }, children)
  );
});
var SwipeState;
(function(SwipeState2) {
  SwipeState2[SwipeState2["NONE"] = 0] = "NONE";
  SwipeState2[SwipeState2["SWIPE"] = 1] = "SWIPE";
  SwipeState2[SwipeState2["PULL"] = 2] = "PULL";
  SwipeState2[SwipeState2["ANIMATION"] = 3] = "ANIMATION";
})(SwipeState || (SwipeState = {}));
function usePointerEvents(subscribeSensors, onPointerDown, onPointerMove, onPointerUp, disabled) {
  react.exports.useEffect(() => !disabled ? cleanup(subscribeSensors(EVENT_ON_POINTER_DOWN, onPointerDown), subscribeSensors(EVENT_ON_POINTER_MOVE, onPointerMove), subscribeSensors(EVENT_ON_POINTER_UP, onPointerUp), subscribeSensors(EVENT_ON_POINTER_LEAVE, onPointerUp), subscribeSensors(EVENT_ON_POINTER_CANCEL, onPointerUp)) : () => {
  }, [subscribeSensors, onPointerDown, onPointerMove, onPointerUp, disabled]);
}
var Gesture;
(function(Gesture2) {
  Gesture2[Gesture2["NONE"] = 0] = "NONE";
  Gesture2[Gesture2["SWIPE"] = 1] = "SWIPE";
  Gesture2[Gesture2["PULL"] = 2] = "PULL";
})(Gesture || (Gesture = {}));
const SWIPE_THRESHOLD = 30;
function usePointerSwipe(subscribeSensors, isSwipeValid, containerWidth, swipeAnimationDuration, onSwipeStart, onSwipeProgress, onSwipeFinish, onSwipeCancel, pullUpEnabled, pullDownEnabled, onPullStart, onPullProgress, onPullFinish, onPullCancel) {
  const offset2 = react.exports.useRef(0);
  const pointers = react.exports.useRef([]);
  const activePointer = react.exports.useRef();
  const startTime = react.exports.useRef(0);
  const gesture = react.exports.useRef(Gesture.NONE);
  const clearPointer = react.exports.useCallback((event) => {
    if (activePointer.current === event.pointerId) {
      activePointer.current = void 0;
      gesture.current = Gesture.NONE;
    }
    const currentPointers = pointers.current;
    currentPointers.splice(0, currentPointers.length, ...currentPointers.filter((p2) => p2.pointerId !== event.pointerId));
  }, []);
  const addPointer = react.exports.useCallback((event) => {
    clearPointer(event);
    event.persist();
    pointers.current.push(event);
  }, [clearPointer]);
  const onPointerDown = useEventCallback((event) => {
    addPointer(event);
  });
  const exceedsPullThreshold = (value, threshold) => pullDownEnabled && value > threshold || pullUpEnabled && value < -threshold;
  const onPointerUp = useEventCallback((event) => {
    if (pointers.current.find((x2) => x2.pointerId === event.pointerId) && activePointer.current === event.pointerId) {
      const duration = Date.now() - startTime.current;
      const currentOffset = offset2.current;
      if (gesture.current === Gesture.SWIPE) {
        if (Math.abs(currentOffset) > 0.3 * containerWidth || Math.abs(currentOffset) > 5 && duration < swipeAnimationDuration) {
          onSwipeFinish(currentOffset, duration);
        } else {
          onSwipeCancel(currentOffset);
        }
      } else if (gesture.current === Gesture.PULL) {
        if (exceedsPullThreshold(currentOffset, 2 * SWIPE_THRESHOLD)) {
          onPullFinish(currentOffset, duration);
        } else {
          onPullCancel(currentOffset);
        }
      }
      offset2.current = 0;
      gesture.current = Gesture.NONE;
    }
    clearPointer(event);
  });
  const onPointerMove = useEventCallback((event) => {
    const pointer = pointers.current.find((p2) => p2.pointerId === event.pointerId);
    if (pointer) {
      const isCurrentPointer = activePointer.current === event.pointerId;
      if (event.buttons === 0) {
        if (isCurrentPointer && offset2.current !== 0) {
          onPointerUp(event);
        } else {
          clearPointer(pointer);
        }
        return;
      }
      const deltaX = event.clientX - pointer.clientX;
      const deltaY = event.clientY - pointer.clientY;
      if (activePointer.current === void 0) {
        const startGesture = (newGesture) => {
          addPointer(event);
          activePointer.current = event.pointerId;
          startTime.current = Date.now();
          gesture.current = newGesture;
        };
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > SWIPE_THRESHOLD && isSwipeValid(deltaX)) {
          startGesture(Gesture.SWIPE);
          onSwipeStart();
        } else if (Math.abs(deltaY) > Math.abs(deltaX) && exceedsPullThreshold(deltaY, SWIPE_THRESHOLD)) {
          startGesture(Gesture.PULL);
          onPullStart();
        }
      } else if (isCurrentPointer) {
        if (gesture.current === Gesture.SWIPE) {
          offset2.current = deltaX;
          onSwipeProgress(deltaX);
        } else if (gesture.current === Gesture.PULL) {
          offset2.current = deltaY;
          onPullProgress(deltaY);
        }
      }
    }
  });
  usePointerEvents(subscribeSensors, onPointerDown, onPointerMove, onPointerUp);
}
function usePreventWheelDefaults({ preventDefaultWheelX, preventDefaultWheelY }) {
  const ref = react.exports.useRef(null);
  const listener = useEventCallback((event) => {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (horizontal && preventDefaultWheelX || !horizontal && preventDefaultWheelY || event.ctrlKey) {
      event.preventDefault();
    }
  });
  return react.exports.useCallback((node) => {
    var _a;
    if (node) {
      node.addEventListener("wheel", listener, { passive: false });
    } else {
      (_a = ref.current) === null || _a === void 0 ? void 0 : _a.removeEventListener("wheel", listener);
    }
    ref.current = node;
  }, [listener]);
}
function useWheelSwipe(swipeState, subscribeSensors, isSwipeValid, containerWidth, swipeAnimationDuration, onSwipeStart, onSwipeProgress, onSwipeFinish, onSwipeCancel) {
  const offset2 = react.exports.useRef(0);
  const intent = react.exports.useRef(0);
  const intentCleanup = react.exports.useRef();
  const resetCleanup = react.exports.useRef();
  const wheelInertia = react.exports.useRef(0);
  const wheelInertiaCleanup = react.exports.useRef();
  const startTime = react.exports.useRef(0);
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = useTimeouts();
  const cancelSwipeIntentCleanup = react.exports.useCallback(() => {
    if (intentCleanup.current) {
      clearTimeout2(intentCleanup.current);
      intentCleanup.current = void 0;
    }
  }, [clearTimeout2]);
  const cancelSwipeResetCleanup = react.exports.useCallback(() => {
    if (resetCleanup.current) {
      clearTimeout2(resetCleanup.current);
      resetCleanup.current = void 0;
    }
  }, [clearTimeout2]);
  const handleCleanup = useEventCallback(() => {
    if (swipeState !== SwipeState.SWIPE) {
      offset2.current = 0;
      startTime.current = 0;
      cancelSwipeIntentCleanup();
      cancelSwipeResetCleanup();
    }
  });
  react.exports.useEffect(handleCleanup, [swipeState, handleCleanup]);
  const handleCancelSwipe = useEventCallback((currentSwipeOffset) => {
    resetCleanup.current = void 0;
    if (offset2.current === currentSwipeOffset) {
      onSwipeCancel(offset2.current);
    }
  });
  const onWheel = useEventCallback((event) => {
    if (event.ctrlKey) {
      return;
    }
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      return;
    }
    const setWheelInertia = (inertia) => {
      wheelInertia.current = inertia;
      clearTimeout2(wheelInertiaCleanup.current);
      wheelInertiaCleanup.current = inertia > 0 ? setTimeout2(() => {
        wheelInertia.current = 0;
        wheelInertiaCleanup.current = void 0;
      }, 300) : void 0;
    };
    if (swipeState === SwipeState.NONE) {
      if (Math.abs(event.deltaX) <= 1.2 * Math.abs(wheelInertia.current)) {
        setWheelInertia(event.deltaX);
        return;
      }
      if (!isSwipeValid(-event.deltaX)) {
        return;
      }
      intent.current += event.deltaX;
      cancelSwipeIntentCleanup();
      if (Math.abs(intent.current) > 30) {
        intent.current = 0;
        setWheelInertia(0);
        startTime.current = Date.now();
        onSwipeStart();
      } else {
        const currentSwipeIntent = intent.current;
        intentCleanup.current = setTimeout2(() => {
          intentCleanup.current = void 0;
          if (currentSwipeIntent === intent.current) {
            intent.current = 0;
          }
        }, swipeAnimationDuration);
      }
    } else if (swipeState === SwipeState.SWIPE) {
      let newSwipeOffset = offset2.current - event.deltaX;
      newSwipeOffset = Math.min(Math.abs(newSwipeOffset), containerWidth) * Math.sign(newSwipeOffset);
      offset2.current = newSwipeOffset;
      onSwipeProgress(newSwipeOffset);
      cancelSwipeResetCleanup();
      if (Math.abs(newSwipeOffset) > 0.2 * containerWidth) {
        setWheelInertia(event.deltaX);
        onSwipeFinish(newSwipeOffset, Date.now() - startTime.current);
        return;
      }
      resetCleanup.current = setTimeout2(() => handleCancelSwipe(newSwipeOffset), 2 * swipeAnimationDuration);
    } else {
      setWheelInertia(event.deltaX);
    }
  });
  react.exports.useEffect(() => subscribeSensors(EVENT_ON_WHEEL, onWheel), [subscribeSensors, onWheel]);
}
const cssContainerPrefix = makeComposePrefix("container");
const ControllerContext = react.exports.createContext(null);
const useController = makeUseContext("useController", "ControllerContext", ControllerContext);
function Controller({ children, ...props }) {
  var _a;
  const { carousel, animation, controller, on, styles: styles2, render } = props;
  const { closeOnPullUp, closeOnPullDown, preventDefaultWheelX, preventDefaultWheelY } = controller;
  const [toolbarWidth, setToolbarWidth] = react.exports.useState();
  const state = useLightboxState();
  const dispatch = useLightboxDispatch();
  const [swipeState, setSwipeState] = react.exports.useState(SwipeState.NONE);
  const swipeOffset = react.exports.useRef(0);
  const pullOffset = react.exports.useRef(0);
  const pullOpacity = react.exports.useRef(1);
  const { registerSensors, subscribeSensors } = useSensors();
  const { subscribe, publish } = useEvents();
  const cleanupAnimationIncrement = useDelay();
  const cleanupSwipeOffset = useDelay();
  const cleanupPullOffset = useDelay();
  const { containerRef, setContainerRef, containerRect } = useContainerRect();
  const handleContainerRef = useForkRef(usePreventWheelDefaults({ preventDefaultWheelX, preventDefaultWheelY }), setContainerRef);
  const carouselRef = react.exports.useRef(null);
  const setCarouselRef = useForkRef(carouselRef, void 0);
  const { getOwnerDocument } = useDocumentContext();
  const isRTL = useRTL();
  const rtl = (value) => (isRTL ? -1 : 1) * (typeof value === "number" ? value : 1);
  const focus = useEventCallback(() => {
    var _a2;
    return (_a2 = containerRef.current) === null || _a2 === void 0 ? void 0 : _a2.focus();
  });
  const getLightboxProps = useEventCallback(() => props);
  const getLightboxState = useEventCallback(() => state);
  const prev = react.exports.useCallback((params) => publish(ACTION_PREV, params), [publish]);
  const next = react.exports.useCallback((params) => publish(ACTION_NEXT, params), [publish]);
  const close = react.exports.useCallback(() => publish(ACTION_CLOSE), [publish]);
  const isSwipeValid = (offset2) => !(carousel.finite && (rtl(offset2) > 0 && state.currentIndex === 0 || rtl(offset2) < 0 && state.currentIndex === state.slides.length - 1));
  const setSwipeOffset = (offset2) => {
    var _a2;
    swipeOffset.current = offset2;
    (_a2 = containerRef.current) === null || _a2 === void 0 ? void 0 : _a2.style.setProperty(cssVar("swipe_offset"), `${Math.round(offset2)}px`);
  };
  const setPullOffset = (offset2) => {
    var _a2, _b;
    pullOffset.current = offset2;
    pullOpacity.current = (() => {
      const threshold = 60;
      const minOpacity = 0.5;
      const offsetValue = (() => {
        if (closeOnPullDown && offset2 > 0)
          return offset2;
        if (closeOnPullUp && offset2 < 0)
          return -offset2;
        return 0;
      })();
      return Math.min(Math.max(round$1(1 - offsetValue / threshold * (1 - minOpacity), 2), minOpacity), 1);
    })();
    (_a2 = containerRef.current) === null || _a2 === void 0 ? void 0 : _a2.style.setProperty(cssVar("pull_offset"), `${Math.round(offset2)}px`);
    (_b = containerRef.current) === null || _b === void 0 ? void 0 : _b.style.setProperty(cssVar("pull_opacity"), `${pullOpacity.current}`);
  };
  const { prepareAnimation: preparePullAnimation } = useAnimation(carouselRef, (snapshot, rect, translate) => {
    if (carouselRef.current && containerRect) {
      return {
        keyframes: [
          {
            transform: `translate(0, ${snapshot.rect.y - rect.y + translate.y}px)`,
            opacity: snapshot.opacity
          },
          { transform: "translate(0, 0)", opacity: 1 }
        ],
        duration: snapshot.duration,
        easing: animation.easing.fade
      };
    }
    return void 0;
  });
  const pull = (offset2, cancel) => {
    if (closeOnPullUp || closeOnPullDown) {
      setPullOffset(offset2);
      let duration = 0;
      if (carouselRef.current) {
        duration = animation.fade * (cancel ? 2 : 1);
        preparePullAnimation({
          rect: carouselRef.current.getBoundingClientRect(),
          opacity: pullOpacity.current,
          duration
        });
      }
      cleanupPullOffset(() => {
        setPullOffset(0);
        setSwipeState(SwipeState.NONE);
      }, duration);
      setSwipeState(SwipeState.ANIMATION);
      if (!cancel) {
        close();
      }
    }
  };
  const { prepareAnimation, isAnimationPlaying } = useAnimation(carouselRef, (snapshot, rect, translate) => {
    var _a2;
    if (carouselRef.current && containerRect && ((_a2 = state.animation) === null || _a2 === void 0 ? void 0 : _a2.duration)) {
      const parsedSpacing = parseLengthPercentage(carousel.spacing);
      const spacingValue = (parsedSpacing.percent ? parsedSpacing.percent * containerRect.width / 100 : parsedSpacing.pixel) || 0;
      return {
        keyframes: [
          {
            transform: `translate(${rtl(state.globalIndex - snapshot.index) * (containerRect.width + spacingValue) + snapshot.rect.x - rect.x + translate.x}px, 0)`
          },
          { transform: "translate(0, 0)" }
        ],
        duration: state.animation.duration,
        easing: state.animation.easing
      };
    }
    return void 0;
  });
  const swipe = useEventCallback((action) => {
    var _a2, _b;
    const currentSwipeOffset = action.offset || 0;
    const swipeDuration = !currentSwipeOffset ? (_a2 = animation.navigation) !== null && _a2 !== void 0 ? _a2 : animation.swipe : animation.swipe;
    const swipeEasing = !currentSwipeOffset && !isAnimationPlaying() ? animation.easing.navigation : animation.easing.swipe;
    let { direction } = action;
    const count = (_b = action.count) !== null && _b !== void 0 ? _b : 1;
    let newSwipeState = SwipeState.ANIMATION;
    let newSwipeAnimationDuration = swipeDuration * count;
    if (!direction) {
      const containerWidth = containerRect === null || containerRect === void 0 ? void 0 : containerRect.width;
      const elapsedTime = action.duration || 0;
      const expectedTime = containerWidth ? swipeDuration / containerWidth * Math.abs(currentSwipeOffset) : swipeDuration;
      if (count !== 0) {
        if (elapsedTime < expectedTime) {
          newSwipeAnimationDuration = newSwipeAnimationDuration / expectedTime * Math.max(elapsedTime, expectedTime / 5);
        } else if (containerWidth) {
          newSwipeAnimationDuration = swipeDuration / containerWidth * (containerWidth - Math.abs(currentSwipeOffset));
        }
        direction = rtl(currentSwipeOffset) > 0 ? ACTION_PREV : ACTION_NEXT;
      } else {
        newSwipeAnimationDuration = swipeDuration / 2;
      }
    }
    let increment = 0;
    if (direction === ACTION_PREV) {
      if (isSwipeValid(rtl(1))) {
        increment = -count;
      } else {
        newSwipeState = SwipeState.NONE;
        newSwipeAnimationDuration = swipeDuration;
      }
    } else if (direction === ACTION_NEXT) {
      if (isSwipeValid(rtl(-1))) {
        increment = count;
      } else {
        newSwipeState = SwipeState.NONE;
        newSwipeAnimationDuration = swipeDuration;
      }
    }
    newSwipeAnimationDuration = Math.round(newSwipeAnimationDuration);
    cleanupSwipeOffset(() => {
      setSwipeOffset(0);
      setSwipeState(SwipeState.NONE);
    }, newSwipeAnimationDuration);
    if (carouselRef.current) {
      prepareAnimation({
        rect: carouselRef.current.getBoundingClientRect(),
        index: state.globalIndex
      });
    }
    setSwipeState(newSwipeState);
    publish(ACTION_SWIPE, {
      type: "swipe",
      increment,
      duration: newSwipeAnimationDuration,
      easing: swipeEasing
    });
  });
  react.exports.useEffect(() => {
    var _a2, _b;
    if (((_a2 = state.animation) === null || _a2 === void 0 ? void 0 : _a2.increment) && ((_b = state.animation) === null || _b === void 0 ? void 0 : _b.duration)) {
      cleanupAnimationIncrement(() => dispatch({ type: "swipe", increment: 0 }), state.animation.duration);
    }
  }, [state.animation, dispatch, cleanupAnimationIncrement]);
  const swipeParams = [
    subscribeSensors,
    isSwipeValid,
    (containerRect === null || containerRect === void 0 ? void 0 : containerRect.width) || 0,
    animation.swipe,
    () => setSwipeState(SwipeState.SWIPE),
    (offset2) => setSwipeOffset(offset2),
    (offset2, duration) => swipe({ offset: offset2, duration, count: 1 }),
    (offset2) => swipe({ offset: offset2, count: 0 })
  ];
  const pullParams = [
    () => {
      if (closeOnPullDown) {
        setSwipeState(SwipeState.PULL);
      }
    },
    (offset2) => setPullOffset(offset2),
    (offset2) => pull(offset2),
    (offset2) => pull(offset2, true)
  ];
  usePointerSwipe(...swipeParams, closeOnPullUp, closeOnPullDown, ...pullParams);
  useWheelSwipe(swipeState, ...swipeParams);
  const focusOnMount = useEventCallback(() => {
    if (controller.focus && getOwnerDocument().querySelector(`.${cssClass(MODULE_PORTAL)} .${cssClass(cssContainerPrefix())}`)) {
      focus();
    }
  });
  react.exports.useEffect(focusOnMount, [focusOnMount]);
  const onViewCallback = useEventCallback(() => {
    var _a2;
    (_a2 = on.view) === null || _a2 === void 0 ? void 0 : _a2.call(on, { index: state.currentIndex });
  });
  react.exports.useEffect(onViewCallback, [state.globalIndex, onViewCallback]);
  react.exports.useEffect(() => cleanup(subscribe(ACTION_PREV, (action) => swipe({ direction: ACTION_PREV, ...action })), subscribe(ACTION_NEXT, (action) => swipe({ direction: ACTION_NEXT, ...action })), subscribe(ACTION_SWIPE, (action) => dispatch(action))), [subscribe, swipe, dispatch]);
  const context = react.exports.useMemo(() => ({
    prev,
    next,
    close,
    focus,
    slideRect: containerRect ? computeSlideRect(containerRect, carousel.padding) : { width: 0, height: 0 },
    containerRect: containerRect || { width: 0, height: 0 },
    subscribeSensors,
    containerRef,
    setCarouselRef,
    toolbarWidth,
    setToolbarWidth
  }), [
    prev,
    next,
    close,
    focus,
    subscribeSensors,
    containerRect,
    containerRef,
    setCarouselRef,
    toolbarWidth,
    setToolbarWidth,
    carousel.padding
  ]);
  react.exports.useImperativeHandle(controller.ref, () => ({
    prev,
    next,
    close,
    focus,
    getLightboxProps,
    getLightboxState
  }), [prev, next, close, focus, getLightboxProps, getLightboxState]);
  return react.exports.createElement("div", { ref: handleContainerRef, className: clsx(cssClass(cssContainerPrefix()), cssClass(CLASS_FLEX_CENTER)), style: {
    ...swipeState === SwipeState.SWIPE ? { [cssVar("swipe_offset")]: `${Math.round(swipeOffset.current)}px` } : null,
    ...swipeState === SwipeState.PULL ? {
      [cssVar("pull_offset")]: `${Math.round(pullOffset.current)}px`,
      [cssVar("pull_opacity")]: `${pullOpacity.current}`
    } : null,
    ...controller.touchAction !== "none" ? { [cssVar("controller_touch_action")]: controller.touchAction } : null,
    ...styles2.container
  }, ...controller.aria ? { role: "presentation", "aria-live": "polite" } : null, tabIndex: -1, ...registerSensors }, containerRect && react.exports.createElement(
    ControllerContext.Provider,
    { value: context },
    children,
    (_a = render.controls) === null || _a === void 0 ? void 0 : _a.call(render)
  ));
}
const ControllerModule = createModule(MODULE_CONTROLLER, Controller);
function cssPrefix$2(value) {
  return composePrefix(MODULE_CAROUSEL, value);
}
function cssSlidePrefix(value) {
  return composePrefix("slide", value);
}
function CarouselSlide({ slide, offset: offset2 }) {
  const containerRef = react.exports.useRef(null);
  const { currentIndex } = useLightboxState();
  const { slideRect, close, focus } = useController();
  const { render, carousel: { imageFit, imageProps }, on: { click: onClick }, controller: { closeOnBackdropClick }, styles: { slide: style } } = useLightboxProps();
  const { getOwnerDocument } = useDocumentContext();
  const offscreen = offset2 !== 0;
  react.exports.useEffect(() => {
    var _a;
    if (offscreen && ((_a = containerRef.current) === null || _a === void 0 ? void 0 : _a.contains(getOwnerDocument().activeElement))) {
      focus();
    }
  }, [offscreen, focus, getOwnerDocument]);
  const renderSlide = () => {
    var _a, _b, _c, _d;
    let rendered = (_a = render.slide) === null || _a === void 0 ? void 0 : _a.call(render, { slide, offset: offset2, rect: slideRect });
    if (!rendered && isImageSlide(slide)) {
      rendered = react.exports.createElement(ImageSlide, { slide, offset: offset2, render, rect: slideRect, imageFit, imageProps, onClick: !offscreen ? () => onClick === null || onClick === void 0 ? void 0 : onClick({ index: currentIndex }) : void 0 });
    }
    return rendered ? react.exports.createElement(
      react.exports.Fragment,
      null,
      (_b = render.slideHeader) === null || _b === void 0 ? void 0 : _b.call(render, { slide }),
      ((_c = render.slideContainer) !== null && _c !== void 0 ? _c : ({ children }) => children)({ slide, children: rendered }),
      (_d = render.slideFooter) === null || _d === void 0 ? void 0 : _d.call(render, { slide })
    ) : null;
  };
  const handleBackdropClick = (event) => {
    const container = containerRef.current;
    const target = event.target instanceof HTMLElement ? event.target : void 0;
    if (closeOnBackdropClick && target && container && (target === container || Array.from(container.children).find((x2) => x2 === target) && target.classList.contains(cssClass(CLASS_SLIDE_WRAPPER)))) {
      close();
    }
  };
  return react.exports.createElement("div", { ref: containerRef, className: clsx(cssClass(cssSlidePrefix()), !offscreen && cssClass(cssSlidePrefix("current")), cssClass(CLASS_FLEX_CENTER)), ...makeInertWhen(offscreen), onClick: handleBackdropClick, style }, renderSlide());
}
function Placeholder() {
  const style = useLightboxProps().styles.slide;
  return react.exports.createElement("div", { className: cssClass("slide"), style });
}
function Carousel({ carousel }) {
  const { slides, currentIndex, globalIndex } = useLightboxState();
  const { setCarouselRef } = useController();
  const spacingValue = parseLengthPercentage(carousel.spacing);
  const paddingValue = parseLengthPercentage(carousel.padding);
  const preload = calculatePreload(carousel, slides, 1);
  const items = [];
  if (hasSlides(slides)) {
    for (let index = currentIndex - preload; index <= currentIndex + preload; index += 1) {
      const slide = getSlide(slides, index);
      const key = globalIndex - currentIndex + index;
      const placeholder = carousel.finite && (index < 0 || index > slides.length - 1);
      items.push(!placeholder ? {
        key: [`${key}`, getSlideKey(slide)].filter(Boolean).join("|"),
        offset: index - currentIndex,
        slide
      } : { key });
    }
  }
  return react.exports.createElement("div", { ref: setCarouselRef, className: clsx(cssClass(cssPrefix$2()), items.length > 0 && cssClass(cssPrefix$2("with_slides"))), style: {
    [`${cssVar(cssPrefix$2("slides_count"))}`]: items.length,
    [`${cssVar(cssPrefix$2("spacing_px"))}`]: spacingValue.pixel || 0,
    [`${cssVar(cssPrefix$2("spacing_percent"))}`]: spacingValue.percent || 0,
    [`${cssVar(cssPrefix$2("padding_px"))}`]: paddingValue.pixel || 0,
    [`${cssVar(cssPrefix$2("padding_percent"))}`]: paddingValue.percent || 0
  } }, items.map(({ key, slide, offset: offset2 }) => slide ? react.exports.createElement(CarouselSlide, { key, slide, offset: offset2 }) : react.exports.createElement(Placeholder, { key })));
}
const CarouselModule = createModule(MODULE_CAROUSEL, Carousel);
function useNavigationState() {
  const { carousel } = useLightboxProps();
  const { slides, currentIndex } = useLightboxState();
  const prevDisabled = slides.length === 0 || carousel.finite && currentIndex === 0;
  const nextDisabled = slides.length === 0 || carousel.finite && currentIndex === slides.length - 1;
  return { prevDisabled, nextDisabled };
}
function useKeyboardNavigation(subscribeSensors) {
  var _a;
  const isRTL = useRTL();
  const { publish } = useEvents();
  const { animation } = useLightboxProps();
  const { prevDisabled, nextDisabled } = useNavigationState();
  const throttle = ((_a = animation.navigation) !== null && _a !== void 0 ? _a : animation.swipe) / 2;
  const prev = useThrottle(() => publish(ACTION_PREV), throttle);
  const next = useThrottle(() => publish(ACTION_NEXT), throttle);
  const handleKeyDown = useEventCallback((event) => {
    switch (event.key) {
      case VK_ESCAPE:
        publish(ACTION_CLOSE);
        break;
      case VK_ARROW_LEFT:
        if (!(isRTL ? nextDisabled : prevDisabled))
          (isRTL ? next : prev)();
        break;
      case VK_ARROW_RIGHT:
        if (!(isRTL ? prevDisabled : nextDisabled))
          (isRTL ? prev : next)();
        break;
    }
  });
  react.exports.useEffect(() => subscribeSensors(EVENT_ON_KEY_DOWN, handleKeyDown), [subscribeSensors, handleKeyDown]);
}
function NavigationButton({ label: label2, icon, renderIcon, action, onClick, disabled, style }) {
  return react.exports.createElement(IconButton, { label: label2, icon, renderIcon, className: cssClass(`navigation_${action}`), disabled, onClick, style, ...useLoseFocus(useController().focus, disabled) });
}
function Navigation({ render: { buttonPrev, buttonNext, iconPrev, iconNext }, styles: styles2 }) {
  const { prev, next, subscribeSensors } = useController();
  const { prevDisabled, nextDisabled } = useNavigationState();
  useKeyboardNavigation(subscribeSensors);
  return react.exports.createElement(
    react.exports.Fragment,
    null,
    buttonPrev ? buttonPrev() : react.exports.createElement(NavigationButton, { label: "Previous", action: ACTION_PREV, icon: PreviousIcon, renderIcon: iconPrev, style: styles2.navigationPrev, disabled: prevDisabled, onClick: prev }),
    buttonNext ? buttonNext() : react.exports.createElement(NavigationButton, { label: "Next", action: ACTION_NEXT, icon: NextIcon, renderIcon: iconNext, style: styles2.navigationNext, disabled: nextDisabled, onClick: next })
  );
}
const NavigationModule = createModule(MODULE_NAVIGATION, Navigation);
const noScroll = cssClass(CLASS_NO_SCROLL);
const noScrollPadding = cssClass(CLASS_NO_SCROLL_PADDING);
function isHTMLElement$1(element) {
  return "style" in element;
}
function padScrollbar(element, padding, rtl) {
  const styles2 = window.getComputedStyle(element);
  const property = rtl ? "padding-left" : "padding-right";
  const computedValue = rtl ? styles2.paddingLeft : styles2.paddingRight;
  const originalValue = element.style.getPropertyValue(property);
  element.style.setProperty(property, `${(parseInt$1(computedValue) || 0) + padding}px`);
  return () => {
    if (originalValue) {
      element.style.setProperty(property, originalValue);
    } else {
      element.style.removeProperty(property);
    }
  };
}
function NoScroll({ noScroll: { disabled }, children }) {
  const rtl = useRTL();
  const { getOwnerDocument, getOwnerWindow } = useDocumentContext();
  react.exports.useEffect(() => {
    if (disabled)
      return () => {
      };
    const cleanup2 = [];
    const ownerWindow = getOwnerWindow();
    const { body, documentElement } = getOwnerDocument();
    const scrollbar = Math.round(ownerWindow.innerWidth - documentElement.clientWidth);
    if (scrollbar > 0) {
      cleanup2.push(padScrollbar(body, scrollbar, rtl));
      const elements = body.getElementsByTagName("*");
      for (let i = 0; i < elements.length; i += 1) {
        const element = elements[i];
        if (isHTMLElement$1(element) && ownerWindow.getComputedStyle(element).getPropertyValue("position") === "fixed" && !element.classList.contains(noScrollPadding)) {
          cleanup2.push(padScrollbar(element, scrollbar, rtl));
        }
      }
    }
    body.classList.add(noScroll);
    return () => {
      body.classList.remove(noScroll);
      cleanup2.forEach((clean) => clean());
    };
  }, [rtl, disabled, getOwnerDocument, getOwnerWindow]);
  return react.exports.createElement(react.exports.Fragment, null, children);
}
const NoScrollModule = createModule(MODULE_NO_SCROLL, NoScroll);
function cssPrefix$1(value) {
  return composePrefix(MODULE_PORTAL, value);
}
function setAttribute(element, attribute, value) {
  const previousValue = element.getAttribute(attribute);
  element.setAttribute(attribute, value);
  return () => {
    if (previousValue) {
      element.setAttribute(attribute, previousValue);
    } else {
      element.removeAttribute(attribute);
    }
  };
}
function Portal({ children, animation, styles: styles2, className, on, portal, close }) {
  const [mounted, setMounted] = react.exports.useState(false);
  const [visible, setVisible] = react.exports.useState(false);
  const cleanup2 = react.exports.useRef([]);
  const restoreFocus = react.exports.useRef(null);
  const { setTimeout: setTimeout2 } = useTimeouts();
  const { subscribe } = useEvents();
  const reduceMotion = useMotionPreference();
  const animationDuration = !reduceMotion ? animation.fade : 0;
  react.exports.useEffect(() => {
    setMounted(true);
    return () => {
      setMounted(false);
      setVisible(false);
    };
  }, []);
  const handleCleanup = useEventCallback(() => {
    cleanup2.current.forEach((clean) => clean());
    cleanup2.current = [];
  });
  const handleClose = useEventCallback(() => {
    var _a;
    setVisible(false);
    handleCleanup();
    (_a = on.exiting) === null || _a === void 0 ? void 0 : _a.call(on);
    setTimeout2(() => {
      var _a2;
      (_a2 = on.exited) === null || _a2 === void 0 ? void 0 : _a2.call(on);
      close();
    }, animationDuration);
  });
  react.exports.useEffect(() => subscribe(ACTION_CLOSE, handleClose), [subscribe, handleClose]);
  const handleEnter = useEventCallback((node) => {
    var _a, _b, _c;
    node.scrollTop;
    setVisible(true);
    (_a = on.entering) === null || _a === void 0 ? void 0 : _a.call(on);
    const elements = (_c = (_b = node.parentNode) === null || _b === void 0 ? void 0 : _b.children) !== null && _c !== void 0 ? _c : [];
    for (let i = 0; i < elements.length; i += 1) {
      const element = elements[i];
      if (["TEMPLATE", "SCRIPT", "STYLE"].indexOf(element.tagName) === -1 && element !== node) {
        cleanup2.current.push(setAttribute(element, "inert", ""));
        cleanup2.current.push(setAttribute(element, "aria-hidden", "true"));
      }
    }
    cleanup2.current.push(() => {
      var _a2, _b2;
      (_b2 = (_a2 = restoreFocus.current) === null || _a2 === void 0 ? void 0 : _a2.focus) === null || _b2 === void 0 ? void 0 : _b2.call(_a2);
    });
    setTimeout2(() => {
      var _a2;
      (_a2 = on.entered) === null || _a2 === void 0 ? void 0 : _a2.call(on);
    }, animationDuration);
  });
  const handleRef = react.exports.useCallback((node) => {
    if (node) {
      handleEnter(node);
    } else {
      handleCleanup();
    }
  }, [handleEnter, handleCleanup]);
  return mounted ? reactDom.exports.createPortal(react.exports.createElement(LightboxRoot, { ref: handleRef, className: clsx(className, cssClass(cssPrefix$1()), cssClass(CLASS_NO_SCROLL_PADDING), visible && cssClass(cssPrefix$1("open"))), role: "presentation", "aria-live": "polite", style: {
    ...animation.fade !== LightboxDefaultProps.animation.fade ? { [cssVar("fade_animation_duration")]: `${animationDuration}ms` } : null,
    ...animation.easing.fade !== LightboxDefaultProps.animation.easing.fade ? { [cssVar("fade_animation_timing_function")]: animation.easing.fade } : null,
    ...styles2.root
  }, onFocus: (event) => {
    if (!restoreFocus.current) {
      restoreFocus.current = event.relatedTarget;
    }
  } }, children), portal.root || document.body) : null;
}
const PortalModule = createModule(MODULE_PORTAL, Portal);
function Root({ children }) {
  return react.exports.createElement(react.exports.Fragment, null, children);
}
const RootModule = createModule(MODULE_ROOT, Root);
function cssPrefix(value) {
  return composePrefix(MODULE_TOOLBAR, value);
}
function Toolbar({ toolbar: { buttons }, render: { buttonClose, iconClose }, styles: styles2 }) {
  const { close, setToolbarWidth } = useController();
  const { setContainerRef, containerRect } = useContainerRect();
  useLayoutEffect(() => {
    setToolbarWidth(containerRect === null || containerRect === void 0 ? void 0 : containerRect.width);
  }, [setToolbarWidth, containerRect === null || containerRect === void 0 ? void 0 : containerRect.width]);
  const renderCloseButton = () => {
    if (buttonClose)
      return buttonClose();
    return react.exports.createElement(IconButton, { key: ACTION_CLOSE, label: "Close", icon: CloseIcon, renderIcon: iconClose, onClick: close });
  };
  return react.exports.createElement("div", { ref: setContainerRef, style: styles2.toolbar, className: cssClass(cssPrefix()) }, buttons === null || buttons === void 0 ? void 0 : buttons.map((button) => button === ACTION_CLOSE ? renderCloseButton() : button));
}
const ToolbarModule = createModule(MODULE_TOOLBAR, Toolbar);
function renderNode(node, props) {
  var _a;
  return react.exports.createElement(node.module.component, { key: node.module.name, ...props }, (_a = node.children) === null || _a === void 0 ? void 0 : _a.map((child) => renderNode(child, props)));
}
function mergeAnimation(defaultAnimation, animation = {}) {
  const { easing: defaultAnimationEasing, ...restDefaultAnimation } = defaultAnimation;
  const { easing, ...restAnimation } = animation;
  return {
    easing: { ...defaultAnimationEasing, ...easing },
    ...restDefaultAnimation,
    ...restAnimation
  };
}
function Lightbox({ carousel, animation, render, toolbar, controller, noScroll: noScroll2, on, plugins, slides, index, ...restProps }) {
  const { animation: defaultAnimation, carousel: defaultCarousel, render: defaultRender, toolbar: defaultToolbar, controller: defaultController, noScroll: defaultNoScroll, on: defaultOn, slides: defaultSlides, index: defaultIndex, plugins: defaultPlugins, ...restDefaultProps } = LightboxDefaultProps;
  const { config, augmentation } = withPlugins([
    createNode(PortalModule, [
      createNode(NoScrollModule, [
        createNode(ControllerModule, [
          createNode(CarouselModule),
          createNode(ToolbarModule),
          createNode(NavigationModule)
        ])
      ])
    ])
  ], plugins || defaultPlugins);
  const props = augmentation({
    animation: mergeAnimation(defaultAnimation, animation),
    carousel: { ...defaultCarousel, ...carousel },
    render: { ...defaultRender, ...render },
    toolbar: { ...defaultToolbar, ...toolbar },
    controller: { ...defaultController, ...controller },
    noScroll: { ...defaultNoScroll, ...noScroll2 },
    on: { ...defaultOn, ...on },
    ...restDefaultProps,
    ...restProps
  });
  if (!props.open)
    return null;
  return react.exports.createElement(
    LightboxPropsProvider,
    { ...props },
    react.exports.createElement(
      LightboxStateProvider,
      { slides: slides || defaultSlides, index: parseInt$1(index || defaultIndex) },
      react.exports.createElement(
        TimeoutsProvider,
        null,
        react.exports.createElement(EventsProvider, null, renderNode(createNode(RootModule, config), props))
      )
    )
  );
}
const defaultZoomProps = {
  maxZoomPixelRatio: 1,
  zoomInMultiplier: 2,
  doubleTapDelay: 300,
  doubleClickDelay: 500,
  doubleClickMaxStops: 2,
  keyboardMoveDistance: 50,
  wheelZoomDistanceFactor: 100,
  pinchZoomDistanceFactor: 100,
  scrollToZoom: false
};
const resolveZoomProps = (zoom) => ({
  ...defaultZoomProps,
  ...zoom
});
function useZoomAnimation(zoom, offsetX, offsetY, zoomWrapperRef) {
  const zoomAnimation = react.exports.useRef();
  const zoomAnimationStart = react.exports.useRef();
  const { zoom: zoomAnimationDuration } = useLightboxProps().animation;
  const reduceMotion = useMotionPreference();
  const playZoomAnimation = useEventCallback(() => {
    var _a, _b, _c;
    (_a = zoomAnimation.current) === null || _a === void 0 ? void 0 : _a.cancel();
    zoomAnimation.current = void 0;
    if (zoomAnimationStart.current && (zoomWrapperRef === null || zoomWrapperRef === void 0 ? void 0 : zoomWrapperRef.current)) {
      try {
        zoomAnimation.current = (_c = (_b = zoomWrapperRef.current).animate) === null || _c === void 0 ? void 0 : _c.call(_b, [
          { transform: zoomAnimationStart.current },
          { transform: `scale(${zoom}) translateX(${offsetX}px) translateY(${offsetY}px)` }
        ], {
          duration: !reduceMotion ? zoomAnimationDuration !== null && zoomAnimationDuration !== void 0 ? zoomAnimationDuration : 500 : 0,
          easing: zoomAnimation.current ? "ease-out" : "ease-in-out"
        });
      } catch (err) {
        console.error(err);
      }
      zoomAnimationStart.current = void 0;
      if (zoomAnimation.current) {
        zoomAnimation.current.onfinish = () => {
          zoomAnimation.current = void 0;
        };
      }
    }
  });
  useLayoutEffect(playZoomAnimation, [zoom, offsetX, offsetY, playZoomAnimation]);
  return react.exports.useCallback(() => {
    zoomAnimationStart.current = (zoomWrapperRef === null || zoomWrapperRef === void 0 ? void 0 : zoomWrapperRef.current) ? window.getComputedStyle(zoomWrapperRef.current).transform : void 0;
  }, [zoomWrapperRef]);
}
function useZoomCallback(zoom, disabled) {
  const { on } = useLightboxProps();
  const onZoomCallback = useEventCallback(() => {
    var _a;
    if (!disabled) {
      (_a = on.zoom) === null || _a === void 0 ? void 0 : _a.call(on, { zoom });
    }
  });
  react.exports.useEffect(onZoomCallback, [zoom, onZoomCallback]);
}
function useZoomProps() {
  const { zoom } = useLightboxProps();
  return resolveZoomProps(zoom);
}
function useZoomImageRect(slideRect, imageDimensions) {
  var _a, _b;
  let imageRect = { width: 0, height: 0 };
  let maxImageRect = { width: 0, height: 0 };
  const { currentSlide } = useLightboxState();
  const { imageFit } = useLightboxProps().carousel;
  const { maxZoomPixelRatio } = useZoomProps();
  if (slideRect && currentSlide) {
    const slide = { ...currentSlide, ...imageDimensions };
    if (isImageSlide(slide)) {
      const cover = isImageFitCover(slide, imageFit);
      const width = Math.max(...(((_a = slide.srcSet) === null || _a === void 0 ? void 0 : _a.map((x2) => x2.width)) || []).concat(slide.width ? [slide.width] : []));
      const height = Math.max(...(((_b = slide.srcSet) === null || _b === void 0 ? void 0 : _b.map((x2) => x2.height)) || []).concat(slide.height ? [slide.height] : []));
      if (width > 0 && height > 0 && slideRect.width > 0 && slideRect.height > 0) {
        maxImageRect = cover ? {
          width: Math.round(Math.min(width, slideRect.width / slideRect.height * height)),
          height: Math.round(Math.min(height, slideRect.height / slideRect.width * width))
        } : { width, height };
        maxImageRect = {
          width: maxImageRect.width * maxZoomPixelRatio,
          height: maxImageRect.height * maxZoomPixelRatio
        };
        imageRect = cover ? {
          width: Math.min(slideRect.width, maxImageRect.width, width),
          height: Math.min(slideRect.height, maxImageRect.height, height)
        } : {
          width: Math.round(Math.min(slideRect.width, slideRect.height / height * width, width)),
          height: Math.round(Math.min(slideRect.height, slideRect.width / width * height, height))
        };
      }
    }
  }
  const maxZoom = imageRect.width ? Math.max(round$1(maxImageRect.width / imageRect.width, 5), 1) : 1;
  return { imageRect, maxZoom };
}
function distance(pointerA, pointerB) {
  return ((pointerA.clientX - pointerB.clientX) ** 2 + (pointerA.clientY - pointerB.clientY) ** 2) ** 0.5;
}
function scaleZoom(value, delta, factor = 100, clamp = 2) {
  return value * Math.min(1 + Math.abs(delta / factor), clamp) ** Math.sign(delta);
}
function useZoomSensors(zoom, maxZoom, disabled, changeZoom, changeOffsets, zoomWrapperRef) {
  const activePointers = react.exports.useRef([]);
  const lastPointerDown = react.exports.useRef(0);
  const pinchZoomDistance = react.exports.useRef();
  const { globalIndex } = useLightboxState();
  const { getOwnerWindow } = useDocumentContext();
  const { containerRef, subscribeSensors } = useController();
  const { keyboardMoveDistance, zoomInMultiplier, wheelZoomDistanceFactor, scrollToZoom, doubleTapDelay, doubleClickDelay, doubleClickMaxStops, pinchZoomDistanceFactor } = useZoomProps();
  const translateCoordinates = react.exports.useCallback((event) => {
    if (containerRef.current) {
      const { pageX, pageY } = event;
      const { scrollX, scrollY } = getOwnerWindow();
      const { left: left2, top: top2, width, height } = containerRef.current.getBoundingClientRect();
      return [pageX - left2 - scrollX - width / 2, pageY - top2 - scrollY - height / 2];
    }
    return [];
  }, [containerRef, getOwnerWindow]);
  const onKeyDown = useEventCallback((event) => {
    const preventDefault = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (zoom > 1) {
      const move = (deltaX, deltaY) => {
        preventDefault();
        changeOffsets(deltaX, deltaY);
      };
      if (event.key === "ArrowDown") {
        move(0, keyboardMoveDistance);
      } else if (event.key === "ArrowUp") {
        move(0, -keyboardMoveDistance);
      } else if (event.key === "ArrowLeft") {
        move(-keyboardMoveDistance, 0);
      } else if (event.key === "ArrowRight") {
        move(keyboardMoveDistance, 0);
      }
    }
    const handleChangeZoom = (zoomValue) => {
      preventDefault();
      changeZoom(zoomValue);
    };
    const hasMeta = () => event.getModifierState("Meta");
    if (event.key === "+" || event.key === "=" && hasMeta()) {
      handleChangeZoom(zoom * zoomInMultiplier);
    } else if (event.key === "-" || event.key === "_" && hasMeta()) {
      handleChangeZoom(zoom / zoomInMultiplier);
    } else if (event.key === "0" && hasMeta()) {
      handleChangeZoom(1);
    }
  });
  const onWheel = useEventCallback((event) => {
    if (event.ctrlKey || scrollToZoom) {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.stopPropagation();
        changeZoom(scaleZoom(zoom, -event.deltaY, wheelZoomDistanceFactor), true, ...translateCoordinates(event));
        return;
      }
    }
    if (zoom > 1) {
      event.stopPropagation();
      if (!scrollToZoom) {
        changeOffsets(event.deltaX, event.deltaY);
      }
    }
  });
  const clearPointer = react.exports.useCallback((event) => {
    const pointers = activePointers.current;
    pointers.splice(0, pointers.length, ...pointers.filter((p2) => p2.pointerId !== event.pointerId));
  }, []);
  const replacePointer = react.exports.useCallback((event) => {
    clearPointer(event);
    event.persist();
    activePointers.current.push(event);
  }, [clearPointer]);
  const onPointerDown = useEventCallback((event) => {
    var _a;
    const pointers = activePointers.current;
    if (event.pointerType === "mouse" && event.buttons > 1 || !((_a = zoomWrapperRef === null || zoomWrapperRef === void 0 ? void 0 : zoomWrapperRef.current) === null || _a === void 0 ? void 0 : _a.contains(event.target))) {
      return;
    }
    if (zoom > 1) {
      event.stopPropagation();
    }
    const { timeStamp } = event;
    if (pointers.length === 0 && timeStamp - lastPointerDown.current < (event.pointerType === "touch" ? doubleTapDelay : doubleClickDelay)) {
      lastPointerDown.current = 0;
      changeZoom(zoom !== maxZoom ? zoom * Math.max(maxZoom ** (1 / doubleClickMaxStops), zoomInMultiplier) : 1, false, ...translateCoordinates(event));
    } else {
      lastPointerDown.current = timeStamp;
    }
    replacePointer(event);
    if (pointers.length === 2) {
      pinchZoomDistance.current = distance(pointers[0], pointers[1]);
    }
  });
  const onPointerMove = useEventCallback((event) => {
    const pointers = activePointers.current;
    const activePointer = pointers.find((p2) => p2.pointerId === event.pointerId);
    if (pointers.length === 2 && pinchZoomDistance.current) {
      event.stopPropagation();
      replacePointer(event);
      const currentDistance = distance(pointers[0], pointers[1]);
      const delta = currentDistance - pinchZoomDistance.current;
      if (Math.abs(delta) > 0) {
        changeZoom(scaleZoom(zoom, delta, pinchZoomDistanceFactor), true, ...pointers.map((x2) => translateCoordinates(x2)).reduce((acc, coordinate) => coordinate.map((x2, i) => acc[i] + x2 / 2)));
        pinchZoomDistance.current = currentDistance;
      }
      return;
    }
    if (zoom > 1) {
      event.stopPropagation();
      if (activePointer) {
        if (pointers.length === 1) {
          changeOffsets((activePointer.clientX - event.clientX) / zoom, (activePointer.clientY - event.clientY) / zoom);
        }
        replacePointer(event);
      }
    }
  });
  const onPointerUp = react.exports.useCallback((event) => {
    const pointers = activePointers.current;
    if (pointers.length === 2 && pointers.find((p2) => p2.pointerId === event.pointerId)) {
      pinchZoomDistance.current = void 0;
    }
    clearPointer(event);
  }, [clearPointer]);
  const cleanupSensors = react.exports.useCallback(() => {
    const pointers = activePointers.current;
    pointers.splice(0, pointers.length);
    lastPointerDown.current = 0;
    pinchZoomDistance.current = void 0;
  }, []);
  usePointerEvents(subscribeSensors, onPointerDown, onPointerMove, onPointerUp, disabled);
  react.exports.useEffect(cleanupSensors, [globalIndex, cleanupSensors]);
  react.exports.useEffect(() => {
    if (!disabled) {
      return cleanup(cleanupSensors, subscribeSensors(EVENT_ON_KEY_DOWN, onKeyDown), subscribeSensors(EVENT_ON_WHEEL, onWheel));
    }
    return () => {
    };
  }, [disabled, subscribeSensors, cleanupSensors, onKeyDown, onWheel]);
}
function useZoomState(imageRect, maxZoom, zoomWrapperRef) {
  const [zoom, setZoom] = react.exports.useState(1);
  const [offsetX, setOffsetX] = react.exports.useState(0);
  const [offsetY, setOffsetY] = react.exports.useState(0);
  const animate = useZoomAnimation(zoom, offsetX, offsetY, zoomWrapperRef);
  const { currentSlide, globalIndex } = useLightboxState();
  const { containerRect, slideRect } = useController();
  const { zoomInMultiplier } = useZoomProps();
  const currentSource = currentSlide && isImageSlide(currentSlide) ? currentSlide.src : void 0;
  const disabled = !currentSource || !(zoomWrapperRef === null || zoomWrapperRef === void 0 ? void 0 : zoomWrapperRef.current);
  useLayoutEffect(() => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }, [globalIndex, currentSource]);
  const changeOffsets = react.exports.useCallback((dx, dy, targetZoom) => {
    const newZoom = targetZoom || zoom;
    const newOffsetX = offsetX - (dx || 0);
    const newOffsetY = offsetY - (dy || 0);
    const maxOffsetX = (imageRect.width * newZoom - slideRect.width) / 2 / newZoom;
    const maxOffsetY = (imageRect.height * newZoom - slideRect.height) / 2 / newZoom;
    setOffsetX(Math.min(Math.abs(newOffsetX), Math.max(maxOffsetX, 0)) * Math.sign(newOffsetX));
    setOffsetY(Math.min(Math.abs(newOffsetY), Math.max(maxOffsetY, 0)) * Math.sign(newOffsetY));
  }, [zoom, offsetX, offsetY, slideRect, imageRect.width, imageRect.height]);
  const changeZoom = react.exports.useCallback((targetZoom, rapid, dx, dy) => {
    const newZoom = round$1(Math.min(Math.max(targetZoom + 1e-3 < maxZoom ? targetZoom : maxZoom, 1), maxZoom), 5);
    if (newZoom === zoom)
      return;
    if (!rapid) {
      animate();
    }
    changeOffsets(dx ? dx * (1 / zoom - 1 / newZoom) : 0, dy ? dy * (1 / zoom - 1 / newZoom) : 0, newZoom);
    setZoom(newZoom);
  }, [zoom, maxZoom, changeOffsets, animate]);
  const handleControllerRectChange = useEventCallback(() => {
    if (zoom > 1) {
      if (zoom > maxZoom) {
        changeZoom(maxZoom, true);
      }
      changeOffsets();
    }
  });
  useLayoutEffect(handleControllerRectChange, [containerRect.width, containerRect.height, handleControllerRectChange]);
  const zoomIn = react.exports.useCallback(() => changeZoom(zoom * zoomInMultiplier), [zoom, zoomInMultiplier, changeZoom]);
  const zoomOut = react.exports.useCallback(() => changeZoom(zoom / zoomInMultiplier), [zoom, zoomInMultiplier, changeZoom]);
  return { zoom, offsetX, offsetY, disabled, changeOffsets, changeZoom, zoomIn, zoomOut };
}
const ZoomControllerContext = react.exports.createContext(null);
const useZoom = makeUseContext("useZoom", "ZoomControllerContext", ZoomControllerContext);
function ZoomContextProvider({ children }) {
  const [zoomWrapper, setZoomWrapper] = react.exports.useState();
  const { slideRect } = useController();
  const { imageRect, maxZoom } = useZoomImageRect(slideRect, zoomWrapper === null || zoomWrapper === void 0 ? void 0 : zoomWrapper.imageDimensions);
  const { zoom, offsetX, offsetY, disabled, changeZoom, changeOffsets, zoomIn, zoomOut } = useZoomState(imageRect, maxZoom, zoomWrapper === null || zoomWrapper === void 0 ? void 0 : zoomWrapper.zoomWrapperRef);
  useZoomCallback(zoom, disabled);
  useZoomSensors(zoom, maxZoom, disabled, changeZoom, changeOffsets, zoomWrapper === null || zoomWrapper === void 0 ? void 0 : zoomWrapper.zoomWrapperRef);
  const zoomRef = react.exports.useMemo(() => ({ zoom, maxZoom, offsetX, offsetY, disabled, zoomIn, zoomOut, changeZoom }), [zoom, maxZoom, offsetX, offsetY, disabled, zoomIn, zoomOut, changeZoom]);
  react.exports.useImperativeHandle(useZoomProps().ref, () => zoomRef, [zoomRef]);
  const context = react.exports.useMemo(() => ({ ...zoomRef, setZoomWrapper }), [zoomRef, setZoomWrapper]);
  return react.exports.createElement(ZoomControllerContext.Provider, { value: context }, children);
}
const ZoomInIcon = createIcon("ZoomIn", react.exports.createElement(
  react.exports.Fragment,
  null,
  react.exports.createElement("path", { d: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" }),
  react.exports.createElement("path", { d: "M12 10h-2v2H9v-2H7V9h2V7h1v2h2v1z" })
));
const ZoomOutIcon = createIcon("ZoomOut", react.exports.createElement("path", { d: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM7 9h5v1H7z" }));
const ZoomButton = react.exports.forwardRef(function ZoomButton2({ zoomIn, onLoseFocus }, ref) {
  const wasEnabled = react.exports.useRef(false);
  const wasFocused = react.exports.useRef(false);
  const { zoom, maxZoom, zoomIn: zoomInCallback, zoomOut: zoomOutCallback, disabled: zoomDisabled } = useZoom();
  const { render } = useLightboxProps();
  const disabled = zoomDisabled || (zoomIn ? zoom >= maxZoom : zoom <= 1);
  react.exports.useEffect(() => {
    if (disabled && wasEnabled.current && wasFocused.current) {
      onLoseFocus();
    }
    if (!disabled) {
      wasEnabled.current = true;
    }
  }, [disabled, onLoseFocus]);
  return react.exports.createElement(IconButton, { ref, disabled, label: zoomIn ? "Zoom in" : "Zoom out", icon: zoomIn ? ZoomInIcon : ZoomOutIcon, renderIcon: zoomIn ? render.iconZoomIn : render.iconZoomOut, onClick: zoomIn ? zoomInCallback : zoomOutCallback, onFocus: () => {
    wasFocused.current = true;
  }, onBlur: () => {
    wasFocused.current = false;
  } });
});
function ZoomButtonsGroup() {
  const zoomInRef = react.exports.useRef(null);
  const zoomOutRef = react.exports.useRef(null);
  const { focus } = useController();
  const focusSibling = react.exports.useCallback((sibling) => {
    var _a, _b;
    if (!((_a = sibling.current) === null || _a === void 0 ? void 0 : _a.disabled)) {
      (_b = sibling.current) === null || _b === void 0 ? void 0 : _b.focus();
    } else {
      focus();
    }
  }, [focus]);
  const focusZoomIn = react.exports.useCallback(() => focusSibling(zoomInRef), [focusSibling]);
  const focusZoomOut = react.exports.useCallback(() => focusSibling(zoomOutRef), [focusSibling]);
  return react.exports.createElement(
    react.exports.Fragment,
    null,
    react.exports.createElement(ZoomButton, { zoomIn: true, ref: zoomInRef, onLoseFocus: focusZoomOut }),
    react.exports.createElement(ZoomButton, { ref: zoomOutRef, onLoseFocus: focusZoomIn })
  );
}
function ZoomToolbarControl() {
  const { render } = useLightboxProps();
  const zoomRef = useZoom();
  if (render.buttonZoom) {
    return react.exports.createElement(react.exports.Fragment, null, render.buttonZoom(zoomRef));
  }
  return react.exports.createElement(ZoomButtonsGroup, null);
}
function isResponsiveImageSlide(slide) {
  var _a;
  return (((_a = slide.srcSet) === null || _a === void 0 ? void 0 : _a.length) || 0) > 0;
}
function reducer({ current, preload }, { type, source }) {
  switch (type) {
    case "fetch":
      if (!current) {
        return { current: source };
      }
      return { current, preload: source };
    case "done":
      if (source === preload) {
        return { current: source };
      }
      return { current, preload };
    default:
      throw new Error(UNKNOWN_ACTION_TYPE);
  }
}
function ResponsiveImage(props) {
  var _a, _b;
  const [{ current, preload }, dispatch] = react.exports.useReducer(reducer, {});
  const { slide: image2, rect, imageFit, render, interactive } = props;
  const srcSet = image2.srcSet.sort((a, b) => a.width - b.width);
  const width = (_a = image2.width) !== null && _a !== void 0 ? _a : srcSet[srcSet.length - 1].width;
  const height = (_b = image2.height) !== null && _b !== void 0 ? _b : srcSet[srcSet.length - 1].height;
  const cover = isImageFitCover(image2, imageFit);
  const maxWidth = Math.max(...srcSet.map((x2) => x2.width));
  const targetWidth = Math.min((cover ? Math.max : Math.min)(rect.width, width * (rect.height / height)), maxWidth);
  const pixelDensity = devicePixelRatio();
  const handleResize = useEventCallback(() => {
    var _a2;
    const targetSource = (_a2 = srcSet.find((x2) => x2.width >= targetWidth * pixelDensity)) !== null && _a2 !== void 0 ? _a2 : srcSet[srcSet.length - 1];
    if (!current || srcSet.findIndex((x2) => x2.src === current) < srcSet.findIndex((x2) => x2 === targetSource)) {
      dispatch({ type: "fetch", source: targetSource.src });
    }
  });
  useLayoutEffect(handleResize, [rect.width, rect.height, pixelDensity, handleResize]);
  const handlePreload = useEventCallback((currentPreload) => dispatch({ type: "done", source: currentPreload }));
  const style = {
    WebkitTransform: !interactive ? "translateZ(0)" : "initial"
  };
  if (!cover) {
    Object.assign(style, rect.width / rect.height < width / height ? { width: "100%", height: "auto" } : { width: "auto", height: "100%" });
  }
  return react.exports.createElement(
    react.exports.Fragment,
    null,
    preload && preload !== current && react.exports.createElement(ImageSlide, { key: "preload", ...props, slide: { ...image2, src: preload, srcSet: void 0 }, style: { position: "absolute", visibility: "hidden", ...style }, onLoad: () => handlePreload(preload), render: {
      ...render,
      iconLoading: () => null,
      iconError: () => null
    } }),
    current && react.exports.createElement(ImageSlide, { key: "current", ...props, slide: { ...image2, src: current, srcSet: void 0 }, style })
  );
}
function ZoomWrapper({ render, slide, offset: offset2, rect }) {
  var _a;
  const [imageDimensions, setImageDimensions] = react.exports.useState();
  const zoomWrapperRef = react.exports.useRef(null);
  const { zoom, maxZoom, offsetX, offsetY, setZoomWrapper } = useZoom();
  const interactive = zoom > 1;
  const { carousel, on } = useLightboxProps();
  const { currentIndex } = useLightboxState();
  useLayoutEffect(() => {
    if (offset2 === 0) {
      setZoomWrapper({ zoomWrapperRef, imageDimensions });
      return () => setZoomWrapper(void 0);
    }
    return () => {
    };
  }, [offset2, imageDimensions, setZoomWrapper]);
  let rendered = (_a = render.slide) === null || _a === void 0 ? void 0 : _a.call(render, { slide, offset: offset2, rect, zoom, maxZoom });
  if (!rendered && isImageSlide(slide)) {
    const slideProps = {
      slide,
      offset: offset2,
      rect,
      render,
      imageFit: carousel.imageFit,
      imageProps: carousel.imageProps,
      onClick: offset2 === 0 ? () => {
        var _a2;
        return (_a2 = on.click) === null || _a2 === void 0 ? void 0 : _a2.call(on, { index: currentIndex });
      } : void 0
    };
    rendered = isResponsiveImageSlide(slide) ? react.exports.createElement(ResponsiveImage, { ...slideProps, slide, interactive, rect: offset2 === 0 ? { width: rect.width * zoom, height: rect.height * zoom } : rect }) : react.exports.createElement(ImageSlide, { onLoad: (img) => setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight }), ...slideProps });
  }
  if (!rendered)
    return null;
  return react.exports.createElement("div", { ref: zoomWrapperRef, className: clsx(cssClass(CLASS_FULLSIZE), cssClass(CLASS_FLEX_CENTER), cssClass(CLASS_SLIDE_WRAPPER), interactive && cssClass(CLASS_SLIDE_WRAPPER_INTERACTIVE)), style: offset2 === 0 ? { transform: `scale(${zoom}) translateX(${offsetX}px) translateY(${offsetY}px)` } : void 0 }, rendered);
}
const Zoom = ({ augment, addModule }) => {
  augment(({ zoom: zoomProps, toolbar, render, controller, ...restProps }) => {
    const zoom = resolveZoomProps(zoomProps);
    return {
      zoom,
      toolbar: addToolbarButton(toolbar, PLUGIN_ZOOM, react.exports.createElement(ZoomToolbarControl, null)),
      render: {
        ...render,
        slide: (props) => {
          var _a;
          return isImageSlide(props.slide) ? react.exports.createElement(ZoomWrapper, { render, ...props }) : (_a = render.slide) === null || _a === void 0 ? void 0 : _a.call(render, props);
        }
      },
      controller: { ...controller, preventDefaultWheelY: zoom.scrollToZoom },
      ...restProps
    };
  });
  addModule(createModule(PLUGIN_ZOOM, ZoomContextProvider));
};
var styles = "";
var previewLightbox = "";
const LightboxHost = ({
  slides,
  startIndex,
  onClose
}) => {
  const [open, setOpen] = React.useState(true);
  const hasMultipleImages = slides.length > 1;
  return /* @__PURE__ */ jsx(Lightbox, {
    open,
    close: () => {
      setOpen(false);
      onClose();
    },
    slides: slides.map((s) => ({
      src: s.src,
      filepath: s.filepath
    })),
    index: Math.min(startIndex, Math.max(0, slides.length - 1)),
    plugins: [Zoom],
    zoom: {
      maxZoomPixelRatio: 5,
      zoomInMultiplier: 1.5,
      wheelZoomDistanceFactor: 300,
      pinchZoomDistanceFactor: 300,
      scrollToZoom: true,
      doubleClickMaxStops: 2,
      doubleClickDelay: 300,
      keyboardMoveDistance: 50
    },
    carousel: {
      finite: !hasMultipleImages,
      preload: slides.length
    },
    toolbar: {
      buttons: ["zoom", "close"]
    },
    render: {
      iconLoading: () => /* @__PURE__ */ jsx("div", {
        children: t$1("Image is loading...")
      }),
      iconError: () => /* @__PURE__ */ jsx("div", {
        children: t$1("\u{1F61F} Cannot load image, image link maybe broken")
      }),
      buttonPrev: hasMultipleImages ? void 0 : () => null,
      buttonNext: hasMultipleImages ? void 0 : () => null
    },
    controller: {
      closeOnBackdropClick: true,
      closeOnPullDown: true
    }
  });
};
let lightboxHost = null;
function showPreviewImageDialog(imgUrl, filepath, allImages, startIndex = 0) {
  if (lightboxHost) {
    ReactDOM.unmountComponentAtNode(lightboxHost);
    lightboxHost.remove();
    lightboxHost = null;
  }
  const host = createDiv();
  document.body.appendChild(host);
  lightboxHost = host;
  const slides = allImages && allImages.length > 0 ? allImages : [{
    src: imgUrl,
    filepath
  }];
  const cleanup2 = () => {
    if (lightboxHost) {
      ReactDOM.unmountComponentAtNode(lightboxHost);
      lightboxHost.remove();
      lightboxHost = null;
    }
  };
  ReactDOM.render(/* @__PURE__ */ jsx(LightboxHost, {
    slides,
    startIndex,
    onClose: cleanup2
  }), host);
}
function SvgImage(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#000000",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-4.86 8.86l-3 3.87L9 13.14 6 17h12l-3.86-5.14z"
  }));
}
var image = "";
const Image$1 = (props) => {
  const {
    className,
    imgUrl,
    alt,
    referrerPolicy,
    filepath,
    allImages,
    index
  } = props;
  const [loadState, setLoadState] = react.exports.useState("loading");
  const imgRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    setLoadState("loading");
    const el = imgRef.current;
    if (el == null ? void 0 : el.complete) {
      setLoadState(el.naturalWidth > 0 ? "loaded" : "error");
    }
  }, [imgUrl]);
  const handleImageClick = () => {
    if (allImages && typeof index === "number") {
      showPreviewImageDialog(imgUrl, filepath, allImages, index);
    } else {
      showPreviewImageDialog(imgUrl, filepath);
    }
  };
  const loadClass = loadState === "loading" ? " is-loading" : loadState === "error" ? " is-error" : "";
  return /* @__PURE__ */ jsxs("div", {
    className: "image-container " + (className != null ? className : "") + loadClass,
    onClick: handleImageClick,
    style: props.style,
    children: [/* @__PURE__ */ jsx("img", {
      ref: imgRef,
      src: imgUrl,
      alt,
      decoding: "async",
      loading: "lazy",
      referrerPolicy,
      style: {
        width: "100%",
        height: "100%",
        objectFit: "cover"
      },
      onLoad: () => setLoadState("loaded"),
      onError: () => setLoadState("error")
    }), loadState === "loading" && /* @__PURE__ */ jsx("span", {
      className: "image-placeholder",
      "aria-hidden": "true",
      children: /* @__PURE__ */ jsx(SvgImage, {
        className: "image-placeholder-icon"
      })
    }), loadState === "error" && /* @__PURE__ */ jsx("span", {
      className: "image-placeholder",
      children: t$1("Image load failed")
    })]
  });
};
const MAX_COLS = 3;
const GAP = 2;
const CELL_WIDTH = 110;
const SINGLE_CELL_WIDTH = 160;
const MemoImage = (props) => {
  const {
    memo: memo2
  } = props;
  const {
    app: app2
  } = appStore.getState().dailyNotesState;
  const {
    all
  } = parseMemoImages(memo2, app2);
  if (all.length === 0) {
    return null;
  }
  const count = all.length;
  const cols = count >= MAX_COLS ? MAX_COLS : count;
  const cell = count === 1 ? SINGLE_CELL_WIDTH : CELL_WIDTH;
  const gridWidth = cols * cell + (cols - 1) * GAP;
  const imageGridStyles = {
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    gap: `${GAP}px`,
    marginTop: "4px",
    width: `${gridWidth}px`,
    maxWidth: "100%"
  };
  const imageItemStyles = {
    aspectRatio: "1 / 1",
    overflow: "hidden"
  };
  const imageStyle = {
    width: "100%",
    height: "100%"
  };
  return /* @__PURE__ */ jsx("div", {
    className: "images-wrapper",
    style: imageGridStyles,
    children: all.map((image2, idx) => /* @__PURE__ */ jsx("div", {
      style: imageItemStyles,
      children: /* @__PURE__ */ jsx(Image$1, {
        className: "memo-img",
        imgUrl: image2.src,
        alt: "",
        filepath: image2.filepath,
        style: imageStyle,
        referrerPolicy: !image2.filepath ? "no-referrer" : void 0,
        allImages: all,
        index: idx
      })
    }, idx))
  });
};
function tryOpenInternalLink(e, sourcePath, closeDialog) {
  const anchor = e.target instanceof Element ? e.target.closest("a.internal-link") : null;
  if (!anchor) {
    return false;
  }
  e.preventDefault();
  const linkText = anchor.getAttribute("data-href");
  if (linkText) {
    closeDialog == null ? void 0 : closeDialog();
    const {
      workspace
    } = appStore.getState().dailyNotesState.app;
    void workspace.openLinkText(linkText, sourcePath, !require$$0.Platform.isMobile);
  }
  return true;
}
const MemoCardDialog = (props) => {
  const {
    destroy
  } = props;
  const showSeconds = appStore.getState().settingsState.settings.TimeFormat !== "HH:mm";
  const [memo2, setMemo] = react.exports.useState({
    ...props.memo,
    createdAtStr: utils$1.getDateTimeString(props.memo.createdAt, showSeconds)
  });
  const [linkMemos, setLinkMemos] = react.exports.useState([]);
  const [linkedMemos, setLinkedMemos] = react.exports.useState([]);
  const [refSortOrder, setRefSortOrder] = react.exports.useState("desc");
  react.exports.useEffect(() => {
    const {
      workspace
    } = appStore.getState().dailyNotesState.app;
    const handleActiveLeafChange = () => {
      var _a;
      const view = (_a = workspace.getMostRecentLeaf()) == null ? void 0 : _a.view;
      if (view && view.getViewType() !== MEMOS_VIEW_TYPE) {
        destroy();
      }
    };
    const ref = workspace.on("active-leaf-change", handleActiveLeafChange);
    return () => workspace.offref(ref);
  }, [destroy]);
  const sortedLinkedMemos = react.exports.useMemo(() => {
    const items = [...linkedMemos];
    items.sort((a, b) => {
      const diff = utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt);
      return refSortOrder === "asc" ? -diff : diff;
    });
    return items;
  }, [linkedMemos, refSortOrder]);
  react.exports.useEffect(() => {
    const fetchLinkedMemos = async () => {
      try {
        const linkMemos2 = [];
        const matchedArr = [...memo2.content.matchAll(MEMO_LINK_REG)];
        for (const matchRes of matchedArr) {
          if (matchRes && matchRes.length === 3) {
            const id2 = matchRes[2];
            const memoTemp = memoService.getMemoByLinkTarget(id2);
            if (memoTemp) {
              linkMemos2.push({
                ...memoTemp,
                createdAtStr: utils$1.getDateTimeString(memoTemp.createdAt, showSeconds),
                dateStr: utils$1.getDateString(memoTemp.createdAt)
              });
            }
          }
        }
        setLinkMemos([...linkMemos2]);
        const linkedMemos2 = memoService.getLinkedMemos(memo2);
        setLinkedMemos(linkedMemos2.map((m2) => ({
          ...m2,
          createdAtStr: utils$1.getDateTimeString(m2.createdAt, showSeconds),
          dateStr: utils$1.getDateString(m2.createdAt)
        })));
      } catch {
      }
    };
    void fetchLinkedMemos();
  }, [memo2.id]);
  const handleMemoContentClick = react.exports.useCallback(async (e) => {
    var _a, _b;
    if (tryOpenInternalLink(e, (_a = memo2.path) != null ? _a : "", destroy)) {
      return;
    }
    const targetEl = e.target;
    if (targetEl.className === "memo-link-text") {
      const nextMemoId = (_b = targetEl.dataset) == null ? void 0 : _b.value;
      const memoTemp = memoService.getMemoByLinkTarget(nextMemoId != null ? nextMemoId : "");
      if (memoTemp) {
        const nextMemo = {
          ...memoTemp,
          createdAtStr: utils$1.getDateTimeString(memoTemp.createdAt, appStore.getState().settingsState.settings.TimeFormat !== "HH:mm")
        };
        setLinkMemos([]);
        setLinkedMemos([]);
        setMemo(nextMemo);
      } else {
        new require$$0.Notice(t$1("No memo found"));
        targetEl.classList.remove("memo-link-text");
      }
    }
  }, [memo2.path, destroy]);
  const handleLinkedMemoClick = react.exports.useCallback((memo22) => {
    setLinkMemos([]);
    setLinkedMemos([]);
    setMemo(memo22);
  }, []);
  const handleEditMemoBtnClick = react.exports.useCallback(() => {
    props.destroy();
    globalStateService.setEditMemoId(memo2.id);
  }, [memo2.id]);
  const [showConfirmDelete, setShowConfirmDelete] = react.exports.useState(false);
  const deleteTimerRef = react.exports.useRef(null);
  const handleDeleteMemoClick = react.exports.useCallback(async () => {
    var _a;
    const linked = memoService.getLinkedMemos(memo2);
    if (linked.length > 0) {
      setShowConfirmDelete(false);
      showDeleteMemoDialog(memo2, linked, () => {
        if (globalStateService.getState().editMemoId === memo2.id) {
          globalStateService.setEditMemoId("");
        }
        props.destroy();
      });
      return;
    }
    if (!showConfirmDelete) {
      setShowConfirmDelete(true);
      if (deleteTimerRef.current)
        window.clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = window.setTimeout(() => setShowConfirmDelete(false), 2500);
      return;
    }
    try {
      if (appStore.getState().settingsState.settings.EnableRecycleBin) {
        await memoService.hideMemoById(memo2.id, memo2.hasId, memo2.path);
      } else {
        await memoService.deleteMemoById(memo2.id, memo2.hasId, memo2.path);
      }
      if (globalStateService.getState().editMemoId === memo2.id) {
        globalStateService.setEditMemoId("");
      }
      props.destroy();
    } catch (error) {
      new require$$0.Notice((_a = error == null ? void 0 : error.message) != null ? _a : error);
    }
  }, [memo2, showConfirmDelete]);
  return /* @__PURE__ */ jsxs("div", {
    className: "memo-card-container",
    children: [/* @__PURE__ */ jsxs("div", {
      className: "header-container",
      children: [/* @__PURE__ */ jsx("p", {
        className: "time-text",
        children: memo2.createdAtStr
      }), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [/* @__PURE__ */ jsx("button", {
          className: `btn delete-btn ${showConfirmDelete ? "confirm" : ""}`,
          title: showConfirmDelete ? appStore.getState().settingsState.settings.EnableRecycleBin ? t$1("CONFIRM\uFF01") : t$1("DELETE FOREVER?") : t$1("DELETE"),
          onClick: handleDeleteMemoClick,
          children: /* @__PURE__ */ jsx(SvgDelete, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("button", {
          className: "btn edit-btn",
          onClick: handleEditMemoBtnClick,
          children: /* @__PURE__ */ jsx(SvgEdit, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("button", {
          className: "btn close-btn",
          onClick: props.destroy,
          children: /* @__PURE__ */ jsx(SvgClose, {
            className: "icon-img"
          })
        })]
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "memo-container",
      children: [/* @__PURE__ */ jsx("div", {
        className: "memo-content-text",
        onClick: handleMemoContentClick,
        dangerouslySetInnerHTML: {
          __html: formatMemoContent(memo2.content, {
            memoid: memo2.id,
            tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === "inline"
          })
        }
      }), /* @__PURE__ */ jsx(MemoImage, {
        memo: memo2.content
      })]
    }), linkMemos.length > 0 ? /* @__PURE__ */ jsxs("section", {
      className: "linked-memos-section",
      children: [/* @__PURE__ */ jsx("div", {
        className: "section-header",
        children: /* @__PURE__ */ jsxs("span", {
          className: "section-title",
          children: [/* @__PURE__ */ jsx("span", {
            className: "section-count",
            children: linkMemos.length
          }), t$1("LINKED")]
        })
      }), /* @__PURE__ */ jsx("div", {
        className: "section-list",
        children: linkMemos.map((m2) => /* @__PURE__ */ jsxs("div", {
          className: "linked-memo-container",
          onClick: () => handleLinkedMemoClick(m2),
          children: [/* @__PURE__ */ jsx("span", {
            className: "ref-comment-time",
            children: m2.dateStr
          }), /* @__PURE__ */ jsx("span", {
            className: "linked-memo-preview",
            children: refPreview(m2.content, 100)
          })]
        }, m2.id))
      })]
    }) : null, linkedMemos.length > 0 ? /* @__PURE__ */ jsxs("section", {
      className: "linked-memos-section ref-comment-list",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "section-header",
        children: [/* @__PURE__ */ jsxs("span", {
          className: "section-title",
          children: [/* @__PURE__ */ jsx("span", {
            className: "section-count",
            children: linkedMemos.length
          }), t$1("REFS")]
        }), /* @__PURE__ */ jsxs("button", {
          type: "button",
          className: "sort-toggle",
          title: refSortOrder === "desc" ? t$1("SORT_ASC") : t$1("SORT_DESC"),
          onClick: () => setRefSortOrder((order2) => order2 === "desc" ? "asc" : "desc"),
          children: [refSortOrder === "desc" ? "\u2193" : "\u2191", " ", refSortOrder === "desc" ? t$1("SORT_DESC") : t$1("SORT_ASC")]
        })]
      }), /* @__PURE__ */ jsx("div", {
        className: "section-list",
        children: sortedLinkedMemos.map((m2) => /* @__PURE__ */ jsxs("div", {
          className: "ref-comment-item",
          onClick: (e) => {
            var _a;
            if (tryOpenInternalLink(e, (_a = m2.path) != null ? _a : "", destroy))
              return;
            if (e.target.closest("a"))
              return;
            handleLinkedMemoClick(m2);
          },
          children: [/* @__PURE__ */ jsx("span", {
            className: "ref-comment-time",
            children: m2.createdAtStr
          }), /* @__PURE__ */ jsx("div", {
            className: "ref-comment-content",
            dangerouslySetInnerHTML: {
              __html: formatMemoContent(m2.content, {
                memoid: m2.id,
                tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === "inline"
              })
            }
          })]
        }, m2.id))
      })]
    }) : null]
  });
};
function showMemoCardDialog(memo2) {
  showDialog({
    className: "memo-card-dialog"
  }, MemoCardDialog, {
    memo: memo2
  });
}
const cachedResourceMap = /* @__PURE__ */ new Map();
const convertResourceToDataURL = async (url, useCache = true) => {
  const { vault } = dailyNotesService.getState().app;
  if (useCache && cachedResourceMap.has(url)) {
    return Promise.resolve(cachedResourceMap.get(url));
  }
  if (!/(http|https)/g.test(url)) {
    if (await vault.adapter.exists(url)) {
      const buffer = await vault.adapter.readBinary(url);
      const arr = new Uint8Array(buffer);
      const blob = new Blob([arr], { type: "image/png" });
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Url = reader.result;
          cachedResourceMap.set(url, base64Url);
          resolve(base64Url);
        };
        reader.readAsDataURL(blob);
      });
    }
  } else {
    try {
      const buffer = (await downloadFile(url)).buffer;
      const blob = new Blob([buffer], { type: "image/png" });
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Url = reader.result;
          cachedResourceMap.set(url, base64Url);
          resolve(base64Url);
        };
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error("convertResourceToDataURL failed:", url, error);
    }
  }
};
const downloadFile = async (url) => {
  try {
    const response = await require$$0.requestUrl({ url });
    if (response.status !== 200) {
      return {
        ok: false,
        msg: String(response.status)
      };
    }
    return {
      ok: true,
      msg: "ok",
      buffer: response.arrayBuffer
    };
  } catch (err) {
    return {
      ok: false,
      msg: err
    };
  }
};
const getCloneStyledElement = async (element) => {
  const clonedElementContainer = createEl(element.tagName);
  clonedElementContainer.append(...Array.from(element.childNodes, (node) => node.cloneNode(true)));
  const applyStyles2 = async (sourceElement, clonedElement) => {
    var _a;
    if (!sourceElement || !clonedElement) {
      return;
    }
    const sourceStyles = window.getComputedStyle(sourceElement);
    if (sourceElement.tagName === "IMG") {
      try {
        const url = await convertResourceToDataURL(
          (_a = sourceElement.getAttribute("path")) != null ? _a : sourceElement.getAttribute("src")
        );
        clonedElement.src = url;
      } catch {
      }
    } else if (sourceElement.className === "property-image") {
      try {
        const imageUrl = sourceElement.style.backgroundImage;
        const url = await convertResourceToDataURL(imageUrl);
        clonedElement.style.backgroundImage = url;
      } catch {
      }
    }
    for (const item of sourceStyles) {
      clonedElement.style.setProperty(
        item,
        sourceStyles.getPropertyValue(item),
        sourceStyles.getPropertyPriority(item)
      );
    }
    for (let i = 0; i < clonedElement.childElementCount; i++) {
      await applyStyles2(sourceElement.children[i], clonedElement.children[i]);
    }
  };
  await applyStyles2(element, clonedElementContainer);
  return clonedElementContainer;
};
const getElementSize = (element) => {
  const { width, height } = window.getComputedStyle(element);
  return {
    width: parseInt(width.replace("px", "")),
    height: parseInt(height.replace("px", ""))
  };
};
const convertSVGToDataURL = (svg) => {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = encodeURIComponent(xml);
  return `data:image/svg+xml;charset=utf-8,${url}`;
};
const generateSVGElement = (width, height, element) => {
  const xmlNS = "http://www.w3.org/2000/svg";
  const svgElement = document.createElementNS(xmlNS, "svg");
  svgElement.setAttribute("width", `${width}`);
  svgElement.setAttribute("height", `${height}`);
  svgElement.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const foreignObject = document.createElementNS(xmlNS, "foreignObject");
  foreignObject.setAttribute("width", "100%");
  foreignObject.setAttribute("height", "100%");
  foreignObject.setAttribute("x", "0");
  foreignObject.setAttribute("y", "0");
  foreignObject.setAttribute("externalResourcesRequired", "true");
  foreignObject.appendChild(element);
  svgElement.appendChild(foreignObject);
  return svgElement;
};
const toSVG = async (element, options) => {
  const { width, height } = getElementSize(element);
  const clonedElement = await getCloneStyledElement(element);
  if (options == null ? void 0 : options.backgroundColor) {
    clonedElement.setCssStyles({ backgroundColor: options.backgroundColor });
  }
  const svg = generateSVGElement(width, height, clonedElement);
  const url = convertSVGToDataURL(svg);
  return url;
};
const toCanvas = async (element, options) => {
  const url = await toSVG(element, options);
  const imageEl = new Image();
  imageEl.src = url;
  const ratio = (options == null ? void 0 : options.pixelRatio) || 1;
  const { width, height } = getElementSize(element);
  const canvas = createEl("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    return Promise.reject(new Error("Canvas error"));
  }
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}`;
  canvas.style.height = `${height}`;
  if ((options == null ? void 0 : options.backgroundColor) || document.body.classList.contains("theme-dark")) {
    context.fillStyle = options.backgroundColor || "#1f1f1f";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return new Promise((resolve) => {
    imageEl.onload = () => {
      context.drawImage(imageEl, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
  });
};
const toImage = async (element, options) => {
  const canvas = await toCanvas(element, options);
  return canvas.toDataURL();
};
const OnlyWhen = (props) => {
  const {
    children,
    when
  } = props;
  return when ? /* @__PURE__ */ jsx(Fragment, {
    children
  }) : null;
};
const Only = OnlyWhen;
var shareMemoImageDialog = "";
var lightBackground = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGRhdGEtbmFtZT0iTGF5ZXIgMSIgd2lkdGg9IjExNDYuMzE4MjgiIGhlaWdodD0iODAxLjAwMzYxIiB2aWV3Qm94PSIwIDAgMTE0Ni4zMTgyOCA4MDEuMDAzNjEiIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIj48cGF0aCBkPSJNMTA1MC42OTkxOCw1MTQuNTA4MmE0NTYuMjQ5MTMsNDU2LjI0OTEzLDAsMCwxLTM3LjM4MDEzLTI2MS44N2MzLjYwMDEtMjMuMSw5LjQ0MDA2LTQ2Ljg1LDI0LjQzMDE4LTY0Ljc5LDE0LjM4OTg5LTE3LjIzLDM5LjM0OTg1LTI3LjM3LDYwLjAyOTktMTkuMjktMTMuNTY5OTQtMjkuNjEtNDcuNzYtNDYuNS04MC41OS00Ny4zMy0zNC4wOS0uODYtNjYuOTIsMTIuNS05Ny4yNSwyOC4xLTMwLjMzLDE1LjYtNTkuNjUsMzMuODEwMDYtOTIuMjEsNDMuOTktNTMuNSwxNi43Mi0xMTEuOTEsMTAuMzQtMTY1LjUtNi4wOS01My41OC0xNi40NC0xMDMuNjItNDIuNDctMTU0LjYyLTY1LjcxLTUxLjAxLTIzLjI0LTEwNC4xNy00NC4wMy0xNjAuMDEtNDguOTEtNTUuODQtNC44Ny0xMTUuMjUsNy44OS0xNTcuMjQsNDUuMDFzLTYxLjg3LDEwMS4yOC0zOC4yNywxNTIuMTFjMTQuMjUsMzAuNyw0Mi4yMiw1NC4zMiw1Mi4wNCw4Ni43LDEyLjMyLDQwLjY1LTcuMDgsODMuOTYtMzAuNDEsMTE5LjQ1LTIzLjM0LDM1LjQ5LTUxLjgsNjkuNTgtNjAuNDcsMTExLjE2LTguMDEsMzguMzgsMi43Miw3OC4wMiwyNC4wNSwxMTEuMzhhMTk3LjM0NDY4LDE5Ny4zNDQ2OCwwLDAsMCwzNS43NCw0MS42MWM0My4wOSwzNy45MSw5OC43Nyw1OC4xNSwxNTQuMTcsNzMuMTMsMjAwLjI3LDU0LjE3LDQxNi4xMyw0OS4yOSw2MTMuNzUtMTMuODgsMzQuOTktMTEuMTgsNjkuOTUtMjQuNDMsOTkuMzItNDYuNDgsMTkuMTYtMTQuMzgsMzUuODMtMzMuMDIsNDYuMzktNTQuMzVhMTE0LjEwNTc0LDExNC4xMDU3NCwwLDAsMCwxMS4xMy0zNi4xODAwNUMxMTA0LjQzOTE3LDYxMC4xNzgxOSwxMDcyLjk2OTIsNTYyLjA1ODE5LDEwNTAuNjk5MTgsNTE0LjUwODJaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzZjNjNmZiIvPjxnIG9wYWNpdHk9IjAuMTciPjxwYXRoIGQ9Ik04OTAuNzUwMzIsMjQ2LjQ1MTQ1YzkuNjQxNzEtNC4yMDM5NC05LjkxMTYzLTYuNjUxMTktMzIuMDk1ODUtNy40NTU4MnMtNDkuMDIwNjEtLjc2MDExLTYzLjE5NzU2LTMuMDQ4NzVjLTEzLjcxMTE0LTIuMjEzNDMtMTIuNzAwOS02LjE0OTA3LTEzLjg1NDI3LTkuNzE0ODlzLTYuNDI0NDYtNy4yMjItMjcuODE5MjgtOC4wMTQ3Yy0yNi42NjA3LS45ODc3NC03MC42MjU4MSwyLjgxNDM0LTkwLjc1MTcxLjUzMTczLTE4Ljc4MTIxLTIuMTMwMTEtNy42MTcyMy04LjgxMTgyLTM1LjAwMzQ0LTkuMDY3NTUtMTUuNjM4MzctLjE0Ni0zNS43ODQ5LDIuMDU2ODItNTMuMTg1NzcsMi41ODg0NC0xNi4zMzY0Ny40OTkwOS0yOC40MjIxNi0uNTM0NDEtMzYuOTAzNTctMS45MjRzLTE0LjM4ODc1LTMuMTUxMjYtMjMuOTM0MTMtNC4zNzg2NGMtMjUuMDYwNjgtMy4yMjI0LTc0LjA5MTMzLTIuMTM5MjUtMTE3Ljg1MywxLjk5MDcxcy04MS4yNzM0NCwxMC44OTgxNi0xMDIuNDI4ODksMTcuNjAxNzUtMjcuMDAwMjksMTMuMzAzNzYtMjIuMDcyMzksMTguOTAwNzFjMy4xNDY3NCwzLjU3NCwxMS4xOTkxNSw2LjkxNTg1LDMwLjczMjM1LDguMzUyLDM2LjUzNTU1LDIuNjg2MjEsMTAxLjU4Mzg3LTEuOTM3NSwxMzkuMzM3MTMuNTA2NDUsMjEuMDQxNSwxLjM2MjEzLDMwLjM3NjQsNC43MzkyNCw0OC44MzgxMiw2LjU4NzE2LDE5LjgzNDA3LDEuOTg1MjgsNDguODY5MzUsMi4wOTA1MSw3Ny4zOTY1NiwyLjA0MzQxLDU5LjM5NzIxLS4wOTgwNywxMjAuMzEzNy0uNzA4MjksMTgyLjQyOTk0LTEuODI3NDcsMjUuOTQ0ODYtLjQ2NzQ1LDUzLjEzLTEuMDc1Miw4MC43Mzc2MS0zLjMwMjg5czU1Ljc2NjIzLTYuNTI1OTEsNjEuNTkwNzYtMTAuNTU1MyIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiNmZmYiLz48L2c+PHBhdGggZD0iTTEwOTkuMjU5MTEsMTcyLjA0ODE4Yy0uNDYtMS4xOC0uOTYtMi4zNS0xLjQ4LTMuNDkuODQuMzMsMS42ODAwNi42OSwyLjUxLDEuMDhaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzZjNjNmZiIvPjxwYXRoIGQ9Ik02NDguNzQ0ODIsMzE0LjU4NDNjLTcuNjY5MzUtMTIuNjg0NDUtMTYuNzU3MjEtMjYuMjI3NjctMzAuOTg5NTUtMzAuMzY5NTMtMTYuNDgyLTQuNzk2NS0zMy40MTMxOSw0LjczMTkzLTQ3Ljc3NDczLDE0LjEzNDUzYTEzOTIuMTU2OTIsMTM5Mi4xNTY5MiwwLDAsMC0xMjMuODkzMzgsOTEuMjgzMTFsLjA0MzMxLjQ5MjM5cTQ2LjIyNTU2LTMuMTg3ODEsOTIuNDUxLTYuMzc1NTVjMjIuMjY1MzItMS41MzU0Niw0NS4yOTU1Ny0zLjI4MjcsNjQuOTcxOTUtMTMuODE1Niw3LjQ2NjUyLTMuOTk2ODMsMTQuNzQ0NzUtOS4zMzU3OSwyMy4yMDU1NS05LjcwNzgyLDEwLjUxMTc1LS40NjIxNywxOS42NzczMyw2Ljg3OTIzLDI2Ljg4MDIsMTQuNTQ5MzEsNDIuNjA3MzIsNDUuMzcxLDU0LjkzNywxMTQuNzU0MSwxMDIuNzM4MTcsMTU0LjYxNTkyQTE1MTYuOTk0NTgsMTUxNi45OTQ1OCwwLDAsMCw2NDguNzQ0ODIsMzE0LjU4NDNaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iI2YyZjJmMiIvPjxwYXRoIGQ9Ik05MTAuNjQ1NzYsNjk5LjQxMjdjLTQuNzExNjgtNS45NDk1OC02LjYzNjkxLTcuMzQzLTExLjI4NDU3LTEzLjM0NzYxUTg0Mi41OTY4LDYxMi42NDg3Miw3OTIuNjUzMjcsNTM0LjI3MjcycS0zMy45MjM1My01My4yMzAwNS02NC40ODI3NS0xMDguNTA0MzktMTQuNTQ4NjMtMjYuMjc4MDgtMjguMjk5NjEtNTIuOTY4NzItMTAuNjcwNDMtMjAuNjk1Mi0yMC44NjQ2LTQxLjYzNzkzYy0xLjk0MzU3LTMuOTg3ODEtMy44MzIwOS03Ljk5MzkzLTUuNzExMjItMTIuMDA5MjItNC40Mjc4OC05LjQ0MjMyLTguNzczNC0xOC45MzA0Ny0xMy40Mzk0Mi0yOC4yNDQ0OS01LjMxNjg3LTEwLjYxNTcxLTExLjc4OTA1LTIxLjc0NDg1LTIxLjU1MjU5LTI4Ljg3N2EyOS40MDQ5LDI5LjQwNDksMCwwLDAtMTUuMzE4NTUtNS44OTQ1N2MtNy45NDgtLjUxMzM3LTE1LjI4MTg1LDIuNzY4NTQtMjIuMTc1NjksNi4zNTI5NC01MC40Mzg1OCwyNi4zMDEtOTcuNjU5MjEsNTkuMjc1ODktMTQwLjM2OTU5LDk2Ljc5NzcxQTczMC43Nzc4MSw3MzAuNzc3ODEsMCwwLDAsMzQ2LjM5NzQ4LDQ4NS44Nzg0M2MtMS4wMDgsMS40MzkyNy0zLjM5MTYzLjA2NDE4LTIuMzc0MTktMS4zODQyMnE2LjAwOTM1LTguNDk4MTgsMTIuMjU2ODEtMTYuODEyODhBNzM0LjgxNzQyLDczNC44MTc0MiwwLDAsMSw1NDMuODc5NzIsMjkyLjY5NTZxMTguMjQ4MjUtMTEuODI1NzksMzcuMTgyNjktMjIuNTQyNDVjNi4zNjIwNi0zLjYwMjc1LDEyLjc1MTg4LTcuMTU5NjcsMTkuMjUxMzYtMTAuNDk2NTMsNi4zNzE0Ny0zLjI3Mjc0LDEzLjEzNjg0LTYuMjE1NDcsMjAuNDE1NjMtNi4zMjU0NywyNC43NzAxMS0uMzg1LDM3LjU5NTQsMjcuNjY3LDQ2LjQwNTA2LDQ2LjU0MjQ4cTQuMTUyODMsOC45MTA2LDguNDA2MzYsMTcuNzY2MjYsMTYuMDc0ODEsMzMuNjIxMDYsMzMuMzg3MjksNjYuNjI4LDEwLjY4NDUzLDIwLjM3OSwyMS44MzY4Myw0MC41MTk1NSwzNC43MDcxLDYyLjcxODE2LDczLjc3ODU0LDEyMi44OTdjMzQuNTA1OSw1My4xNDI5LDY4LjczNjUxLDEwMC4wODg3NCwxMDguMDQ1ODYsMTQ5Ljc4NDczQzkxMy42NzEyNCw2OTguODQ0MzMsOTExLjczNzA2LDcwMC44MDYxNSw5MTAuNjQ1NzYsNjk5LjQxMjdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iI2U0ZTRlNCIvPjxwYXRoIGQ9Ik00NTcuOTkxMiwzNDUuNDM1MmMtMS40MzkxMS0xLjYwNDI4LTIuODY5MjYtMy4yMDg1Ni00LjMxNzc3LTQuODEyODQtMTEuNDIyNDQtMTIuNjMyNTktMjMuNjc4OC0yNS4xMTg0Ny0zOS4zNjQ0LTMyLjM2MDY3YTU3LjExMDIxLDU3LjExMDIxLDAsMCwwLTIzLjkyNjc4LTUuNTQ2MjJjLTguNTYyMTMuMDI3NTMtMTYuOTMxNzgsMi4yNzM0OC0yNC44NDMwNyw1LjQxNzkyLTMuNzQwMzQsMS40OTQyOC03LjM5ODMxLDMuMTkwMjEtMTEuMDAwNzgsNC45OTYxNC00LjExNjM0LDIuMDcxODItOC4xNTkyNyw0LjI4MTE4LTEyLjE4MzQsNi41MDg4M3EtMTEuMzMxMTIsNi4yNzA0NC0yMi4zNjgxNiwxMy4wOTA5LTIxLjk2MDYsMTMuNTcyMi00Mi41NDU2NSwyOS4yMTYyMy0xMC42NzExMSw4LjExMzExLTIwLjkwMTc1LDE2Ljc1Nzg4LTkuNTE1NTcsOC4wMzA1Mi0xOC42NDYxOCwxNi40OTJjLTEuMzAxNjgsMS4yMDA5MS0zLjI0NTI2LS43NDI1NS0xLjk0MzU4LTEuOTQzNDcsMS42MDQyOC0xLjQ5NDI4LDMuMjI2OTItMi45NzkzOCw0Ljg0OTU1LTQuNDQ2MTJxNi44NzU0OS02LjIxNTQ3LDEzLjk3MTItMTIuMTkyNTgsMTIuOTM5MjEtMTAuOTE4MjcsMjYuNTQ4NTEtMjAuOTkzMTIsMjEuMTYyOTUtMTUuNjc2MTQsNDMuNzgyODktMjkuMjI1NCwxMS4zMDM2LTYuNzY1NDcsMjIuOTE4MjktMTIuOTYyNmMyLjMzNzkzLTEuMjQ2NzQsNC43MDMxNy0yLjQ2Niw3LjA5NTcxLTMuNjIxMWExMTMuMTE0MzUsMTEzLjExNDM1LDAsMCwxLDE2Ljg2Nzc4LTYuODY2MzEsNjAuMDA2MjYsNjAuMDA2MjYsMCwwLDEsMjUuNDc2LTIuNTAyNjYsNjYuMzI3MjUsNjYuMzI3MjUsMCwwLDEsMjMuNTA1MTIsOC4xMzE0YzE1LjQwMDkxLDguNjA4MTIsMjcuMzQ1NzMsMjEuOTE5LDM4Ljk3MDA1LDM0LjkwOTE2QzQ2MS4xMDg0NCwzNDQuODAyNjUsNDU5LjE3MzgyLDM0Ni43NTUyOSw0NTcuOTkxMiwzNDUuNDM1MloiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjZTRlNGU0Ii8+PHBhdGggZD0iTTc3My41NTE2Niw0NzYuMzQyMTZsMzYuOTA0NjItMTMuNDk4LDE4LjMyMzI3LTYuNzAxODJjNS45Njc1OC0yLjE4MjY3LDExLjkyMDgyLTQuNjY3NDcsMTguMDg5ODktNi4yMzAzN2EyOC41Mzg2OCwyOC41Mzg2OCwwLDAsMSwxNi4zNzM1NS4yMDg2MiwzNy43MzczMSwzNy43MzczMSwwLDAsMSwxMi43NzEsNy45MTY2NywxMDMuNjM4NzEsMTAzLjYzODcxLDAsMCwxLDEwLjQ3NDg4LDExLjE4NjQyYzMuOTg5MzIsNC43OTQyNiw3LjkxOTcsOS42Mzg3OCwxMS44Njc3MiwxNC40NjcwNnEyNC40NDEzNSwyOS44OTA5Myw0OC41NjMwNiw2MC4wNDEzNCwyNC4xMjExOCwzMC4xNDk5MSw0Ny45MTk4MSw2MC41NTYsMjMuODU2ODEsMzAuNDgwNDIsNDcuMzg1NDgsNjEuMjE1NzMsMi44ODIzLDMuNzY1MTksNS43NTk2Nyw3LjUzNDE1YzEuMDU5OCwxLjM4ODA5LDMuNDQ5NDguMDE5NjIsMi4zNzQ3MS0xLjM4ODA3cS0yMy43MDIyNS0zMS4wNDQ0MS00Ny43MzQ5MS02MS44MzQ2NC0yNC4wOTE3Ny0zMC44NjM4My00OC41MTY0Ni02MS40NjU4Ni0yNC40MjQyMy0zMC42MDE0Mi00OS4xNzg1NC02MC45Mzc0NC02LjE2Ny03LjU1NzYtMTIuMzU0NDQtMTUuMDk4NThjLTMuNDc5NTQtNC4yNDA3Mi02LjkxOTg0LTguNTI3MTgtMTAuNzM2MjktMTIuNDc0MjYtNy4wMDUzOC03LjI0NTE2LTE1Ljc1NzcyLTEzLjY0Nzk0LTI2LjIzNDM3LTEzLjgyMTY3LTYuMTU5NzItLjEwMjE0LTEyLjEyMSwxLjg1MjQ4LTE3Ljg0NCwzLjkyMjg4LTYuMTY5NjcsMi4yMzItMTIuMzI0NTUsNC41MDU3MS0xOC40ODYzMiw2Ljc1OTRMNzgyLjExMTIzLDQ3MC4yOTIxbC05LjI5MDY4LDMuMzk4MTFjLTEuNjQ4NzQuNjAzLS45MzY1LDMuMjYxODkuNzMxMTEsMi42NTE5NVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjZTRlNGU0Ii8+PHBhdGggZD0iTTQwOS40NTI0OCwzMjQuMTU3MzNjLTE4Ljc1NDExLTkuNjM4NjYtNDIuNzcxMzctNy43NTA4Ny02MC4wMDUwNyw0LjI5MTE5QTg1NS44NDUzMiw4NTUuODQ1MzIsMCwwLDEsNDQ2LjgxOCwzNTEuMTc0MzRDNDMzLjUzNTM3LDM0My4zOTA0LDQyMy4xNDUyMSwzMzEuMTk0NzUsNDA5LjQ1MjQ4LDMyNC4xNTczM1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjZjJmMmYyIi8+PHBhdGggZD0iTTM0OS4yNjI4MiwzMjguNDE1MzQsMzQ1LjY1MjQsMzMxLjM1YzEuMjIxMjMtMS4wMjcxMywyLjQ5MDgtMS45OTAxMywzLjc5NS0yLjkwMTQ0QzM0OS4zODU4LDMyOC40Mzc4OSwzNDkuMzI0NDIsMzI4LjQyNiwzNDkuMjYyODIsMzI4LjQxNTM0WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiNmMmYyZjIiLz48cGF0aCBkPSJNODc0LjYyNDM2LDQ3Ni40NzdjLTMuNjMyNzktNC40MjIwNi03LjU2MDQ2LTkuMDUyMjItMTIuOTk0MjEtMTAuODQ4MzZsLTUuMDczMDguMjAwMDlhNTc1LjQzNjI5LDU3NS40MzYyOSwwLDAsMCwxNTMuMjY3MjksMTc1LjIyMDU2UTk0Mi4yMjQzNyw1NTguNzYzMTcsODc0LjYyNDM2LDQ3Ni40NzdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iI2YyZjJmMiIvPjxwYXRoIGQ9Ik0xMDg2LjY2OTE1LDY5OC40NDgyYy0xMC41NjAwNiwyMS4zMy0yNy4yMywzOS45Ny00Ni4zOSw1NC4zNS0yOS4zNywyMi4wNS02NC4zMywzNS4zLTk5LjMyLDQ2LjQ4LTE5Ny42Miw2My4xNy00MTMuNDgsNjguMDUtNjEzLjc1LDEzLjg4LTU1LjQtMTQuOTgtMTExLjA4LTM1LjIyLTE1NC4xNy03My4xM2ExOTcuMzQ0NjgsMTk3LjM0NDY4LDAsMCwxLTM1Ljc0LTQxLjYxYzU3LjM1LTMxLjUyLDEyNi44Ni00My40LDE5My4xOS00MS45NSw5NS4wOSwyLjA4LDE4Ny45NiwyNy40NiwyODIuMTYsNDAuNTlhMTEwMi42NjksMTEwMi42NjksMCwwLDAsMzM0LjA0LTQuNmMzOC4zMTk5NC02LjQzLDc3Ljk4LTE0Ljg0LDExNS40OS00LjY2QTk1LjE0OTU0LDk1LjE0OTU0LDAsMCwxLDEwODYuNjY5MTUsNjk4LjQ0ODJaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzNmM2Q1NiIvPjxjaXJjbGUgY3g9IjE3OS4zMTgyOCIgY3k9IjUxIiByPSI1MSIgZmlsbD0iI2NjYyIvPjxwYXRoIGQ9Ik0zNjIuMzA4OTIsOTcuODQwNDJDMzQ4LjgxMTg1LDgzLjY4MTYsMzMzLjEzNjQzLDcwLjc2NSwzMTQuNTc5NjEsNjMuOTM5NDhhNzYuNzE1MjEsNzYuNzE1MjEsMCwwLDAtMTUuOTg2MzMtNC4wMTczNGMtLjA0Mzg4LS4wMDYtLjA4NTQ1LjAwMjg3LS4xMjkwOS0uMDAwNjdhMi4zNTU3NiwyLjM1NTc2LDAsMCwwLS4yNjk2NS0uMDUyOTIsNjEuNTM4OCw2MS41Mzg4LDAsMCwwLTIyLjg0MTMxLDEuMzc5LDYzLjEwNzM1LDYzLjEwNzM1LDAsMCwwLTEwLjYzNTE5LDMuNzA0OSw5My4wMDQ2Nyw5My4wMDQ2NywwLDAsMC05Ljk3OTQzLDUuNjU1NTdBNjQuOTA4MzIsNjQuOTA4MzIsMCwwLDEsMjMyLjY4NjMsNzguODM0OGE3NC4xODc3LDc0LjE4NzcsMCwwLDEtMTEuODQ0MDYsMS4xNjI0OGMtMy40NDcxNC4wNjkxNS02LjY5OC4xODg5LTkuOTY0LDEuNDM0MjZhMjMuOTE1NzMsMjMuOTE1NzMsMCwwLDAtMTQuNTY0OTQsMTUuNzcwNTEsMS41NTA3OCwxLjU1MDc4LDAsMCwwLC42ODkzMywxLjY5NGMuODgzNDkuNjMyNzUsMS43NDQ3NiwxLjM1MDY1LDIuNjczLDEuOTE0MzdhOC4zMzkyMiw4LjMzOTIyLDAsMCwwLDIuNjExLjcxMjA5cTIuMjEzNjYuNDY3MTEsNC40MzI5Mi45MDY5Myw4LjE3NTg0LDEuNjE5OTIsMTYuNDE5NjIsMi44Njc5MiwxNi42ODEsMi41MjUyLDMzLjU0MjE3LDMuNTU3NTVhMzczLjQ4MTMyLDM3My40ODEzMiwwLDAsMCw2Ny41MTAyNi0yLjAyOUEzNzQuNzcxNDQsMzc0Ljc3MTQ0LDAsMCwwLDM2MS42NDcsMTAwLjM0NzUsMS41MTM5LDEuNTEzOSwwLDAsMCwzNjIuMzA4OTIsOTcuODQwNDJaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iI2YwZjBmMCIvPjxwYXRoIGQ9Ik0yMDguNTc5NjEsMTMxLjkzOTQ4YTc2LjcxNTIxLDc2LjcxNTIxLDAsMCwwLTE1Ljk4NjMzLTQuMDE3MzRjLS4wNDM4OC0uMDA2LS4wODU0NS4wMDI4Ny0uMTI5MDktLjAwMDY3YTIuMzU1NzYsMi4zNTU3NiwwLDAsMC0uMjY5NjUtLjA1MjkyLDYxLjUzODgsNjEuNTM4OCwwLDAsMC0yMi44NDEzMSwxLjM3OSw2My4xMDczNSw2My4xMDczNSwwLDAsMC0xMC42MzUxOSwzLjcwNDksOTMuMDA0NjcsOTMuMDA0NjcsMCwwLDAtOS45Nzk0Myw1LjY1NTU3LDY0LjkwODMyLDY0LjkwODMyLDAsMCwxLTIyLjA1MjMxLDguMjI2ODEsNzQuMTg3Nyw3NC4xODc3LDAsMCwxLTExLjg0NDA2LDEuMTYyNDhjLTMuNDQ3MTQuMDY5MTUtNi42OTguMTg4OS05Ljk2NCwxLjQzNDI2YTIzLjkxNTczLDIzLjkxNTczLDAsMCwwLTE0LjU2NDk0LDE1Ljc3MDUxLDEuNTUwNzgsMS41NTA3OCwwLDAsMCwuNjg5MzMsMS42OTRjLjg4MzQ5LjYzMjc1LDEuNzQ0NzYsMS4zNTA2NSwyLjY3MywxLjkxNDM3YTguMzM5MjIsOC4zMzkyMiwwLDAsMCwyLjYxMS43MTIwOXEyLjIxMzY2LjQ2NzEyLDQuNDMyOTIuOTA2OTMsOC4xNzU4NCwxLjYxOTkyLDE2LjQxOTYyLDIuODY3OTIsMTYuNjgxLDIuNTI1MiwzMy41NDIxNywzLjU1NzU1YTM3My40ODEzMiwzNzMuNDgxMzIsMCwwLDAsNjcuNTEwMjYtMi4wMjlBMzc0Ljc3MTQ0LDM3NC43NzE0NCwwLDAsMCwyNTUuNjQ3LDE2OC4zNDc1YTEuNTEzOSwxLjUxMzksMCwwLDAsLjY2MTkzLTIuNTA3MDhDMjQyLjgxMTg1LDE1MS42ODE2LDIyNy4xMzY0MywxMzguNzY1LDIwOC41Nzk2MSwxMzEuOTM5NDhaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iI2YwZjBmMCIvPjxwb2x5Z29uIHBvaW50cz0iMTA0Ny40MTEgNTg4LjE0MiAxMDc0LjU3NiA1NjcuNTE4IDEwODcuODE2IDU4MC43NTkgMTA0My41NjMgNjExLjA0MiAxMDQ3LjQxMSA1ODguMTQyIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTEwNDguOTE2MzUsNjk0LjQyNzgxSDk1NS45OTI2OWwzLjI1OTA3LTEwLjU1OTg3LDAsMGMyMC4xOTkzLTcuMzEyMjcsOC44NTMzMy0yMy4wMjk1NywyOC4wNjc1MS0zMi42MzY2Niw0Ni45OTY4LTIzLjQ5ODQsNjUuMTkxMTgtOTMuNjIwMDYsNTguMzA5MzItMTIxLjMzOTM1bDMwLjc5OC0xLjMwMjIxUzExMTguOTU4NzcsNjQ5LjM3NDc2LDEwNDguOTE2MzUsNjk0LjQyNzgxWiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiMyZjJlNDEiLz48cGF0aCBkPSJNMTEyOC4yNDY1Myw2NDQuNzg4ODhhMTUuNjE4OTMsMTUuNjE4OTMsMCwwLDEtMjAuMTgyNzIuMzc3NTlsLS4wNjA0LS4wNDk2MS0uMDAyMDctLjA3NzY3YTE0Ljk2NDgzLDE0Ljk2NDgzLDAsMCwwLS42LTMuODE5MzYsMTAuNjkwNzcsMTAuNjkwNzcsMCwwLDEtLjM4ODE4LDIuNjQzNjZsLS4wNzc4NC4yODk5MS0uMjA4NzMtLjIxNTQ5Yy0uMTgwMjctLjE4NTg5LS4zNTQ3NC0uMzc0NzItLjUxODU5LS41NjFhMTUuNzUwODgsMTUuNzUwODgsMCwwLDEtMi4zOTktMy42MzI2OSw0NS45MTYyMyw0NS45MTYyMywwLDAsMC0xMi43NC0xNS44Nzk3MiwyMi4yOTIzNywyMi4yOTIzNywwLDAsMS0yLjY3MjctMi41NzE3MiwyMi4wMzQxNSwyMi4wMzQxNSwwLDAsMSwyNy42Njk1NS0zMy41NjkxMWwuMTM3NjcuMDgwNi0uMDcxNDguMTQyNWExMS40Nzc1NiwxMS40Nzc1NiwwLDAsMS0yLjA0Nzg4LDIuOTU0LDE0Ljk2ODI5LDE0Ljk2ODI5LDAsMCwwLDMuMTUzOTUtMi4yNzg2NWwuMTAwMDYtLjA5NDM2LjExMzM3LjA3ODE4YTIyLjEyNzkzLDIyLjEyNzkzLDAsMCwxLDQuMDI5NCwzLjU4NjdsLjEyODQ0LjE0NzI2YTkuODM2NDMsOS44MzY0MywwLDAsMCw3LjI4Mzc1LDMuMzYxMjMsMTUuNjE0LDE1LjYxNCwwLDAsMSwxNS4xMTk0NywxOC4yOTI5MWwtLjAxNzY5LjEwMzE1LS4xMDAzNC4wMzA0YTEzLjM5ODY2LDEzLjM5ODY2LDAsMCwxLTUuNDU2OTQuNjgwODgsMTUuMjIyMDgsMTUuMjIyMDgsMCwwLDAsNC44NjA2MSwxLjIxNzRsLjIxNjU0LjAxNzE4LS4wNjg3NC4yMDYxOWExNS42MDM1LDE1LjYwMzUsMCwwLDEtNC41MDMzOSw2Ljc5bC0uMDU5MjguMDUxODctLjA2Mjk0LjA1NTA5YTE1LjMzMjksMTUuMzMyOSwwLDAsMC01LjI5NywxMC42NDI3MkExNS43MzM0NSwxNS43MzM0NSwwLDAsMSwxMTI4LjI0NjUzLDY0NC43ODg4OFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjM2YzZDU2Ii8+PHBhdGggZD0iTTExMzEuMDg5LDYzOS43NjkzNGExNS41NzQxOCwxNS41NzQxOCwwLDAsMS0uMTc1NiwxLjY3ODk0LDE1Ljc4NTIxLDE1Ljc4NTIxLDAsMCwwLDIuNTM3NzItNy44MjA0N2MuMDIwNzEtLjQyNjM3LjA2NTQ2LS44NTExLjEyNTQ5LTEuMjczOTNBMTQuODE0MSwxNC44MTQxLDAsMCwwLDExMzEuMDg5LDYzOS43NjkzNFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTExMzYuMDAzMzEsNjIwLjc4OWExNS4xOTgxNSwxNS4xOTgxNSwwLDAsMCwzLjg4NDE4LDEuMDk4MjIsMTUuNjMsMTUuNjMsMCwwLDAsMS40MjMyMi0xLjczNjQ3QTEzLjI0MzYzLDEzLjI0MzYzLDAsMCwxLDExMzYuMDAzMzEsNjIwLjc4OVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTExNDEuNzI3MzYsNjE1LjY2MDgyYTE1LjcwOTA3LDE1LjcwOTA3LDAsMCwxLS4xMTExMiw0LjA1MTk0LDE1LjUyOTA4LDE1LjUyOTA4LDAsMCwwLDEuNzU3NTgtMy42MjQ1NWwuMDY4NzQtLjIwNjItLjIxNjU1LS4wMTcxOEExNS4wOTQ3MiwxNS4wOTQ3MiwwLDAsMSwxMTQxLjcyNzM2LDYxNS42NjA4MloiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTExNDAuMjgyNDEsNjAwLjgzOTY3YTE1LjY1MDc5LDE1LjY1MDc5LDAsMCwwLTExLjQ2MTQ5LTUuMjk5NTgsOS44MzY0OSw5LjgzNjQ5LDAsMCwxLTcuMjgzNzgtMy4zNjEyNGwtLjEyODQzLS4xNDcyNmEyMi4xMjc4NSwyMi4xMjc4NSwwLDAsMC00LjAyOTM5LTMuNTg2NjlsLS4xMTMzOC0uMDc4MTctLjEwMDA1LjA5NDM0YTE0Ljk2NzYsMTQuOTY3NiwwLDAsMS0zLjE1NCwyLjI3ODY1LDExLjQ3ODMyLDExLjQ3ODMyLDAsMCwwLDIuMDQ3OTQtMi45NTRsLjA3MTQ2LS4xNDI1LS4xMzc2Ni0uMDgwNTlhMjIuMDE3NzcsMjIuMDE3NzcsMCwwLDAtMzIuNjIxMTMsMTQuMjU0MiwyMi4wMjE4MiwyMi4wMjE4MiwwLDAsMSwzMC4yNTktOC4xMTI2OGwuMTM3NjUuMDgwNTktLjA3MTQ1LjE0MjVhMTEuNDc4MTQsMTEuNDc4MTQsMCwwLDEtMi4wNDc5NCwyLjk1NCwxNC45Njc1NCwxNC45Njc1NCwwLDAsMCwzLjE1NC0yLjI3ODY1bC4xMDAwNi0uMDk0MzQuMTEzMzguMDc4MTdhMjIuMTI4NTcsMjIuMTI4NTcsMCwwLDEsNC4wMjkzOSwzLjU4NjdsLjEyODQzLjE0NzI1YTkuODM2NDMsOS44MzY0MywwLDAsMCw3LjI4Mzc3LDMuMzYxMjQsMTUuNjE2NzUsMTUuNjE2NzUsMCwwLDEsMTUuMTAzNDcsMTIuODM0ODgsMTguOTI3MTQsMTguOTI3MTQsMCwwLDAsMi4yNjAwNS0uNTVsLjEwMDM0LS4wMzAzOS4wMTc3Ni0uMTAzMTRBMTUuNTU0LDE1LjU1NCwwLDAsMCwxMTQwLjI4MjQxLDYwMC44Mzk2N1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTExNzMuMTU5MTMsNTM2LjU0MDY1YTUwLjI5MTQxLDUwLjI5MTQxLDAsMCwxLTQyLjAwNyw0OS41OTk2NWwtLjI0ODQuMDQwNTMtLjE5MjE5LS4xNjAxNmE0OC4xODU2NSw0OC4xODU2NSwwLDAsMC0xMC41MTAwOC02LjY3MTU5LDM0LjQyMzE2LDM0LjQyMzE2LDAsMCwxLDUuNTY2Miw2LjU2MDQ3bC41MzUzNy44MDQ2OS0uOTY0ODUuMDQ2NDFjLS44MzI4LjA0MDUzLTEuNjYwMzguMDYwOC0yLjQ1OTE5LjA2MDhhNTAuNzE1NTQsNTAuNzE1NTQsMCwwLDEtMTMuODg0NDUtMS45MjUxM2MtMjAuNTE3NDgtNS44Mzc0OC00Mi41NTAyMi02LjgzNTY3LTY1LjQ4NTcxLTIuOTY3MTFhNzEuNzc4NTYsNzEuNzc4NTYsMCwwLDEtMTEuOTAxNDcuOTkzQTcwLjk0Nzg3LDcwLjk0Nzg3LDAsMCwxLDEwMDkuMjg3LDQ0NC42MzcyM2wuNDg3NjUtLjE2MTQ2LjE5MjUxLjQ3NTg5YTM2Ljk1NjU5LDM2Ljk1NjU5LDAsMCwxLDIuNzg3LDExLjIzMzA2LDQ4LjE5NjM1LDQ4LjE5NjM1LDAsMCwwLDEuMTk3ODktMTIuNDcxMTZsLS4wMTUzNi0uNDQyNTUuNDMwMTMtLjEwNzg2YTcxLjI0OTM5LDcxLjI0OTM5LDAsMCwxLDE3LjI0MDUxLTIuMTE0N2wuNjI5MTguMDAyNjJhMzEuNjcyMjgsMzEuNjcyMjgsMCwwLDAsMjMuNjE2LTEwLjQ2MjM3LDUwLjI3NTY4LDUwLjI3NTY4LDAsMCwxLDc2LjM4MDE2LDIuMzQ2MTFsLjIxMTguMjYyMTMtLjEzOTkuMzA3MjNjLTIuOTM3NjksNi40NzQ4NC02LjEzODE4LDExLjE5MTg5LTkuOTU4MzYsMTQuNjQxNDNhNDkuMDEzNDMsNDkuMDEzNDMsMCwwLDAsMTMuMjc5NzgtOS4xNjI4MmwuNTAyLS40ODcuMzUyMzQuNjA0NjZBNTAuMjQyMTQsNTAuMjQyMTQsMCwwLDEsMTE0My4zMiw0NjQuNDI3OGwtLjAwMDY1LjI1MzYzYy0uMDAwNjUuMDg5NTYtLjAwMDY1LjE3OTc3LS4wMDA2NS4yNjkzMiwwLDEzLjYxMzE3LDUuMjY0MTksMjYuNTE1NzcsMTQuNDY2ODksMzUuNDM5MzRBNTAuNjYwMjEsNTAuNjYwMjEsMCwwLDEsMTE3My4xNTkxMyw1MzYuNTQwNjVaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzNmM2Q1NiIvPjxnIG9wYWNpdHk9IjAuMTUiPjxwYXRoIGQ9Ik0xMTExLjY4ODY4LDQxNy43MTcxM2EzNS41MTksMzUuNTE5LDAsMCwxLTYuMzM1MDksNy43NzE1OSw0OC44ODkyOSw0OC44ODkyOSwwLDAsMCw5Ljg5ODIzLTYuMTg2NVExMTEzLjUwMjI4LDQxOC40NDAzOCwxMTExLjY4ODY4LDQxNy43MTcxM1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIi8+PHBhdGggZD0iTTExNDAuNzkyOTMsNDc3LjczMzIzYTUwLjQ4MTkxLDUwLjQ4MTkxLDAsMCwxLDcuMjI5ODEsOC44MDc3NSw1MS4zOTI4OCw1MS4zOTI4OCwwLDAsMS00LjcwNDA1LTIxLjU5MDIyYzAtLjA4OTU3LDAtLjE3OTc4LjAwMDY1LS4yNjkzMmwuMDAwNjQtLjI1MzY0YTUwLjI0MjQ1LDUwLjI0MjQ1LDAsMCwwLTYuODM5NTYtMjUuMzI3MzVsLS4zNTIzNS0uNjA0NjgtLjUwMjA3LjQ4N2E0OS4xMjYxNiw0OS4xMjYxNiwwLDAsMS05LjE3MDQzLDYuOTgzQTQ4Ljk3MTg1LDQ4Ljk3MTg1LDAsMCwwLDExNDAuNzkyOTMsNDc3LjczMzIzWiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiLz48cGF0aCBkPSJNMTEyNi4zMjczMyw0NDEuNzcwOTNsLS4wMDA2NS4yNTM2NGMtLjAwMDY0LjA4OTU0LS4wMDA2NC4xNzk3NS0uMDAwNjQuMjY5MzEsMCwuNDkzNTUuMDA4OTQuOTg1ODUuMDIyNzIsMS40NzczOWE1Mi4zNjQ4LDUyLjM2NDgsMCwwLDAsNS45NTU4Ny0xMC4yNjcwOWwuMTM5ODUtLjMwNzI1LS4yMTE3Ni0uMjYyMTJhNTAuNjg4MTEsNTAuNjg4MTEsMCwwLDAtOS4wOTYtOC43OTczM0E1MC4zNTYyMSw1MC4zNTYyMSwwLDAsMSwxMTI2LjMyNzMzLDQ0MS43NzA5M1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIi8+PHBhdGggZD0iTTExNTcuNzg1NTksNTAwLjM5MDFhNDUuNDU5MzQsNDUuNDU5MzQsMCwwLDEtNi40MDgzOC03Ljc5NjY2LDUwLjIyOTcsNTAuMjI5NywwLDAsMS0zNy4yMTc3Miw3MC44OWwtLjI0ODQxLjA0MDU0LS4xOTIxNy0uMTYwMTZhNDguMTg4LDQ4LjE4OCwwLDAsMC0xMC41MTAxLTYuNjcxNTksMzQuNDIyNjIsMzQuNDIyNjIsMCwwLDEsNS41NjYxNyw2LjU2MDQ2bC41MzU0LjgwNDcxLS45NjQ4Mi4wNDY0Yy0uODMyODYuMDQwNTQtMS42NjA0MS4wNjA4LTIuNDU5Mi4wNjA4YTUwLjcxNTQ5LDUwLjcxNTQ5LDAsMCwxLTEzLjg4NDQ4LTEuOTI1MTRjLTIwLjUxNzQ5LTUuODM3NDctNDIuNTUwMjItNi44MzU2Ni02NS40ODU3LTIuOTY3MWE3MS43NzkzLDcxLjc3OTMsMCwwLDEtMTEuOTAxNDUuOTkzLDcwLjYyMzg5LDcwLjYyMzg5LDAsMCwxLTQ3LjEyLTE3Ljk2OSw3MS4wMTExOCw3MS4wMTExOCwwLDAsMCw2NC4xMTI3LDQwLjYyNTksNzEuNzc5NDcsNzEuNzc5NDcsMCwwLDAsMTEuOTAxNDUtLjk5Mjk0YzIyLjkzNTQ3LTMuODY4NTcsNDQuOTY4MjEtMi44NzAzNyw2NS40ODU3LDIuOTY3MDlhNTAuNzE1NDMsNTAuNzE1NDMsMCwwLDAsMTMuODg0NDgsMS45MjUxNGMuNzk4NzgsMCwxLjYyNjM0LS4wMjAyNiwyLjQ1OTE5LS4wNjA4bC45NjQ4My0uMDQ2NC0uNTM1NC0uODA0NzFhMzQuNDIyNjMsMzQuNDIyNjMsMCwwLDAtNS41NjYxOC02LjU2MDQ1LDQ4LjE4Nzc0LDQ4LjE4Nzc0LDAsMCwxLDEwLjUxMDExLDYuNjcxNTlsLjE5MjE3LjE2MDE2LjI0ODQxLS4wNDA1NWE1MC4yNTM5Miw1MC4yNTM5MiwwLDAsMCwyNi42MzM0NC04NS43NTAxOVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIi8+PC9nPjxwb2x5Z29uIHBvaW50cz0iMTM0LjAzNSA1NjAuOTczIDk3LjIyMyA1MzMuMDI1IDc5LjI4IDU1MC45NjggMTM5LjI1IDU5Mi4wMDcgMTM0LjAzNSA1NjAuOTczIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTE5NS4yMSw2ODcuNDI3ODFoMTI1LjkyNjZMMzE2LjcyLDY3My4xMTc0N2wwLDBjLTI3LjM3MzMyLTkuOTA5My0xMS45OTc2OS0zMS4yMDg3OS0zOC4wMzYtNDQuMjI4LTYzLjY4ODI3LTMxLjg0NDE0LTg4LjM0NDYtMTI2Ljg3MDM1LTc5LjAxODU2LTE2NC40MzQ0N2wtNDEuNzM2MjUtMS43NjQ3MVMxMDAuMjkxMTMsNjI2LjM3MzY0LDE5NS4yMSw2ODcuNDI3ODFaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzJmMmU0MSIvPjxwYXRoIGQ9Ik04MC41NTM2NSw2MDUuMjUyMTlhMjAuNzc4NiwyMC43Nzg2LDAsMCwwLTcuMTc4MzMtMTQuNDIyNjFjLS4wMjgzLS4wMjQ4OS0uMDU2ODEtLjA1LS4wODUyOS0uMDc0NjVsLS4wODAzNC0uMDcwM2EyMS4xNDUzOSwyMS4xNDUzOSwwLDAsMS02LjEwMjgzLTkuMjAxNDhsLS4wOTMxNS0uMjc5NDIuMjkzNDUtLjAyMzI5YTIwLjYyODMsMjAuNjI4MywwLDAsMCw2LjU4NjkxLTEuNjQ5NzcsMTguMTU3MjYsMTguMTU3MjYsMCwwLDEtNy4zOTUtLjkyMjdsLS4xMzYtLjA0MTItLjAyNC0uMTM5NzlhMjEuMTU5NTMsMjEuMTU5NTMsMCwwLDEsMjAuNDg5MzItMjQuNzg5ODUsMTMuMzI5ODcsMTMuMzI5ODcsMCwwLDAsOS44NzA2Ni00LjU1NWwuMTc0MDYtLjE5OTU2YTI5Ljk4NjgsMjkuOTg2OCwwLDAsMSw1LjQ2MDQ5LTQuODYwNTVsLjE1MzY0LS4xMDYuMTM1NTkuMTI3ODZhMjAuMjg0NSwyMC4yODQ1LDAsMCwwLDQuMjc0MTEsMy4wODgsMTUuNTU0LDE1LjU1NCwwLDAsMS0yLjc3NTE5LTQuMDAzMTJsLS4wOTY4OC0uMTkzMTIuMTg2NTctLjEwOTIzQTI5Ljg1OTg0LDI5Ljg1OTg0LDAsMCwxLDE0MS43MDgxOCw1ODguMzE4YTMwLjIwOSwzMC4yMDksMCwwLDEtMy42MjE5NSwzLjQ4NTExLDYyLjIyNCw2Mi4yMjQsMCwwLDAtMTcuMjY0ODMsMjEuNTE5NTksMjEuMzQ0NDcsMjEuMzQ0NDcsMCwwLDEtMy4yNTEsNC45MjI4OWMtLjIyMi4yNTI0NC0uNDU4NDguNTA4MzQtLjcwMjc3Ljc2MDI2bC0uMjgyODYuMjkyLS4xMDU0OS0uMzkyODdhMTQuNDg3NDIsMTQuNDg3NDIsMCwwLDEtLjUyNi0zLjU4MjU5LDIwLjI3OTYxLDIwLjI3OTYxLDAsMCwwLS44MTMsNS4xNzU4NWwtLjAwMjgxLjEwNTI1LS4wODE4NS4wNjcyNGEyMS4xNTAzNywyMS4xNTAzNywwLDAsMS0zNC41MDE5Mi0xNS40MTg1M1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjM2YzZDU2Ii8+PHBhdGggZD0iTTgzLjg1MjY2LDYxMy4zNTY3M2EyMS4xMDM3NCwyMS4xMDM3NCwwLDAsMCwuMjM4LDIuMjc1MjQsMjEuMzkxNTYsMjEuMzkxNTYsMCwwLDEtMy40MzktMTAuNTk4Yy0uMDI4MDYtLjU3NzgxLS4wODg3MS0xLjE1MzM5LS4xNzAwNi0xLjcyNjM5QTIwLjA3NTYyLDIwLjA3NTYyLDAsMCwxLDgzLjg1MjY2LDYxMy4zNTY3M1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTc3LjE5Myw1ODcuNjM1MjRhMjAuNTk2ODEsMjAuNTk2ODEsMCwwLDEtNS4yNjM3LDEuNDg4MjYsMjEuMTgwMjksMjEuMTgwMjksMCwwLDEtMS45Mjg2OC0yLjM1MzJBMTcuOTQ3MzEsMTcuOTQ3MzEsMCwwLDAsNzcuMTkzLDU4Ny42MzUyNFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBvcGFjaXR5PSIwLjE1Ii8+PHBhdGggZD0iTTY5LjQzNiw1ODAuNjg1NzlhMjEuMjg4OTMsMjEuMjg4OTMsMCwwLDAsLjE1MDYsNS40OTEsMjEuMDQzODksMjEuMDQzODksMCwwLDEtMi4zODE4LTQuOTExODZsLS4wOTMxNi0uMjc5NDMuMjkzNDYtLjAyMzI5QTIwLjQ1MTcsMjAuNDUxNywwLDAsMCw2OS40MzYsNTgwLjY4NTc5WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIG9wYWNpdHk9IjAuMTUiLz48cGF0aCBkPSJNNzEuMzk0MTUsNTYwLjYwMDczYTIxLjIwOTMxLDIxLjIwOTMxLDAsMCwxLDE1LjUzMjE4LTcuMTgxNzksMTMuMzMsMTMuMzMsMCwwLDAsOS44NzA2OS00LjU1NWwuMTc0LS4xOTk1NWEyOS45ODcxNywyOS45ODcxNywwLDAsMSw1LjQ2MDQ4LTQuODYwNTZsLjE1MzY0LS4xMDU5My4xMzU1OS4xMjc4NWEyMC4yODM3NywyMC4yODM3NywwLDAsMCw0LjI3NDE1LDMuMDg3OTQsMTUuNTU0NzQsMTUuNTU0NzQsMCwwLDEtMi43NzUyOS00LjAwMzEybC0uMDk2ODMtLjE5MzEyLjE4NjU1LS4xMDkyMUEyOS44Mzc2NCwyOS44Mzc2NCwwLDAsMSwxNDguNTE2MjcsNTYxLjkyNWEyOS44NDMxNSwyOS44NDMxNSwwLDAsMC00MS4wMDU4NS0xMC45OTRsLS4xODY1NS4xMDkyMS4wOTY4My4xOTMxMWExNS41NTQ4LDE1LjU1NDgsMCwwLDAsMi43NzUyOSw0LjAwMzEzLDIwLjI4NDEyLDIwLjI4NDEyLDAsMCwxLTQuMjc0MTUtMy4wODc5NGwtLjEzNTU5LS4xMjc4Ni0uMTUzNjQuMTA1OTRhMjkuOTg3MTEsMjkuOTg3MTEsMCwwLDAtNS40NjA0OCw0Ljg2MDU1bC0uMTc0LjE5OTU2YTEzLjMzLDEzLjMzLDAsMCwxLTkuODcwNjksNC41NTVBMjEuMTYzMTYsMjEuMTYzMTYsMCwwLDAsNjkuNjU5NzUsNTc5LjEzNWEyNS42NDg0NSwyNS42NDg0NSwwLDAsMS0zLjA2MjczLS43NDUyOWwtLjEzNi0uMDQxMTgtLjAyNDA3LS4xMzk3OEEyMS4wNzgyNCwyMS4wNzgyNCwwLDAsMSw3MS4zOTQxNSw1NjAuNjAwNzNaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgb3BhY2l0eT0iMC4xNSIvPjxwYXRoIGQ9Ik00Ny42NzQ1NCw0MjQuNDc1MjljMTIuNDcxMTQtMTIuMDkyODksMTkuNjA1LTI5LjU3OCwxOS42MDUtNDguMDI2LDAtLjEyMTM2LDAtLjI0MzYxLS4wMDA4OS0uMzY1bC0uMDAwODgtLjM0MzcyYTY4LjA4NjExLDY4LjA4NjExLDAsMCwxLDkuMjY4NzYtMzQuMzIyNjZsLjQ3NzQ4LS44MTk0Mi42ODAzNC42NmE2Ni40MjEyMiw2Ni40MjEyMiwwLDAsMCwxNy45OTYyNSwxMi40MTcxMWMtNS4xNzctNC42NzQ2OS05LjUxNDE0LTExLjA2NzA2LTEzLjQ5NTItMTkuODQxNWwtLjE4OTU3LS40MTYzNi4yODctLjM1NTIzYTY4LjEzMTY4LDY4LjEzMTY4LDAsMCwxLDEwMy41MDc0OS0zLjE3OTM1LDQyLjkyMTEsNDIuOTIxMSwwLDAsMCwzMi4wMDM0OCwxNC4xNzgybC44NTI2NC0uMDAzNTVhOTYuNTU0NjcsOTYuNTU0NjcsMCwwLDEsMjMuMzYzNjksMi44NjU3NmwuNTgyODkuMTQ2MTctLjAyMDgxLjU5OTczYTY1LjMxMzA3LDY1LjMxMzA3LDAsMCwwLDEuNjIzMzQsMTYuOTAwNDQsNTAuMDgyMjcsNTAuMDgyMjcsMCwwLDEsMy43NzY4Ni0xNS4yMjI2MmwuMjYwODktLjY0NDkxLjY2MDg1LjIxODgxYTk2LjE0NTg1LDk2LjE0NTg1LDAsMCwxLTMwLjI0NzcxLDE4Ny4zOTg0OEE5Ny4yNzE5Miw5Ny4yNzE5MiwwLDAsMSwyMDIuNTM4LDUzNC45NzRjLTMxLjA4MTMtNS4yNDI1My02MC45MzkyMy0zLjg4OTgyLTg4Ljc0Mzc0LDQuMDIwOTJhNjguNzI3ODcsNjguNzI3ODcsMCwwLDEtMTguODE1NjcsMi42MDg4NmMtMS4wODI1MiwwLTIuMjA0LS4wMjc0Ny0zLjMzMjYxLS4wODIzOWwtMS4zMDc1My0uMDYyOUw5MS4wNjQsNTQwLjM2OGE0Ni42NDk2OCw0Ni42NDk2OCwwLDAsMSw3LjU0MzEtOC44OTA1LDY1LjI5OTgxLDY1LjI5OTgxLDAsMCwwLTE0LjI0Mjg2LDkuMDQxMWwtLjI2MDQ1LjIxNy0uMzM2NjItLjA1NDkyQTY4LjEwMjE5LDY4LjEwMjE5LDAsMCwxLDQ3LjY3NDU0LDQyNC40NzUyOVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjM2YzZDU2Ii8+PGcgb3BhY2l0eT0iMC4xNSI+PHBhdGggZD0iTTExMC4xNDMyOCwzMTIuNDRhNDguMTM0MzgsNDguMTM0MzgsMCwwLDAsOC41ODUwOCwxMC41MzE3Niw2Ni4yNTI4Myw2Ni4yNTI4MywwLDAsMS0xMy40MTM3LTguMzgzNzFRMTA3LjY4NTU2LDMxMy40MjAxNiwxMTAuMTQzMjgsMzEyLjQ0WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiLz48cGF0aCBkPSJNNzAuNzAyMzEsMzkzLjc3MTU3YTY4LjQxMSw2OC40MTEsMCwwLDAtOS43OTc1NiwxMS45MzU5Miw2OS42NDU3Nyw2OS42NDU3NywwLDAsMCw2LjM3NDc1LTI5LjI1ODI1YzAtLjEyMTM3LDAtLjI0MzYyLS4wMDA4OC0uMzY1bC0uMDAwODctLjM0MzcyYTY4LjA4NjYxLDY4LjA4NjYxLDAsMCwxLDkuMjY4NzEtMzQuMzIyNjZsLjQ3NzUtLjgxOTQ0LjY4MDM5LjY2YTY2LjU3MzgsNjYuNTczOCwwLDAsMCwxMi40Mjc0MSw5LjQ2MzA1Qzg4Ljk3MTk0LDM2Ny4zMTA0OSw4Mi4wNDYsMzgyLjc3MTg5LDcwLjcwMjMxLDM5My43NzE1N1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIi8+PHBhdGggZD0iTTkwLjMwNTU1LDM0NS4wMzY4M2wuMDAwODcuMzQzNzJjLjAwMDg4LjEyMTM0LjAwMDg4LjI0MzU5LjAwMDg4LjM2NSwwLC42Njg4NC0uMDEyMTIsMS4zMzYtLjAzMDgsMi4wMDIxQTcwLjk2MjQsNzAuOTYyNCwwLDAsMSw4Mi4yMDUzNCwzMzMuODM0bC0uMTg5NTMtLjQxNjM3LjI4Ny0uMzU1MjJhNjguNjkwNDQsNjguNjkwNDQsMCwwLDEsMTIuMzI2NTktMTEuOTIxODFBNjguMjQwODYsNjguMjQwODYsMCwwLDAsOTAuMzA1NTUsMzQ1LjAzNjgzWiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiLz48cGF0aCBkPSJNNDcuNjc0NTEsNDI0LjQ3NTNhNjEuNjA1MjUsNjEuNjA1MjUsMCwwLDAsOC42ODQ0LTEwLjU2NTc1LDY4LjA2OTM4LDY4LjA2OTM4LDAsMCwwLDUwLjQzNiw5Ni4wNjc0MWwuMzM2NjQuMDU0OTQuMjYwNDItLjIxN2E2NS4zMDI1Myw2NS4zMDI1MywwLDAsMSwxNC4yNDI4OS05LjA0MTA4LDQ2LjY0NzY3LDQ2LjY0NzY3LDAsMCwwLTcuNTQzMDYsOC44OTA0N2wtLjcyNTU2LDEuMDkwNTIsMS4zMDc1LjA2Mjg3YzEuMTI4NjUuMDU0OTQsMi4yNTAxMi4wODIzOSwzLjMzMjYxLjA4MjM5YTY4LjcyNzYyLDY4LjcyNzYyLDAsMCwwLDE4LjgxNTcyLTIuNjA4ODZjMjcuODA0NTEtNy45MTA3Miw1Ny42NjI0NC05LjI2MzQ0LDg4Ljc0MzcyLTQuMDIwOWE5Ny4yNzI2Miw5Ny4yNzI2MiwwLDAsMCwxNi4xMjgzOSwxLjM0NTYsOTUuNzA2OSw5NS43MDY5LDAsMCwwLDYzLjg1NTMtMjQuMzUwOTQsOTYuMjMxNjUsOTYuMjMxNjUsMCwwLDEtODYuODgzMDksNTUuMDU0NjdBOTcuMjcyNDUsOTcuMjcyNDUsMCwwLDEsMjAyLjUzOCw1MzQuOTc0Yy0zMS4wODEyOS01LjI0MjU0LTYwLjkzOTIyLTMuODg5ODItODguNzQzNzMsNC4wMjA5YTY4LjcyNzYzLDY4LjcyNzYzLDAsMCwxLTE4LjgxNTcyLDIuNjA4ODdjLTEuMDgyNDksMC0yLjIwNC0uMDI3NDYtMy4zMzI2MS0uMDgyNGwtMS4zMDc0OS0uMDYyODdMOTEuMDY0LDU0MC4zNjhhNDYuNjQ4MzQsNDYuNjQ4MzQsMCwwLDEsNy41NDMwNi04Ljg5MDQ3LDY1LjMwMjUzLDY1LjMwMjUzLDAsMCwwLTE0LjI0Mjg5LDkuMDQxMDhsLS4yNjA0Mi4yMTctLjMzNjYzLS4wNTQ5NEE2OC4xMDIxOSw2OC4xMDIxOSwwLDAsMSw0Ny42NzQ1MSw0MjQuNDc1M1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIi8+PC9nPjxjaXJjbGUgY3g9IjQ2MC4zMTgyOCIgY3k9IjE4NSIgcj0iNSIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjgzNC4zMTgyOCIgY3k9IjMwNSIgcj0iMyIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9Ijg5Mi4zMTgyOCIgY3k9IjE3MCIgcj0iMyIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjM1NS4zMTgyOCIgY3k9IjgwIiByPSIzIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMzI1LjMxODI4IiBjeT0iMjAxIiByPSIzIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMTc5LjMxODI4IiBjeT0iMTcwIiByPSIzIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iNjk2LjMxODI4IiBjeT0iMTk1IiByPSIzIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMTAwMy4zMTgyOCIgY3k9Ijk4IiByPSIzIiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTMyOC45NTkyOSw0MTMuNTYzMjdjLTMuNzk5NTgtNy4wMzUtNC4zMy0xNi4yNTUzNy4zMzUzMS0yMi43NDg1OWEzNi44Mzg0MywzNi44Mzg0MywwLDAsMCwxNC42NzUwNywyMC41OTkzYzIuNzcxODEsMS44ODcxOSw2LjA1MTI0LDMuNjk3NTgsNi45OTk0Nyw2LjkxNGE4LjIzNDg4LDguMjM0ODgsMCwwLDEtLjg1ODY0LDYuMDQ0NDUsMjQuNDU3MSwyNC40NTcxLDAsMCwxLTMuNzk1MDUsNC45NTQ5NGwtLjEzNDMzLjUwMzI1QzMzOS4zMDI2OCw0MjUuNzU0NDMsMzMyLjc1ODg2LDQyMC41OTgyOSwzMjguOTU5MjksNDEzLjU2MzI3WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiMzZjNkNTYiLz48cGF0aCBkPSJNOTEwLjk1OTI5LDYxMi41NjMyN2MtMy43OTk1OC03LjAzNS00LjMzLTE2LjI1NTM3LjMzNTMxLTIyLjc0ODU5YTM2LjgzODQzLDM2LjgzODQzLDAsMCwwLDE0LjY3NTA3LDIwLjU5OTNjMi43NzE4MSwxLjg4NzE5LDYuMDUxMjQsMy42OTc1OCw2Ljk5OTQ3LDYuOTE0YTguMjM0ODgsOC4yMzQ4OCwwLDAsMS0uODU4NjQsNi4wNDQ0NSwyNC40NTcxLDI0LjQ1NzEsMCwwLDEtMy43OTUsNC45NTQ5NGwtLjEzNDMzLjUwMzI1QzkyMS4zMDI2OCw2MjQuNzU0NDMsOTE0Ljc1ODg2LDYxOS41OTgyOSw5MTAuOTU5MjksNjEyLjU2MzI3WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiMzZjNkNTYiLz48cGF0aCBkPSJNNTkxLjk1OTI5LDQ0OS41NjMyN2MtMy43OTk1OC03LjAzNS00LjMzLTE2LjI1NTM3LjMzNTMxLTIyLjc0ODU5YTM2LjgzODQzLDM2LjgzODQzLDAsMCwwLDE0LjY3NTA3LDIwLjU5OTNjMi43NzE4MSwxLjg4NzE5LDYuMDUxMjQsMy42OTc1OCw2Ljk5OTQ3LDYuOTE0YTguMjM0ODgsOC4yMzQ4OCwwLDAsMS0uODU4NjQsNi4wNDQ0NSwyNC40NTcxLDI0LjQ1NzEsMCwwLDEtMy43OTUsNC45NTQ5NGwtLjEzNDMzLjUwMzI1QzYwMi4zMDI2OCw0NjEuNzU0NDMsNTk1Ljc1ODg2LDQ1Ni41OTgyOSw1OTEuOTU5MjksNDQ5LjU2MzI3WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiMzZjNkNTYiLz48cGF0aCBkPSJNMjg3Ljk1OTI5LDU2NS41NjMyN2MtMy43OTk1OC03LjAzNS00LjMzLTE2LjI1NTM3LjMzNTMxLTIyLjc0ODU5YTM2LjgzODQzLDM2LjgzODQzLDAsMCwwLDE0LjY3NTA3LDIwLjU5OTNjMi43NzE4MSwxLjg4NzE5LDYuMDUxMjQsMy42OTc1OCw2Ljk5OTQ3LDYuOTE0YTguMjM0ODgsOC4yMzQ4OCwwLDAsMS0uODU4NjQsNi4wNDQ0NSwyNC40NTcxLDI0LjQ1NzEsMCwwLDEtMy43OTUwNSw0Ljk1NDk0bC0uMTM0MzMuNTAzMjVDMjk4LjMwMjY4LDU3Ny43NTQ0MywyOTEuNzU4ODYsNTcyLjU5ODI5LDI4Ny45NTkyOSw1NjUuNTYzMjdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzNmM2Q1NiIvPjxwYXRoIGQ9Ik0yNDkuOTU5MjksNjUxLjU2MzI3Yy0zLjc5OTU4LTcuMDM1LTQuMzMtMTYuMjU1MzcuMzM1MzEtMjIuNzQ4NTlhMzYuODM4NDMsMzYuODM4NDMsMCwwLDAsMTQuNjc1MDcsMjAuNTk5M2MyLjc3MTgxLDEuODg3MTksNi4wNTEyNCwzLjY5NzU4LDYuOTk5NDcsNi45MTRhOC4yMzQ4OCw4LjIzNDg4LDAsMCwxLS44NTg2NCw2LjA0NDQ1LDI0LjQ1NzEsMjQuNDU3MSwwLDAsMS0zLjc5NTA1LDQuOTU0OTRsLS4xMzQzMy41MDMyNUMyNjAuMzAyNjgsNjYzLjc1NDQzLDI1My43NTg4Niw2NTguNTk4MjksMjQ5Ljk1OTI5LDY1MS41NjMyN1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjM2YzZDU2Ii8+PHJlY3QgeD0iODQzLjMxODI4IiB5PSI2OCIgd2lkdGg9IjExIiBoZWlnaHQ9IjU4OSIgZmlsbD0iIzNmM2Q1NiIvPjxyZWN0IHg9IjgxMy4zMTgyOCIgeT0iMjAiIHdpZHRoPSI3MiIgaGVpZ2h0PSI3MiIgcng9IjM1Ljk5OTk2IiBmaWxsPSIjZmY2NTgyIi8+PHBhdGggZD0iTTQxOC42NDI2Myw0MjQuMTM4NWMwLDExLjQ3NzcxLDEyLjUxNTcyLDIxLjY3ODIzLDIzLjk5MzQ0LDIxLjY3ODIzczE3LjU3MS0xMC4yMDA1MiwxNy41NzEtMjEuNjc4MjNhMjAuNzgyMjQsMjAuNzgyMjQsMCwwLDAtNDEuNTY0NDgsMFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjMmYyZTQxIi8+PHBvbHlnb24gcG9pbnRzPSIzOTguNDcxIDQ4NC40ODkgNDM3LjA2NyA0ODMuMDA1IDQzOS4yOTQgNDQyLjkyNSAzOTQuNzYgNDQyLjkyNSAzOTguNDcxIDQ4NC40ODkiIGZpbGw9IiNmZmI4YjgiLz48cGF0aCBkPSJNNDAwLjgxMzY0LDU2MS40OTI4YTYuMTgyMzEsNi4xODIzMSwwLDAsMC0uMzY0OTQtOS40NzI4bDcuMDA3MzktMjAuODIyMzUtMTEuMDM3NzUsMi45MTctNC45NjIxMywxOS4zMjYwNWE2LjIxNTgxLDYuMjE1ODEsMCwwLDAsOS4zNTc0Myw4LjA1MjE1WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiNmZmI2YjYiLz48Y2lyY2xlIGN4PSI0MTUuNzU4MzUiIGN5PSIzODEuNjI0NzgiIHI9IjE0LjY5ODA0IiBmaWxsPSIjZmZiOGI4Ii8+PHBhdGggZD0iTTQ0Mi45NjA0Nyw0MjkuNjQzNzlsLTEwLjczMjUzLS4yODQyNmExLjUwNCwxLjUwNCwwLDAsMS0xLjI4MDE0LS43ODczOGwtMy41ODc4Ny02LjY1NTE0YTEuNDk3ODMsMS40OTc4MywwLDAsMSwuMzk1NjMtMS44OTEzOEw0NDEuNzk4MTgsNDA5LjA0N2ExLjQ5Njc5LDEuNDk2NzksMCwwLDEsMS4yNTYxOC0uMjgwMzdsMTEuMzQxODQsMi41ODQyMmExLjQ5OSwxLjQ5OSwwLDAsMSwxLjEwNjYsMS4wNDMxNGw0LjQ0MTMsMTUuMjk0OTJhMS40OTkzNSwxLjQ5OTM1LDAsMCwxLTEuNTEzODksMS45MTZsLTUuNTYwMi0uMjc3NzlhMS41MDcyNCwxLjUwNzI0LDAsMCwxLTEuMzQ3NDctMS4wMjc2bC0uMjMwNTItLjY5ODY3YS4xNzM0Mi4xNzM0MiwwLDAsMC0uMzM4LjA1NDM5LDEuNDk5NzQsMS40OTk3NCwwLDAsMS0xLjU3MzQ2LDEuNDk3N2wtMS44NDA4OC0uMDkxOTRhMS40OTU0LDEuNDk1NCwwLDAsMS0xLjM5Ni0xLjIwNWwtLjc5Mzg1LTMuOTkyNTZhLjE3MzIuMTczMiwwLDAsMC0uMzQxODguMDEzNTlsLS41MTg2Niw0LjQ0MmExLjQ5MiwxLjQ5MiwwLDAsMS0xLjQ4NzM0LDEuMzI1NDZaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzJmMmU0MSIvPjxwYXRoIGQ9Ik00MzIuMjUxNSw0NDkuNTgwNzlsMTkuMDAzMjMuMjUzMzEsNi4xODQ4MSw3Ljg1MzQ2LDkuOTU2ODQsMi4zNDgxLDIuNTg3OCwxNC45NTQyN2MxLjI5Mzc1LDcuNDc2MjQtLjA3OTc5LDEyLjIxMDg5LTMuODgwNzYsMTguNzc3NTFsMCwwLS40NTUyMiwxMi45MTc3MS41MDMuOTE0MjZhMi4wOTM2NCwyLjA5MzY0LDAsMCwxLS42MzExOSwyLjcyMjY3aDBhNC4yNzcyNiw0LjI3NzI2LDAsMCwxLC4xMTc1MiwyLjgxNDkxbC0uMjQ1MjguODEwNDZzLS43MDc4Myw1LjY2MjYxLTQwLjgzMjM5LS4yOTI5M2EzLjk1NjMyLDMuOTU2MzIsMCwwLDEtMy4zNDM0NS0zLjM5ODZoMGEyLjk1NDA2LDIuOTU0MDYsMCwwLDEtLjU0Ny0zLjQwMzhsLjA4MTc1LS4xNjM0OC0uNDEyLS40ODUyOWEzLjE3NywzLjE3NywwLDAsMS0uMTYwOC0zLjkwNjU5aDBsLTUuNzY2NTItNDEuMjUyMTcsMTEuOTExOTItMy43MVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTQxOS4xNjg2Miw0NjQuOTkyODhsLTQuNzU2ODQtMy45NDgyOHMtNC4yMjk1MiwxLjI1MDEzLTcuMTgzMzQsOS41ODA3Ny0xMy4wODk1Nyw3MS41MjY1Ni0xMy4wODk1Nyw3MS41MjY1NmwxMS44NzU1Ny01LjkzNzc4LDE2LjgzOTItNDYuNDMwODVaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzJmMmU0MSIvPjxwYXRoIGQ9Ik01MjQuODE5NDYsNTMyLjI3NGE2LjE4MjI4LDYuMTgyMjgsMCwwLDEtNy4wOTExNi02LjI5MTQ3bC0yMC41NDE0Ny03Ljc5MjQyLDkuMjU3LTYuNjgyLDE4LjA4NzMzLDguNDI0MjRhNi4yMTU4MSw2LjIxNTgxLDAsMCwxLC4yODgzMSwxMi4zNDE2MloiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjZmZiNmI2Ii8+PHBhdGggZD0iTTQ2MS44ODA2MSw0NjQuNjMyNTNsMy4yMjQ3MS01LjI3NDI1czQuNDA2NTUtLjE4NDU2LDkuODk1MjgsNi43NDM1M2MyLjgxMzczLDMuNTUxNjEsMjEuMDQ4NzQsMzQuMDE3MTksMjEuMDQ4NzQsMzQuMDE3MTlsMTYuODYzMTEsMTQuMDU1NDYtMTMuODA2MjgsNC45MzA4MS0xNi4yNzE2OS02LjkwMzE0LTE4LjI0NC0zMC4wNzhaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzJmMmU0MSIvPjxwb2x5Z29uIHBvaW50cz0iNDM1LjU1NSA2NjYuODEgNDQ0LjczOSA2NjYuODEgNDQ5LjEwOCA2MzEuMzg1IDQzNS41NTMgNjMxLjM4NiA0MzUuNTU1IDY2Ni44MSIgZmlsbD0iI2ZmYjZiNiIvPjxwb2x5Z29uIHBvaW50cz0iMzU1LjE1NyA2NjEuMDk5IDM2NC4wNDQgNjYzLjQxNSAzNzcuMjA4IDYzMC4yMzggMzY0LjA5MSA2MjYuODE5IDM1NS4xNTcgNjYxLjA5OSIgZmlsbD0iI2ZmYjZiNiIvPjxwYXRoIGQ9Ik00NjAuMTE3ODcsNzExLjc3NzYzbDE0LjUxODI2LS44NjY1NXY2LjIyMDI2bDEzLjgwMjkzLDkuNTMyNzlhMy44ODU0MSwzLjg4NTQxLDAsMCwxLTIuMjA3ODIsNy4wODI3NEg0NjguOTQ2N2wtMi45NzkyNS02LjE1Mjc5LTEuMTYzMjUsNi4xNTI3OWgtNi41MTdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjYuODQwODYgLTQ5LjQ5ODE5KSIgZmlsbD0iIzJmMmU0MSIvPjxwYXRoIGQ9Ik0zODAuMTMxMTEsNzA1LjQyODU4bDE0LjI2NzQsMi44MjM1LTEuNTY5LDYuMDE5MTMsMTAuOTUyMTEsMTIuNzA2MTVhMy44ODU0MSwzLjg4NTQxLDAsMCwxLTMuOTIzLDYuMjk2ODNMMzgzLjEzMyw3MjguOTE0NDFsLTEuMzMxLTYuNzA1MzEtMi42Nzc1OSw1LjY2MDQzLTYuMzA2MjQtMS42NDM4MVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTM4My4xMjQ4LDY4OC4zMTkzMWwyNi45MjA4MS01NS4zMzAyMSwyLjExMzUzLTY1LjQ5MDkxQzQwNi4zMzIzMyw1NTYuNjc3LDQyMy40OTEsNTMyLjgwNSw0MjMuNDkxLDUzMi44MDV2LTkuMjQ0OTFsNDEuOTE4NTIsNy45MDgxMnYwYTIwMS4yMTQ4OSwyMDEuMjE0ODksMCwwLDEsMTIuMjYxNTEsNzMuMDYwMjZMNDc1Ljk4Miw2OTQuMDQ3MzRoLjUyOTg3YTMuMzE1MjcsMy4zMTUyNywwLDEsMSwwLDYuNjMwNTNINDU5LjkzNTVhMy4zMTUyNywzLjMxNTI3LDAsMSwxLDAtNi42MzA1M2guNDI3NEw0NDguNDYzMSw1ODAuMTYzNTFsLTEzLjgzNjU0LDU2LjE5ODgxTDQwMS4xODksNjg4LjEwNjZhMy4zMDY5LDMuMzA2OSwwLDAsMS0uMjY1MjQsNi42MDM3OUgzODQuMzQ3MzlhMy4zMTE4MiwzLjMxMTgyLDAsMCwxLTEuMjIyNTktNi4zOTEwOFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTM4Mi43NTg0MSw0MjYuMjk2NDdjNi4xOTM5NS02LjA1OTM1LDEwLjA5Mjc5LTE0LjAyNzczLDE1LjIyMjU1LTIxLjAxMTA4LDUuMTI5Ni02Ljk4MzI3LDEyLjM1NDcyLTEzLjM4MjQsMjEuMDEwODMtMTMuNzcwMjZhMTMuMDM3ODYsMTMuMDM3ODYsMCwwLDEsOC4xNjU3OSwyLjEyOSw4LjMwNTQxLDguMzA1NDEsMCwwLDEsMy42MDQ1NSw3LjM2NzQxYy45MTM4LTIuNTY2NzQsNC45OTcxOC0zLjE0NTMsNi41ODgtLjkzMzMxLDEuNTkwNjIsMi4yMTE5MS0uMjU3MjIsNS44OTg5My0yLjk4MTE1LDUuOTQ4MzhsLS4yNjcxLTEuMDU2NjZhMTguMjQ4NzcsMTguMjQ4NzcsMCwwLDEtMTEuODAxNDEsNy44MzYxMywyLjk3ODMsMi45NzgzLDAsMCwxLTMuMzU1MjYtMy44NTQyNUM0MDkuNTkwODcsNDEwLjgwNjY2LDQxMi41NjA1Miw0MjguMjUyMzQsNDA3LDQzNnMtMjEuNDUyNTksNi45OTU1MS0zMC44MjkwNyw4LjczNTNjLTkuMDU0NjYsMS42OC0xNy44NTg1Ny0zLjM0NzU2LTI1LjY5OTMxLTguMTc4QTM4LjI3MTUsMzguMjcxNSwwLDAsMCwzODIuNzU4NDEsNDI2LjI5NjQ3WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTI2Ljg0MDg2IC00OS40OTgxOSkiIGZpbGw9IiMyZjJlNDEiLz48cGF0aCBkPSJNNzMyLjY4OTg5LDYzNi45MDM3Myw3MDQuNDcyNzUsNjI0LjQ1NVY2MTMuNzUyNjVsMTAuMDU2MS0uMDU2NTFhNy40NjkxOCw3LjQ2OTE4LDAsMCwwLDcuMDQ0LTUuMTA3MTRsNy4wNjQzNy0yMS4xOTMwNWE3LjQ2OTI0LDcuNDY5MjQsMCwwLDAtNy4wODYtOS44MzEyMkg3MDQuNDcyNzV2LTkuOTU5SDcyNS45MTNhNy40NjkyNSw3LjQ2OTI1LDAsMCwwLDcuMjc5MzctNS43OTU4NGw0Ljg2NS0yMS4xNjI4NmE3LjQ2OTIzLDcuNDY5MjMsMCwwLDAtNy4yNzkzNy05LjE0MjY1SDcwNC40NzI3NXYtMi40ODk3NWE0Ljk3OTQ5LDQuOTc5NDksMCwwLDAtOS45NTksMHYyLjQ4OTc1SDUxOC4xNTY2di0yLjQ4OTc1YTQuOTc5NSw0Ljk3OTUsMCwwLDAtOS45NTksMHYyLjQ4OTc1SDQ4Ny4yODY4YTcuNDY5MjMsNy40NjkyMywwLDAsMC03LjI3OTM3LDkuMTQyNjVsNC44NjUsMjEuMTYyODZhNy40NjkyNSw3LjQ2OTI1LDAsMCwwLDcuMjc5MzcsNS43OTU4NEg1MDguMTk3NnY5Ljk1OUg0OTYuNTEzMjhhNy40NjkyMyw3LjQ2OTIzLDAsMCwwLTcuMTA5MjcsOS43Nmw3LjIxMDQxLDIyLjM3NzExYTcuNDY5MjUsNy40NjkyNSwwLDAsMCw3LjE1MTIzLDUuMTc4MzdsNC40MzItLjAyNDlWNjI0LjQ1NWwtMjIuODIyNjksMTIuNDQ4NzRhNy40NjkyMiw3LjQ2OTIyLDAsMCwwLTcuNDY5MjQsNy40NjkyMnYwYTcuNDY5MjUsNy40NjkyNSwwLDAsMCw3LjQ2OTI0LDcuNDY5MjVINTA4LjE5NzZ2NTQuNzc0NDZhNC45Nzk1LDQuOTc5NSwwLDAsMCw5Ljk1OSwwVjY1MS44NDIyMkg2OTQuNTEzNzZ2NTQuNzc0NDZhNC45Nzk0OSw0Ljk3OTQ5LDAsMCwwLDkuOTU5LDBWNjUxLjg0MjIyaDI4LjIxNzE0YTcuNDY5MjUsNy40NjkyNSwwLDAsMCw3LjQ2OTI1LTcuNDY5MjV2MEE3LjQ2OTIyLDcuNDY5MjIsMCwwLDAsNzMyLjY4OTg5LDYzNi45MDM3M1ptLTIxNC41MzMyOS02OS4yOThINjk0LjUxMzc2djkuOTU5SDUxOC4xNTY2Wm0wLDU2Ljg0OTI1di05LjY1NTYzbDE3Ni4zNTcxNi0uOTkwNzZWNjI0LjQ1NVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNi44NDA4NiAtNDkuNDk4MTkpIiBmaWxsPSIjM2YzZDU2Ii8+PC9zdmc+";
var darkBackground = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGRhdGEtbmFtZT0iTGF5ZXIgMSIgd2lkdGg9Ijg1NS45Mzk1OCIgaGVpZ2h0PSI2MzAuMDY2MDgiIHZpZXdCb3g9IjAgMCA4NTUuOTM5NTggNjMwLjA2NjA4IiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayI+PHBhdGggZD0iTTkzNS40MzIzNCw0NzIuNTU3NjdjLTMuNzMsNDMuMDgtMjIuNTEsODQuNzEtNDkuMywxMTkuMTRxLTEuNjgsMi4xNi0zLjQsNC4yOC0zLjg3LDQuNzctNy45NCw5LjM2LTQuOTgsNS42NTUtMTAuMjUsMTEuMDUwMDUtNC4yOSw0LjQzOTk0LTguNzgsOC42ODk5NC0zLjQ2NSwzLjMxNS03LjAxLDYuNWMtMjguNDMsMjUuNjktNjEuMDksNDYuODktOTQuNzQsNjUuNDMwMDUtNjUuNjcsMzYuMTctMTM3LjY1LDYzLjU2OTk1LTIxMi41Miw2Ny41Ni03NC44NiwzLjk4LTE1My4wMS0xNy40Ni0yMDcuOTEtNjguNTItNzMuOTktNjguODEtOTQuNjM5OTUtMTgzLjU4LTY0LjYtMjgwLjA1LDE5Ljk4LTY0LjE4LDYwLjc2LTEyMi4yNCwxMTYuMjYtMTYwLjE2LDU1LjAyLTM3LjU5LDEyNC40My01NC41MSwxOTAuMTItNDMuNDQ5OTUsNTIuNDQtMzEuODcwMDYsMTIxLjA5LTMyLjQ4LDE3OC4xLTguODksMzAuNDIsMTIuNTksNTcuNzIsMzEuMzEsODEuNjcsNTMuOTNhMzM5LjM0MzM3LDMzOS4zNDMzNywwLDAsMSwzMC43MiwzMy4yM3ExLjQ1NSwxLjc4NSwyLjg4LDMuNiw1Ljk3LDcuNTQ1LDExLjU1LDE1LjQsOC4wMSwxMS4yNjUsMTUuMjEsMjMuMDNjMS4zMiwyLjE2LDIuNjMsNC4zMywzLjkxLDYuNTIuODYsMS40NywxLjczLDIuOTUsMi41OCw0LjQ0YS4yOTc3Ni4yOTc3NiwwLDAsMSwuMDQuMWMxMy4zMSwyMy40MSwyNC4xOSw0OC4zOSwyOS44NjAwNSw3NC41LDEsNC42MiwxLjg0LDkuMjYsMi40OSwxMy45NHYuMDFxLjg1NSw1Ljk1NSwxLjI5LDExLjk3QTE3Ni45NzcxMSwxNzYuOTc3MTEsMCwwLDEsOTM1LjQzMjM0LDQ3Mi41NTc2N1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiMzZjNkNTYiLz48cGF0aCBkPSJNNzQwLjA3Mzg2LDUzNy42ODQxMiw1OTEuNjEyMzMsNDE0LjAwNjI3LDczNS44NDAyNyw1NDIuNjM4YTMuNDQxNjEsMy40NDE2MSwwLDEsMCw0LjIzMzU5LTQuOTUzODZaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTcyLjAzMDIxIC0xMzQuOTY2OTYpIiBmaWxsPSIjZjBmMGYwIiBvcGFjaXR5PSIwLjMiLz48Y2lyY2xlIGN4PSIyMjcuNTgyMTIiIGN5PSIyNTAuNzgwNzEiIHI9Ijg5IiBmaWxsPSIjZjJmMmYyIi8+PHBhdGggZD0iTTQ3OC42MTIzMywzNzkuNzQ3NjdhODAuOTkzNjksODAuOTkzNjksMCwwLDEtODEsODEsODEuNTcxNjEsODEuNTcxNjEsMCwwLDEtMjcuOC00LjksODEuMDU0ODksODEuMDU0ODksMCwxLDEsMTA4LjgtNzYuMVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIyMTEuNTgyMTIiIGN5PSIyMTcuNzgwNzEiIHI9IjI1IiBmaWxsPSIjZTRlNGU0Ii8+PHBhdGggZD0iTTQ3NS40NTIzNiwzNTcuMjc3NjRhMjUuMDAxMTUsMjUuMDAxMTUsMCwwLDEtMjcuNi00MS4wOEE4MS4wNTI3OSw4MS4wNTI3OSwwLDAsMSw0NzUuNDUyMzYsMzU3LjI3NzY0WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTE3Mi4wMzAyMSAtMTM0Ljk2Njk2KSIgZmlsbD0iI2YyZjJmMiIvPjxjaXJjbGUgY3g9IjI1Mi41ODIxMiIgY3k9IjI3MS43ODA3MSIgcj0iOSIgZmlsbD0iI2U0ZTRlNCIvPjxwYXRoIGQ9Ik0zODcuNjEyMzMsNDU3Ljc0NzY3YTkuMDQ1ODEsOS4wNDU4MSwwLDAsMS0uMzEsMi4zNCw3OS41Mjc3NCw3OS41Mjc3NCwwLDAsMS0xNy40OS00LjI0LDkuMDAxNTcsOS4wMDE1NywwLDAsMSwxNy44LDEuOVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiNmMmYyZjIiLz48cGF0aCBkPSJNMzM0LjYxMjMzLDM3NS43NDc2N2ExOC4wMDIsMTguMDAyLDAsMCwxLTE2LjgsMTcuOTYsODEuNTQ3NzMsODEuNTQ3NzMsMCwwLDEsMS43Ni0zNS43MUExOC4wMDAyNiwxOC4wMDAyNiwwLDAsMSwzMzQuNjEyMzMsMzc1Ljc0NzY3WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTE3Mi4wMzAyMSAtMTM0Ljk2Njk2KSIgZmlsbD0iI2YyZjJmMiIvPjxjaXJjbGUgY3g9IjYwNi40NTY1MyIgY3k9IjIwOC40ODMwNSIgcj0iMy43MDIzNCIgZmlsbD0iIzZjNjNmZiIvPjxjaXJjbGUgY3g9IjU3Mi4zMDIzMSIgY3k9IjExOS45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjIyNS4zMDIzMSIgY3k9IjU0My45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjU4NC41ODE0NCIgY3k9IjMzMS41OTQwMiIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjMwNS40NTY1MyIgY3k9IjM1MC40ODMwNSIgcj0iMy43MDIzNCIgZmlsbD0iIzZjNjNmZiIvPjxjaXJjbGUgY3g9IjE3MS40NTY1MyIgY3k9IjQxNi40ODMwNSIgcj0iMTcuNDgzMDUiIGZpbGw9IiM2YzYzZmYiLz48Y2lyY2xlIGN4PSIyNjcuMzAyMzEiIGN5PSI0MzUuOTQ4NTEiIHI9IjIuMTYzMDciIGZpbGw9IiNmMGYwZjAiLz48Y2lyY2xlIGN4PSI0ODcuMzAyMzEiIGN5PSI5Ny45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjM1OC4zMDIzMSIgY3k9IjU1OC45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjMyNi4zMDIzMSIgY3k9IjExNy45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjM4Mi4zMDIzMSIgY3k9IjIyMi45NDg1MSIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjI5Ni41ODE0NCIgY3k9IjQ4MC41OTQwMiIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjU0OS41ODE0NCIgY3k9IjQ5NC41OTQwMiIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjQzNy41ODE0NCIgY3k9IjM2OC41OTQwMiIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjQ5NC41ODE0NCIgY3k9IjIyMi41OTQwMiIgcj0iMi4xNjMwNyIgZmlsbD0iI2YwZjBmMCIvPjxjaXJjbGUgY3g9IjU5OC4yMTIwNCIgY3k9IjI5Mi42NTQ3MyIgcj0iNC4yODg4OSIgZmlsbD0iI2ZmNjU4NCIvPjxjaXJjbGUgY3g9IjQyNC4yMTIwNCIgY3k9IjE1MC42NTQ3MyIgcj0iNC4yODg4OSIgZmlsbD0iI2ZmNjU4NCIvPjxjaXJjbGUgY3g9IjQyNC4yMTIwNCIgY3k9IjQ0NS42NTQ3MyIgcj0iNC4yODg4OSIgZmlsbD0iI2ZmNjU4NCIvPjxwYXRoIGQ9Ik04NjMuNDUyMzYsNjA1LjMzNzY0YTcuNjk0LDcuNjk0LDAsMCwwLTcuMzksNS41OCw3LjM4OTYsNy4zODk2LDAsMCwwLS4zLDIuMTJ2MTIuMDRxNC40ODUtNC4yNDQ5NCw4Ljc4LTguNjg5OTQsNS4yNjUtNS40MDAwNiwxMC4yNS0xMS4wNTAwNVoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiM2YzYzZmYiLz48cGF0aCBkPSJNODkwLjY4MTE4LDY2Ny44OTgwNnEtMTkuMzY4MTYsMC00Mi40NTY1NC0xLjQ2Mzg2Yy03OS42MTM3Ny01LjA1NTY3LTE4Mi43Mzc4LTIyLjYzMjgyLTI5MC4zNzYtNDkuNDkyMTktMTA3LjYzNzctMjYuODU5MzgtMjA2LjkzMDE4LTU5Ljc5Mzk1LTI3OS41ODU0NS05Mi43MzQzOC0zNS4zOTI1OC0xNi4wNDY4Ny02Mi41NTYxNS0zMS4yMzYzMi04MC43MzUzNS00NS4xNDc0Ni0xOS4yNDcwNy0xNC43MjcwNS0yNy42NjYtMjcuNTY0LTI1LjAyMzkzLTM4LjE1MjgzLDUuMTQ4LTIwLjYyODkxLDUwLjczMS0yNS4xNDIwOSw4OC4wNjQtMjUuMjk1NDFsLjAxMjY5LDNjLTUxLjI2ODA2LjIxMDQ1LTgxLjUxMzY3LDguMzg2NzItODUuMTY1NTIsMjMuMDIyLTQuNjUxODYsMTguNjQwMTQsMzMuMjg2NjIsNDcuNzQwNzMsMTA0LjA4NjkxLDc5Ljg0MTMxLDcyLjQ5NTYxLDMyLjg2ODE3LDE3MS42MDU0Nyw2NS43MzkyNiwyNzkuMDczMjQsOTIuNTU2NjQsMTA3LjQ2NzI5LDI2LjgxNjQxLDIxMC40MDEzNyw0NC4zNjMyOCwyODkuODM5ODUsNDkuNDA4MjEsNzcuNTc4NjEsNC45Mjc3MywxMjQuNzQzMTYtMi45Mzc1LDEyOS4zOTQ1My0yMS41NzgxMywzLjg2MTgxLTE1LjQ3NjU2LTIxLjU5ODE1LTM4LjI3NTM5LTcxLjY4OTQ2LTY0LjE5ODI0bDEuMzc4OTEtMi42NjQwNmMzNi4zOTcsMTguODM1OTMsNzguNjQ1NTEsNDUuODUxNTYsNzMuMjIxNjgsNjcuNTg4ODYtMi42NDI1OCwxMC41ODg4Ny0xNi4xMDU0NywxNy45NjQ4NS00MC4wMTUxNCwyMS45MjI4NUM5MjcuMDc2Miw2NjYuNzY3Miw5MTAuMzM1NDgsNjY3Ljg5ODA2LDg5MC42ODExOCw2NjcuODk4MDZaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTcyLjAzMDIxIC0xMzQuOTY2OTYpIiBmaWxsPSIjNmM2M2ZmIi8+PGNpcmNsZSBjeD0iNzE0LjU4MjEyIiBjeT0iMjA4Ljc4MDcxIiByPSIxMDAuNSIgZmlsbD0iI2ZmZiIvPjxwYXRoIGQ9Ik04ODYuNjEyMzMsMjQxLjc0NzY3YTEwMiwxMDIsMCwxLDAsMTAyLDEwMkExMDEuNjM1LDEwMS42MzUsMCwwLDAsODg2LjYxMjMzLDI0MS43NDc2N1ptMCwyMDFhOTksOTksMCwxLDEsOTktOTlBOTguNjE3NjcsOTguNjE3NjcsMCwwLDEsODg2LjYxMjMzLDQ0Mi43NDc2N1oiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiMyZjJlNDEiLz48cGF0aCBkPSJNNzk4LjQxNywzNjcuODE4NDdhMi4wMDA3OCwyLjAwMDc4LDAsMCwxLTEuOTU3LTEuNTk3NjUsOTcuNjY5MjQsOTcuNjY5MjQsMCwwLDEsMjIuMzQwODItODMuMTM1MjYsMiwyLDAsMCwxLDIuOTg2MzMsMi42NjExNEE5My41OTY4Miw5My41OTY4MiwwLDAsMCw4MDAuMzc4LDM2NS40MTUxNWEyLjAwMjI4LDIuMDAyMjgsMCwwLDEtMS45NjA5NCwyLjQwMzMyWiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTE3Mi4wMzAyMSAtMTM0Ljk2Njk2KSIgZmlsbD0iIzJmMmU0MSIvPjxjaXJjbGUgY3g9IjcxNC41MTkyNCIgY3k9IjIzOC4yNzM3MyIgcj0iNjMuODc3MDIiIGZpbGw9IiM2YzYzZmYiLz48cGF0aCBkPSJNODY2LjI0ODA1LDM5Ny4zNTY2NmMtNC4xNDA2Mi0uMTE1LTkuMjkzODUtLjI1ODY5LTEzLjI2Mzg0LTMuMTU4NzRhMTAuMTg2MTgsMTAuMTg2MTgsMCwwLDEtNC4wMDgwNi03LjYwNjA3LDYuODUyMTMsNi44NTIxMywwLDAsMSwyLjMzMDA3LTUuNjI3NjNjMi4wNzM1Mi0xLjc1MjE2LDUuMTAxMzktMi4xNjMxMyw4LjM2NDQxLTEuMjA0MmwtMy4zODA3Ni0yNC43MDYxLDIuNDgxNzQtLjM0LDMuOTc0NDQsMjkuMDQ1MTgtMi4wNzI0NS0uOTUxYy0yLjQwMjctMS4xMDIwNS01LjcwMDg4LTEuNjYyODUtNy43NTA0LjA2OTExYTQuNDAyNjMsNC40MDI2MywwLDAsMC0xLjQ0Mzc1LDMuNjI2NTksNy42OTg4Nyw3LjY5ODg3LDAsMCwwLDIuOTgyNDYsNS42NzEwN2MzLjA4OTQ5LDIuMjU2NjgsNy4xOTcwOCwyLjU0Nzc5LDExLjg1NTg1LDIuNjc4WiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTE3Mi4wMzAyMSAtMTM0Ljk2Njk2KSIgZmlsbD0iIzJmMmU0MSIvPjxyZWN0IHg9IjY1OC40OTQ5MyIgeT0iMjIyLjIxNzY3IiB3aWR0aD0iMTMuNDkxMzMiIGhlaWdodD0iMi41MDQ5OCIgZmlsbD0iIzJmMmU0MSIvPjxyZWN0IHg9IjcwMS4wNzk2MSIgeT0iMjIyLjIxNzY1IiB3aWR0aD0iMTMuNDkxMzMiIGhlaWdodD0iMi41MDQ5OCIgZmlsbD0iIzJmMmU0MSIvPjxwYXRoIGQ9Ik04ODkuMjMyMzMsNDUyLjkwNzY1aC01Ny45YTguMTQ3MTYsOC4xNDcxNiwwLDAsMC04LjEzOTk1LDguMTR2MTI4LjMzYTQ3LjY2OTU1LDQ3LjY2OTU1LDAsMCwwLDI1LjU2LDQyLjE5OTk1cTMuNTU1LTMuMTgsNy4wMS02LjUsNC40ODUtNC4yNDQ5NCw4Ljc4LTguNjg5OTQsNS4yNjUtNS40MDAwNiwxMC4yNS0xMS4wNTAwNSw0LjA4MDA2LTQuNTksNy45NC05LjM2LDEuNzI1LTIuMTE1LDMuNC00LjI4YzI2Ljc5LTM0LjQzLDQ1LjU3LTc2LjA2LDQ5LjMtMTE5LjE0QTY0LjA0ODU0LDY0LjA0ODU0LDAsMCwwLDg4OS4yMzIzMyw0NTIuOTA3NjVaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTcyLjAzMDIxIC0xMzQuOTY2OTYpIiBmaWxsPSIjMmYyZTQxIi8+PHBhdGggZD0iTTg5MS4zNDIzMSw0NzkuNjg3NjdhMTQuNjExMzYsMTQuNjExMzYsMCwwLDAtMTAuNDMtNC4xNywxNC40NjUsMTQuNDY1LDAsMCwwLTkuMTYsMy4zNjAwNSwxMy4xMjI2MywxMy4xMjI2MywwLDAsMC0xLjE3LDEuMDdsLTQ3LjM4OTk1LDQ4LjYtMzQuMzcsMzUuMjVhNi44MDA2MSw2LjgwMDYxLDAsMCwwLTEuMjgsMS44LDcuMjk1NzMsNy4yOTU3MywwLDAsMC0uNzcsMy4zMiw3LjE2NzUxLDcuMTY3NTEsMCwwLDAsMi4xODAwNiw1LjA3bDEuMzUsMS4zMiw5LjgsOS41NS4wMS0uMDFhNy4yOTA3Myw3LjI5MDczLDAsMCwwLDQuNjYsMS42Myw3LjE2Nyw3LjE2NywwLDAsMCw1LjA3LTIuMThsMS41OS0xLjYyLDExLjM4LTExLjY3LjM4LS4zOSw2OC40MS03MC4xNmExNC42OTEyOCwxNC42OTEyOCwwLDAsMC0uMjYtMjAuNzdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTcyLjAzMDIxIC0xMzQuOTY2OTYpIiBmaWxsPSIjNmM2M2ZmIi8+PHBhdGggZD0iTTg5MC44NjE1MiwzNDMuNDRjMi4xMTI0LTQuNDY2NTgtLjA1MzQ5LTkuMjM3NjEtMy43NjM3OC0xMi4wOTA3Mi00LjY3NTU3LTMuNTk1MzktMTAuNzIyMS0zLjAwMDg1LTE2LjA0MDA4LTEuMjk5MDUtNS44MjIzOCwxLjg2MzItMTEuNTEzNjYsNS4yMTYwOC0xNy44MDM4Myw1LjAyMzM3YTExLjEzMDU4LDExLjEzMDU4LDAsMCwxLTEwLjI0NDA3LTcuMjc3NjRjLTMuMzY4Ny04LjYzOS40MzU2MS0xOC4yOTQ4OCw2LjI5OTcxLTI0Ljg0NjgxYTM0LjI2NzY2LDM0LjI2NzY2LDAsMCwxLDI2LjU0NC0xMS41ODYsMzQuNjQ5ODksMzQuNjQ5ODksMCwwLDEsMjguMDY4LDE2LjkwMjYsMS41NDA3OSwxLjU0MDc5LDAsMCwwLDIuMDUyMjkuNTM4MTMsMzYuODgyMjUsMzYuODgyMjUsMCwwLDEsMjguMzkzNzctLjcxNDMyLDM2LjI4OTg0LDM2LjI4OTg0LDAsMCwxLDIyLjU4MDQyLDM0LjQ5MTg4Yy0uMDUsMS45MzEyMiwyLjk1MDA1LDEuOTMwMSwzLDBhMzkuODkxNTUsMzkuODkxNTUsMCwwLDAtMTAuNTk5MjgtMjcuODEyNDksMzguNzE4NzEsMzguNzE4NzEsMCwwLDAtMjcuNTY2ODEtMTIuMTY3NzIsMzkuMzM2NDEsMzkuMzM2NDEsMCwwLDAtMTcuMzIyMjYsMy42MTIyM2wyLjA1MjI5LjUzODEzYTM3LjY5ODg2LDM3LjY5ODg2LDAsMCwwLTI1LjA5ODgtMTcuNzI4LDM2LjQ4NTQyLDM2LjQ4NTQyLDAsMCwwLTI5LjQyMzg0LDcuMzI3NzJjLTcuNzAxNjUsNi4wMjcwNy0xMy41Mzg0OSwxNS4zODAxNi0xMy4xNzUxOSwyNS40MTA3MS4xNTcyMSw0LjM0MDQ3LDEuNDQ3MTMsOC43OTYsNC40NjA2LDEyLjAzMDUxLDMuODU5ODEsNC4xNDI4Nyw5LjYyMjI5LDQuODU5NDQsMTQuOTQ2MzEsMy43OTgsNy4wNzU1NC0xLjQxMDcxLDEzLjUzNTMzLTYuMDY0NDksMjAuOTExMzMtNS45MjExM2ExMC4yMTE2NCwxMC4yMTE2NCwwLDAsMSw3LjY0MTcsMy40NDUzYzEuNjI0NTUsMS44MzMzNSwyLjYwNDIsNC40NzA0MiwxLjQ5NzE2LDYuODExMjItLjgyMDk0LDEuNzM1ODUsMS43NjQ2MywzLjI2MDI2LDIuNTkwNDEsMS41MTQxNloiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNzIuMDMwMjEgLTEzNC45NjY5NikiIGZpbGw9IiMyZjJlNDEiLz48cGF0aCBkPSJNNDEyLjA5NDI2LDcwNC4zMjI4N2MtMzUuNTk5MTIuMDAxLTY4LjY5NDMzLTEuMjIwNzEtOTguMzIyMjYtMy42ODU1NS0zOC43MjY1Ni0zLjIyMjY2LTY5LjQxNDU1LTguNDAzMzItOTEuMjEwNDUtMTUuMzk2NDgtMjMuMDc2NjYtNy40MDUyOC0zNS4zMTkzNC0xNi42NjctMzYuMzg4MTgtMjcuNTI4MzItMi4wODMtMjEuMTU4MjEsMzkuMzM0LTQwLjcyNDYxLDc0LjQ0NTMxLTUzLjQxMzA5bDEuMDE5NTMsMi44MjIyN2MtNDguMjE2OCwxNy40MjM4Mi03My45NTcsMzUuMjg2MTMtNzIuNDc5NDksNTAuMjk3ODUsMS44ODE4MywxOS4xMTkxNCw0Ny4zOTIwOSwzMy43ODEyNSwxMjQuODYxODEsNDAuMjI3NTQsNzkuMzI1Miw2LjYwMDU4LDE4My43MTcyOSw0LjI2MTcyLDI5My45NDcyNy02LjU4OTg1LDExMC4yMy0xMC44NDg2MywyMTMuMDc1NjgtMjguOTA2MjUsMjg5LjU5MTMxLTUwLjg0NTcsNzQuNzI2MDctMjEuNDI1NzgsMTE2LjUwNDg4LTQ0LjY3OTY5LDExNC42MjMtNjMuNzk4ODMtMS41NjI1LTE1Ljg3NC0zMy4yMDI2NC0yOC43OTMtODkuMDkxOC0zNi4zNzg5bC40MDMzMi0yLjk3MjY2YzQwLjYwOTg2LDUuNTExNzIsODkuNDc5NDksMTYuNzYxNzIsOTEuNjczODMsMzkuMDU3NjIsMS4wNjkzMywxMC44NjEzMi05LjEzMzMsMjIuMzMyLTMwLjMyMjc2LDM0LjA5Mzc1LTIwLjAxNDY1LDExLjEwOTM3LTQ5LjEwMzUxLDIyLjE3Mjg1LTg2LjQ1ODQ5LDMyLjg4MjgxLTc2LjY4NTA2LDIxLjk4ODI4LTE3OS43MTk3Myw0MC4wODEwNS0yOTAuMTI0NTEsNTAuOTQ4MjRDNTM5LjAwMjQ3LDcwMC44Niw0NzIuMDE2NjMsNzA0LjMyMjg3LDQxMi4wOTQyNiw3MDQuMzIyODdaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTcyLjAzMDIxIC0xMzQuOTY2OTYpIiBmaWxsPSIjNmM2M2ZmIi8+PGNpcmNsZSBjeD0iODM4LjQ1NjUzIiBjeT0iNDM0LjQ4MzA1IiByPSIxNy40ODMwNSIgZmlsbD0iIzZjNjNmZiIvPjxjaXJjbGUgY3g9IjMzMS40NTY1MyIgY3k9IjE3LjQ4MzA1IiByPSIxNy40ODMwNSIgZmlsbD0iI2U2ZTZlNiIvPjxjaXJjbGUgY3g9IjE5LjQ1NjUzIiBjeT0iNDMzLjQ4MzA1IiByPSIxNy40ODMwNSIgZmlsbD0iI2U2ZTZlNiIvPjxjaXJjbGUgY3g9IjEyNy40NTY1MyIgY3k9IjEwOC40ODMwNSIgcj0iMTAuNzAyMzQiIGZpbGw9IiNmZjY1ODQiLz48Y2lyY2xlIGN4PSI3Ny40NTY1MyIgY3k9IjUxNC40ODMwNSIgcj0iMTAuNzAyMzQiIGZpbGw9IiNmZjY1ODQiLz48Y2lyY2xlIGN4PSI4MDcuNDU2NTMiIGN5PSIzMzkuNDgzMDUiIHI9IjEwLjcwMjM0IiBmaWxsPSIjZmY2NTg0Ii8+PGNpcmNsZSBjeD0iNjQ1LjQ1NjUzIiBjeT0iNTk4LjQ4MzA1IiByPSIxNy40ODMwNSIgZmlsbD0iI2U2ZTZlNiIvPjwvc3ZnPg==";
function SvgShare(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    enableBackground: "new 0 0 24 24",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("g", null, /* @__PURE__ */ react.exports.createElement("rect", {
    fill: "none",
    height: 24,
    width: 24
  })), /* @__PURE__ */ react.exports.createElement("g", null, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M16,5l-1.42,1.42l-1.59-1.59V16h-1.98V4.83L9.42,6.42L8,5l4-4L16,5z M20,10v11c0,1.1-0.9,2-2,2H6c-1.11,0-2-0.9-2-2V10 c0-1.11,0.89-2,2-2h3v2H6v11h12V10h-3V8h3C19.1,8,20,8.89,20,10z"
  })));
}
const ShareMemoImageDialog = (props) => {
  const {
    memo: propsMemo,
    destroy
  } = props;
  const {
    settings
  } = appStore.getState().settingsState;
  const {
    AutoSaveWhenOnMobile,
    DefaultDarkBackgroundImage,
    DefaultLightBackgroundImage,
    ShareFooterEnd,
    ShareFooterStart
  } = settings;
  const visibleMemos = appStore.getState().memoState.memos.filter((m2) => !m2.isDeleted && !m2.linkId);
  let createdDays = 0;
  if (visibleMemos.length) {
    createdDays = Math.ceil((Date.now() - utils$1.getTimeStampByDate(visibleMemos[visibleMemos.length - 1].createdAt)) / 1e3 / 3600 / 24) + 1;
  }
  const memo2 = {
    ...propsMemo,
    createdAtStr: utils$1.getDateTimeString(propsMemo.createdAt)
  };
  const footerEnd = ShareFooterEnd.replace("{UserName}", "");
  const footerStart = ShareFooterStart.replace("{MemosNum}", visibleMemos.length.toString()).replace("{UsedDay}", createdDays.toString());
  const {
    app: app2
  } = appStore.getState().dailyNotesState;
  const {
    external: externalImageUrls,
    internal: internalImageUrls
  } = parseMemoImages(memo2.content, app2);
  const [shortcutImgUrl, setShortcutImgUrl] = react.exports.useState("");
  const [imgAmount, setImgAmount] = react.exports.useState(externalImageUrls.length);
  const memoElRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    if (imgAmount > 0) {
      return;
    }
    void changeBackgroundImage();
    window.setTimeout(() => {
      if (!memoElRef.current) {
        return;
      }
      let shareDialogBackgroundColor;
      if (document.body.classList.contains("theme-dark")) {
        shareDialogBackgroundColor = "#727171";
      } else {
        shareDialogBackgroundColor = "#eaeaea";
      }
      toImage(memoElRef.current, {
        backgroundColor: shareDialogBackgroundColor,
        pixelRatio: window.devicePixelRatio * 2
      }).then((url) => {
        setShortcutImgUrl(url);
      }).catch(() => {
      });
    }, ANIMATION_DURATION);
  }, [imgAmount]);
  const handleCloseBtnClick = () => {
    destroy();
  };
  const convertBase64ToBlob = (base64, type) => {
    const bytes = window.atob(base64);
    const ab2 = new ArrayBuffer(bytes.length);
    const ia2 = new Uint8Array(ab2);
    for (let i = 0; i < bytes.length; i++) {
      ia2[i] = bytes.charCodeAt(i);
    }
    return new Blob([ab2], {
      type
    });
  };
  const convertBackgroundToBase64 = async (path) => {
    const {
      vault
    } = dailyNotesService.getState().app;
    const buffer = await vault.adapter.readBinary(path);
    const arr = new Uint8Array(buffer);
    const blob = new Blob([arr], {
      type: "image/png"
    });
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Url = reader.result;
        resolve(base64Url);
      };
      reader.readAsDataURL(blob);
    });
  };
  const changeBackgroundImage = async () => {
    const {
      app: app22
    } = dailyNotesService.getState();
    let imageUrl;
    let imagePath;
    const lightBackgroundImage = encodeURI(lightBackground);
    const darkBackgroundImage = encodeURI(darkBackground);
    if (document.body.classList.contains("theme-light")) {
      if (await app22.vault.adapter.exists(DefaultLightBackgroundImage) && /\.(png|svg|jpg|jpeg)/g.test(DefaultLightBackgroundImage)) {
        imagePath = DefaultLightBackgroundImage;
        imageUrl = await convertBackgroundToBase64(imagePath);
      } else {
        imageUrl = lightBackgroundImage;
      }
    } else if (document.body.classList.contains("theme-dark")) {
      if (await app22.vault.adapter.exists(DefaultDarkBackgroundImage) && /\.(png|svg|jpg|jpeg)/g.test(DefaultDarkBackgroundImage)) {
        imagePath = DefaultDarkBackgroundImage;
        imageUrl = await convertBackgroundToBase64(imagePath);
      } else {
        imageUrl = darkBackgroundImage;
      }
    }
    const memoShareDiv = document.querySelector(".dialog-wrapper .memo-background .property-image");
    if (memoShareDiv) {
      memoShareDiv.setCssStyles({
        backgroundImage: `url('${imageUrl}')`
      });
      if (document.body.classList.contains("theme-dark")) {
        memoShareDiv.setCssStyles({
          backgroundColor: "#1f1f1f"
        });
      }
    }
  };
  const handleCopytoClipboardBtnClick = async () => {
    const {
      vault
    } = appStore.getState().dailyNotesState.app;
    const divs = document.querySelector(".memo-shortcut-img");
    const myBase64 = divs.getAttribute("src").split("base64,")[1];
    const blobInput = convertBase64ToBlob(myBase64, "image/png");
    let aFile;
    if (AutoSaveWhenOnMobile && require$$0.Platform.isMobile) {
      void blobInput.arrayBuffer().then(async (buffer) => {
        const ext = "png";
        const dailyNotes = getAllDailyNotes_1();
        for (const string in dailyNotes) {
          if (dailyNotes[string] instanceof require$$0.TFile) {
            aFile = dailyNotes[string];
            break;
          }
        }
        if (aFile !== void 0) {
          await vault.createBinary(
            await vault.getAvailablePathForAttachments(`Pasted Image ${require$$0.moment().format("YYYYMMDDHHmmss")}`, ext, aFile),
            buffer
          );
        }
      });
    }
    const clipboardItemInput = new ClipboardItem({
      "image/png": blobInput
    });
    void window.navigator["clipboard"].write([clipboardItemInput]);
    new require$$0.Notice("Send to clipboard successfully");
  };
  const handleImageOnLoad = (ev) => {
    if (ev.type === "error") {
      new require$$0.Notice(t$1("Image load failed"));
      ev.target.remove();
    }
    setImgAmount((n2) => n2 - 1);
  };
  return /* @__PURE__ */ jsxs(Fragment, {
    children: [/* @__PURE__ */ jsxs("div", {
      className: "dialog-header-container",
      children: [/* @__PURE__ */ jsxs("p", {
        className: "title-text",
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F970}"
        }), t$1("Share Memo Image")]
      }), /* @__PURE__ */ jsxs("div", {
        className: "btn-group",
        children: [/* @__PURE__ */ jsx("button", {
          className: "btn copy-btn",
          onClick: handleCopytoClipboardBtnClick,
          children: /* @__PURE__ */ jsx(SvgShare, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("button", {
          className: "btn close-btn",
          onClick: handleCloseBtnClick,
          children: /* @__PURE__ */ jsx(SvgClose, {
            className: "icon-img"
          })
        })]
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "dialog-content-container",
      children: [/* @__PURE__ */ jsx("div", {
        className: `tip-words-container ${shortcutImgUrl ? "finish" : "loading"}`,
        children: /* @__PURE__ */ jsx("p", {
          className: "tip-text",
          children: shortcutImgUrl ? t$1("\u2197Click the button to save") : t$1("Image is generating...")
        })
      }), /* @__PURE__ */ jsxs("div", {
        className: "memo-container",
        ref: memoElRef,
        children: [/* @__PURE__ */ jsx(Only, {
          when: shortcutImgUrl !== "",
          children: /* @__PURE__ */ jsx("img", {
            className: "memo-shortcut-img",
            src: shortcutImgUrl
          })
        }), /* @__PURE__ */ jsxs("div", {
          className: "memo-background",
          children: [/* @__PURE__ */ jsx("div", {
            className: "property-image",
            style: {
              backgroundSize: "cover",
              backgroundRepeat: "no-repeat"
            }
          }), /* @__PURE__ */ jsx("span", {
            className: "background-container"
          }), /* @__PURE__ */ jsx("div", {
            className: "memo-content-text",
            dangerouslySetInnerHTML: {
              __html: formatMemoContent(memo2.content, {
                tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === "inline"
              })
            }
          }), /* @__PURE__ */ jsx(Only, {
            when: externalImageUrls.length > 0,
            children: /* @__PURE__ */ jsx("div", {
              className: "images-container",
              children: externalImageUrls.map((imgUrl, idx) => /* @__PURE__ */ jsx("img", {
                src: imgUrl,
                alt: "",
                referrerPolicy: "no-referrer",
                onLoad: handleImageOnLoad,
                onError: handleImageOnLoad
              }, idx))
            })
          }), /* @__PURE__ */ jsx(Only, {
            when: internalImageUrls.length > 0,
            children: /* @__PURE__ */ jsx("div", {
              className: "images-container internal-embed image-embed is-loaded",
              children: internalImageUrls.map((imgUrl, idx) => /* @__PURE__ */ jsx("img", {
                className: "memo-img",
                src: imgUrl.path,
                alt: imgUrl.altText,
                path: imgUrl.filepath
              }, idx))
            })
          }), /* @__PURE__ */ jsxs("div", {
            className: "watermark-container",
            children: [/* @__PURE__ */ jsxs("span", {
              className: "normal-text footer-start",
              children: [/* @__PURE__ */ jsx("div", {
                className: "property-social-icons"
              }), /* @__PURE__ */ jsx("span", {
                className: "name-text",
                children: footerStart
              })]
            }), /* @__PURE__ */ jsx("span", {
              className: "normal-text footer-end",
              children: /* @__PURE__ */ jsx("span", {
                className: "name-text",
                children: footerEnd
              })
            })]
          })]
        })]
      })]
    })]
  });
};
function showShareMemoImageDialog(memo2) {
  showDialog({
    className: "share-memo-image-dialog"
  }, ShareMemoImageDialog, {
    memo: memo2
  });
}
var memo = "";
const showMemoInDailyNotes = async (memoId, memoPath) => {
  const { app: app2 } = dailyNotesService.getState();
  const lineNum = parseInt(memoId.slice(14));
  const file = app2.metadataCache.getFirstLinkpathDest("", memoPath);
  if (!require$$0.Platform.isMobile) {
    const leaf = app2.workspace.getLeaf(true);
    void leaf.openFile(file, { eState: { line: lineNum } });
  } else {
    let leaf = app2.workspace.getMostRecentLeaf();
    if (leaf === null) {
      leaf = app2.workspace.getLeaf(true);
    }
    void leaf.openFile(file, { eState: { line: lineNum } });
  }
  return;
};
function SvgMore(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    fill: "#37352f",
    viewBox: "0 0 24 24",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    fill: "none",
    d: "M0 0h24v24H0V0z"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
  }));
}
function SvgReply(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
  }));
}
function SvgTaskBlank(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"
  }));
}
function SvgTask(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM17.99 9l-1.41-1.42-6.59 6.59-2.58-2.57-1.42 1.41 4 3.99z"
  }));
}
let audioCtx = null;
function getContext() {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}
function clampVolume(volume, fallback) {
  const value = typeof volume === "number" ? volume : fallback;
  return Math.max(0, Math.min(1, value / 100));
}
function scheduleNote(ctx, master, frequency, start2, duration, peak) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, start2);
  gain.gain.setValueAtTime(1e-4, start2);
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 1e-3), start2 + 0.01);
  gain.gain.exponentialRampToValueAtTime(1e-4, start2 + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start2);
  osc.stop(start2 + duration + 0.02);
}
function playPair(freqA, freqB, duration, gap, peak, volume) {
  const ctx = getContext();
  if (!ctx) {
    return;
  }
  const master = ctx.createGain();
  master.gain.value = clampVolume(volume, 25);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 12;
  limiter.attack.value = 2e-3;
  limiter.release.value = 0.1;
  master.connect(limiter);
  limiter.connect(ctx.destination);
  const start2 = ctx.currentTime + 5e-3;
  scheduleNote(ctx, master, freqA, start2, duration, peak);
  scheduleNote(ctx, master, freqB, start2 + gap, duration, peak * 0.9);
}
function playTaskToggleSound(done) {
  const settings = appStore.getState().settingsState.settings;
  if (!settings.UiSound) {
    return;
  }
  if (done) {
    playPair(660, 990, 0.13, 0.075, 1.2, settings.TaskSoundVolume);
  } else {
    playPair(990, 660, 0.13, 0.075, 1.1, settings.TaskSoundVolume);
  }
}
function playModeSwitchSound(toTask) {
  const settings = appStore.getState().settingsState.settings;
  if (!settings.UiSound) {
    return;
  }
  if (toTask) {
    playPair(560, 840, 0.07, 0.05, 1.52, settings.ModeSoundVolume);
  } else {
    playPair(840, 560, 0.07, 0.05, 1.52, settings.ModeSoundVolume);
  }
}
const Memo = (props) => {
  var _a;
  const {
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const {
    globalState
  } = react.exports.useContext(appContext);
  const {
    DefaultEditorLocation,
    UseButtonToShowEditor
  } = settings;
  const {
    memo: propsMemo
  } = props;
  const [showConfirmDeleteBtn, toggleConfirmDeleteBtn] = useToggle(false);
  const [menuOpen, setMenuOpen] = dist(false);
  const memoCardRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handleMouseDown = (e) => {
      const target = e.target;
      if (memoCardRef.current && !memoCardRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);
  const handleMoreMenuClick = react.exports.useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen((v2) => !v2);
  }, []);
  const handleMoreActionClick = react.exports.useCallback((e) => {
    const el = e.target;
    if (!el.closest(".delete-btn")) {
      setMenuOpen(false);
    }
  }, []);
  const handleShowMemoStoryDialog = () => {
    showMemoCardDialog(propsMemo);
  };
  const handleMarkMemoClick = () => {
    if (UseButtonToShowEditor && DefaultEditorLocation === "Bottom") {
      const elem = document.querySelector("div[data-type='memos_view'] .view-content .memo-show-editor-button");
      if (elem == null ? void 0 : elem.onclick) {
        elem.onclick.call(elem, new MouseEvent("click"));
      }
    }
    globalStateService.setMarkMemoId(propsMemo.id);
  };
  const markActive = ((_a = globalState.markMemoIds) != null ? _a : []).includes(propsMemo.id);
  const handleEditMemoClick = () => {
    if (UseButtonToShowEditor && DefaultEditorLocation === "Bottom" && require$$0.Platform.isMobile) {
      const elem = document.querySelector("div[data-type='memos_view'] .view-content .memo-show-editor-button");
      if (elem.onclick) {
        elem.onclick.call(elem, new MouseEvent("click"));
      }
    }
    globalStateService.setEditMemoId(propsMemo.id);
  };
  const handleSourceMemoClick = (m2) => {
    void showMemoInDailyNotes(m2.id, m2.path || "");
  };
  const isTaskCard = propsMemo.memoType === "TASK-TODO" || propsMemo.memoType === "TASK-DONE";
  const handleToggleTaskClick = react.exports.useCallback(async (e) => {
    e.stopPropagation();
    e.preventDefault();
    playTaskToggleSound(propsMemo.memoType !== "TASK-DONE");
    try {
      await memoService.toggleMemoTask(propsMemo);
    } catch (error) {
      new require$$0.Notice(error.message);
    }
  }, [propsMemo]);
  const handleToggleTaskTypeClick = react.exports.useCallback(async () => {
    try {
      await memoService.toggleMemoTaskType(propsMemo);
    } catch (error) {
      new require$$0.Notice(error.message);
    }
  }, [propsMemo]);
  const animateShred = () => {
    var _a2;
    const el = memoCardRef.current;
    if (!el) {
      return Promise.resolve();
    }
    const w2 = el.offsetWidth;
    const h2 = el.offsetHeight;
    if (w2 < 8 || h2 < 8) {
      return Promise.resolve();
    }
    const host = (_a2 = el.offsetParent) != null ? _a2 : el.parentElement;
    if (!host) {
      return Promise.resolve();
    }
    const x2 = el.offsetLeft;
    const y2 = el.offsetTop;
    const N2 = 8;
    const band = w2 / N2;
    const cloneTemplate = el.cloneNode(true);
    cloneTemplate.querySelectorAll(".more-action-btns-wrapper").forEach((n2) => {
      n2.setCssStyles({
        display: "none"
      });
    });
    const overlay = createDiv();
    overlay.setCssStyles({
      position: "absolute",
      left: `${x2}px`,
      top: `${y2}px`,
      width: `${w2}px`,
      height: `${h2}px`,
      pointerEvents: "none",
      zIndex: "50"
    });
    for (let i = 0; i < N2; i++) {
      const outer = createDiv();
      outer.setCssStyles({
        position: "absolute",
        top: "0",
        left: `${i * band}px`,
        width: `${band}px`,
        height: "100%",
        overflow: "hidden"
      });
      const inner = createDiv();
      inner.setCssStyles({
        position: "absolute",
        top: "0",
        left: `${-i * band}px`,
        width: `${w2}px`,
        height: "auto"
      });
      inner.appendChild(cloneTemplate.cloneNode(true));
      outer.appendChild(inner);
      overlay.appendChild(outer);
    }
    host.appendChild(overlay);
    el.setCssStyles({
      visibility: "hidden"
    });
    const rnd = (min2, max2) => min2 + Math.random() * (max2 - min2);
    Array.from(overlay.children).forEach((outer) => {
      outer.animate([{
        transform: "translate(0,0) rotate(0deg)",
        opacity: 1
      }, {
        transform: `translate(${rnd(-3, 3)}px, ${rnd(40, 130)}px) rotate(${rnd(-14, 14)}deg)`,
        opacity: 0
      }], {
        duration: rnd(240, 430),
        delay: rnd(0, 30),
        easing: "cubic-bezier(0.2, 0.6, 0.4, 1)",
        fill: "both"
      });
    });
    return new Promise((resolve) => {
      window.setTimeout(() => {
        overlay.remove();
        if (document.contains(el)) {
          el.setCssStyles({
            visibility: ""
          });
        }
        resolve();
      }, 460);
    });
  };
  const handleDeleteMemoClick = async () => {
    const linkedMemos = memoService.getLinkedMemos(propsMemo);
    if (linkedMemos.length > 0) {
      setMenuOpen(false);
      toggleConfirmDeleteBtn(false);
      showDeleteMemoDialog(propsMemo, linkedMemos, () => {
        if (globalStateService.getState().editMemoId === propsMemo.id) {
          globalStateService.setEditMemoId("");
        }
      });
      return;
    }
    if (!showConfirmDeleteBtn) {
      toggleConfirmDeleteBtn();
      return;
    }
    setMenuOpen(false);
    const shredDone = animateShred();
    try {
      if (settings.EnableRecycleBin) {
        await memoService.hideMemoById(propsMemo.id, propsMemo.hasId, propsMemo.path);
      } else {
        await memoService.deleteMemoById(propsMemo.id, propsMemo.hasId, propsMemo.path);
      }
    } catch (error) {
      new require$$0.Notice(error.message);
    }
    await shredDone;
    if (globalStateService.getState().editMemoId === propsMemo.id) {
      globalStateService.setEditMemoId("");
    }
  };
  const handleMouseLeaveMemoWrapper = () => {
    if (showConfirmDeleteBtn) {
      toggleConfirmDeleteBtn(false);
    }
  };
  const handleGenMemoImageBtnClick = () => {
    showShareMemoImageDialog(propsMemo);
  };
  const handleMemoDoubleClick = react.exports.useCallback((event) => {
    if (event) {
      handleEditMemoClick();
    }
  }, []);
  const handleMemoContentClick = async (e, m2) => {
    var _a2;
    const targetEl = e.target;
    if (e.ctrlKey || e.metaKey) {
      handleSourceMemoClick(m2);
    }
    if (targetEl.className === "memo-link-text") {
      const memoId = (_a2 = targetEl.dataset) == null ? void 0 : _a2.value;
      const memoTemp = memoService.getMemoByLinkTarget(memoId != null ? memoId : "");
      if (memoTemp) {
        showMemoCardDialog(memoTemp);
      } else {
        new require$$0.Notice(t$1("No memo found"));
        targetEl.classList.remove("memo-link-text");
      }
    } else if (targetEl.className === "todo-block")
      ;
  };
  const imageProps = {
    memo: propsMemo.content
  };
  const referenced = memoService.getLinkedMemos(propsMemo).sort((a, b) => {
    var _a2, _b;
    return ((_a2 = b.createdAt) != null ? _a2 : "").localeCompare((_b = a.createdAt) != null ? _b : "");
  });
  const referencedTop = referenced.slice(0, 3);
  return /* @__PURE__ */ jsxs("div", {
    ref: memoCardRef,
    className: `memo-wrapper ${"memos-" + propsMemo.id} ${propsMemo.memoType}${menuOpen ? " menu-open" : ""}`,
    onMouseLeave: handleMouseLeaveMemoWrapper,
    children: [isTaskCard && /* @__PURE__ */ jsx("span", {
      className: `memo-task-corner ${propsMemo.memoType === "TASK-DONE" ? "done" : ""}`,
      "aria-hidden": "true"
    }), /* @__PURE__ */ jsxs("div", {
      className: "memo-top-wrapper",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "memo-top-left-wrapper",
        children: [/* @__PURE__ */ jsx("span", {
          className: "time-text",
          onClick: handleShowMemoStoryDialog,
          children: utils$1.getDateTimeString(propsMemo.createdAt, settings.TimeFormat !== "HH:mm")
        }), isTaskCard ? /* @__PURE__ */ jsx("span", {
          className: `memo-task-toggle ${propsMemo.memoType === "TASK-DONE" ? "done" : ""}`,
          title: t$1(propsMemo.memoType === "TASK-DONE" ? "Mark as todo" : "Mark as done"),
          onClick: handleToggleTaskClick,
          children: propsMemo.memoType === "TASK-DONE" ? /* @__PURE__ */ jsx(SvgTask, {}) : /* @__PURE__ */ jsx(SvgTaskBlank, {})
        }) : null]
      }), /* @__PURE__ */ jsxs("div", {
        className: "memo-top-right-wrapper",
        children: [/* @__PURE__ */ jsx("span", {
          className: `reply-button-wrapper ${markActive ? "active" : ""}`,
          title: markActive ? t$1("Reply to this memo") : t$1("Reply"),
          onClick: handleMarkMemoClick,
          children: /* @__PURE__ */ jsx(SvgReply, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsxs("div", {
          className: "btns-container",
          children: [/* @__PURE__ */ jsx("button", {
            type: "button",
            className: "btn more-action-btn",
            onClick: handleMoreMenuClick,
            "aria-haspopup": "menu",
            "aria-expanded": menuOpen,
            children: /* @__PURE__ */ jsx(SvgMore, {
              className: "icon-img"
            })
          }), /* @__PURE__ */ jsx("div", {
            className: "more-action-btns-wrapper",
            onClick: handleMoreActionClick,
            children: /* @__PURE__ */ jsxs("div", {
              className: "more-action-btns-container",
              children: [/* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn",
                onClick: handleShowMemoStoryDialog,
                children: t$1("READ")
              }), /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn",
                onClick: handleGenMemoImageBtnClick,
                children: t$1("SHARE")
              }), /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn",
                onClick: handleEditMemoClick,
                children: t$1("EDIT")
              }), /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn",
                onClick: handleToggleTaskTypeClick,
                children: isTaskCard ? t$1("TURN INTO MEMO") : t$1("TURN INTO TASK")
              }), /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn",
                onClick: () => handleSourceMemoClick(propsMemo),
                children: t$1("SOURCE")
              }), /* @__PURE__ */ jsx("button", {
                type: "button",
                className: `btn delete-btn ${showConfirmDeleteBtn ? "final-confirm" : ""}`,
                onClick: handleDeleteMemoClick,
                children: showConfirmDeleteBtn ? settings.EnableRecycleBin ? t$1("CONFIRM\uFF01") : t$1("DELETE FOREVER?") : t$1("DELETE")
              })]
            })
          })]
        })]
      })]
    }), /* @__PURE__ */ jsx("div", {
      className: "memo-content-text",
      onClick: (e) => handleMemoContentClick(e, propsMemo),
      onDoubleClick: handleMemoDoubleClick,
      dangerouslySetInnerHTML: {
        __html: formatMemoContent(propsMemo.content, {
          memoid: propsMemo.id,
          tagsInline: settings.TagRenderPosition === "inline"
        })
      }
    }), /* @__PURE__ */ jsx(MemoImage, {
      ...imageProps
    }), /* @__PURE__ */ jsx(MemoRefBar, {
      content: propsMemo.content,
      currentPath: propsMemo.path,
      onOpenMemo: (tm) => showMemoCardDialog(tm)
    }), referenced.length > 0 && /* @__PURE__ */ jsxs("div", {
      className: "memo-referenced-bar",
      title: `${referenced.length} ${t$1("REFS")}`,
      onClick: () => showMemoCardDialog(propsMemo),
      children: [/* @__PURE__ */ jsxs("span", {
        className: "memo-ref-count",
        children: [referenced.length, " ", t$1("REFS")]
      }), referencedTop.map((m2) => {
        var _a2;
        return /* @__PURE__ */ jsxs("span", {
          className: "memo-ref-preview",
          children: [refTimeLabel((_a2 = m2.createdAt) != null ? _a2 : "", m2.path, propsMemo.path), " \xB7 ", refPreview(m2.content)]
        }, m2.id);
      })]
    })]
  });
};
function formatMemoContent(content, options) {
  const {
    memoid,
    tagsInline = false
  } = options != null ? options : {};
  const {
    shouldUseMarkdownParser,
    shouldHideImageUrl
  } = globalStateService.getState();
  content = stripMemoLinks(content);
  content = renderMemoContentLines(content);
  if (shouldUseMarkdownParser) {
    content = parseMarkedToHtml(content, memoid);
  }
  if (shouldHideImageUrl) {
    content = content.replace(WIKI_IMAGE_URL_REG, "").replace(MARKDOWN_URL_REG, "").replace(IMAGE_URL_REG, "");
  }
  content = content.replace(LINK_REG, "$1<a class='link' target='_blank' rel='noreferrer' href='$2'>$2</a>").replace(MD_LINK_REG, "<a class='link' target='_blank' rel='noreferrer' href='$2'>$1</a>").replace(/\^\S{6}/g, "");
  const tagsCollect = (content2) => {
    if (tagsInline) {
      return content2.replace(TAG_REG, (match, name) => `${match[0]}<span class='tag-span'>#${name}</span>`).replace(FIRST_TAG_REG, (_match, prefix, name) => `${prefix}<span class='tag-span'>#${name}</span>`);
    }
    let tags = [...content2.matchAll(TAG_REG)];
    tags = [...tags, ...content2.matchAll(FIRST_TAG_REG)];
    tags.sort((tag, tag2) => tag.index - tag2.index);
    content2 = content2.replace(TAG_REG, "").replace(FIRST_TAG_REG, "");
    let tagsComponent = `<p class='memo-tags'>`;
    if (tags.length > 0) {
      for (const tag of tags) {
        tagsComponent += `<span class='tag-span'>#${tag[tag.length - 1]}</span>`;
      }
      {
        content2 += tagsComponent;
      }
    }
    return content2;
  };
  content = tagsCollect(content);
  content = content.replace(/(?:<br\s*\/?>){2,}/g, "<br>").replace(/<p>(?:\s*<br\s*\/?>)+/g, "<p>").replace(/(?:<br\s*\/?>)+\s*<\/p>/g, "</p>");
  const tempDivContainer = new DOMParser().parseFromString(content, "text/html").body;
  for (let i = 0; i < tempDivContainer.children.length; i++) {
    const c = tempDivContainer.children[i];
    if (c.tagName === "P" && c.textContent === "") {
      c.remove();
      i--;
      continue;
    }
  }
  return tempDivContainer.innerHTML;
}
var randomMemoDialog = "";
function SvgCasino(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "currentColor",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"
  }));
}
function SvgExternalLink(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"
  }));
}
const SWAP_MS = 160;
const RandomMemoDialog = ({
  destroy,
  filters,
  title
}) => {
  const [memo2, setMemo] = react.exports.useState(null);
  const [swapping, setSwapping] = react.exports.useState(false);
  const swapTimerRef = react.exports.useRef(null);
  const lastIdRef = react.exports.useRef("");
  const shuffleQueueRef = react.exports.useRef([]);
  const showSeconds = appStore.getState().settingsState.settings.TimeFormat !== "HH:mm";
  const pickRandom = react.exports.useCallback(() => {
    var _a, _b;
    const {
      memos
    } = appStore.getState().memoState;
    const settings = appStore.getState().settingsState.settings;
    const scoped = Boolean(filters && filters.length > 0);
    const hideRef = settings.HideRefMemosInList && !scoped;
    const pool = memos.filter((m2) => !m2.linkId && !m2.isDeleted && !(hideRef && hasMemoReferences(m2.content)) && !(settings.HideDoneTasks && m2.memoType === "TASK-DONE") && (!scoped || checkShouldShowMemoWithFilters(m2, filters != null ? filters : [])));
    if (pool.length === 0) {
      new require$$0.Notice(t$1("No memo found"));
      return;
    }
    let pick;
    if (settings.RandomMode === "random") {
      pick = pool[Math.floor(Math.random() * pool.length)];
    } else {
      const poolIds = new Set(pool.map((m2) => m2.id));
      let queue = shuffleQueueRef.current.filter((id2) => poolIds.has(id2));
      if (queue.length === 0) {
        queue = pool.map((m2) => m2.id);
        for (let i = queue.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [queue[i], queue[j]] = [queue[j], queue[i]];
        }
        if (queue.length > 1 && queue[0] === lastIdRef.current) {
          const swapWith = 1 + Math.floor(Math.random() * (queue.length - 1));
          [queue[0], queue[swapWith]] = [queue[swapWith], queue[0]];
        }
      }
      const nextId = (_a = queue.shift()) != null ? _a : "";
      shuffleQueueRef.current = queue;
      pick = (_b = pool.find((m2) => m2.id === nextId)) != null ? _b : pool[0];
    }
    lastIdRef.current = pick.id;
    setMemo(pick);
  }, [filters]);
  react.exports.useEffect(() => {
    pickRandom();
  }, []);
  react.exports.useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);
  const handleRedraw = react.exports.useCallback(() => {
    if (swapping)
      return;
    void playDiceSound(appStore.getState().settingsState.settings);
    setSwapping(true);
    swapTimerRef.current = window.setTimeout(() => {
      pickRandom();
      setSwapping(false);
    }, SWAP_MS);
  }, [swapping, pickRandom]);
  react.exports.useEffect(() => {
    const {
      app: app2
    } = dailyNotesService.getState();
    const handleActiveLeafChange = () => {
      var _a;
      const view = (_a = app2.workspace.getMostRecentLeaf()) == null ? void 0 : _a.view;
      if (view && view.getViewType() !== MEMOS_VIEW_TYPE) {
        destroy();
      }
    };
    const ref = app2.workspace.on("active-leaf-change", handleActiveLeafChange);
    return () => app2.workspace.offref(ref);
  }, [destroy]);
  const handleOpenDiary = react.exports.useCallback(async () => {
    if (!memo2 || !memo2.path)
      return;
    const {
      app: app2
    } = dailyNotesService.getState();
    const file = app2.vault.getAbstractFileByPath(memo2.path);
    if (file instanceof require$$0.TFile) {
      const leaf = app2.workspace.getLeaf(false);
      await leaf.openFile(file, {
        active: true
      });
      destroy();
    } else {
      new require$$0.Notice(t$1("No memo found"));
    }
  }, [memo2, destroy]);
  const handleContentClick = react.exports.useCallback((e) => {
    var _a;
    const anchor = e.target instanceof Element ? e.target.closest("a.internal-link") : null;
    if (!anchor)
      return;
    e.preventDefault();
    const linkText = anchor.getAttribute("data-href");
    if (linkText) {
      destroy();
      const {
        app: app2
      } = dailyNotesService.getState();
      void app2.workspace.openLinkText(linkText, (_a = memo2 == null ? void 0 : memo2.path) != null ? _a : "", !require$$0.Platform.isMobile);
    }
  }, [memo2, destroy]);
  return /* @__PURE__ */ jsxs(Fragment, {
    children: [/* @__PURE__ */ jsxs("div", {
      className: "dialog-header-container",
      children: [/* @__PURE__ */ jsxs("p", {
        className: "title-text",
        title,
        children: [/* @__PURE__ */ jsx(SvgCasino, {
          className: "icon-img"
        }), title != null ? title : t$1("Random memo")]
      }), /* @__PURE__ */ jsxs("div", {
        className: "header-actions",
        children: [/* @__PURE__ */ jsxs("button", {
          type: "button",
          className: "btn redraw-btn",
          onClick: handleRedraw,
          children: [/* @__PURE__ */ jsx(SvgCasino, {
            className: "icon-img"
          }), t$1("Draw another")]
        }), /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn open-daily-btn",
          title: t$1("Open the daily note"),
          onClick: () => void handleOpenDiary(),
          children: /* @__PURE__ */ jsx(SvgExternalLink, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn close-btn",
          onClick: destroy,
          children: /* @__PURE__ */ jsx(SvgClose, {
            className: "icon-img"
          })
        })]
      })]
    }), memo2 ? /* @__PURE__ */ jsx(Fragment, {
      children: /* @__PURE__ */ jsxs("div", {
        className: `dialog-content-container${swapping ? " is-swapping" : ""}`,
        children: [/* @__PURE__ */ jsxs("div", {
          className: "date-text",
          children: [/* @__PURE__ */ jsx("span", {
            className: "relative-time",
            children: require$$0.moment(memo2.createdAt).fromNow()
          }), /* @__PURE__ */ jsx("span", {
            className: "absolute-time",
            children: utils$1.getDateTimeString(memo2.createdAt, showSeconds)
          })]
        }), /* @__PURE__ */ jsxs("div", {
          className: "memo-container",
          children: [/* @__PURE__ */ jsx("div", {
            className: "memo-content-text",
            onClick: handleContentClick,
            dangerouslySetInnerHTML: {
              __html: formatMemoContent(memo2.content, {
                memoid: memo2.id,
                tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === "inline"
              })
            }
          }), /* @__PURE__ */ jsx(MemoImage, {
            memo: memo2.content
          })]
        })]
      })
    }) : null]
  });
};
function showRandomMemoDialog(options) {
  preloadDiceSound();
  void playDiceSound(appStore.getState().settingsState.settings);
  showDialog({
    className: "random-memo-dialog"
  }, RandomMemoDialog, {
    title: options == null ? void 0 : options.title,
    filters: options == null ? void 0 : options.filters
  });
}
function SvgHome(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "currentColor",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"
  }));
}
function SvgSettings(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "currentColor",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"
  }));
}
const SidebarNav = () => {
  const {
    locationState: {
      pathname
    },
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const onHome = pathname === "/" || pathname === "/homeboard";
  const onRecycle = pathname === "/recycle";
  const handleHomeClick = react.exports.useCallback(() => {
    locationService.pushHistory("/");
    locationService.clearQuery();
  }, []);
  const handleRecycleClick = react.exports.useCallback(() => {
    locationService.pushHistory("/recycle");
  }, []);
  const handleSettingsClick = react.exports.useCallback(() => {
    const {
      app: app2
    } = dailyNotesService.getState();
    app2.setting.open();
    app2.setting.openTabById("rememo");
  }, []);
  const handleRandomClick = react.exports.useCallback(() => {
    showRandomMemoDialog();
  }, []);
  return /* @__PURE__ */ jsxs("div", {
    className: `memos-sidebar-nav${settings.ShowHeatMap ? "" : " no-heatmap"}`,
    children: [/* @__PURE__ */ jsxs("div", {
      className: `memos-nav-item${onHome ? " active" : ""}`,
      onClick: handleHomeClick,
      title: t$1("Home"),
      children: [/* @__PURE__ */ jsx(SvgHome, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("span", {
        className: "nav-text",
        children: t$1("Home")
      })]
    }), settings.EnableRecycleBin && /* @__PURE__ */ jsxs("div", {
      className: `memos-nav-item${onRecycle ? " active" : ""}`,
      onClick: handleRecycleClick,
      title: t$1("Recycle bin"),
      children: [/* @__PURE__ */ jsx(SvgDelete, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("span", {
        className: "nav-text",
        children: t$1("Recycle bin")
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "memos-nav-item",
      onClick: handleSettingsClick,
      title: t$1("Settings"),
      children: [/* @__PURE__ */ jsx(SvgSettings, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("span", {
        className: "nav-text",
        children: t$1("Settings")
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "memos-nav-item action",
      onClick: handleRandomClick,
      title: t$1("Random memo"),
      children: [/* @__PURE__ */ jsx(SvgCasino, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("span", {
        className: "nav-text",
        children: t$1("Random memo")
      })]
    })]
  });
};
function useLoading(initialState = true) {
  const [state, setState] = react.exports.useState({ isLoading: initialState, isFailed: false, isSucceed: false });
  return {
    ...state,
    setLoading: () => {
      setState({
        ...state,
        isLoading: true,
        isFailed: false,
        isSucceed: false
      });
    },
    setFinish: () => {
      setState({
        ...state,
        isLoading: false,
        isFailed: false,
        isSucceed: true
      });
    },
    setError: () => {
      setState({
        ...state,
        isLoading: false,
        isFailed: true,
        isSucceed: false
      });
    }
  };
}
var selector = "";
function SvgArrowRight(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6-6-6z"
  }));
}
const nullItem = {
  text: t$1("SELECT"),
  value: ""
};
const Selector = (props) => {
  const {
    className,
    dataSource,
    handleValueChanged,
    value
  } = props;
  const [showSelector, toggleSelectorStatus] = useToggle(false);
  const seletorElRef = react.exports.useRef(null);
  let currentItem = nullItem;
  for (const d of dataSource) {
    if (d.value === value) {
      currentItem = d;
      break;
    }
  }
  react.exports.useEffect(() => {
    if (!showSelector) {
      return;
    }
    const handleClickOutside = (event) => {
      var _a;
      if (!((_a = seletorElRef.current) == null ? void 0 : _a.contains(event.target))) {
        toggleSelectorStatus(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        toggleSelectorStatus(false);
      }
    };
    window.addEventListener("click", handleClickOutside, {
      capture: true
    });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleClickOutside, {
        capture: true
      });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showSelector]);
  const handleItemClick = (item) => {
    if (handleValueChanged) {
      handleValueChanged(item.value);
    }
    toggleSelectorStatus(false);
  };
  const handleCurrentValueClick = (event) => {
    event.stopPropagation();
    toggleSelectorStatus();
  };
  return /* @__PURE__ */ jsxs("div", {
    className: `selector-wrapper ${className != null ? className : ""}`,
    ref: seletorElRef,
    children: [/* @__PURE__ */ jsxs("div", {
      className: `current-value-container ${showSelector ? "active" : ""}`,
      onClick: handleCurrentValueClick,
      children: [/* @__PURE__ */ jsx("span", {
        className: "value-text",
        children: currentItem.text
      }), /* @__PURE__ */ jsx("span", {
        className: "arrow-text",
        children: /* @__PURE__ */ jsx(SvgArrowRight, {
          className: "icon-img"
        })
      })]
    }), /* @__PURE__ */ jsx("div", {
      className: `items-wrapper ${showSelector ? "" : "hidden"}`,
      children: dataSource.map((d) => {
        return /* @__PURE__ */ jsx("div", {
          className: `item-container ${d.value === value ? "selected" : ""}`,
          onClick: () => {
            handleItemClick(d);
          },
          children: d.text
        }, d.value);
      })
    })]
  });
};
var Selector$1 = react.exports.memo(Selector);
var createQueryDialog = "";
function SvgCalendar(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "#000000",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7v-5z"
  }));
}
const CreateQueryDialog = (props) => {
  const {
    destroy,
    queryId,
    defaultShowIn
  } = props;
  const [title, setTitle] = react.exports.useState("");
  const [filters, setFilters] = react.exports.useState([]);
  const [showIn, setShowIn] = react.exports.useState(defaultShowIn != null ? defaultShowIn : "sidebar");
  const [random, setRandom] = react.exports.useState(false);
  const [showConfirmDeleteBtn, setShowConfirmDeleteBtn] = react.exports.useState(false);
  const requestState = useLoading(false);
  const shownMemoLength = memoService.getState().memos.filter((memo2) => {
    return checkShouldShowMemoWithFilters(memo2, filters);
  }).length;
  react.exports.useEffect(() => {
    const queryTemp = queryService.getQueryById(queryId != null ? queryId : "");
    if (queryTemp) {
      setTitle(queryTemp.title);
      setShowIn(queryTemp.showIn === "quick" ? "quick" : "sidebar");
      setRandom(queryTemp.random === true);
      const temp = JSON.parse(queryTemp.querystring);
      if (Array.isArray(temp)) {
        setFilters(temp);
      }
    }
  }, [queryId]);
  const handleTitleInputChange = (e) => {
    const text = e.target.value;
    setTitle(text);
  };
  const generatedTitle = getDefaultQueryTitle(filters);
  const handleSaveBtnClick = async () => {
    if (filters.length === 0) {
      new require$$0.Notice(t$1("FILTER CANNOT BE NULL!"));
      return;
    }
    const finalTitle = title.trim() || generatedTitle;
    if (!finalTitle) {
      new require$$0.Notice(t$1("TITLE CANNOT BE NULL!"));
      return;
    }
    try {
      if (queryId) {
        const editedQuery = await queryService.updateQuery(queryId, finalTitle, JSON.stringify(filters), showIn, random);
        queryService.editQuery(editedQuery);
        void queryService.getMyAllQueries();
      } else {
        const query = await queryService.createQuery(finalTitle, JSON.stringify(filters), showIn, random);
        queryService.pushQuery(query);
        void queryService.getMyAllQueries();
      }
    } catch (error) {
      new require$$0.Notice(error.message);
    }
    destroy();
  };
  const handleDeleteBtnClick = async () => {
    if (!queryId)
      return;
    if (!showConfirmDeleteBtn) {
      setShowConfirmDeleteBtn(true);
      return;
    }
    try {
      await queryService.deleteQuery(queryId);
      destroy();
    } catch (error) {
      new require$$0.Notice(error.message);
    }
  };
  const handleAddFilterBenClick = () => {
    if (filters.length > 0) {
      const lastFilter = filters[filters.length - 1];
      const unfinished = lastFilter.type === "DATE" ? lastFilter.value.operator === "RANGE" ? !lastFilter.value.from && !lastFilter.value.to : relativeDateModes.some((m2) => m2.value === lastFilter.value.operator) ? false : lastFilter.value.value === "" : lastFilter.value.value === "";
      if (unfinished) {
        new require$$0.Notice(t$1("Please finish the last filter setting first"));
        return;
      }
    }
    setFilters([...filters, getDefaultFilter()]);
  };
  const handleFilterChange = react.exports.useCallback((index, filter) => {
    setFilters((filters2) => {
      const temp = [...filters2];
      temp[index] = filter;
      return temp;
    });
  }, []);
  const handleFilterRemove = react.exports.useCallback((index) => {
    setFilters((filters2) => {
      const temp = filters2.filter((_, i) => i !== index);
      return temp;
    });
  }, []);
  return /* @__PURE__ */ jsxs(Fragment, {
    children: [/* @__PURE__ */ jsxs("div", {
      className: "dialog-header-container",
      children: [/* @__PURE__ */ jsxs("p", {
        className: "title-text",
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F516}"
        }), queryId ? t$1("EDIT QUERY") : t$1("CREATE QUERY")]
      }), /* @__PURE__ */ jsx("button", {
        className: "btn close-btn",
        onClick: destroy,
        children: /* @__PURE__ */ jsx(SvgClose, {
          className: "icon-img"
        })
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "dialog-content-container",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "form-item-container input-form-container",
        children: [/* @__PURE__ */ jsx("span", {
          className: "normal-text",
          children: t$1("TITLE")
        }), /* @__PURE__ */ jsx("input", {
          className: "title-input",
          type: "text",
          value: title,
          placeholder: generatedTitle,
          onChange: handleTitleInputChange
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "form-item-container input-form-container show-in-row",
        children: [/* @__PURE__ */ jsx("span", {
          className: "normal-text",
          children: t$1("Display in")
        }), /* @__PURE__ */ jsx(Selector$1, {
          className: "show-in-selector",
          dataSource: [{
            text: t$1("Sidebar"),
            value: "sidebar"
          }, {
            text: t$1("Quick filter"),
            value: "quick"
          }],
          value: showIn,
          handleValueChanged: (value) => setShowIn(value === "quick" ? "quick" : "sidebar")
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "form-item-container input-form-container show-in-row",
        children: [/* @__PURE__ */ jsx("span", {
          className: "normal-text",
          children: t$1("Open mode")
        }), /* @__PURE__ */ jsx(Selector$1, {
          className: "show-in-selector",
          dataSource: [{
            text: t$1("Filter list"),
            value: "list"
          }, {
            text: t$1("Random memo"),
            value: "random"
          }],
          value: random ? "random" : "list",
          handleValueChanged: (value) => setRandom(value === "random")
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "form-item-container filter-form-container",
        children: [/* @__PURE__ */ jsx("span", {
          className: "normal-text",
          children: t$1("FILTER")
        }), /* @__PURE__ */ jsxs("div", {
          className: "filters-wrapper",
          children: [filters.map((f2, index) => {
            return /* @__PURE__ */ jsx(MemoFilterInputer, {
              index,
              filter: f2,
              handleFilterChange,
              handleFilterRemove
            }, index);
          }), /* @__PURE__ */ jsx("div", {
            className: "create-filter-btn",
            onClick: handleAddFilterBenClick,
            children: t$1("ADD FILTER TERMS")
          })]
        })]
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "dialog-footer-container",
      children: [/* @__PURE__ */ jsx("div", {}), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [/* @__PURE__ */ jsxs("span", {
          className: `tip-text ${filters.length === 0 && "hidden"}`,
          children: [t$1("MATCH"), " Memo ", /* @__PURE__ */ jsx("strong", {
            children: shownMemoLength
          }), " ", t$1("TIMES")]
        }), queryId ? /* @__PURE__ */ jsx("button", {
          type: "button",
          className: `btn delete-btn ${showConfirmDeleteBtn ? "final-confirm" : ""}`,
          onClick: handleDeleteBtnClick,
          children: showConfirmDeleteBtn ? t$1("CONFIRM\uFF01") : t$1("DELETE")
        }) : null, /* @__PURE__ */ jsx("button", {
          className: `btn save-btn ${requestState.isLoading ? "requesting" : ""}`,
          onClick: handleSaveBtnClick,
          children: "SAVE"
        })]
      })]
    })]
  });
};
const FilterInputer = (props) => {
  const {
    index,
    filter,
    handleFilterChange,
    handleFilterRemove
  } = props;
  const {
    type
  } = filter;
  const [inputElements, setInputElements] = react.exports.useState(/* @__PURE__ */ jsx(Fragment, {}));
  const isLegacyDate = type === "DATE" && !relativeDateModes.some((m2) => m2.value === filter.value.operator);
  react.exports.useEffect(() => {
    var _a, _b;
    let operatorElement = /* @__PURE__ */ jsx(Fragment, {});
    if (type === "DATE" && !isLegacyDate) {
      operatorElement = /* @__PURE__ */ jsx(Selector$1, {
        className: "date-mode-selector",
        dataSource: relativeDateModes,
        value: filter.value.operator,
        handleValueChanged: handleDateModeChange
      });
    } else if (Object.keys(filterConsts).includes(filter.type)) {
      operatorElement = /* @__PURE__ */ jsx(Selector$1, {
        className: "operator-selector",
        dataSource: Object.values(filterConsts[filter.type].operators),
        value: filter.value.operator,
        handleValueChanged: handleOperatorChange
      });
    }
    let valueElement = /* @__PURE__ */ jsx(Fragment, {});
    switch (type) {
      case "TYPE": {
        valueElement = /* @__PURE__ */ jsx(Selector$1, {
          className: "value-selector",
          dataSource: filterConsts["TYPE"].values,
          value: filter.value.value,
          handleValueChanged: handleValueChange
        });
        break;
      }
      case "TAG": {
        valueElement = /* @__PURE__ */ jsx(Selector$1, {
          className: "value-selector",
          dataSource: [...memoService.getState().tags].sort().map((tagName) => {
            return {
              text: tagName,
              value: tagName
            };
          }),
          value: filter.value.value,
          handleValueChanged: handleValueChange
        });
        break;
      }
      case "TEXT": {
        valueElement = /* @__PURE__ */ jsx("input", {
          type: "text",
          className: "value-inputer",
          value: filter.value.value,
          onChange: (event) => {
            handleValueChange(event.target.value);
            event.target.focus();
          }
        });
        break;
      }
      case "DATE": {
        if (filter.value.operator === "RANGE") {
          valueElement = /* @__PURE__ */ jsxs("div", {
            className: "date-range-container",
            children: [/* @__PURE__ */ jsxs("span", {
              className: "date-input-wrapper",
              children: [/* @__PURE__ */ jsx("input", {
                type: "date",
                className: "date-input",
                value: (_a = filter.value.from) != null ? _a : "",
                onChange: (event) => handleDateRangeChange("from", event.target.value)
              }), /* @__PURE__ */ jsx("span", {
                className: "date-pick-btn",
                role: "button",
                onClick: (event) => {
                  var _a2, _b2;
                  const input = (_a2 = event.currentTarget.parentElement) == null ? void 0 : _a2.querySelector('input[type="date"]');
                  (_b2 = input == null ? void 0 : input.showPicker) == null ? void 0 : _b2.call(input);
                },
                children: /* @__PURE__ */ jsx(SvgCalendar, {
                  className: "icon-img"
                })
              })]
            }), /* @__PURE__ */ jsx("span", {
              className: "date-range-sep",
              children: t$1("to")
            }), /* @__PURE__ */ jsxs("span", {
              className: "date-input-wrapper",
              children: [/* @__PURE__ */ jsx("input", {
                type: "date",
                className: "date-input",
                value: (_b = filter.value.to) != null ? _b : "",
                onChange: (event) => handleDateRangeChange("to", event.target.value)
              }), /* @__PURE__ */ jsx("span", {
                className: "date-pick-btn",
                role: "button",
                onClick: (event) => {
                  var _a2, _b2;
                  const input = (_a2 = event.currentTarget.parentElement) == null ? void 0 : _a2.querySelector('input[type="date"]');
                  (_b2 = input == null ? void 0 : input.showPicker) == null ? void 0 : _b2.call(input);
                },
                children: /* @__PURE__ */ jsx(SvgCalendar, {
                  className: "icon-img"
                })
              })]
            })]
          });
        } else if (isLegacyDate) {
          valueElement = /* @__PURE__ */ jsx("input", {
            type: "text",
            className: "value-inputer",
            value: filter.value.value,
            onChange: (event) => {
              handleValueChange(event.target.value);
              event.target.focus();
            }
          });
        }
        break;
      }
    }
    setInputElements(/* @__PURE__ */ jsxs(Fragment, {
      children: [operatorElement, valueElement]
    }));
  }, [type, filter]);
  const handleRelationChange = react.exports.useCallback((value) => {
    if (["AND", "OR"].includes(value)) {
      handleFilterChange(index, {
        ...filter,
        relation: value
      });
    }
  }, [filter]);
  const handleTypeChange = react.exports.useCallback((value) => {
    if (filter.type !== value) {
      if (value === "DATE") {
        handleFilterChange(index, {
          ...filter,
          type: "DATE",
          value: {
            operator: "RANGE",
            value: "",
            from: "",
            to: ""
          }
        });
        return;
      }
      const ops = Object.values(filterConsts[value].operators);
      handleFilterChange(index, {
        ...filter,
        type: value,
        value: {
          operator: ops[0].value,
          value: ""
        }
      });
    }
  }, [filter]);
  const handleDateRangeChange = react.exports.useCallback((key, value) => {
    handleFilterChange(index, {
      ...filter,
      value: {
        ...filter.value,
        operator: "RANGE",
        [key]: value
      }
    });
  }, [filter]);
  const handleDateModeChange = react.exports.useCallback((value) => {
    handleFilterChange(index, {
      ...filter,
      value: {
        operator: value,
        value: "",
        from: "",
        to: ""
      }
    });
  }, [filter]);
  const handleOperatorChange = react.exports.useCallback((value) => {
    handleFilterChange(index, {
      ...filter,
      value: {
        ...filter.value,
        operator: value
      }
    });
  }, [filter]);
  const handleValueChange = react.exports.useCallback((value) => {
    handleFilterChange(index, {
      ...filter,
      value: {
        ...filter.value,
        value
      }
    });
  }, [filter]);
  const handleRemoveBtnClick = () => {
    handleFilterRemove(index);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "memo-filter-input-wrapper",
    children: [index > 0 ? /* @__PURE__ */ jsx(Selector$1, {
      className: "relation-selector",
      dataSource: relationConsts,
      value: filter.relation,
      handleValueChanged: handleRelationChange
    }) : null, /* @__PURE__ */ jsx(Selector$1, {
      className: "type-selector",
      dataSource: Object.values(filterConsts),
      value: filter.type,
      handleValueChanged: handleTypeChange
    }), inputElements, /* @__PURE__ */ jsx(SvgClose, {
      className: "remove-btn",
      onClick: handleRemoveBtnClick
    })]
  });
};
const MemoFilterInputer = react.exports.memo(FilterInputer);
function showCreateQueryDialog(queryId, defaultShowIn) {
  showDialog({
    className: "create-query-dialog"
  }, CreateQueryDialog, {
    queryId,
    defaultShowIn
  });
}
var queryList = "";
function SvgMoreWhite(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    fill: "#FFF",
    viewBox: "0 0 24 24",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    fill: "none",
    d: "M0 0h24v24H0V0z"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
  }));
}
function SvgFilter(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "#000000",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M3 6h18v2H3V6zm3 5h12v2H6v-2zm3 5h6v2H9v-2z"
  }));
}
const QueryList = () => {
  const {
    queryState: {
      queries
    },
    locationState: {
      query: {
        filter
      }
    }
  } = react.exports.useContext(appContext);
  const loadingState = useLoading();
  const sortedQueries = queries.filter((q2) => {
    var _a;
    return ((_a = q2.showIn) != null ? _a : "sidebar") === "sidebar";
  }).sort((a, b) => utils$1.getTimeStampByDate(b.createdAt) - utils$1.getTimeStampByDate(a.createdAt)).sort((a, b) => {
    var _a, _b;
    return utils$1.getTimeStampByDate((_a = b.pinnedAt) != null ? _a : 0) - utils$1.getTimeStampByDate((_b = a.pinnedAt) != null ? _b : 0);
  });
  react.exports.useEffect(() => {
    queryService.getMyAllQueries().catch(() => {
    }).finally(() => {
      loadingState.setFinish();
    });
  }, []);
  return /* @__PURE__ */ jsxs("div", {
    className: "queries-wrapper",
    children: [/* @__PURE__ */ jsxs("p", {
      className: "title-text",
      children: [/* @__PURE__ */ jsx("span", {
        className: "normal-text",
        children: t$1("QUERY")
      }), /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "btn",
        onClick: () => showCreateQueryDialog(),
        children: "+"
      })]
    }), /* @__PURE__ */ jsx(Only, {
      when: loadingState.isSucceed && sortedQueries.length === 0,
      children: /* @__PURE__ */ jsx("div", {
        className: "create-query-btn-container",
        children: /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn",
          onClick: () => showCreateQueryDialog(),
          children: t$1("CREATE FILTER")
        })
      })
    }), /* @__PURE__ */ jsx("div", {
      className: "queries-container",
      children: sortedQueries.map((q2) => {
        return /* @__PURE__ */ jsx(QueryItemContainer, {
          query: q2,
          isActive: q2.id === filter
        }, q2.id);
      })
    })]
  });
};
const QueryItemContainer = (props) => {
  const {
    query,
    isActive
  } = props;
  const [showActionBtns, toggleShowActionBtns] = useToggle(false);
  const [showConfirmDeleteBtn, toggleConfirmDeleteBtn] = useToggle(false);
  const handleQueryClick = () => {
    if (query.random) {
      let filters;
      try {
        const parsed = JSON.parse(query.querystring);
        if (Array.isArray(parsed))
          filters = parsed;
      } catch {
      }
      showRandomMemoDialog({
        title: query.title,
        filters
      });
      return;
    }
    if (isActive) {
      locationService.setMemoFilter("");
    } else {
      locationService.setMemoFilter(query.id);
    }
  };
  const handleShowActionBtnClick = (event) => {
    event.stopPropagation();
    toggleShowActionBtns();
  };
  const handleActionBtnContainerMouseLeave = () => {
    toggleShowActionBtns(false);
  };
  const handleDeleteMemoClick = async (event) => {
    event.stopPropagation();
    if (showConfirmDeleteBtn) {
      try {
        await queryService.deleteQuery(query.id);
      } catch (error) {
        new require$$0.Notice(error.message);
      }
    } else {
      toggleConfirmDeleteBtn();
    }
  };
  const handleEditQueryBtnClick = (event) => {
    event.stopPropagation();
    showCreateQueryDialog(query.id);
  };
  const handlePinQueryBtnClick = async (event) => {
    event.stopPropagation();
    try {
      const pinnedAt = query.pinnedAt ? await queryService.unpinQuery(query.id) : await queryService.pinQuery(query.id);
      queryService.editQuery({
        ...query,
        pinnedAt
      });
    } catch {
    }
  };
  const handleDeleteBtnMouseLeave = () => {
    toggleConfirmDeleteBtn(false);
  };
  return /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsxs("div", {
      className: `query-item-container ${isActive ? "active" : ""}`,
      onClick: handleQueryClick,
      title: query.random ? t$1("Random memo") : void 0,
      children: [/* @__PURE__ */ jsxs("div", {
        className: "query-text-container",
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: query.random ? /* @__PURE__ */ jsx(SvgCasino, {
            className: "icon-img"
          }) : /* @__PURE__ */ jsx(SvgFilter, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("span", {
          className: "query-text",
          children: query.title
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [/* @__PURE__ */ jsx("button", {
          type: "button",
          className: "action-btn toggle-btn",
          onClick: handleShowActionBtnClick,
          children: isActive ? /* @__PURE__ */ jsx(SvgMoreWhite, {}) : /* @__PURE__ */ jsx(SvgMore, {})
        }), /* @__PURE__ */ jsx("div", {
          className: `action-btns-wrapper ${showActionBtns ? "" : "hidden"}`,
          onMouseLeave: handleActionBtnContainerMouseLeave,
          children: /* @__PURE__ */ jsxs("div", {
            className: "action-btns-container",
            children: [/* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn",
              onClick: handlePinQueryBtnClick,
              children: query.pinnedAt ? t$1("UNPIN") : t$1("PIN")
            }), /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn",
              onClick: handleEditQueryBtnClick,
              children: t$1("EDIT")
            }), /* @__PURE__ */ jsx("button", {
              type: "button",
              className: `btn delete-btn ${showConfirmDeleteBtn ? "final-confirm" : ""}`,
              onClick: handleDeleteMemoClick,
              onMouseLeave: handleDeleteBtnMouseLeave,
              children: showConfirmDeleteBtn ? t$1("CONFIRM\uFF01") : t$1("DELETE")
            })]
          })
        })]
      })]
    })
  });
};
var tagList = "";
function SvgViewList(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M3 5h2v2H3V5zm4 0h14v2H7V5zM3 11h2v2H3v-2zm4 0h14v2H7v-2zM3 17h2v2H3v-2zm4 0h14v2H7v-2z"
  }));
}
function SvgTree(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M8 4h8v2H8V4zM11 6h2v6h-2V6zM5 12h6v2H5v-2zM7 14h2v5H7v-5zM13 12h6v2h-6v-2zM15 14h2v5h-2v-5z"
  }));
}
const TagList = () => {
  const {
    locationState: {
      query: {
        tag: tagQuery
      }
    },
    memoState: {
      tags: tagsText,
      tagsNum: tagsCount,
      memos
    },
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const [tags, setTags] = react.exports.useState([]);
  const isFlat = settings.TagListView !== "tree";
  react.exports.useEffect(() => {
    memoService.updateTagsState();
  }, [memos]);
  react.exports.useEffect(() => {
    const sortedTags = Array.from(tagsText).sort();
    const root = {
      subTags: []
    };
    for (const tag of sortedTags) {
      const subtags = tag.split("/");
      let tempObj = root;
      let tagText = "";
      for (let i = 0; i < subtags.length; i++) {
        const key = subtags[i];
        if (i === 0) {
          tagText += key;
        } else {
          tagText += "/" + key;
        }
        let obj = null;
        for (const t2 of tempObj.subTags) {
          if (t2.text === tagText) {
            obj = t2;
            break;
          }
        }
        if (!obj) {
          obj = {
            key,
            text: tagText,
            count: tagsCount[tagText],
            subTags: []
          };
          tempObj.subTags.push(obj);
        }
        tempObj = obj;
      }
    }
    const fillAggregateCount = (nodes) => {
      for (const node of nodes) {
        fillAggregateCount(node.subTags);
        if (node.subTags.length > 0) {
          const selfCount = typeof node.count === "number" ? node.count : 0;
          const subTotal = node.subTags.reduce((sum, sub) => sum + (typeof sub.count === "number" ? sub.count : 0), 0);
          node.count = selfCount + subTotal;
        }
      }
    };
    fillAggregateCount(root.subTags);
    setTags(root.subTags);
  }, [tagsText]);
  const flatTags = Array.from(tagsText).sort().map((text) => ({
    key: text,
    text,
    count: tagsCount[text],
    subTags: []
  }));
  const handleViewSwitch = (view) => {
    if (settings.TagListView === view) {
      return;
    }
    const {
      app: app2
    } = dailyNotesService.getState();
    const plugin = app2.plugins.plugins["rememo"];
    if (plugin) {
      plugin.settings.TagListView = view;
      plugin.saveSettings();
    }
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "tags-wrapper",
    children: [/* @__PURE__ */ jsxs("p", {
      className: "title-text",
      children: [/* @__PURE__ */ jsx("span", {
        children: t$1("Frequently Used Tags")
      }), /* @__PURE__ */ jsxs("span", {
        className: "view-switch",
        children: [/* @__PURE__ */ jsx("button", {
          type: "button",
          className: `view-btn ${isFlat ? "active" : ""}`,
          onClick: () => handleViewSwitch("flat"),
          title: t$1("Flat view"),
          "aria-pressed": isFlat,
          children: /* @__PURE__ */ jsx(SvgViewList, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("button", {
          type: "button",
          className: `view-btn ${!isFlat ? "active" : ""}`,
          onClick: () => handleViewSwitch("tree"),
          title: t$1("Tree view"),
          "aria-pressed": !isFlat,
          children: /* @__PURE__ */ jsx(SvgTree, {
            className: "icon-img"
          })
        })]
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "tags-container",
      children: [isFlat ? flatTags.map((t2, idx) => /* @__PURE__ */ jsx(TagItemContainer, {
        tag: t2,
        tagQuery,
        flat: true
      }, t2.text + "-" + idx)) : tags.map((t2, idx) => /* @__PURE__ */ jsx(TagItemContainer, {
        tag: t2,
        tagQuery
      }, t2.text + "-" + idx)), /* @__PURE__ */ jsx(Only, {
        when: tags.length < 5 && memoService.initialized,
        children: /* @__PURE__ */ jsxs("p", {
          className: "tag-tip-container",
          children: [t$1("TagTipFirst"), /* @__PURE__ */ jsx("span", {
            className: "code-text",
            children: "#Tag "
          }), t$1("TagTipSecond")]
        })
      })]
    })]
  });
};
const TagItemContainer = (props) => {
  const {
    tag,
    tagQuery,
    flat
  } = props;
  const isActive = tagQuery === tag.text;
  const hasSubTags = !flat && tag.subTags.length > 0;
  const [showSubTags, toggleSubTags] = useToggle(false);
  const handleTagClick = () => {
    if (isActive) {
      locationService.setTagQuery("");
    } else {
      void utils$1.copyTextToClipboard(`#${tag.text} `);
      if (!["/", "/recycle"].includes(locationService.getState().pathname)) {
        locationService.setPathname("/");
      }
      locationService.setTagQuery(tag.text);
    }
  };
  const handleToggleBtnClick = (event) => {
    event.stopPropagation();
    toggleSubTags();
  };
  return /* @__PURE__ */ jsxs(Fragment, {
    children: [/* @__PURE__ */ jsxs("div", {
      className: `tag-item-container ${isActive ? "active" : ""}`,
      onClick: handleTagClick,
      children: [/* @__PURE__ */ jsxs("div", {
        className: "tag-text-container",
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "#"
        }), /* @__PURE__ */ jsx("span", {
          className: "tag-text",
          children: flat ? tag.text : tag.key
        })]
      }), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [hasSubTags ? /* @__PURE__ */ jsx("button", {
          type: "button",
          className: `action-btn toggle-btn ${showSubTags ? "shown" : ""}`,
          onClick: handleToggleBtnClick,
          "aria-expanded": showSubTags,
          children: /* @__PURE__ */ jsx(SvgArrowRight, {
            className: "icon-img"
          })
        }) : !flat ? /* @__PURE__ */ jsx("span", {
          className: "action-btn toggle-btn placeholder",
          "aria-hidden": "true"
        }) : null, /* @__PURE__ */ jsx("span", {
          className: "tag-count",
          children: tag.count
        })]
      })]
    }), hasSubTags ? /* @__PURE__ */ jsx("div", {
      className: `subtags-container ${showSubTags ? "" : "hidden"}`,
      children: tag.subTags.map((st, idx) => /* @__PURE__ */ jsx(TagItemContainer, {
        tag: st,
        tagQuery
      }, st.text + "-" + idx))
    }) : null]
  });
};
var usageHeatMap = "";
const tableConfig = {
  width: 12,
  height: 7
};
const getInitialUsageStat = (usedDaysAmount, beginDayTimestamp) => {
  const initialUsageStat = [];
  for (let i = 0; i <= usedDaysAmount; i++) {
    initialUsageStat.push({
      timestamp: parseInt(require$$0.moment(beginDayTimestamp).add(i, "days").format("x")),
      count: 0
    });
  }
  return initialUsageStat;
};
const UsageHeatMap = () => {
  const {
    memoState: {
      memos
    },
    settingsState: {
      settings
    },
    locationState: {
      query
    }
  } = react.exports.useContext(appContext);
  const weekStartDay = settings.HeatMapStartDay === "monday" ? 1 : 0;
  const todayStart = require$$0.moment().startOf("day");
  const daysSinceWeekStart = (todayStart.day() - weekStartDay + 7) % 7;
  const startDate = todayStart.clone().subtract(daysSinceWeekStart, "days").subtract((tableConfig.width - 1) * tableConfig.height, "days");
  const beginDayTimestamp = parseInt(startDate.format("x"));
  const todayTimeStamp = parseInt(todayStart.format("x"));
  const usedDaysAmount = (tableConfig.width - 1) * tableConfig.height + daysSinceWeekStart;
  const nullCell = new Array(6 - daysSinceWeekStart).fill(0);
  const newMemos = memos.filter((memo2) => memo2.linkId === "" && !memo2.isDeleted);
  const [allStat, setAllStat] = dist(getInitialUsageStat(usedDaysAmount, beginDayTimestamp));
  const [popupStat, setPopupStat] = dist(null);
  const [, setFromTo, fromToRef] = dist("");
  const duration = query.duration && query.duration.from < query.duration.to ? query.duration : null;
  const isInDuration = (timestamp) => !!duration && timestamp <= duration.to && timestamp + DAILY_TIMESTAMP - 1 >= duration.from;
  const containerElRef = react.exports.useRef(null);
  const popupRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    const newStat = getInitialUsageStat(usedDaysAmount, beginDayTimestamp);
    for (const m2 of newMemos) {
      const creationDate = require$$0.moment(m2.createdAt.replaceAll("/", "-")).startOf("day");
      const index = creationDate.diff(startDate, "days");
      if (index >= 0 && index < newStat.length) {
        newStat[index].count += 1;
      }
    }
    setAllStat([...newStat]);
  }, [memos, daysSinceWeekStart]);
  const handleUsageStatItemMouseEnter = react.exports.useCallback((event, item) => {
    var _a, _b;
    setPopupStat(item);
    if (!popupRef.current) {
      return;
    }
    const {
      isMobileView
    } = globalStateService.getState();
    const targetEl = event.target;
    const sidebarEl = document.querySelector(".memos-sidebar-wrapper");
    popupRef.current.style.left = targetEl.offsetLeft - ((_b = (_a = containerElRef.current) == null ? void 0 : _a.offsetLeft) != null ? _b : 0) + "px";
    let topValue = targetEl.offsetTop;
    if (!isMobileView) {
      topValue -= sidebarEl.scrollTop;
    }
    popupRef.current.style.top = topValue + "px";
  }, []);
  const handleUsageStatItemMouseLeave = react.exports.useCallback(() => {
    setPopupStat(null);
  }, []);
  const handleUsageStatItemClick = react.exports.useCallback((event, item) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r;
    if (((_a = locationService.getState().query.duration) == null ? void 0 : _a.from) === item.timestamp && require$$0.moment((_b = locationService.getState().query.duration) == null ? void 0 : _b.from).diff((_c = locationService.getState().query.duration) == null ? void 0 : _c.to, "day") == 0) {
      locationService.setFromAndToQuery(0, 0);
      setFromTo(null);
    } else if (((_d = locationService.getState().query.duration) == null ? void 0 : _d.from) !== item.timestamp && ((_e = locationService.getState().query.duration) == null ? void 0 : _e.from) > 0 && event.shiftKey) {
      const timeStampDays = require$$0.moment(item.timestamp).endOf("day").diff((_f = locationService.getState().query.duration) == null ? void 0 : _f.to, "day");
      if (timeStampDays > 0 && require$$0.moment((_g = locationService.getState().query.duration) == null ? void 0 : _g.from).diff((_h = locationService.getState().query.duration) == null ? void 0 : _h.to, "day") == 0) {
        setFromTo("from");
      } else if (timeStampDays < 0 && require$$0.moment((_i = locationService.getState().query.duration) == null ? void 0 : _i.from).diff((_j = locationService.getState().query.duration) == null ? void 0 : _j.to, "day") == 0) {
        setFromTo("to");
      }
      if (require$$0.moment((_k = locationService.getState().query.duration) == null ? void 0 : _k.from).isBefore(item.timestamp)) {
        if (fromToRef.current === "to") {
          if (timeStampDays < 0) {
            locationService.setFromAndToQuery(item.timestamp, (_l = locationService.getState().query.duration) == null ? void 0 : _l.to);
          } else {
            locationService.setFromAndToQuery(parseInt(require$$0.moment((_m = locationService.getState().query.duration) == null ? void 0 : _m.to).startOf("day").format("x")), parseInt(require$$0.moment(item.timestamp).endOf("day").format("x")));
            setFromTo("from");
          }
        } else if (fromToRef.current === "from") {
          if (timeStampDays < 0) {
            locationService.setFromAndToQuery((_n = locationService.getState().query.duration) == null ? void 0 : _n.from, parseInt(require$$0.moment(item.timestamp).endOf("day").format("x")));
          } else {
            locationService.setFromAndToQuery((_o = locationService.getState().query.duration) == null ? void 0 : _o.from, parseInt(require$$0.moment(item.timestamp).endOf("day").format("x")));
          }
        }
      } else {
        if (fromToRef.current === "to") {
          locationService.setFromAndToQuery(item.timestamp, (_p = locationService.getState().query.duration) == null ? void 0 : _p.to);
        } else if (fromToRef.current === "from") {
          locationService.setFromAndToQuery(item.timestamp, parseInt(require$$0.moment((_q = locationService.getState().query.duration) == null ? void 0 : _q.from).endOf("day").format("x")));
          setFromTo("to");
        }
      }
    } else if (((_r = locationService.getState().query.duration) == null ? void 0 : _r.from) === 0 && event.shiftKey) {
      locationService.setFromAndToQuery(item.timestamp, parseInt(require$$0.moment().endOf("day").format("x")));
    } else if (item.count > 0 && (event.ctrlKey || event.metaKey)) {
      const {
        app: app2,
        dailyNotes
      } = dailyNotesService.getState();
      const file = getDailyNote_1(require$$0.moment(item.timestamp), dailyNotes);
      if (!require$$0.Platform.isMobile) {
        const leaf = app2.workspace.getLeaf(true);
        void leaf.openFile(file);
      } else {
        let leaf = app2.workspace.getMostRecentLeaf();
        if (leaf === null) {
          leaf = app2.workspace.getLeaf(true);
        }
        void leaf.openFile(file);
      }
    } else if (item.count > 0 && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      if (!["/", "/recycle"].includes(locationService.getState().pathname)) {
        locationService.setPathname("/");
      }
      locationService.setFromAndToQuery(item.timestamp, utils$1.getTimeStampByDate(require$$0.moment(item.timestamp + DAILY_TIMESTAMP).subtract(1, "days").endOf("day").format("YYYY-MM-DD HH:mm:ss")));
    }
  }, []);
  const maxCount = allStat.reduce((max2, s) => s.count > max2 ? s.count : max2, 0);
  return /* @__PURE__ */ jsxs("div", {
    className: "usage-heat-map-wrapper",
    ref: containerElRef,
    children: [/* @__PURE__ */ jsx("div", {
      className: "day-tip-text-container",
      children: [0, 1, 2, 3, 4, 5, 6].map((i) => /* @__PURE__ */ jsx("span", {
        className: "tip-text",
        children: i % 2 === 0 ? t$1("weekDaysShort")[(weekStartDay + i) % 7] : ""
      }, i))
    }), /* @__PURE__ */ jsxs("div", {
      ref: popupRef,
      className: "usage-detail-container pop-up " + (popupStat ? "" : "hidden"),
      children: [popupStat == null ? void 0 : popupStat.count, " memos on", " ", /* @__PURE__ */ jsx("span", {
        className: "date-text",
        children: new Date(popupStat == null ? void 0 : popupStat.timestamp).toDateString()
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "usage-heat-map",
      children: [allStat.map((v2, i) => {
        const count = v2.count;
        const colorLevel = count <= 0 || maxCount <= 0 ? "" : `stat-day-L${Math.min(4, Math.ceil(count / maxCount * 4))}-bg`;
        return /* @__PURE__ */ jsx("span", {
          className: `stat-container ${colorLevel} ${count > 0 ? "has-memos" : ""} ${isInDuration(v2.timestamp) ? "current" : ""} ${todayTimeStamp === v2.timestamp ? "today" : ""}`,
          onMouseEnter: (e) => handleUsageStatItemMouseEnter(e, v2),
          onMouseLeave: handleUsageStatItemMouseLeave,
          onClick: (e) => handleUsageStatItemClick(e, v2)
        }, i);
      }), nullCell.map((v2, i) => /* @__PURE__ */ jsx("span", {
        className: "stat-container null"
      }, i))]
    })]
  });
};
var siderbar = "";
const Sidebar = () => {
  const {
    locationState,
    globalState: {
      isMobileView,
      showSiderbarInMobileView
    },
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const wrapperElRef = react.exports.useRef(null);
  react.exports.useEffect(() => {
    globalStateService.setShowSiderbarInMobileView(false);
  }, [locationState]);
  react.exports.useEffect(() => {
    document.body.classList.toggle(SHOW_SIDERBAR_MOBILE_CLASSNAME, showSiderbarInMobileView);
    return () => document.body.classList.remove(SHOW_SIDERBAR_MOBILE_CLASSNAME);
  }, [showSiderbarInMobileView]);
  react.exports.useEffect(() => {
    if (!isMobileView || !showSiderbarInMobileView) {
      return;
    }
    const handleClickOutside = (event) => {
      var _a;
      if (!((_a = wrapperElRef.current) == null ? void 0 : _a.contains(event.target))) {
        globalStateService.setShowSiderbarInMobileView(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        globalStateService.setShowSiderbarInMobileView(false);
      }
    };
    window.addEventListener("click", handleClickOutside, {
      capture: true
    });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleClickOutside, {
        capture: true
      });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileView, showSiderbarInMobileView]);
  return /* @__PURE__ */ jsxs("aside", {
    className: "memos-sidebar-wrapper",
    ref: wrapperElRef,
    children: [/* @__PURE__ */ jsx(UserBanner, {}), settings.ShowHeatMap ? /* @__PURE__ */ jsx(UsageHeatMap, {}) : null, /* @__PURE__ */ jsx(SidebarNav, {}), /* @__PURE__ */ jsx(QueryList, {}), /* @__PURE__ */ jsx(TagList, {})]
  });
};
class ErrorBoundary extends React.Component {
  constructor() {
    super(...arguments);
    this.state = {
      error: null
    };
  }
  static getDerivedStateFromError(error) {
    return {
      error
    };
  }
  render() {
    const {
      error
    } = this.state;
    if (error) {
      return /* @__PURE__ */ jsxs("div", {
        className: "rememo-error-boundary",
        children: [/* @__PURE__ */ jsx("p", {
          className: "rememo-error-boundary-title",
          children: "Something went wrong while rendering this page."
        }), /* @__PURE__ */ jsx("pre", {
          className: "rememo-error-boundary-msg",
          children: (error == null ? void 0 : error.message) || String(error)
        }), /* @__PURE__ */ jsx("button", {
          className: "rememo-error-boundary-btn",
          onClick: () => this.setState({
            error: null
          }),
          children: "Try again"
        })]
      });
    }
    return this.props.children;
  }
}
var home = "";
function Home() {
  const {
    locationState: {
      pathname
    },
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const loadingState = useLoading();
  react.exports.useEffect(() => {
    loadingState.setFinish();
  }, []);
  return /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsxs("section", {
      id: "page-wrapper",
      children: [/* @__PURE__ */ jsx(Sidebar, {}), /* @__PURE__ */ jsx("main", {
        className: "content-wrapper",
        children: /* @__PURE__ */ jsx(ErrorBoundary, {
          children: homeRouterSwitch(settings.EnableRecycleBin)(pathname)
        }, pathname)
      })]
    })
  });
}
const appRouter = {
  "*": /* @__PURE__ */ jsx(Home, {})
};
let cachedClass = null;
function getNativeMarkdownEditorClass(app2) {
  if (cachedClass)
    return cachedClass;
  try {
    const md2 = app2.embedRegistry.embedByExtension.md(
      { app: app2, containerEl: createDiv(), state: {} },
      null,
      ""
    );
    md2.load();
    md2.editable = true;
    md2.showEditor();
    const editorInstance = md2.editMode;
    if (!editorInstance)
      throw new Error("embed.editMode \u4E3A\u7A7A");
    cachedClass = Object.getPrototypeOf(Object.getPrototypeOf(editorInstance)).constructor;
    md2.unload();
    if (typeof cachedClass !== "function") {
      cachedClass = null;
      throw new Error("editMode \u539F\u578B\u94FE\u6784\u9020\u5668\u975E\u51FD\u6570");
    }
    return cachedClass;
  } catch (err) {
    console.error("[rememo] \u53D6\u5185\u6838 MarkdownEditor \u6784\u9020\u5668\u5931\u8D25\uFF08\u5185\u6838 API \u53D8\u52A8\uFF1F\uFF09", err);
    return null;
  }
}
const holders = /* @__PURE__ */ new Set();
let installed = false;
function onWindowKeydown(e) {
  if (e.isComposing)
    return;
  const target = e.target instanceof Node ? e.target : null;
  if (!target)
    return;
  let holder;
  for (const h2 of holders) {
    if (h2.view.dom.contains(target)) {
      holder = h2;
      break;
    }
  }
  if (!holder)
    return;
  for (const b of holder.binds) {
    if (b.match(e)) {
      b.run(holder.view);
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }
  }
}
function attachKeyCapture(view, binds) {
  holders.add({ view, binds });
  if (!installed) {
    window.addEventListener("keydown", onWindowKeydown, true);
    installed = true;
  }
  return () => {
    for (const h2 of holders) {
      if (h2.view === view) {
        holders.delete(h2);
        break;
      }
    }
    if (!holders.size && installed) {
      window.removeEventListener("keydown", onWindowKeydown, true);
      installed = false;
    }
  };
}
var editor = "";
function SvgSend(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "currentColor",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"
  }));
}
const Editor = react.exports.forwardRef((props, ref) => {
  const {
    className,
    initialContent,
    placeholder: placeholderText,
    showConfirmBtn,
    showCancelBtn,
    onConfirmBtnClick: handleConfirmBtnClickCallback,
    onCancelBtnClick: handleCancelBtnClickCallback,
    onContentChange: handleContentChangeCallback,
    enterToSend
  } = props;
  const mountRef = react.exports.useRef(null);
  const viewRef = react.exports.useRef(null);
  const nativeRef = react.exports.useRef(null);
  const syncStateRef = react.exports.useRef(null);
  const cbRef = react.exports.useRef({
    confirm: handleConfirmBtnClickCallback,
    change: handleContentChangeCallback,
    enterToSend: enterToSend === true
  });
  cbRef.current.confirm = handleConfirmBtnClickCallback;
  cbRef.current.change = handleContentChangeCallback;
  cbRef.current.enterToSend = enterToSend === true;
  const [hasContent, setHasContent] = react.exports.useState(() => initialContent.length > 0);
  const confirmBtnRef = react.exports.useRef(null);
  const prevHasContentRef = react.exports.useRef(hasContent);
  react.exports.useEffect(() => {
    var _a, _b, _c;
    if (!prevHasContentRef.current && hasContent) {
      const btn = confirmBtnRef.current;
      const reduceMotion = (_c = (_b = (_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : _b.matches) != null ? _c : false;
      if (btn && !reduceMotion) {
        const anim = btn.animate([{
          transform: "scale(0.85)",
          opacity: 0.6,
          offset: 0
        }, {
          transform: "scale(1.05)",
          opacity: 1,
          offset: 0.62
        }, {
          transform: "scale(1)",
          opacity: 1,
          offset: 1
        }], {
          duration: 160,
          easing: "cubic-bezier(0.34, 1.56, 0.64, 1)"
        });
        anim.onfinish = () => anim.cancel();
      }
    }
    prevHasContentRef.current = hasContent;
  }, [hasContent]);
  react.exports.useEffect(() => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
    const parent = mountRef.current;
    if (!parent || parent.querySelector(".cm-editor")) {
      return;
    }
    const app2 = appStore.getState().dailyNotesState.app;
    const NativeEditor = getNativeMarkdownEditorClass(app2);
    if (!NativeEditor) {
      console.error("[rememo] \u539F\u751F MarkdownEditor \u521D\u59CB\u5316\u5931\u8D25\uFF08\u5185\u6838 API \u53D8\u52A8\uFF0C\u89C1 native.ts\uFF09");
      parent.textContent = "[rememo] editor init failed (see console)";
      return;
    }
    const contextFile = (_d = (_c = (_b = (_a = app2 == null ? void 0 : app2.vault) == null ? void 0 : _a.getMarkdownFiles) == null ? void 0 : _b.call(_a)) == null ? void 0 : _c[0]) != null ? _d : null;
    const controller = {
      app: app2,
      syncScroll: () => void 0,
      getMode: () => "source",
      showSearch: () => void 0,
      toggleMode: () => void 0,
      onMarkdownScroll: () => void 0,
      scroll: 0,
      editMode: null,
      get file() {
        return contextFile;
      },
      get path() {
        var _a2;
        return (_a2 = contextFile == null ? void 0 : contextFile.path) != null ? _a2 : "";
      },
      get editor() {
        var _a2;
        return (_a2 = nativeRef.current) == null ? void 0 : _a2.editor;
      }
    };
    const bridgeActiveEditor = (on) => {
      const ws = app2 == null ? void 0 : app2.workspace;
      if (!ws)
        return;
      if (on) {
        ws.activeEditor = controller;
      } else if (ws.activeEditor === controller) {
        ws.activeEditor = null;
      }
    };
    const sendFrom = (view) => {
      cbRef.current.confirm(view.state.doc.toString());
    };
    class MemoNativeEditor extends NativeEditor {
      constructor(...args) {
        super(...args);
      }
      buildLocalExtensions() {
        var _a2, _b2;
        return (_b2 = (_a2 = super.buildLocalExtensions) == null ? void 0 : _a2.call(this)) != null ? _b2 : [];
      }
      onUpdate(update, changed) {
        var _a2;
        (_a2 = super.onUpdate) == null ? void 0 : _a2.call(this, update, changed);
        if (update == null ? void 0 : update.docChanged) {
          const text = update.state.doc.toString();
          setHasContent(text.length > 0);
          cbRef.current.change(text);
        }
      }
    }
    let native;
    try {
      native = new MemoNativeEditor(app2, parent, controller);
    } catch (err) {
      console.error("[rememo] \u539F\u751F MarkdownEditor \u6784\u9020\u5931\u8D25", err);
      parent.textContent = "[rememo] editor init failed (see console)";
      return;
    }
    nativeRef.current = native;
    controller.editMode = native;
    const plugin = (_f = (_e = app2 == null ? void 0 : app2.plugins) == null ? void 0 : _e.plugins) == null ? void 0 : _f["rememo"];
    let addedToPlugin = false;
    if (plugin && typeof plugin.addChild === "function") {
      try {
        plugin.addChild(native);
        addedToPlugin = true;
      } catch (err) {
        console.error("[rememo] addChild \u5931\u8D25", err);
      }
    }
    const cm = native.cm;
    if (!cm) {
      console.error("[rememo] \u539F\u751F\u5B9E\u4F8B\u65E0 .cm\uFF08\u5185\u6838\u7ED3\u6784\u53D8\u52A8\uFF1F\uFF09");
      parent.textContent = "[rememo] editor init failed (see console)";
      return;
    }
    const editorWrapper = native.editor;
    if (editorWrapper && typeof editorWrapper.removeHighlights === "function") {
      editorWrapper.removeHighlights = () => void 0;
      editorWrapper.hasHighlight = () => false;
    }
    viewRef.current = cm;
    cbRef.current.get = () => cm.state.doc.toString();
    const initial = initialContent != null ? initialContent : "";
    try {
      if (typeof native.set === "function") {
        native.set(initial);
      } else if (initial) {
        (_h = (_g = native.editor) == null ? void 0 : _g.setValue) == null ? void 0 : _h.call(_g, initial);
      }
    } catch (err) {
      console.error("[rememo] \u8BBE\u7F6E\u521D\u59CB\u5185\u5BB9\u5931\u8D25", err);
    }
    const syncFromDoc = () => {
      const text = cm.state.doc.toString();
      setHasContent(text.length > 0);
      cbRef.current.change(text);
    };
    const onDomInput = () => syncFromDoc();
    const onClipboardMutation = () => {
      window.setTimeout(() => syncFromDoc(), 0);
    };
    const onPasteCapture = (event) => {
      var _a2;
      const dt = event.clipboardData;
      if (!dt || dt.files && dt.files.length > 0)
        return;
      const text = dt.getData("text/plain");
      if (!text)
        return;
      const wrapper = (_a2 = nativeRef.current) == null ? void 0 : _a2.editor;
      const replace = wrapper == null ? void 0 : wrapper.replaceSelection;
      if (typeof replace !== "function")
        return;
      event.preventDefault();
      event.stopPropagation();
      try {
        replace.call(wrapper, text, "paste");
      } catch (err) {
        console.error("[rememo] replaceSelection \u7C98\u8D34\u5931\u8D25\uFF0C\u56DE\u9000 dispatch", err);
        const view = viewRef.current;
        if (view) {
          view.dispatch(view.state.replaceSelection(text));
        }
      }
      syncFromDoc();
    };
    (_i = cm.contentDOM) == null ? void 0 : _i.addEventListener("input", onDomInput);
    (_j = cm.contentDOM) == null ? void 0 : _j.addEventListener("paste", onPasteCapture, true);
    (_k = cm.contentDOM) == null ? void 0 : _k.addEventListener("paste", onClipboardMutation);
    (_l = cm.contentDOM) == null ? void 0 : _l.addEventListener("cut", onClipboardMutation);
    (_m = cm.contentDOM) == null ? void 0 : _m.addEventListener("drop", onClipboardMutation);
    syncStateRef.current = syncFromDoc;
    const onDomFocus = () => {
      bridgeActiveEditor(true);
    };
    const onDomBlur = () => bridgeActiveEditor(false);
    (_n = cm.contentDOM) == null ? void 0 : _n.addEventListener("focus", onDomFocus);
    (_o = cm.contentDOM) == null ? void 0 : _o.addEventListener("blur", onDomBlur);
    const suggestShowing = () => {
      var _a2, _b2;
      const n2 = nativeRef.current;
      return ((_b2 = (_a2 = n2 == null ? void 0 : n2.editorSuggest) == null ? void 0 : _a2.isShowingSuggestion) == null ? void 0 : _b2.call(_a2)) === true;
    };
    const detachCapture = attachKeyCapture(cm, [{
      match: (e) => cbRef.current.enterToSend && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === "Enter" && !suggestShowing(),
      run: (view) => {
        sendFrom(view);
      }
    }, {
      match: (e) => !e.shiftKey && (e.ctrlKey || e.metaKey) && !e.altKey && e.key === "Enter",
      run: (view) => {
        if (cbRef.current.enterToSend) {
          const head = view.state.selection.main.head;
          view.dispatch({
            changes: {
              from: head,
              to: head,
              insert: "\n"
            },
            selection: {
              anchor: head + 1
            }
          });
        } else {
          sendFrom(view);
        }
      }
    }]);
    return () => {
      var _a2, _b2, _c2, _d2, _e2, _f2, _g2, _h2;
      detachCapture();
      (_a2 = cm.contentDOM) == null ? void 0 : _a2.removeEventListener("input", onDomInput);
      (_b2 = cm.contentDOM) == null ? void 0 : _b2.removeEventListener("paste", onPasteCapture, true);
      (_c2 = cm.contentDOM) == null ? void 0 : _c2.removeEventListener("paste", onClipboardMutation);
      (_d2 = cm.contentDOM) == null ? void 0 : _d2.removeEventListener("cut", onClipboardMutation);
      (_e2 = cm.contentDOM) == null ? void 0 : _e2.removeEventListener("drop", onClipboardMutation);
      (_f2 = cm.contentDOM) == null ? void 0 : _f2.removeEventListener("focus", onDomFocus);
      (_g2 = cm.contentDOM) == null ? void 0 : _g2.removeEventListener("blur", onDomBlur);
      syncStateRef.current = null;
      bridgeActiveEditor(false);
      nativeRef.current = null;
      viewRef.current = null;
      cbRef.current.get = void 0;
      if (addedToPlugin && typeof (plugin == null ? void 0 : plugin.removeChild) === "function") {
        try {
          plugin.removeChild(native);
        } catch (err) {
          console.error("[rememo] removeChild \u5378\u8F7D\u5F02\u5E38", err);
        }
      } else {
        try {
          (_h2 = native.unload) == null ? void 0 : _h2.call(native);
        } catch (err) {
          console.error("[rememo] \u539F\u751F\u7F16\u8F91\u5668\u5378\u8F7D\u5F02\u5E38", err);
        }
      }
    };
  }, []);
  react.exports.useImperativeHandle(ref, () => ({
    get element() {
      var _a, _b, _c;
      return (_c = (_b = (_a = viewRef.current) == null ? void 0 : _a.dom) != null ? _b : mountRef.current) != null ? _c : createDiv();
    },
    get contentEl() {
      var _a, _b;
      return (_b = (_a = viewRef.current) == null ? void 0 : _a.contentDOM) != null ? _b : createDiv();
    },
    focus: () => {
      var _a;
      if (FocusOnEditor) {
        (_a = viewRef.current) == null ? void 0 : _a.focus();
      }
    },
    insertText: (rawText) => {
      var _a;
      const view = viewRef.current;
      if (!view)
        return;
      const sel = view.state.selection.main;
      view.dispatch({
        changes: {
          from: sel.from,
          to: sel.from,
          insert: rawText
        },
        selection: {
          anchor: sel.from + rawText.length
        }
      });
      (_a = syncStateRef.current) == null ? void 0 : _a.call(syncStateRef);
      view.focus();
    },
    setContent: (text) => {
      var _a, _b;
      const view = viewRef.current;
      if (!view)
        return;
      if (text === view.state.doc.toString())
        return;
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: text != null ? text : ""
        },
        selection: {
          anchor: (_a = text == null ? void 0 : text.length) != null ? _a : 0
        }
      });
      (_b = syncStateRef.current) == null ? void 0 : _b.call(syncStateRef);
    },
    getContent: () => {
      var _a, _b;
      return (_b = (_a = viewRef.current) == null ? void 0 : _a.state.doc.toString()) != null ? _b : "";
    },
    clear: () => {
      var _a;
      const view = viewRef.current;
      if (!view)
        return;
      const native = nativeRef.current;
      let rebuilt = false;
      if (native && typeof native.clear === "function") {
        try {
          native.clear();
          rebuilt = true;
        } catch (err) {
          console.error("[rememo] \u5185\u6838 clear() \u5931\u8D25\uFF0C\u9000\u56DE dispatch \u6E05\u7A7A", err);
        }
      }
      if (!rebuilt && view.state.doc.length > 0) {
        view.dispatch({
          changes: {
            from: 0,
            to: view.state.doc.length,
            insert: ""
          }
        });
      }
      (_a = syncStateRef.current) == null ? void 0 : _a.call(syncStateRef);
    },
    setEditable: (editable) => {
      var _a;
      const el = (_a = viewRef.current) == null ? void 0 : _a.contentDOM;
      if (el)
        el.contentEditable = editable ? "true" : "false";
    },
    toggleHashAtCursor: () => {
      var _a;
      const view = viewRef.current;
      if (!view)
        return;
      const head = view.state.selection.main.head;
      const prev = head > 0 ? view.state.doc.sliceString(head - 1, head) : "";
      if (prev === "#") {
        view.dispatch({
          changes: {
            from: head - 1,
            to: head,
            insert: ""
          }
        });
      } else {
        view.dispatch({
          changes: {
            from: head,
            to: head,
            insert: "#"
          },
          selection: {
            anchor: head + 1
          }
        });
      }
      (_a = syncStateRef.current) == null ? void 0 : _a.call(syncStateRef);
      view.focus();
    }
  }), []);
  const handleCommonConfirmBtnClick = () => {
    var _a, _b;
    const content = (_b = (_a = viewRef.current) == null ? void 0 : _a.state.doc.toString()) != null ? _b : "";
    handleConfirmBtnClickCallback(content);
  };
  const handleCommonCancelBtnClick = () => {
    handleCancelBtnClickCallback();
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "common-editor-wrapper " + className,
    children: [/* @__PURE__ */ jsx("div", {
      className: "cm-host" + (hasContent ? "" : " is-empty"),
      "data-placeholder": placeholderText,
      ref: mountRef
    }), !hasContent && /* @__PURE__ */ jsx("span", {
      className: "memo-editor-placeholder",
      children: placeholderText
    }), /* @__PURE__ */ jsxs("div", {
      className: "common-tools-wrapper",
      children: [/* @__PURE__ */ jsx("div", {
        className: "common-tools-container",
        children: /* @__PURE__ */ jsx(Only, {
          when: props.tools !== void 0,
          children: props.tools
        })
      }), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [/* @__PURE__ */ jsx(Only, {
          when: props.btns !== void 0,
          children: props.btns
        }), /* @__PURE__ */ jsx(Only, {
          when: showCancelBtn,
          children: /* @__PURE__ */ jsx("button", {
            className: "action-btn cancel-btn",
            onClick: handleCommonCancelBtnClick,
            children: t$1("CANCEL EDIT")
          })
        }), /* @__PURE__ */ jsx(Only, {
          when: showConfirmBtn,
          children: /* @__PURE__ */ jsx("button", {
            ref: confirmBtnRef,
            className: "action-btn confirm-btn",
            disabled: !hasContent,
            onClick: handleCommonConfirmBtnClick,
            title: "Send",
            children: /* @__PURE__ */ jsx(SvgSend, {
              className: "icon-img"
            })
          })
        })]
      })]
    })]
  });
});
var memoEditor = "";
var memoWriteDate = "";
function SvgTag(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    enableBackground: "new 0 0 24 24",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#000000",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("g", null, /* @__PURE__ */ react.exports.createElement("rect", {
    fill: "none",
    height: 24,
    width: 24
  })), /* @__PURE__ */ react.exports.createElement("g", null, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M20,10V8h-4V4h-2v4h-4V4H8v4H4v2h4v4H4v2h4v4h2v-4h4v4h2v-4h4v-2h-4v-4H20z M14,14h-4v-4h4V14z"
  })));
}
function SvgJournal(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    t: 1642406967115,
    className: "icon",
    viewBox: "0 0 1024 1024",
    xmlns: "http://www.w3.org/2000/svg",
    "p-id": 1652,
    width: 26,
    height: 26,
    fill: "#1296db",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M544 800.128l-320 0.16-0.064-96.32-0.064-160-0.032-64-0.096-160-0.032-96h576.128L800 223.776 800.256 800 544 800.128zM799.84 160H223.712A63.808 63.808 0 0 0 160 223.744v576.544c0 35.136 28.608 63.68 63.744 63.68h576.512A63.808 63.808 0 0 0 864 800.32V223.744A64 64 0 0 0 799.84 160z",
    "p-id": 1653
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M680.608 320h-224a32 32 0 0 0 0 64h224a32 32 0 0 0 0-64M680.608 480h-224a32 32 0 0 0 0 64h224a32 32 0 0 0 0-64M680.608 640h-224a32 32 0 0 0 0 64h224a32 32 0 0 0 0-64M352 320a32 32 0 1 0 0 64 32 32 0 0 0 0-64M352 480a32 32 0 1 0 0 64 32 32 0 0 0 0-64M352 640a32 32 0 1 0 0 64 32 32 0 0 0 0-64",
    "p-id": 1654
  }));
}
function SvgCheckboxActive(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM17.99 9l-1.41-1.42-6.59 6.59-2.58-2.57-1.42 1.41 4 3.99z"
  }));
}
function SvgAt(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "20px",
    viewBox: "0 0 24 24",
    width: "20px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10h5v-2h-5c-4.34 0-8-3.66-8-8s3.66-8 8-8 8 3.66 8 8v1.43c0 .79-.58 1.43-1.3 1.43-.72 0-1.3-.64-1.3-1.43V12c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5c1.38 0 2.64-.56 3.54-1.47.65.89 1.77 1.47 2.96 1.47 1.97 0 3.5-1.6 3.5-3.57V12c0-5.52-4.48-10-10-10zm0 13c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"
  }));
}
var showEditorSvg = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNiIgaGVpZ2h0PSIzNiIgY2xhc3M9Imljb24iIHAtaWQ9IjYxOTQiIHQ9IjE2NDI1NjQ0NTIyMDgiIHZlcnNpb249IjEuMSIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCI+PHBhdGggZmlsbD0iI0ZGRiIgZD0iTTUxMiAzMkMyNDggMzIgMzIgMjQ4IDMyIDUxMnMyMTYgNDgwIDQ4MCA0ODAgNDgwLTIxNiA0ODAtNDgwUzc3NiAzMiA1MTIgMzJ6IiBwLWlkPSI2MTk1Ii8+PHBhdGggZD0iTTUxMiAwQzIyOC44IDAgMCAyMjguOCAwIDUxMnMyMjguOCA1MTIgNTEyIDUxMiA1MTItMjI4LjggNTEyLTUxMlM3OTUuMiAwIDUxMiAweiBtMCA5OTJDMjQ4IDk5MiAzMiA3NzYgMzIgNTEyUzI0OCAzMiA1MTIgMzJzNDgwIDIxNiA0ODAgNDgwLTIxNiA0ODAtNDgwIDQ4MHoiIHAtaWQ9IjYxOTYiLz48cGF0aCBmaWxsPSIjOURFOEY3IiBkPSJNNTEyIDUxMm0tMzkyIDBhMzkyIDM5MiAwIDEgMCA3ODQgMCAzOTIgMzkyIDAgMSAwLTc4NCAwWiIgcC1pZD0iNjE5NyIvPjxwYXRoIGZpbGw9IiMxQTE3MTgiIGQ9Ik03ODQgNDk2SDUyOFYyNDBoLTMydjI1NkgyNDB2MzJoMjU2djI1NmgzMlY1MjhoMjU2eiIgcC1pZD0iNjE5OCIvPjwvc3ZnPg==";
var fromEntries = function fromEntries2(entries) {
  return entries.reduce(function(acc, _ref) {
    var key = _ref[0], value = _ref[1];
    acc[key] = value;
    return acc;
  }, {});
};
var useIsomorphicLayoutEffect = typeof window !== "undefined" && window.document && window.document.createElement ? react.exports.useLayoutEffect : react.exports.useEffect;
var top = "top";
var bottom = "bottom";
var right = "right";
var left = "left";
var auto = "auto";
var basePlacements = [top, bottom, right, left];
var start = "start";
var end = "end";
var clippingParents = "clippingParents";
var viewport = "viewport";
var popper = "popper";
var reference = "reference";
var variationPlacements = /* @__PURE__ */ basePlacements.reduce(function(acc, placement) {
  return acc.concat([placement + "-" + start, placement + "-" + end]);
}, []);
var placements = /* @__PURE__ */ [].concat(basePlacements, [auto]).reduce(function(acc, placement) {
  return acc.concat([placement, placement + "-" + start, placement + "-" + end]);
}, []);
var beforeRead = "beforeRead";
var read = "read";
var afterRead = "afterRead";
var beforeMain = "beforeMain";
var main = "main";
var afterMain = "afterMain";
var beforeWrite = "beforeWrite";
var write = "write";
var afterWrite = "afterWrite";
var modifierPhases = [beforeRead, read, afterRead, beforeMain, main, afterMain, beforeWrite, write, afterWrite];
function getNodeName(element) {
  return element ? (element.nodeName || "").toLowerCase() : null;
}
function getWindow(node) {
  if (node == null) {
    return window;
  }
  if (node.toString() !== "[object Window]") {
    var ownerDocument = node.ownerDocument;
    return ownerDocument ? ownerDocument.defaultView || window : window;
  }
  return node;
}
function isElement(node) {
  var OwnElement = getWindow(node).Element;
  return node instanceof OwnElement || node instanceof Element;
}
function isHTMLElement(node) {
  var OwnElement = getWindow(node).HTMLElement;
  return node instanceof OwnElement || node instanceof HTMLElement;
}
function isShadowRoot(node) {
  if (typeof ShadowRoot === "undefined") {
    return false;
  }
  var OwnElement = getWindow(node).ShadowRoot;
  return node instanceof OwnElement || node instanceof ShadowRoot;
}
function applyStyles(_ref) {
  var state = _ref.state;
  Object.keys(state.elements).forEach(function(name) {
    var style = state.styles[name] || {};
    var attributes = state.attributes[name] || {};
    var element = state.elements[name];
    if (!isHTMLElement(element) || !getNodeName(element)) {
      return;
    }
    Object.assign(element.style, style);
    Object.keys(attributes).forEach(function(name2) {
      var value = attributes[name2];
      if (value === false) {
        element.removeAttribute(name2);
      } else {
        element.setAttribute(name2, value === true ? "" : value);
      }
    });
  });
}
function effect$2(_ref2) {
  var state = _ref2.state;
  var initialStyles = {
    popper: {
      position: state.options.strategy,
      left: "0",
      top: "0",
      margin: "0"
    },
    arrow: {
      position: "absolute"
    },
    reference: {}
  };
  Object.assign(state.elements.popper.style, initialStyles.popper);
  state.styles = initialStyles;
  if (state.elements.arrow) {
    Object.assign(state.elements.arrow.style, initialStyles.arrow);
  }
  return function() {
    Object.keys(state.elements).forEach(function(name) {
      var element = state.elements[name];
      var attributes = state.attributes[name] || {};
      var styleProperties = Object.keys(state.styles.hasOwnProperty(name) ? state.styles[name] : initialStyles[name]);
      var style = styleProperties.reduce(function(style2, property) {
        style2[property] = "";
        return style2;
      }, {});
      if (!isHTMLElement(element) || !getNodeName(element)) {
        return;
      }
      Object.assign(element.style, style);
      Object.keys(attributes).forEach(function(attribute) {
        element.removeAttribute(attribute);
      });
    });
  };
}
var applyStyles$1 = {
  name: "applyStyles",
  enabled: true,
  phase: "write",
  fn: applyStyles,
  effect: effect$2,
  requires: ["computeStyles"]
};
function getBasePlacement(placement) {
  return placement.split("-")[0];
}
var max = Math.max;
var min = Math.min;
var round = Math.round;
function getBoundingClientRect(element, includeScale) {
  if (includeScale === void 0) {
    includeScale = false;
  }
  var rect = element.getBoundingClientRect();
  var scaleX = 1;
  var scaleY = 1;
  if (isHTMLElement(element) && includeScale) {
    var offsetHeight = element.offsetHeight;
    var offsetWidth = element.offsetWidth;
    if (offsetWidth > 0) {
      scaleX = round(rect.width) / offsetWidth || 1;
    }
    if (offsetHeight > 0) {
      scaleY = round(rect.height) / offsetHeight || 1;
    }
  }
  return {
    width: rect.width / scaleX,
    height: rect.height / scaleY,
    top: rect.top / scaleY,
    right: rect.right / scaleX,
    bottom: rect.bottom / scaleY,
    left: rect.left / scaleX,
    x: rect.left / scaleX,
    y: rect.top / scaleY
  };
}
function getLayoutRect(element) {
  var clientRect = getBoundingClientRect(element);
  var width = element.offsetWidth;
  var height = element.offsetHeight;
  if (Math.abs(clientRect.width - width) <= 1) {
    width = clientRect.width;
  }
  if (Math.abs(clientRect.height - height) <= 1) {
    height = clientRect.height;
  }
  return {
    x: element.offsetLeft,
    y: element.offsetTop,
    width,
    height
  };
}
function contains(parent, child) {
  var rootNode = child.getRootNode && child.getRootNode();
  if (parent.contains(child)) {
    return true;
  } else if (rootNode && isShadowRoot(rootNode)) {
    var next = child;
    do {
      if (next && parent.isSameNode(next)) {
        return true;
      }
      next = next.parentNode || next.host;
    } while (next);
  }
  return false;
}
function getComputedStyle(element) {
  return getWindow(element).getComputedStyle(element);
}
function isTableElement(element) {
  return ["table", "td", "th"].indexOf(getNodeName(element)) >= 0;
}
function getDocumentElement(element) {
  return ((isElement(element) ? element.ownerDocument : element.document) || window.document).documentElement;
}
function getParentNode(element) {
  if (getNodeName(element) === "html") {
    return element;
  }
  return element.assignedSlot || element.parentNode || (isShadowRoot(element) ? element.host : null) || getDocumentElement(element);
}
function getTrueOffsetParent(element) {
  if (!isHTMLElement(element) || getComputedStyle(element).position === "fixed") {
    return null;
  }
  return element.offsetParent;
}
function getContainingBlock(element) {
  var isFirefox = navigator.userAgent.toLowerCase().indexOf("firefox") !== -1;
  var isIE = navigator.userAgent.indexOf("Trident") !== -1;
  if (isIE && isHTMLElement(element)) {
    var elementCss = getComputedStyle(element);
    if (elementCss.position === "fixed") {
      return null;
    }
  }
  var currentNode = getParentNode(element);
  while (isHTMLElement(currentNode) && ["html", "body"].indexOf(getNodeName(currentNode)) < 0) {
    var css = getComputedStyle(currentNode);
    if (css.transform !== "none" || css.perspective !== "none" || css.contain === "paint" || ["transform", "perspective"].indexOf(css.willChange) !== -1 || isFirefox && css.willChange === "filter" || isFirefox && css.filter && css.filter !== "none") {
      return currentNode;
    } else {
      currentNode = currentNode.parentNode;
    }
  }
  return null;
}
function getOffsetParent(element) {
  var window2 = getWindow(element);
  var offsetParent = getTrueOffsetParent(element);
  while (offsetParent && isTableElement(offsetParent) && getComputedStyle(offsetParent).position === "static") {
    offsetParent = getTrueOffsetParent(offsetParent);
  }
  if (offsetParent && (getNodeName(offsetParent) === "html" || getNodeName(offsetParent) === "body" && getComputedStyle(offsetParent).position === "static")) {
    return window2;
  }
  return offsetParent || getContainingBlock(element) || window2;
}
function getMainAxisFromPlacement(placement) {
  return ["top", "bottom"].indexOf(placement) >= 0 ? "x" : "y";
}
function within(min$1, value, max$1) {
  return max(min$1, min(value, max$1));
}
function withinMaxClamp(min2, value, max2) {
  var v2 = within(min2, value, max2);
  return v2 > max2 ? max2 : v2;
}
function getFreshSideObject() {
  return {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  };
}
function mergePaddingObject(paddingObject) {
  return Object.assign({}, getFreshSideObject(), paddingObject);
}
function expandToHashMap(value, keys) {
  return keys.reduce(function(hashMap, key) {
    hashMap[key] = value;
    return hashMap;
  }, {});
}
var toPaddingObject = function toPaddingObject2(padding, state) {
  padding = typeof padding === "function" ? padding(Object.assign({}, state.rects, {
    placement: state.placement
  })) : padding;
  return mergePaddingObject(typeof padding !== "number" ? padding : expandToHashMap(padding, basePlacements));
};
function arrow(_ref) {
  var _state$modifiersData$;
  var state = _ref.state, name = _ref.name, options = _ref.options;
  var arrowElement = state.elements.arrow;
  var popperOffsets2 = state.modifiersData.popperOffsets;
  var basePlacement = getBasePlacement(state.placement);
  var axis = getMainAxisFromPlacement(basePlacement);
  var isVertical = [left, right].indexOf(basePlacement) >= 0;
  var len = isVertical ? "height" : "width";
  if (!arrowElement || !popperOffsets2) {
    return;
  }
  var paddingObject = toPaddingObject(options.padding, state);
  var arrowRect = getLayoutRect(arrowElement);
  var minProp = axis === "y" ? top : left;
  var maxProp = axis === "y" ? bottom : right;
  var endDiff = state.rects.reference[len] + state.rects.reference[axis] - popperOffsets2[axis] - state.rects.popper[len];
  var startDiff = popperOffsets2[axis] - state.rects.reference[axis];
  var arrowOffsetParent = getOffsetParent(arrowElement);
  var clientSize = arrowOffsetParent ? axis === "y" ? arrowOffsetParent.clientHeight || 0 : arrowOffsetParent.clientWidth || 0 : 0;
  var centerToReference = endDiff / 2 - startDiff / 2;
  var min2 = paddingObject[minProp];
  var max2 = clientSize - arrowRect[len] - paddingObject[maxProp];
  var center = clientSize / 2 - arrowRect[len] / 2 + centerToReference;
  var offset2 = within(min2, center, max2);
  var axisProp = axis;
  state.modifiersData[name] = (_state$modifiersData$ = {}, _state$modifiersData$[axisProp] = offset2, _state$modifiersData$.centerOffset = offset2 - center, _state$modifiersData$);
}
function effect$1(_ref2) {
  var state = _ref2.state, options = _ref2.options;
  var _options$element = options.element, arrowElement = _options$element === void 0 ? "[data-popper-arrow]" : _options$element;
  if (arrowElement == null) {
    return;
  }
  if (typeof arrowElement === "string") {
    arrowElement = state.elements.popper.querySelector(arrowElement);
    if (!arrowElement) {
      return;
    }
  }
  if (!contains(state.elements.popper, arrowElement)) {
    return;
  }
  state.elements.arrow = arrowElement;
}
var arrow$1 = {
  name: "arrow",
  enabled: true,
  phase: "main",
  fn: arrow,
  effect: effect$1,
  requires: ["popperOffsets"],
  requiresIfExists: ["preventOverflow"]
};
function getVariation(placement) {
  return placement.split("-")[1];
}
var unsetSides = {
  top: "auto",
  right: "auto",
  bottom: "auto",
  left: "auto"
};
function roundOffsetsByDPR(_ref) {
  var x2 = _ref.x, y2 = _ref.y;
  var win = window;
  var dpr = win.devicePixelRatio || 1;
  return {
    x: round(x2 * dpr) / dpr || 0,
    y: round(y2 * dpr) / dpr || 0
  };
}
function mapToStyles(_ref2) {
  var _Object$assign2;
  var popper2 = _ref2.popper, popperRect = _ref2.popperRect, placement = _ref2.placement, variation = _ref2.variation, offsets = _ref2.offsets, position = _ref2.position, gpuAcceleration = _ref2.gpuAcceleration, adaptive = _ref2.adaptive, roundOffsets = _ref2.roundOffsets, isFixed = _ref2.isFixed;
  var _offsets$x = offsets.x, x2 = _offsets$x === void 0 ? 0 : _offsets$x, _offsets$y = offsets.y, y2 = _offsets$y === void 0 ? 0 : _offsets$y;
  var _ref3 = typeof roundOffsets === "function" ? roundOffsets({
    x: x2,
    y: y2
  }) : {
    x: x2,
    y: y2
  };
  x2 = _ref3.x;
  y2 = _ref3.y;
  var hasX = offsets.hasOwnProperty("x");
  var hasY = offsets.hasOwnProperty("y");
  var sideX = left;
  var sideY = top;
  var win = window;
  if (adaptive) {
    var offsetParent = getOffsetParent(popper2);
    var heightProp = "clientHeight";
    var widthProp = "clientWidth";
    if (offsetParent === getWindow(popper2)) {
      offsetParent = getDocumentElement(popper2);
      if (getComputedStyle(offsetParent).position !== "static" && position === "absolute") {
        heightProp = "scrollHeight";
        widthProp = "scrollWidth";
      }
    }
    offsetParent = offsetParent;
    if (placement === top || (placement === left || placement === right) && variation === end) {
      sideY = bottom;
      var offsetY = isFixed && win.visualViewport ? win.visualViewport.height : offsetParent[heightProp];
      y2 -= offsetY - popperRect.height;
      y2 *= gpuAcceleration ? 1 : -1;
    }
    if (placement === left || (placement === top || placement === bottom) && variation === end) {
      sideX = right;
      var offsetX = isFixed && win.visualViewport ? win.visualViewport.width : offsetParent[widthProp];
      x2 -= offsetX - popperRect.width;
      x2 *= gpuAcceleration ? 1 : -1;
    }
  }
  var commonStyles = Object.assign({
    position
  }, adaptive && unsetSides);
  var _ref4 = roundOffsets === true ? roundOffsetsByDPR({
    x: x2,
    y: y2
  }) : {
    x: x2,
    y: y2
  };
  x2 = _ref4.x;
  y2 = _ref4.y;
  if (gpuAcceleration) {
    var _Object$assign;
    return Object.assign({}, commonStyles, (_Object$assign = {}, _Object$assign[sideY] = hasY ? "0" : "", _Object$assign[sideX] = hasX ? "0" : "", _Object$assign.transform = (win.devicePixelRatio || 1) <= 1 ? "translate(" + x2 + "px, " + y2 + "px)" : "translate3d(" + x2 + "px, " + y2 + "px, 0)", _Object$assign));
  }
  return Object.assign({}, commonStyles, (_Object$assign2 = {}, _Object$assign2[sideY] = hasY ? y2 + "px" : "", _Object$assign2[sideX] = hasX ? x2 + "px" : "", _Object$assign2.transform = "", _Object$assign2));
}
function computeStyles(_ref5) {
  var state = _ref5.state, options = _ref5.options;
  var _options$gpuAccelerat = options.gpuAcceleration, gpuAcceleration = _options$gpuAccelerat === void 0 ? true : _options$gpuAccelerat, _options$adaptive = options.adaptive, adaptive = _options$adaptive === void 0 ? true : _options$adaptive, _options$roundOffsets = options.roundOffsets, roundOffsets = _options$roundOffsets === void 0 ? true : _options$roundOffsets;
  var commonStyles = {
    placement: getBasePlacement(state.placement),
    variation: getVariation(state.placement),
    popper: state.elements.popper,
    popperRect: state.rects.popper,
    gpuAcceleration,
    isFixed: state.options.strategy === "fixed"
  };
  if (state.modifiersData.popperOffsets != null) {
    state.styles.popper = Object.assign({}, state.styles.popper, mapToStyles(Object.assign({}, commonStyles, {
      offsets: state.modifiersData.popperOffsets,
      position: state.options.strategy,
      adaptive,
      roundOffsets
    })));
  }
  if (state.modifiersData.arrow != null) {
    state.styles.arrow = Object.assign({}, state.styles.arrow, mapToStyles(Object.assign({}, commonStyles, {
      offsets: state.modifiersData.arrow,
      position: "absolute",
      adaptive: false,
      roundOffsets
    })));
  }
  state.attributes.popper = Object.assign({}, state.attributes.popper, {
    "data-popper-placement": state.placement
  });
}
var computeStyles$1 = {
  name: "computeStyles",
  enabled: true,
  phase: "beforeWrite",
  fn: computeStyles,
  data: {}
};
var passive = {
  passive: true
};
function effect(_ref) {
  var state = _ref.state, instance = _ref.instance, options = _ref.options;
  var _options$scroll = options.scroll, scroll = _options$scroll === void 0 ? true : _options$scroll, _options$resize = options.resize, resize = _options$resize === void 0 ? true : _options$resize;
  var window2 = getWindow(state.elements.popper);
  var scrollParents = [].concat(state.scrollParents.reference, state.scrollParents.popper);
  if (scroll) {
    scrollParents.forEach(function(scrollParent) {
      scrollParent.addEventListener("scroll", instance.update, passive);
    });
  }
  if (resize) {
    window2.addEventListener("resize", instance.update, passive);
  }
  return function() {
    if (scroll) {
      scrollParents.forEach(function(scrollParent) {
        scrollParent.removeEventListener("scroll", instance.update, passive);
      });
    }
    if (resize) {
      window2.removeEventListener("resize", instance.update, passive);
    }
  };
}
var eventListeners = {
  name: "eventListeners",
  enabled: true,
  phase: "write",
  fn: function fn() {
  },
  effect,
  data: {}
};
var hash$1 = {
  left: "right",
  right: "left",
  bottom: "top",
  top: "bottom"
};
function getOppositePlacement(placement) {
  return placement.replace(/left|right|bottom|top/g, function(matched) {
    return hash$1[matched];
  });
}
var hash = {
  start: "end",
  end: "start"
};
function getOppositeVariationPlacement(placement) {
  return placement.replace(/start|end/g, function(matched) {
    return hash[matched];
  });
}
function getWindowScroll(node) {
  var win = getWindow(node);
  var scrollLeft = win.pageXOffset;
  var scrollTop = win.pageYOffset;
  return {
    scrollLeft,
    scrollTop
  };
}
function getWindowScrollBarX(element) {
  return getBoundingClientRect(getDocumentElement(element)).left + getWindowScroll(element).scrollLeft;
}
function getViewportRect(element) {
  var win = getWindow(element);
  var html = getDocumentElement(element);
  var visualViewport = win.visualViewport;
  var width = html.clientWidth;
  var height = html.clientHeight;
  var x2 = 0;
  var y2 = 0;
  if (visualViewport) {
    width = visualViewport.width;
    height = visualViewport.height;
    if (!/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
      x2 = visualViewport.offsetLeft;
      y2 = visualViewport.offsetTop;
    }
  }
  return {
    width,
    height,
    x: x2 + getWindowScrollBarX(element),
    y: y2
  };
}
function getDocumentRect(element) {
  var _element$ownerDocumen;
  var html = getDocumentElement(element);
  var winScroll = getWindowScroll(element);
  var body = (_element$ownerDocumen = element.ownerDocument) == null ? void 0 : _element$ownerDocumen.body;
  var width = max(html.scrollWidth, html.clientWidth, body ? body.scrollWidth : 0, body ? body.clientWidth : 0);
  var height = max(html.scrollHeight, html.clientHeight, body ? body.scrollHeight : 0, body ? body.clientHeight : 0);
  var x2 = -winScroll.scrollLeft + getWindowScrollBarX(element);
  var y2 = -winScroll.scrollTop;
  if (getComputedStyle(body || html).direction === "rtl") {
    x2 += max(html.clientWidth, body ? body.clientWidth : 0) - width;
  }
  return {
    width,
    height,
    x: x2,
    y: y2
  };
}
function isScrollParent(element) {
  var _getComputedStyle = getComputedStyle(element), overflow = _getComputedStyle.overflow, overflowX = _getComputedStyle.overflowX, overflowY = _getComputedStyle.overflowY;
  return /auto|scroll|overlay|hidden/.test(overflow + overflowY + overflowX);
}
function getScrollParent(node) {
  if (["html", "body", "#document"].indexOf(getNodeName(node)) >= 0) {
    return node.ownerDocument.body;
  }
  if (isHTMLElement(node) && isScrollParent(node)) {
    return node;
  }
  return getScrollParent(getParentNode(node));
}
function listScrollParents(element, list) {
  var _element$ownerDocumen;
  if (list === void 0) {
    list = [];
  }
  var scrollParent = getScrollParent(element);
  var isBody = scrollParent === ((_element$ownerDocumen = element.ownerDocument) == null ? void 0 : _element$ownerDocumen.body);
  var win = getWindow(scrollParent);
  var target = isBody ? [win].concat(win.visualViewport || [], isScrollParent(scrollParent) ? scrollParent : []) : scrollParent;
  var updatedList = list.concat(target);
  return isBody ? updatedList : updatedList.concat(listScrollParents(getParentNode(target)));
}
function rectToClientRect(rect) {
  return Object.assign({}, rect, {
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height
  });
}
function getInnerBoundingClientRect(element) {
  var rect = getBoundingClientRect(element);
  rect.top = rect.top + element.clientTop;
  rect.left = rect.left + element.clientLeft;
  rect.bottom = rect.top + element.clientHeight;
  rect.right = rect.left + element.clientWidth;
  rect.width = element.clientWidth;
  rect.height = element.clientHeight;
  rect.x = rect.left;
  rect.y = rect.top;
  return rect;
}
function getClientRectFromMixedType(element, clippingParent) {
  return clippingParent === viewport ? rectToClientRect(getViewportRect(element)) : isElement(clippingParent) ? getInnerBoundingClientRect(clippingParent) : rectToClientRect(getDocumentRect(getDocumentElement(element)));
}
function getClippingParents(element) {
  var clippingParents2 = listScrollParents(getParentNode(element));
  var canEscapeClipping = ["absolute", "fixed"].indexOf(getComputedStyle(element).position) >= 0;
  var clipperElement = canEscapeClipping && isHTMLElement(element) ? getOffsetParent(element) : element;
  if (!isElement(clipperElement)) {
    return [];
  }
  return clippingParents2.filter(function(clippingParent) {
    return isElement(clippingParent) && contains(clippingParent, clipperElement) && getNodeName(clippingParent) !== "body";
  });
}
function getClippingRect(element, boundary, rootBoundary) {
  var mainClippingParents = boundary === "clippingParents" ? getClippingParents(element) : [].concat(boundary);
  var clippingParents2 = [].concat(mainClippingParents, [rootBoundary]);
  var firstClippingParent = clippingParents2[0];
  var clippingRect = clippingParents2.reduce(function(accRect, clippingParent) {
    var rect = getClientRectFromMixedType(element, clippingParent);
    accRect.top = max(rect.top, accRect.top);
    accRect.right = min(rect.right, accRect.right);
    accRect.bottom = min(rect.bottom, accRect.bottom);
    accRect.left = max(rect.left, accRect.left);
    return accRect;
  }, getClientRectFromMixedType(element, firstClippingParent));
  clippingRect.width = clippingRect.right - clippingRect.left;
  clippingRect.height = clippingRect.bottom - clippingRect.top;
  clippingRect.x = clippingRect.left;
  clippingRect.y = clippingRect.top;
  return clippingRect;
}
function computeOffsets(_ref) {
  var reference2 = _ref.reference, element = _ref.element, placement = _ref.placement;
  var basePlacement = placement ? getBasePlacement(placement) : null;
  var variation = placement ? getVariation(placement) : null;
  var commonX = reference2.x + reference2.width / 2 - element.width / 2;
  var commonY = reference2.y + reference2.height / 2 - element.height / 2;
  var offsets;
  switch (basePlacement) {
    case top:
      offsets = {
        x: commonX,
        y: reference2.y - element.height
      };
      break;
    case bottom:
      offsets = {
        x: commonX,
        y: reference2.y + reference2.height
      };
      break;
    case right:
      offsets = {
        x: reference2.x + reference2.width,
        y: commonY
      };
      break;
    case left:
      offsets = {
        x: reference2.x - element.width,
        y: commonY
      };
      break;
    default:
      offsets = {
        x: reference2.x,
        y: reference2.y
      };
  }
  var mainAxis = basePlacement ? getMainAxisFromPlacement(basePlacement) : null;
  if (mainAxis != null) {
    var len = mainAxis === "y" ? "height" : "width";
    switch (variation) {
      case start:
        offsets[mainAxis] = offsets[mainAxis] - (reference2[len] / 2 - element[len] / 2);
        break;
      case end:
        offsets[mainAxis] = offsets[mainAxis] + (reference2[len] / 2 - element[len] / 2);
        break;
    }
  }
  return offsets;
}
function detectOverflow(state, options) {
  if (options === void 0) {
    options = {};
  }
  var _options = options, _options$placement = _options.placement, placement = _options$placement === void 0 ? state.placement : _options$placement, _options$boundary = _options.boundary, boundary = _options$boundary === void 0 ? clippingParents : _options$boundary, _options$rootBoundary = _options.rootBoundary, rootBoundary = _options$rootBoundary === void 0 ? viewport : _options$rootBoundary, _options$elementConte = _options.elementContext, elementContext = _options$elementConte === void 0 ? popper : _options$elementConte, _options$altBoundary = _options.altBoundary, altBoundary = _options$altBoundary === void 0 ? false : _options$altBoundary, _options$padding = _options.padding, padding = _options$padding === void 0 ? 0 : _options$padding;
  var paddingObject = mergePaddingObject(typeof padding !== "number" ? padding : expandToHashMap(padding, basePlacements));
  var altContext = elementContext === popper ? reference : popper;
  var popperRect = state.rects.popper;
  var element = state.elements[altBoundary ? altContext : elementContext];
  var clippingClientRect = getClippingRect(isElement(element) ? element : element.contextElement || getDocumentElement(state.elements.popper), boundary, rootBoundary);
  var referenceClientRect = getBoundingClientRect(state.elements.reference);
  var popperOffsets2 = computeOffsets({
    reference: referenceClientRect,
    element: popperRect,
    strategy: "absolute",
    placement
  });
  var popperClientRect = rectToClientRect(Object.assign({}, popperRect, popperOffsets2));
  var elementClientRect = elementContext === popper ? popperClientRect : referenceClientRect;
  var overflowOffsets = {
    top: clippingClientRect.top - elementClientRect.top + paddingObject.top,
    bottom: elementClientRect.bottom - clippingClientRect.bottom + paddingObject.bottom,
    left: clippingClientRect.left - elementClientRect.left + paddingObject.left,
    right: elementClientRect.right - clippingClientRect.right + paddingObject.right
  };
  var offsetData = state.modifiersData.offset;
  if (elementContext === popper && offsetData) {
    var offset2 = offsetData[placement];
    Object.keys(overflowOffsets).forEach(function(key) {
      var multiply = [right, bottom].indexOf(key) >= 0 ? 1 : -1;
      var axis = [top, bottom].indexOf(key) >= 0 ? "y" : "x";
      overflowOffsets[key] += offset2[axis] * multiply;
    });
  }
  return overflowOffsets;
}
function computeAutoPlacement(state, options) {
  if (options === void 0) {
    options = {};
  }
  var _options = options, placement = _options.placement, boundary = _options.boundary, rootBoundary = _options.rootBoundary, padding = _options.padding, flipVariations = _options.flipVariations, _options$allowedAutoP = _options.allowedAutoPlacements, allowedAutoPlacements = _options$allowedAutoP === void 0 ? placements : _options$allowedAutoP;
  var variation = getVariation(placement);
  var placements$1 = variation ? flipVariations ? variationPlacements : variationPlacements.filter(function(placement2) {
    return getVariation(placement2) === variation;
  }) : basePlacements;
  var allowedPlacements = placements$1.filter(function(placement2) {
    return allowedAutoPlacements.indexOf(placement2) >= 0;
  });
  if (allowedPlacements.length === 0) {
    allowedPlacements = placements$1;
  }
  var overflows = allowedPlacements.reduce(function(acc, placement2) {
    acc[placement2] = detectOverflow(state, {
      placement: placement2,
      boundary,
      rootBoundary,
      padding
    })[getBasePlacement(placement2)];
    return acc;
  }, {});
  return Object.keys(overflows).sort(function(a, b) {
    return overflows[a] - overflows[b];
  });
}
function getExpandedFallbackPlacements(placement) {
  if (getBasePlacement(placement) === auto) {
    return [];
  }
  var oppositePlacement = getOppositePlacement(placement);
  return [getOppositeVariationPlacement(placement), oppositePlacement, getOppositeVariationPlacement(oppositePlacement)];
}
function flip(_ref) {
  var state = _ref.state, options = _ref.options, name = _ref.name;
  if (state.modifiersData[name]._skip) {
    return;
  }
  var _options$mainAxis = options.mainAxis, checkMainAxis = _options$mainAxis === void 0 ? true : _options$mainAxis, _options$altAxis = options.altAxis, checkAltAxis = _options$altAxis === void 0 ? true : _options$altAxis, specifiedFallbackPlacements = options.fallbackPlacements, padding = options.padding, boundary = options.boundary, rootBoundary = options.rootBoundary, altBoundary = options.altBoundary, _options$flipVariatio = options.flipVariations, flipVariations = _options$flipVariatio === void 0 ? true : _options$flipVariatio, allowedAutoPlacements = options.allowedAutoPlacements;
  var preferredPlacement = state.options.placement;
  var basePlacement = getBasePlacement(preferredPlacement);
  var isBasePlacement = basePlacement === preferredPlacement;
  var fallbackPlacements = specifiedFallbackPlacements || (isBasePlacement || !flipVariations ? [getOppositePlacement(preferredPlacement)] : getExpandedFallbackPlacements(preferredPlacement));
  var placements2 = [preferredPlacement].concat(fallbackPlacements).reduce(function(acc, placement2) {
    return acc.concat(getBasePlacement(placement2) === auto ? computeAutoPlacement(state, {
      placement: placement2,
      boundary,
      rootBoundary,
      padding,
      flipVariations,
      allowedAutoPlacements
    }) : placement2);
  }, []);
  var referenceRect = state.rects.reference;
  var popperRect = state.rects.popper;
  var checksMap = /* @__PURE__ */ new Map();
  var makeFallbackChecks = true;
  var firstFittingPlacement = placements2[0];
  for (var i = 0; i < placements2.length; i++) {
    var placement = placements2[i];
    var _basePlacement = getBasePlacement(placement);
    var isStartVariation = getVariation(placement) === start;
    var isVertical = [top, bottom].indexOf(_basePlacement) >= 0;
    var len = isVertical ? "width" : "height";
    var overflow = detectOverflow(state, {
      placement,
      boundary,
      rootBoundary,
      altBoundary,
      padding
    });
    var mainVariationSide = isVertical ? isStartVariation ? right : left : isStartVariation ? bottom : top;
    if (referenceRect[len] > popperRect[len]) {
      mainVariationSide = getOppositePlacement(mainVariationSide);
    }
    var altVariationSide = getOppositePlacement(mainVariationSide);
    var checks = [];
    if (checkMainAxis) {
      checks.push(overflow[_basePlacement] <= 0);
    }
    if (checkAltAxis) {
      checks.push(overflow[mainVariationSide] <= 0, overflow[altVariationSide] <= 0);
    }
    if (checks.every(function(check) {
      return check;
    })) {
      firstFittingPlacement = placement;
      makeFallbackChecks = false;
      break;
    }
    checksMap.set(placement, checks);
  }
  if (makeFallbackChecks) {
    var numberOfChecks = flipVariations ? 3 : 1;
    var _loop = function _loop2(_i2) {
      var fittingPlacement = placements2.find(function(placement2) {
        var checks2 = checksMap.get(placement2);
        if (checks2) {
          return checks2.slice(0, _i2).every(function(check) {
            return check;
          });
        }
      });
      if (fittingPlacement) {
        firstFittingPlacement = fittingPlacement;
        return "break";
      }
    };
    for (var _i = numberOfChecks; _i > 0; _i--) {
      var _ret = _loop(_i);
      if (_ret === "break")
        break;
    }
  }
  if (state.placement !== firstFittingPlacement) {
    state.modifiersData[name]._skip = true;
    state.placement = firstFittingPlacement;
    state.reset = true;
  }
}
var flip$1 = {
  name: "flip",
  enabled: true,
  phase: "main",
  fn: flip,
  requiresIfExists: ["offset"],
  data: {
    _skip: false
  }
};
function getSideOffsets(overflow, rect, preventedOffsets) {
  if (preventedOffsets === void 0) {
    preventedOffsets = {
      x: 0,
      y: 0
    };
  }
  return {
    top: overflow.top - rect.height - preventedOffsets.y,
    right: overflow.right - rect.width + preventedOffsets.x,
    bottom: overflow.bottom - rect.height + preventedOffsets.y,
    left: overflow.left - rect.width - preventedOffsets.x
  };
}
function isAnySideFullyClipped(overflow) {
  return [top, right, bottom, left].some(function(side) {
    return overflow[side] >= 0;
  });
}
function hide(_ref) {
  var state = _ref.state, name = _ref.name;
  var referenceRect = state.rects.reference;
  var popperRect = state.rects.popper;
  var preventedOffsets = state.modifiersData.preventOverflow;
  var referenceOverflow = detectOverflow(state, {
    elementContext: "reference"
  });
  var popperAltOverflow = detectOverflow(state, {
    altBoundary: true
  });
  var referenceClippingOffsets = getSideOffsets(referenceOverflow, referenceRect);
  var popperEscapeOffsets = getSideOffsets(popperAltOverflow, popperRect, preventedOffsets);
  var isReferenceHidden = isAnySideFullyClipped(referenceClippingOffsets);
  var hasPopperEscaped = isAnySideFullyClipped(popperEscapeOffsets);
  state.modifiersData[name] = {
    referenceClippingOffsets,
    popperEscapeOffsets,
    isReferenceHidden,
    hasPopperEscaped
  };
  state.attributes.popper = Object.assign({}, state.attributes.popper, {
    "data-popper-reference-hidden": isReferenceHidden,
    "data-popper-escaped": hasPopperEscaped
  });
}
var hide$1 = {
  name: "hide",
  enabled: true,
  phase: "main",
  requiresIfExists: ["preventOverflow"],
  fn: hide
};
function distanceAndSkiddingToXY(placement, rects, offset2) {
  var basePlacement = getBasePlacement(placement);
  var invertDistance = [left, top].indexOf(basePlacement) >= 0 ? -1 : 1;
  var _ref = typeof offset2 === "function" ? offset2(Object.assign({}, rects, {
    placement
  })) : offset2, skidding = _ref[0], distance2 = _ref[1];
  skidding = skidding || 0;
  distance2 = (distance2 || 0) * invertDistance;
  return [left, right].indexOf(basePlacement) >= 0 ? {
    x: distance2,
    y: skidding
  } : {
    x: skidding,
    y: distance2
  };
}
function offset(_ref2) {
  var state = _ref2.state, options = _ref2.options, name = _ref2.name;
  var _options$offset = options.offset, offset2 = _options$offset === void 0 ? [0, 0] : _options$offset;
  var data = placements.reduce(function(acc, placement) {
    acc[placement] = distanceAndSkiddingToXY(placement, state.rects, offset2);
    return acc;
  }, {});
  var _data$state$placement = data[state.placement], x2 = _data$state$placement.x, y2 = _data$state$placement.y;
  if (state.modifiersData.popperOffsets != null) {
    state.modifiersData.popperOffsets.x += x2;
    state.modifiersData.popperOffsets.y += y2;
  }
  state.modifiersData[name] = data;
}
var offset$1 = {
  name: "offset",
  enabled: true,
  phase: "main",
  requires: ["popperOffsets"],
  fn: offset
};
function popperOffsets(_ref) {
  var state = _ref.state, name = _ref.name;
  state.modifiersData[name] = computeOffsets({
    reference: state.rects.reference,
    element: state.rects.popper,
    strategy: "absolute",
    placement: state.placement
  });
}
var popperOffsets$1 = {
  name: "popperOffsets",
  enabled: true,
  phase: "read",
  fn: popperOffsets,
  data: {}
};
function getAltAxis(axis) {
  return axis === "x" ? "y" : "x";
}
function preventOverflow(_ref) {
  var state = _ref.state, options = _ref.options, name = _ref.name;
  var _options$mainAxis = options.mainAxis, checkMainAxis = _options$mainAxis === void 0 ? true : _options$mainAxis, _options$altAxis = options.altAxis, checkAltAxis = _options$altAxis === void 0 ? false : _options$altAxis, boundary = options.boundary, rootBoundary = options.rootBoundary, altBoundary = options.altBoundary, padding = options.padding, _options$tether = options.tether, tether = _options$tether === void 0 ? true : _options$tether, _options$tetherOffset = options.tetherOffset, tetherOffset = _options$tetherOffset === void 0 ? 0 : _options$tetherOffset;
  var overflow = detectOverflow(state, {
    boundary,
    rootBoundary,
    padding,
    altBoundary
  });
  var basePlacement = getBasePlacement(state.placement);
  var variation = getVariation(state.placement);
  var isBasePlacement = !variation;
  var mainAxis = getMainAxisFromPlacement(basePlacement);
  var altAxis = getAltAxis(mainAxis);
  var popperOffsets2 = state.modifiersData.popperOffsets;
  var referenceRect = state.rects.reference;
  var popperRect = state.rects.popper;
  var tetherOffsetValue = typeof tetherOffset === "function" ? tetherOffset(Object.assign({}, state.rects, {
    placement: state.placement
  })) : tetherOffset;
  var normalizedTetherOffsetValue = typeof tetherOffsetValue === "number" ? {
    mainAxis: tetherOffsetValue,
    altAxis: tetherOffsetValue
  } : Object.assign({
    mainAxis: 0,
    altAxis: 0
  }, tetherOffsetValue);
  var offsetModifierState = state.modifiersData.offset ? state.modifiersData.offset[state.placement] : null;
  var data = {
    x: 0,
    y: 0
  };
  if (!popperOffsets2) {
    return;
  }
  if (checkMainAxis) {
    var _offsetModifierState$;
    var mainSide = mainAxis === "y" ? top : left;
    var altSide = mainAxis === "y" ? bottom : right;
    var len = mainAxis === "y" ? "height" : "width";
    var offset2 = popperOffsets2[mainAxis];
    var min$1 = offset2 + overflow[mainSide];
    var max$1 = offset2 - overflow[altSide];
    var additive = tether ? -popperRect[len] / 2 : 0;
    var minLen = variation === start ? referenceRect[len] : popperRect[len];
    var maxLen = variation === start ? -popperRect[len] : -referenceRect[len];
    var arrowElement = state.elements.arrow;
    var arrowRect = tether && arrowElement ? getLayoutRect(arrowElement) : {
      width: 0,
      height: 0
    };
    var arrowPaddingObject = state.modifiersData["arrow#persistent"] ? state.modifiersData["arrow#persistent"].padding : getFreshSideObject();
    var arrowPaddingMin = arrowPaddingObject[mainSide];
    var arrowPaddingMax = arrowPaddingObject[altSide];
    var arrowLen = within(0, referenceRect[len], arrowRect[len]);
    var minOffset = isBasePlacement ? referenceRect[len] / 2 - additive - arrowLen - arrowPaddingMin - normalizedTetherOffsetValue.mainAxis : minLen - arrowLen - arrowPaddingMin - normalizedTetherOffsetValue.mainAxis;
    var maxOffset = isBasePlacement ? -referenceRect[len] / 2 + additive + arrowLen + arrowPaddingMax + normalizedTetherOffsetValue.mainAxis : maxLen + arrowLen + arrowPaddingMax + normalizedTetherOffsetValue.mainAxis;
    var arrowOffsetParent = state.elements.arrow && getOffsetParent(state.elements.arrow);
    var clientOffset = arrowOffsetParent ? mainAxis === "y" ? arrowOffsetParent.clientTop || 0 : arrowOffsetParent.clientLeft || 0 : 0;
    var offsetModifierValue = (_offsetModifierState$ = offsetModifierState == null ? void 0 : offsetModifierState[mainAxis]) != null ? _offsetModifierState$ : 0;
    var tetherMin = offset2 + minOffset - offsetModifierValue - clientOffset;
    var tetherMax = offset2 + maxOffset - offsetModifierValue;
    var preventedOffset = within(tether ? min(min$1, tetherMin) : min$1, offset2, tether ? max(max$1, tetherMax) : max$1);
    popperOffsets2[mainAxis] = preventedOffset;
    data[mainAxis] = preventedOffset - offset2;
  }
  if (checkAltAxis) {
    var _offsetModifierState$2;
    var _mainSide = mainAxis === "x" ? top : left;
    var _altSide = mainAxis === "x" ? bottom : right;
    var _offset = popperOffsets2[altAxis];
    var _len = altAxis === "y" ? "height" : "width";
    var _min = _offset + overflow[_mainSide];
    var _max = _offset - overflow[_altSide];
    var isOriginSide = [top, left].indexOf(basePlacement) !== -1;
    var _offsetModifierValue = (_offsetModifierState$2 = offsetModifierState == null ? void 0 : offsetModifierState[altAxis]) != null ? _offsetModifierState$2 : 0;
    var _tetherMin = isOriginSide ? _min : _offset - referenceRect[_len] - popperRect[_len] - _offsetModifierValue + normalizedTetherOffsetValue.altAxis;
    var _tetherMax = isOriginSide ? _offset + referenceRect[_len] + popperRect[_len] - _offsetModifierValue - normalizedTetherOffsetValue.altAxis : _max;
    var _preventedOffset = tether && isOriginSide ? withinMaxClamp(_tetherMin, _offset, _tetherMax) : within(tether ? _tetherMin : _min, _offset, tether ? _tetherMax : _max);
    popperOffsets2[altAxis] = _preventedOffset;
    data[altAxis] = _preventedOffset - _offset;
  }
  state.modifiersData[name] = data;
}
var preventOverflow$1 = {
  name: "preventOverflow",
  enabled: true,
  phase: "main",
  fn: preventOverflow,
  requiresIfExists: ["offset"]
};
function getHTMLElementScroll(element) {
  return {
    scrollLeft: element.scrollLeft,
    scrollTop: element.scrollTop
  };
}
function getNodeScroll(node) {
  if (node === getWindow(node) || !isHTMLElement(node)) {
    return getWindowScroll(node);
  } else {
    return getHTMLElementScroll(node);
  }
}
function isElementScaled(element) {
  var rect = element.getBoundingClientRect();
  var scaleX = round(rect.width) / element.offsetWidth || 1;
  var scaleY = round(rect.height) / element.offsetHeight || 1;
  return scaleX !== 1 || scaleY !== 1;
}
function getCompositeRect(elementOrVirtualElement, offsetParent, isFixed) {
  if (isFixed === void 0) {
    isFixed = false;
  }
  var isOffsetParentAnElement = isHTMLElement(offsetParent);
  var offsetParentIsScaled = isHTMLElement(offsetParent) && isElementScaled(offsetParent);
  var documentElement = getDocumentElement(offsetParent);
  var rect = getBoundingClientRect(elementOrVirtualElement, offsetParentIsScaled);
  var scroll = {
    scrollLeft: 0,
    scrollTop: 0
  };
  var offsets = {
    x: 0,
    y: 0
  };
  if (isOffsetParentAnElement || !isOffsetParentAnElement && !isFixed) {
    if (getNodeName(offsetParent) !== "body" || isScrollParent(documentElement)) {
      scroll = getNodeScroll(offsetParent);
    }
    if (isHTMLElement(offsetParent)) {
      offsets = getBoundingClientRect(offsetParent, true);
      offsets.x += offsetParent.clientLeft;
      offsets.y += offsetParent.clientTop;
    } else if (documentElement) {
      offsets.x = getWindowScrollBarX(documentElement);
    }
  }
  return {
    x: rect.left + scroll.scrollLeft - offsets.x,
    y: rect.top + scroll.scrollTop - offsets.y,
    width: rect.width,
    height: rect.height
  };
}
function order(modifiers) {
  var map = /* @__PURE__ */ new Map();
  var visited = /* @__PURE__ */ new Set();
  var result = [];
  modifiers.forEach(function(modifier) {
    map.set(modifier.name, modifier);
  });
  function sort(modifier) {
    visited.add(modifier.name);
    var requires = [].concat(modifier.requires || [], modifier.requiresIfExists || []);
    requires.forEach(function(dep) {
      if (!visited.has(dep)) {
        var depModifier = map.get(dep);
        if (depModifier) {
          sort(depModifier);
        }
      }
    });
    result.push(modifier);
  }
  modifiers.forEach(function(modifier) {
    if (!visited.has(modifier.name)) {
      sort(modifier);
    }
  });
  return result;
}
function orderModifiers(modifiers) {
  var orderedModifiers = order(modifiers);
  return modifierPhases.reduce(function(acc, phase) {
    return acc.concat(orderedModifiers.filter(function(modifier) {
      return modifier.phase === phase;
    }));
  }, []);
}
function debounce(fn2) {
  var pending;
  return function() {
    if (!pending) {
      pending = new Promise(function(resolve) {
        Promise.resolve().then(function() {
          pending = void 0;
          resolve(fn2());
        });
      });
    }
    return pending;
  };
}
function mergeByName(modifiers) {
  var merged = modifiers.reduce(function(merged2, current) {
    var existing = merged2[current.name];
    merged2[current.name] = existing ? Object.assign({}, existing, current, {
      options: Object.assign({}, existing.options, current.options),
      data: Object.assign({}, existing.data, current.data)
    }) : current;
    return merged2;
  }, {});
  return Object.keys(merged).map(function(key) {
    return merged[key];
  });
}
var DEFAULT_OPTIONS = {
  placement: "bottom",
  modifiers: [],
  strategy: "absolute"
};
function areValidElements() {
  for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
    args[_key] = arguments[_key];
  }
  return !args.some(function(element) {
    return !(element && typeof element.getBoundingClientRect === "function");
  });
}
function popperGenerator(generatorOptions) {
  if (generatorOptions === void 0) {
    generatorOptions = {};
  }
  var _generatorOptions = generatorOptions, _generatorOptions$def = _generatorOptions.defaultModifiers, defaultModifiers2 = _generatorOptions$def === void 0 ? [] : _generatorOptions$def, _generatorOptions$def2 = _generatorOptions.defaultOptions, defaultOptions = _generatorOptions$def2 === void 0 ? DEFAULT_OPTIONS : _generatorOptions$def2;
  return function createPopper2(reference2, popper2, options) {
    if (options === void 0) {
      options = defaultOptions;
    }
    var state = {
      placement: "bottom",
      orderedModifiers: [],
      options: Object.assign({}, DEFAULT_OPTIONS, defaultOptions),
      modifiersData: {},
      elements: {
        reference: reference2,
        popper: popper2
      },
      attributes: {},
      styles: {}
    };
    var effectCleanupFns = [];
    var isDestroyed = false;
    var instance = {
      state,
      setOptions: function setOptions(setOptionsAction) {
        var options2 = typeof setOptionsAction === "function" ? setOptionsAction(state.options) : setOptionsAction;
        cleanupModifierEffects();
        state.options = Object.assign({}, defaultOptions, state.options, options2);
        state.scrollParents = {
          reference: isElement(reference2) ? listScrollParents(reference2) : reference2.contextElement ? listScrollParents(reference2.contextElement) : [],
          popper: listScrollParents(popper2)
        };
        var orderedModifiers = orderModifiers(mergeByName([].concat(defaultModifiers2, state.options.modifiers)));
        state.orderedModifiers = orderedModifiers.filter(function(m2) {
          return m2.enabled;
        });
        runModifierEffects();
        return instance.update();
      },
      forceUpdate: function forceUpdate() {
        if (isDestroyed) {
          return;
        }
        var _state$elements = state.elements, reference3 = _state$elements.reference, popper3 = _state$elements.popper;
        if (!areValidElements(reference3, popper3)) {
          return;
        }
        state.rects = {
          reference: getCompositeRect(reference3, getOffsetParent(popper3), state.options.strategy === "fixed"),
          popper: getLayoutRect(popper3)
        };
        state.reset = false;
        state.placement = state.options.placement;
        state.orderedModifiers.forEach(function(modifier) {
          return state.modifiersData[modifier.name] = Object.assign({}, modifier.data);
        });
        for (var index = 0; index < state.orderedModifiers.length; index++) {
          if (state.reset === true) {
            state.reset = false;
            index = -1;
            continue;
          }
          var _state$orderedModifie = state.orderedModifiers[index], fn2 = _state$orderedModifie.fn, _state$orderedModifie2 = _state$orderedModifie.options, _options = _state$orderedModifie2 === void 0 ? {} : _state$orderedModifie2, name = _state$orderedModifie.name;
          if (typeof fn2 === "function") {
            state = fn2({
              state,
              options: _options,
              name,
              instance
            }) || state;
          }
        }
      },
      update: debounce(function() {
        return new Promise(function(resolve) {
          instance.forceUpdate();
          resolve(state);
        });
      }),
      destroy: function destroy() {
        cleanupModifierEffects();
        isDestroyed = true;
      }
    };
    if (!areValidElements(reference2, popper2)) {
      return instance;
    }
    instance.setOptions(options).then(function(state2) {
      if (!isDestroyed && options.onFirstUpdate) {
        options.onFirstUpdate(state2);
      }
    });
    function runModifierEffects() {
      state.orderedModifiers.forEach(function(_ref3) {
        var name = _ref3.name, _ref3$options = _ref3.options, options2 = _ref3$options === void 0 ? {} : _ref3$options, effect2 = _ref3.effect;
        if (typeof effect2 === "function") {
          var cleanupFn = effect2({
            state,
            name,
            instance,
            options: options2
          });
          var noopFn = function noopFn2() {
          };
          effectCleanupFns.push(cleanupFn || noopFn);
        }
      });
    }
    function cleanupModifierEffects() {
      effectCleanupFns.forEach(function(fn2) {
        return fn2();
      });
      effectCleanupFns = [];
    }
    return instance;
  };
}
var defaultModifiers = [eventListeners, popperOffsets$1, computeStyles$1, applyStyles$1, offset$1, flip$1, preventOverflow$1, arrow$1, hide$1];
var createPopper = /* @__PURE__ */ popperGenerator({
  defaultModifiers
});
var hasElementType = typeof Element !== "undefined";
var hasMap = typeof Map === "function";
var hasSet = typeof Set === "function";
var hasArrayBuffer = typeof ArrayBuffer === "function" && !!ArrayBuffer.isView;
function equal(a, b) {
  if (a === b)
    return true;
  if (a && b && typeof a == "object" && typeof b == "object") {
    if (a.constructor !== b.constructor)
      return false;
    var length, i, keys;
    if (Array.isArray(a)) {
      length = a.length;
      if (length != b.length)
        return false;
      for (i = length; i-- !== 0; )
        if (!equal(a[i], b[i]))
          return false;
      return true;
    }
    var it2;
    if (hasMap && a instanceof Map && b instanceof Map) {
      if (a.size !== b.size)
        return false;
      it2 = a.entries();
      while (!(i = it2.next()).done)
        if (!b.has(i.value[0]))
          return false;
      it2 = a.entries();
      while (!(i = it2.next()).done)
        if (!equal(i.value[1], b.get(i.value[0])))
          return false;
      return true;
    }
    if (hasSet && a instanceof Set && b instanceof Set) {
      if (a.size !== b.size)
        return false;
      it2 = a.entries();
      while (!(i = it2.next()).done)
        if (!b.has(i.value[0]))
          return false;
      return true;
    }
    if (hasArrayBuffer && ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
      length = a.length;
      if (length != b.length)
        return false;
      for (i = length; i-- !== 0; )
        if (a[i] !== b[i])
          return false;
      return true;
    }
    if (a.constructor === RegExp)
      return a.source === b.source && a.flags === b.flags;
    if (a.valueOf !== Object.prototype.valueOf && typeof a.valueOf === "function" && typeof b.valueOf === "function")
      return a.valueOf() === b.valueOf();
    if (a.toString !== Object.prototype.toString && typeof a.toString === "function" && typeof b.toString === "function")
      return a.toString() === b.toString();
    keys = Object.keys(a);
    length = keys.length;
    if (length !== Object.keys(b).length)
      return false;
    for (i = length; i-- !== 0; )
      if (!Object.prototype.hasOwnProperty.call(b, keys[i]))
        return false;
    if (hasElementType && a instanceof Element)
      return false;
    for (i = length; i-- !== 0; ) {
      if ((keys[i] === "_owner" || keys[i] === "__v" || keys[i] === "__o") && a.$$typeof) {
        continue;
      }
      if (!equal(a[keys[i]], b[keys[i]]))
        return false;
    }
    return true;
  }
  return a !== a && b !== b;
}
var reactFastCompare = function isEqual(a, b) {
  try {
    return equal(a, b);
  } catch (error) {
    if ((error.message || "").match(/stack|recursion/i)) {
      console.warn("react-fast-compare cannot handle circular refs");
      return false;
    }
    throw error;
  }
};
var EMPTY_MODIFIERS = [];
var usePopper = function usePopper2(referenceElement, popperElement, options) {
  if (options === void 0) {
    options = {};
  }
  var prevOptions = react.exports.useRef(null);
  var optionsWithDefaults = {
    onFirstUpdate: options.onFirstUpdate,
    placement: options.placement || "bottom",
    strategy: options.strategy || "absolute",
    modifiers: options.modifiers || EMPTY_MODIFIERS
  };
  var _React$useState = react.exports.useState({
    styles: {
      popper: {
        position: optionsWithDefaults.strategy,
        left: "0",
        top: "0"
      },
      arrow: {
        position: "absolute"
      }
    },
    attributes: {}
  }), state = _React$useState[0], setState = _React$useState[1];
  var updateStateModifier = react.exports.useMemo(function() {
    return {
      name: "updateState",
      enabled: true,
      phase: "write",
      fn: function fn2(_ref) {
        var state2 = _ref.state;
        var elements = Object.keys(state2.elements);
        reactDom.exports.flushSync(function() {
          setState({
            styles: fromEntries(elements.map(function(element) {
              return [element, state2.styles[element] || {}];
            })),
            attributes: fromEntries(elements.map(function(element) {
              return [element, state2.attributes[element]];
            }))
          });
        });
      },
      requires: ["computeStyles"]
    };
  }, []);
  var popperOptions = react.exports.useMemo(function() {
    var newOptions = {
      onFirstUpdate: optionsWithDefaults.onFirstUpdate,
      placement: optionsWithDefaults.placement,
      strategy: optionsWithDefaults.strategy,
      modifiers: [].concat(optionsWithDefaults.modifiers, [updateStateModifier, {
        name: "applyStyles",
        enabled: false
      }])
    };
    if (reactFastCompare(prevOptions.current, newOptions)) {
      return prevOptions.current || newOptions;
    } else {
      prevOptions.current = newOptions;
      return newOptions;
    }
  }, [optionsWithDefaults.onFirstUpdate, optionsWithDefaults.placement, optionsWithDefaults.strategy, optionsWithDefaults.modifiers, updateStateModifier]);
  var popperInstanceRef = react.exports.useRef();
  useIsomorphicLayoutEffect(function() {
    if (popperInstanceRef.current) {
      popperInstanceRef.current.setOptions(popperOptions);
    }
  }, [popperOptions]);
  useIsomorphicLayoutEffect(function() {
    if (referenceElement == null || popperElement == null) {
      return;
    }
    var createPopper$1 = options.createPopper || createPopper;
    var popperInstance = createPopper$1(referenceElement, popperElement, popperOptions);
    popperInstanceRef.current = popperInstance;
    return function() {
      popperInstance.destroy();
      popperInstanceRef.current = null;
    };
  }, [referenceElement, popperElement, options.createPopper]);
  return {
    state: popperInstanceRef.current ? popperInstanceRef.current.state : null,
    styles: state.styles,
    attributes: state.attributes,
    update: popperInstanceRef.current ? popperInstanceRef.current.update : null,
    forceUpdate: popperInstanceRef.current ? popperInstanceRef.current.forceUpdate : null
  };
};
var datePicker = "";
function SvgArrowLeft(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12l4.58-4.59z"
  }));
}
const DatePicker = (props) => {
  var _a, _b;
  const {
    className,
    datestamp,
    handleDateStampChange
  } = props;
  const [currentDateStamp, setCurrentDateStamp] = react.exports.useState(getMonthFirstDayDateStamp(datestamp));
  react.exports.useEffect(() => {
    setCurrentDateStamp(getMonthFirstDayDateStamp(datestamp));
  }, [datestamp]);
  const firstDate = new Date(currentDateStamp);
  const firstDateDay = firstDate.getDay() === 0 ? 7 : firstDate.getDay();
  const dayList = [];
  for (let i = 0; i < firstDateDay; i++) {
    dayList.push({
      date: 0,
      datestamp: firstDate.getTime() - DAILY_TIMESTAMP * (7 - i)
    });
  }
  const dayAmount = getMonthDayAmount(currentDateStamp);
  for (let i = 1; i <= dayAmount; i++) {
    dayList.push({
      date: i,
      datestamp: firstDate.getTime() + DAILY_TIMESTAMP * (i - 1)
    });
  }
  const handleDateItemClick = (datestamp2) => {
    handleDateStampChange(datestamp2);
  };
  const handleChangeMonthBtnClick = (i) => {
    const year = firstDate.getFullYear();
    const month = firstDate.getMonth() + 1;
    let nextDateStamp;
    if (month === 1 && i === -1) {
      nextDateStamp = new Date(`${year - 1}/12/1`).getTime();
    } else if (month === 12 && i === 1) {
      nextDateStamp = new Date(`${year + 1}/1/1`).getTime();
    } else {
      nextDateStamp = new Date(`${year}/${month + i}/1`).getTime();
    }
    setCurrentDateStamp(getMonthFirstDayDateStamp(nextDateStamp));
  };
  return /* @__PURE__ */ jsxs("div", {
    className: `date-picker-wrapper ${className}`,
    children: [/* @__PURE__ */ jsxs("div", {
      className: "date-picker-header",
      children: [/* @__PURE__ */ jsx("span", {
        className: "btn-text",
        onClick: () => handleChangeMonthBtnClick(-1),
        children: /* @__PURE__ */ jsx(SvgArrowLeft, {
          className: "icon-img"
        })
      }), /* @__PURE__ */ jsxs("span", {
        className: "normal-text",
        children: [firstDate.getFullYear(), " ", t$1("year"), " ", (_a = t$1("monthsShort")[firstDate.getMonth()]) != null ? _a : firstDate.getMonth() + 1, " ", (_b = t$1("month")) != null ? _b : ""]
      }), /* @__PURE__ */ jsx("span", {
        className: "btn-text",
        onClick: () => handleChangeMonthBtnClick(1),
        children: /* @__PURE__ */ jsx(SvgArrowRight, {
          className: "icon-img"
        })
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "date-picker-day-container",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "date-picker-day-header",
        children: [/* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[0]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[1]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[2]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[3]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[4]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[5]
        }), /* @__PURE__ */ jsx("span", {
          className: "day-item",
          children: t$1("weekDaysShort")[6]
        })]
      }), dayList.map((d) => {
        if (d.date === 0) {
          return /* @__PURE__ */ jsx("span", {
            className: "day-item null",
            children: ""
          }, d.datestamp);
        } else {
          return /* @__PURE__ */ jsx("span", {
            className: `day-item ${d.datestamp === datestamp ? "current" : ""}`,
            onClick: () => handleDateItemClick(d.datestamp),
            children: d.date
          }, d.datestamp);
        }
      })]
    })]
  });
};
function getMonthDayAmount(datestamp) {
  const dateTemp = new Date(datestamp);
  const currentDate = new Date(`${dateTemp.getFullYear()}/${dateTemp.getMonth() + 1}/1`);
  const nextMonthDate = currentDate.getMonth() === 11 ? new Date(`${currentDate.getFullYear() + 1}/1/1`) : new Date(`${currentDate.getFullYear()}/${currentDate.getMonth() + 2}/1`);
  return (nextMonthDate.getTime() - currentDate.getTime()) / DAILY_TIMESTAMP;
}
function getMonthFirstDayDateStamp(timestamp) {
  const dateTemp = new Date(timestamp);
  const currentDate = new Date(`${dateTemp.getFullYear()}/${dateTemp.getMonth() + 1}/1`);
  return currentDate.getTime();
}
const WriteDatePopover = (props) => {
  const {
    anchorEl,
    value,
    onSet,
    onClear,
    onClose
  } = props;
  const [draftDateMs, setDraftDateMs] = react.exports.useState(() => require$$0.moment(value != null ? value : require$$0.moment()).startOf("day").valueOf());
  const [draftTime, setDraftTime] = react.exports.useState(() => require$$0.moment(value != null ? value : require$$0.moment()).format("HH:mm"));
  const [popperEl, setPopperEl] = react.exports.useState(null);
  const {
    styles: styles2,
    attributes
  } = usePopper(anchorEl, popperEl, {
    placement: "bottom-start",
    modifiers: [{
      name: "flip",
      options: {
        fallbackPlacements: ["top-start"]
      }
    }, {
      name: "preventOverflow",
      options: {
        padding: 8
      }
    }]
  });
  react.exports.useEffect(() => {
    if (!anchorEl) {
      return;
    }
    const handleMouseDown = (e) => {
      const target = e.target;
      if (popperEl && popperEl.contains(target)) {
        return;
      }
      if (anchorEl.contains(target)) {
        return;
      }
      onClose();
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [anchorEl, popperEl, onClose]);
  if (!anchorEl) {
    return null;
  }
  const handleConfirm = () => {
    const [h2 = 0, m2 = 0] = draftTime.split(":").map((n2) => parseInt(n2));
    const target = require$$0.moment(draftDateMs).hours(h2).minutes(m2).seconds(0).milliseconds(0);
    onSet(target);
    onClose();
  };
  const handleToday = () => {
    setDraftDateMs(require$$0.moment().startOf("day").valueOf());
  };
  const handleClear = () => {
    onClear();
    onClose();
  };
  const draftLabel = require$$0.moment(draftDateMs).format("YYYY-MM-DD");
  return /* @__PURE__ */ jsxs("div", {
    ref: setPopperEl,
    className: "memo-write-date-popover",
    style: styles2.popper,
    ...attributes.popper,
    role: "dialog",
    children: [/* @__PURE__ */ jsx(DatePicker, {
      className: "editor-date-picker",
      datestamp: draftDateMs,
      handleDateStampChange: (ms) => setDraftDateMs(ms)
    }), /* @__PURE__ */ jsxs("div", {
      className: "write-date-row",
      children: [/* @__PURE__ */ jsx("span", {
        className: "write-date-label",
        children: t$1("Time")
      }), /* @__PURE__ */ jsx("input", {
        className: "write-date-time",
        type: "time",
        value: draftTime,
        step: "60",
        onChange: (e) => setDraftTime(e.target.value)
      })]
    }), /* @__PURE__ */ jsxs("div", {
      className: "write-date-actions",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "write-date-ghost-actions",
        children: [/* @__PURE__ */ jsx("span", {
          className: "ghost-btn",
          onClick: handleToday,
          children: t$1("Today")
        }), value && /* @__PURE__ */ jsx("span", {
          className: "ghost-btn danger",
          onClick: handleClear,
          children: t$1("Back to now")
        })]
      }), /* @__PURE__ */ jsxs("button", {
        className: "write-date-confirm",
        onClick: handleConfirm,
        children: [t$1("Write on"), " ", draftLabel, " ", draftTime]
      })]
    })]
  });
};
const RefMemoPicker = ({
  anchorEl,
  selectedIds,
  onPick,
  onClose
}) => {
  const [query, setQuery] = react.exports.useState("");
  const [popperEl, setPopperEl] = react.exports.useState(null);
  const {
    styles: styles2,
    attributes
  } = usePopper(anchorEl, popperEl, {
    placement: "bottom-start",
    modifiers: [{
      name: "flip",
      options: {
        fallbackPlacements: ["top-start"]
      }
    }, {
      name: "preventOverflow",
      options: {
        padding: 8
      }
    }]
  });
  react.exports.useEffect(() => {
    if (!anchorEl)
      return;
    const handleMouseDown = (e) => {
      const target = e.target;
      if (popperEl && popperEl.contains(target))
        return;
      if (anchorEl.contains(target))
        return;
      onClose();
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape")
        onClose();
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [anchorEl, popperEl]);
  const list = react.exports.useMemo(() => {
    const q2 = query.trim().toLowerCase();
    const all = memoService.getState().memos.filter((m2) => !m2.isDeleted && (q2 === "" || m2.content.toLowerCase().includes(q2)));
    const sorted = [...all].sort((a, b) => {
      var _a, _b;
      const aSel = selectedIds.includes(a.id) ? 1 : 0;
      const bSel = selectedIds.includes(b.id) ? 1 : 0;
      if (aSel !== bSel)
        return bSel - aSel;
      return ((_a = b.createdAt) != null ? _a : "").localeCompare((_b = a.createdAt) != null ? _b : "");
    });
    return sorted;
  }, [query, selectedIds]);
  return /* @__PURE__ */ jsxs("div", {
    ref: setPopperEl,
    className: "memo-ref-picker",
    style: styles2.popper,
    ...attributes.popper,
    children: [/* @__PURE__ */ jsx("input", {
      className: "memo-ref-picker-search",
      autoFocus: true,
      placeholder: t$1("Search memos..."),
      value: query,
      onChange: (e) => setQuery(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Escape")
          onClose();
      }
    }), /* @__PURE__ */ jsxs("div", {
      className: "memo-ref-picker-list",
      children: [list.slice(0, 40).map((m2) => {
        var _a;
        const active = selectedIds.includes(m2.id);
        return /* @__PURE__ */ jsxs("div", {
          className: `memo-ref-picker-item ${active ? "active" : ""}`,
          onClick: () => onPick(m2),
          children: [/* @__PURE__ */ jsx("span", {
            className: "time",
            children: ((_a = m2.createdAt) != null ? _a : "").slice(2, 16)
          }), /* @__PURE__ */ jsx("span", {
            className: "preview",
            children: refPreview(m2.content, 42)
          }), active && /* @__PURE__ */ jsx("span", {
            className: "check",
            children: "\u2713"
          })]
        }, m2.id);
      }), list.length === 0 && /* @__PURE__ */ jsx("div", {
        className: "memo-ref-picker-empty",
        children: t$1("No memos found")
      })]
    })]
  });
};
let isList;
let isEditor = false;
let isEditorGo = false;
const SQUASH_TOTAL_MS = 130;
const SQUASH_LAUNCH_MS = 90;
const SEND_SOUND_LEAD_MS = 30;
const MemoEditor = () => {
  var _a, _b;
  const {
    globalState
  } = react.exports.useContext(appContext);
  const {
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const {
    DefaultEditorLocation,
    DefaultPrefix,
    FocusOnEditor: FocusOnEditor2,
    UseButtonToShowEditor,
    EnterToSend
  } = settings;
  const {
    app: app2
  } = dailyNotesService.getState();
  const [isListShown, toggleList] = useToggle(false);
  const [isEditorShown, toggleEditor] = dist(false);
  const editorRef = react.exports.useRef(null);
  const editorWrapperRef = react.exports.useRef(null);
  const sendingRef = react.exports.useRef(false);
  const skipNextFocusRef = react.exports.useRef(false);
  const prevGlobalStateRef = react.exports.useRef(globalState);
  const [targetDate, setTargetDate, targetDateRef] = dist(null);
  const [isWriteDateOpen, setIsWriteDateOpen] = dist(false);
  const [calAnchor, setCalAnchor] = dist(null);
  const [isRefPickerOpen, setIsRefPickerOpen] = dist(false);
  const [refPickAnchor, setRefPickAnchor] = dist(null);
  const markMemos = ((_a = globalState.markMemoIds) != null ? _a : []).map((id2) => memoService.getMemoById(id2)).filter((m2) => !!m2);
  react.exports.useEffect(() => {
    if (!editorRef.current) {
      return;
    }
    if (DefaultPrefix === "List") {
      isList = false;
      toggleList(false);
    } else {
      isList = true;
      toggleList(true);
    }
    isEditor = false;
  }, []);
  react.exports.useEffect(() => {
    var _a2;
    if (!editorRef.current) {
      return;
    }
    const leaves = app2.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
    let memosWidth;
    if (leaves.length > 0) {
      const leaf = leaves[0];
      memosWidth = leaf.width > 0 ? leaf.width : window.outerWidth;
    } else {
      memosWidth = window.outerWidth;
    }
    if ((require$$0.Platform.isMobile === true || memosWidth < 875) && UseButtonToShowEditor) {
      toggleEditor(true);
    }
    if (FocusOnEditor2) {
      (_a2 = editorRef.current) == null ? void 0 : _a2.focus();
    }
  }, []);
  react.exports.useEffect(() => {
    var _a2, _b2;
    if (!editorRef.current) {
      return;
    }
    if (UseButtonToShowEditor === true && DefaultEditorLocation === "Bottom" && require$$0.Platform.isMobile === true && window.innerWidth < 875) {
      const leaves = app2.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
      let memosHeight;
      let leafView;
      if (leaves.length > 0) {
        const leaf = leaves[0];
        leafView = leaf.view.containerEl;
        memosHeight = leafView.offsetHeight;
      } else {
        leafView = document;
        memosHeight = window.innerHeight;
      }
      const divThis = createEl("img");
      const memoEditorDiv = leafView.querySelector("div[data-type='memos_view'] .view-content .memo-editor-wrapper");
      divThis.src = `${showEditorSvg}`;
      if (isEditorShown) {
        divThis.className = "memo-show-editor-button hidden";
      } else {
        divThis.className = "memo-show-editor-button";
      }
      const buttonTop = memosHeight - 200;
      const buttonLeft = window.innerWidth / 2 - 25;
      divThis.style.top = buttonTop + "px";
      divThis.style.left = buttonLeft + "px";
      divThis.onclick = function() {
        const scaleElementAni = divThis.animate([
          {
            transform: "rotate(0deg) scale(1)"
          },
          {
            transform: "rotate(60deg) scale(1.5)"
          }
        ], {
          duration: 300,
          iterations: Infinity
        });
        window.setTimeout(() => {
          var _a3, _b3;
          divThis.className = "memo-show-editor-button hidden";
          if (isEditor) {
            handleShowEditor(false);
            (_a3 = editorRef.current) == null ? void 0 : _a3.focus();
            scaleElementAni.reverse();
          } else {
            handleShowEditor();
            (_b3 = editorRef.current) == null ? void 0 : _b3.focus();
            scaleElementAni.reverse();
          }
        }, 300);
      };
      leafView.querySelector(".content-wrapper").prepend(divThis);
      const memolistScroll = leafView.querySelector(".memolist-wrapper");
      memolistScroll.onscroll = function() {
        if (isEditor && !isEditorGo) {
          isEditorGo = true;
          const scaleEditorElementAni = memoEditorDiv.animate([
            {
              transform: "scale(1)",
              opacity: 1
            },
            {
              transform: "scale(0.4)",
              opacity: 0
            }
          ], {
            duration: 300,
            iterations: 1
          });
          let scaleOneElementAni;
          window.setTimeout(() => {
            scaleOneElementAni = divThis.animate([
              {
                transform: "rotate(20deg) scale(1.5)"
              },
              {
                transform: "rotate(0deg) scale(1)"
              }
            ], {
              duration: 100,
              iterations: 1
            });
          }, 300);
          window.setTimeout(() => {
            handleShowEditor(true);
            divThis.className = "memo-show-editor-button";
          }, 300);
          window.setTimeout(() => {
            scaleOneElementAni.cancel();
            scaleEditorElementAni.reverse();
          }, 700);
        }
      };
    } else if (UseButtonToShowEditor === false && DefaultEditorLocation === "Bottom" && require$$0.Platform.isMobile === true && window.innerWidth < 875) {
      handleShowEditor(false);
      if (FocusOnEditor2) {
        (_a2 = editorRef.current) == null ? void 0 : _a2.focus();
      }
    } else {
      if (!isEditor) {
        handleShowEditor(false);
      }
      if (FocusOnEditor2) {
        (_b2 = editorRef.current) == null ? void 0 : _b2.focus();
      }
    }
  }, []);
  react.exports.useEffect(() => {
    var _a2, _b2, _c;
    if (globalState.editMemoId && globalState.editMemoId !== prevGlobalStateRef.current.editMemoId) {
      const editMemo = memoService.getMemoById(globalState.editMemoId);
      if (editMemo) {
        (_b2 = editorRef.current) == null ? void 0 : _b2.setContent((_a2 = editMemo.content) != null ? _a2 : "");
        (_c = editorRef.current) == null ? void 0 : _c.focus();
        const taskCard = editMemo.memoType.startsWith("TASK");
        if (isList !== taskCard) {
          isList = taskCard;
          toggleList(taskCard);
        }
      }
    }
    prevGlobalStateRef.current = globalState;
  }, [globalState.editMemoId]);
  react.exports.useEffect(() => {
    var _a2;
    const el = (_a2 = editorRef.current) == null ? void 0 : _a2.contentEl;
    if (!el) {
      return;
    }
    const handlePasteEvent = async (event) => {
      var _a3;
      if (event.clipboardData && event.clipboardData.files.length > 0) {
        event.preventDefault();
        const file = event.clipboardData.files[0];
        const url = await handleUploadFile(file);
        if (url) {
          (_a3 = editorRef.current) == null ? void 0 : _a3.insertText(url);
        }
      }
    };
    const handleDropEvent = async (event) => {
      var _a3;
      if (event.dataTransfer && event.dataTransfer.files.length > 0) {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        const url = await handleUploadFile(file);
        if (url) {
          (_a3 = editorRef.current) == null ? void 0 : _a3.insertText(url);
        }
      }
    };
    el.addEventListener("paste", handlePasteEvent);
    el.addEventListener("drop", handleDropEvent);
    return () => {
      el.removeEventListener("paste", handlePasteEvent);
      el.removeEventListener("drop", handleDropEvent);
    };
  }, []);
  const handleUploadFile = react.exports.useCallback(async (file) => {
    const {
      type
    } = file;
    if (!type.startsWith("image")) {
      return;
    }
    try {
      const image2 = await resourceService.upload(file);
      return `${image2}`;
    } catch (error) {
      new require$$0.Notice(error);
    }
  }, []);
  const squashEditor = () => {
    const el = editorWrapperRef.current;
    if (!el) {
      return;
    }
    el.setCssStyles({
      transformOrigin: "50% 0%"
    });
    const anim = el.animate([
      {
        transform: "scale(1, 1)",
        offset: 0,
        easing: "cubic-bezier(0.33, 1, 0.68, 1)"
      },
      {
        transform: "scale(1, 0.94)",
        offset: 0.28
      },
      {
        transform: "scale(1, 0.94)",
        offset: 0.7
      },
      {
        transform: "scale(1, 1)",
        offset: 0.76
      },
      {
        transform: "scale(1, 1)",
        offset: 1
      }
    ], {
      duration: SQUASH_TOTAL_MS
    });
    anim.onfinish = () => {
      anim.cancel();
      el.setCssStyles({
        transformOrigin: ""
      });
    };
  };
  const handleSaveBtnClick = react.exports.useCallback(async (content) => {
    var _a2, _b2;
    const {
      editMemoId,
      markMemoIds
    } = globalStateService.getState();
    content = content.replaceAll("&nbsp;", " ");
    let refLine = "";
    if (markMemoIds.length > 0) {
      refLine = markMemoIds.map((id2) => memoService.getMemoById(id2)).filter((m2) => !!m2).map((m2) => buildRefLink(m2)).join("\n");
      globalStateService.setMarkMemoId("");
    }
    if (content.trim() === "" && !refLine) {
      if (!editMemoId) {
        return;
      }
      new require$$0.Notice(t$1("Content cannot be empty"));
      return;
    }
    if (refLine) {
      content = `${refLine}
${content.trimStart()}`.trimEnd();
    }
    if (sendingRef.current) {
      return;
    }
    const finishSend = () => {
      var _a3, _b3;
      (_a3 = editorRef.current) == null ? void 0 : _a3.clear();
      (_b3 = editorRef.current) == null ? void 0 : _b3.setEditable(true);
      setEditorContentCache("");
      sendingRef.current = false;
    };
    try {
      if (editMemoId) {
        const prevMemo = memoService.getMemoById(editMemoId);
        if (prevMemo && prevMemo.content !== content.replace(/\n+$/, "")) {
          const editedMemo = await memoService.updateMemo({
            memoId: prevMemo.id,
            text: content,
            type: prevMemo.memoType,
            path: prevMemo.path,
            hasId: prevMemo.hasId
          });
          editedMemo.updatedAt = utils$1.getDateTimeString(Date.now());
          memoService.editMemo(editedMemo);
        }
        if (prevMemo && prevMemo.memoType.startsWith("TASK") !== isList) {
          await memoService.toggleMemoTaskType(prevMemo);
        }
        globalStateService.setEditMemoId("");
        finishSend();
      } else {
        sendingRef.current = true;
        (_a2 = editorRef.current) == null ? void 0 : _a2.setEditable(false);
        const target = targetDateRef.current;
        const sendContent = content.trimStart();
        const squashStart = Date.now();
        squashEditor();
        const newMemo = await memoService.createMemo(sendContent, isList, target != null ? target : void 0);
        const remaining = Math.max(0, SQUASH_LAUNCH_MS - (Date.now() - squashStart));
        window.setTimeout(() => {
          void playSendSound(appStore.getState().settingsState.settings);
        }, Math.max(0, remaining - SEND_SOUND_LEAD_MS));
        window.setTimeout(() => {
          finishSend();
          memoService.pushMemo(newMemo);
          const hideRef = appStore.getState().settingsState.settings.HideRefMemosInList;
          if (!(refLine !== "" && hideRef)) {
            locationService.clearQuery();
          }
        }, remaining);
      }
    } catch (error) {
      sendingRef.current = false;
      (_b2 = editorRef.current) == null ? void 0 : _b2.setEditable(true);
      new require$$0.Notice(t$1("Failed to save: ") + errorMessage(error), 8e3);
    }
  }, []);
  const handleCancelBtnClick = react.exports.useCallback(() => {
    var _a2, _b2, _c;
    globalStateService.setEditMemoId("");
    skipNextFocusRef.current = true;
    (_a2 = editorRef.current) == null ? void 0 : _a2.setContent("");
    setEditorContentCache("");
    (_c = (_b2 = editorRef.current) == null ? void 0 : _b2.contentEl) == null ? void 0 : _c.blur();
  }, []);
  const handleContentChange = react.exports.useCallback((content) => {
    const plainText = new DOMParser().parseFromString(content, "text/html").body.textContent;
    if ((plainText == null ? void 0 : plainText.trim()) === "") {
      content = "";
    }
    setEditorContentCache(content);
    if (!editorRef.current) {
      return;
    }
    window.setTimeout(() => {
      var _a2;
      if (skipNextFocusRef.current) {
        skipNextFocusRef.current = false;
        return;
      }
      (_a2 = editorRef.current) == null ? void 0 : _a2.focus();
    });
  }, []);
  const handleChangeStatus = () => {
    if (!editorRef.current) {
      return;
    }
    playModeSwitchSound(!isListShown);
    isList = !isList;
    toggleList(isList);
  };
  const handleShowEditor = (flag) => {
    if (!editorRef.current) {
      return;
    }
    if (isEditor || flag === true) {
      isEditor = false;
      toggleEditor(true);
    } else {
      isEditor = true;
      isEditorGo = false;
      toggleEditor(false);
    }
  };
  const handleTagTextBtnClick = react.exports.useCallback(() => {
    var _a2;
    (_a2 = editorRef.current) == null ? void 0 : _a2.toggleHashAtCursor();
  }, []);
  const handleUploadFileBtnClick = react.exports.useCallback(() => {
    const inputEl = createEl("input");
    document.body.appendChild(inputEl);
    inputEl.type = "file";
    inputEl.multiple = false;
    inputEl.accept = "image/png, image/gif, image/jpeg";
    inputEl.onchange = async () => {
      var _a2;
      if (!inputEl.files || inputEl.files.length === 0) {
        return;
      }
      const file = inputEl.files[0];
      const url = await handleUploadFile(file);
      if (url) {
        (_a2 = editorRef.current) == null ? void 0 : _a2.insertText(url);
      }
      document.body.removeChild(inputEl);
    };
    inputEl.click();
  }, []);
  const showEditStatus = Boolean(globalState.editMemoId);
  const toggleWriteDateOpen = () => setIsWriteDateOpen((v2) => !v2);
  const handleClearTargetDate = () => {
    setTargetDate(null);
    setIsWriteDateOpen(false);
  };
  const editorConfig = react.exports.useMemo(() => ({
    className: "memo-editor",
    initialContent: getEditorContentCache(),
    placeholder: isListShown ? t$1("What needs doing...") : t$1("What do you think now..."),
    showConfirmBtn: true,
    showCancelBtn: showEditStatus,
    showTools: true,
    enterToSend: EnterToSend === true,
    onConfirmBtnClick: handleSaveBtnClick,
    onCancelBtnClick: handleCancelBtnClick,
    onContentChange: handleContentChange
  }), [showEditStatus, EnterToSend, isListShown]);
  return /* @__PURE__ */ jsxs("div", {
    ref: editorWrapperRef,
    className: `memo-editor-wrapper ${showEditStatus ? "edit-ing" : ""} ${isListShown ? "task-mode" : ""} ${isEditorShown ? "hidden" : ""}`,
    children: [/* @__PURE__ */ jsx("p", {
      className: `tip-text ${showEditStatus ? "" : "hidden"}`,
      children: "Modifying..."
    }), /* @__PURE__ */ jsx(Editor, {
      ref: editorRef,
      ...editorConfig,
      tools: /* @__PURE__ */ jsxs(Fragment, {
        children: [!showEditStatus && /* @__PURE__ */ jsx("span", {
          ref: setCalAnchor,
          className: `memo-write-date-anchor ${isWriteDateOpen ? "active" : ""}`,
          title: t$1("Write to date"),
          onClick: (e) => {
            e.stopPropagation();
            toggleWriteDateOpen();
          },
          children: /* @__PURE__ */ jsx(SvgCalendar, {
            className: "action-btn write-date"
          })
        }), /* @__PURE__ */ jsx(SvgTag, {
          className: "action-btn add-tag",
          onClick: handleTagTextBtnClick
        }), /* @__PURE__ */ jsx("span", {
          ref: setRefPickAnchor,
          className: `memo-ref-pick-anchor ${isRefPickerOpen ? "active" : ""}`,
          title: t$1("Reference a memo"),
          children: /* @__PURE__ */ jsx(SvgAt, {
            className: "action-btn add-ref",
            onClick: (e) => {
              e.stopPropagation();
              setIsRefPickerOpen(!isRefPickerOpen);
            }
          })
        }), /* @__PURE__ */ jsx(SvgImage, {
          className: "action-btn file-upload",
          onClick: handleUploadFileBtnClick
        })]
      }),
      btns: /* @__PURE__ */ jsxs("span", {
        className: "list-or-task-slider",
        title: isListShown ? t$1("Task") : t$1("List"),
        children: [/* @__PURE__ */ jsx("span", {
          className: `list-or-task-thumb ${isListShown ? "to-task" : ""}`
        }), /* @__PURE__ */ jsx("span", {
          className: `list-or-task-seg ${isListShown ? "" : "active"}`,
          onClick: () => handleChangeStatus(),
          children: /* @__PURE__ */ jsx(SvgJournal, {})
        }), /* @__PURE__ */ jsx("span", {
          className: `list-or-task-seg ${isListShown ? "active" : ""}`,
          onClick: () => handleChangeStatus(),
          children: /* @__PURE__ */ jsx(SvgCheckboxActive, {})
        })]
      })
    }), markMemos.length > 0 && /* @__PURE__ */ jsxs("div", {
      className: "memo-ref-target",
      children: [/* @__PURE__ */ jsx(SvgReply, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("div", {
        className: "ref-chip-list",
        children: markMemos.map((mm) => {
          var _a2;
          return /* @__PURE__ */ jsxs("span", {
            className: "ref-chip",
            children: [/* @__PURE__ */ jsxs("span", {
              className: "ref-chip-text",
              children: [((_a2 = mm.createdAt) != null ? _a2 : "").slice(2, 16), " \xB7 ", refPreview(mm.content)]
            }), /* @__PURE__ */ jsx("span", {
              className: "ref-chip-clear",
              title: t$1("Cancel"),
              onClick: (e) => {
                e.stopPropagation();
                globalStateService.setMarkMemoId(mm.id);
              },
              children: "\u2715"
            })]
          }, mm.id);
        })
      })]
    }), !showEditStatus && targetDate && /* @__PURE__ */ jsxs("div", {
      className: "memo-write-date-target",
      onClick: toggleWriteDateOpen,
      children: [/* @__PURE__ */ jsx(SvgCalendar, {
        className: "icon-img"
      }), /* @__PURE__ */ jsxs("span", {
        className: "target-text",
        children: [t$1("Write on"), " ", targetDate.format("YYYY-MM-DD HH:mm")]
      }), /* @__PURE__ */ jsx("span", {
        className: "target-clear",
        title: t$1("Back to now"),
        onClick: (e) => {
          e.stopPropagation();
          handleClearTargetDate();
        },
        children: "\u2715"
      })]
    }), isRefPickerOpen && /* @__PURE__ */ jsx(RefMemoPicker, {
      anchorEl: refPickAnchor,
      selectedIds: (_b = globalState.markMemoIds) != null ? _b : [],
      onPick: (m2) => {
        globalStateService.setMarkMemoId(m2.id);
      },
      onClose: () => setIsRefPickerOpen(false)
    }), isWriteDateOpen && /* @__PURE__ */ jsx(WriteDatePopover, {
      anchorEl: calAnchor,
      value: targetDate,
      onSet: setTargetDate,
      onClear: handleClearTargetDate,
      onClose: () => setIsWriteDateOpen(false)
    })]
  });
};
function getEditorContentCache() {
  var _a;
  return (_a = storage.get(["editorContentCache"]).editorContentCache) != null ? _a : "";
}
function setEditorContentCache(content) {
  storage.set({
    editorContentCache: content
  });
}
var searchBar = "";
function SvgSearch(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
  }));
}
var memoCalendar = "";
const YEARS_PER_PAGE = 12;
const MemoCalendar = ({
  onClose
}) => {
  const {
    memoState: {
      memos
    },
    settingsState: {
      settings
    },
    locationState: {
      query
    }
  } = react.exports.useContext(appContext);
  const weekStart = settings.HeatMapStartDay === "monday" ? 1 : 0;
  const [level, setLevel] = react.exports.useState("month");
  const [anchor, setAnchor] = react.exports.useState(() => require$$0.moment().startOf("month"));
  const [yearsPageStart, setYearsPageStart] = react.exports.useState(() => Math.floor(require$$0.moment().year() / YEARS_PER_PAGE) * YEARS_PER_PAGE);
  const counts = react.exports.useMemo(() => {
    var _a, _b, _c;
    const days = /* @__PURE__ */ new Map();
    const months = /* @__PURE__ */ new Map();
    const years = /* @__PURE__ */ new Map();
    for (const memo2 of memos) {
      if (memo2.isDeleted || memo2.linkId)
        continue;
      const timestamp = utils$1.getTimeStampByDate(memo2.createdAt);
      if (!timestamp)
        continue;
      const date = require$$0.moment(timestamp);
      const dayKey = date.format("YYYY-MM-DD");
      const monthKey = date.format("YYYY-MM");
      const yearKey = date.format("YYYY");
      days.set(dayKey, ((_a = days.get(dayKey)) != null ? _a : 0) + 1);
      months.set(monthKey, ((_b = months.get(monthKey)) != null ? _b : 0) + 1);
      years.set(yearKey, ((_c = years.get(yearKey)) != null ? _c : 0) + 1);
    }
    return {
      days,
      months,
      years
    };
  }, [memos]);
  const duration = query.duration && query.duration.from < query.duration.to ? query.duration : null;
  const applyRange = react.exports.useCallback((from, to) => {
    if (!["/", "/recycle"].includes(locationService.getState().pathname)) {
      locationService.setPathname("/");
    }
    locationService.setFromAndToQuery(from.valueOf(), to.valueOf());
    onClose();
  }, [onClose]);
  const applyDay = (day) => applyRange(day.clone().startOf("day"), day.clone().endOf("day"));
  const applyMonth = (year, monthIndex) => {
    const start2 = require$$0.moment([year, monthIndex, 1]);
    applyRange(start2, start2.clone().endOf("month"));
  };
  const applyYear = (year) => {
    const start2 = require$$0.moment([year, 0, 1]);
    applyRange(start2, start2.clone().endOf("year"));
  };
  const dayInRange = (day) => {
    if (!duration)
      return false;
    const start2 = day.clone().startOf("day").valueOf();
    const end2 = day.clone().endOf("day").valueOf();
    return end2 >= duration.from && start2 <= duration.to;
  };
  const monthInRange = (year, monthIndex) => {
    if (!duration)
      return false;
    const start2 = require$$0.moment([year, monthIndex, 1]);
    return start2.clone().endOf("month").valueOf() >= duration.from && start2.valueOf() <= duration.to;
  };
  const yearInRange = (year) => {
    if (!duration)
      return false;
    const start2 = require$$0.moment([year, 0, 1]);
    return start2.clone().endOf("year").valueOf() >= duration.from && start2.valueOf() <= duration.to;
  };
  const heatClass = (count, max2) => count > 0 && max2 > 0 ? ` memo-cal-heat-${Math.min(4, Math.ceil(count / max2 * 4))}` : "";
  const shiftPage = (dir) => {
    if (level === "month") {
      setAnchor((current) => current.clone().add(dir, "month"));
    } else if (level === "year") {
      setAnchor((current) => current.clone().add(dir, "year"));
    } else {
      setYearsPageStart((current) => current + dir * YEARS_PER_PAGE);
    }
  };
  const handleTitleClick = () => {
    if (level === "month") {
      setLevel("year");
    } else if (level === "year") {
      setYearsPageStart(Math.floor(anchor.year() / YEARS_PER_PAGE) * YEARS_PER_PAGE);
      setLevel("years");
    }
  };
  const titleText = level === "month" ? anchor.format("MMMM YYYY") : level === "year" ? String(anchor.year()) : `${yearsPageStart} \u2013 ${yearsPageStart + YEARS_PER_PAGE - 1}`;
  const renderMonthView = () => {
    var _a;
    const monthStart = anchor.clone().startOf("month");
    const monthPrefix = anchor.format("YYYY-MM");
    const daysInMonth = anchor.daysInMonth();
    let monthMax = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      monthMax = Math.max(monthMax, (_a = counts.days.get(`${monthPrefix}-${String(d).padStart(2, "0")}`)) != null ? _a : 0);
    }
    const offset2 = (monthStart.day() - weekStart + 7) % 7;
    const cells = [];
    for (let i = 0; i < offset2; i++)
      cells.push(null);
    for (let d = 1; d <= daysInMonth; d++)
      cells.push(anchor.clone().date(d));
    while (cells.length < 42)
      cells.push(null);
    return /* @__PURE__ */ jsxs(Fragment, {
      children: [/* @__PURE__ */ jsx("div", {
        className: "memo-cal-weekdays",
        children: [0, 1, 2, 3, 4, 5, 6].map((i) => /* @__PURE__ */ jsx("span", {
          children: t$1("weekDaysShort")[(weekStart + i) % 7]
        }, i))
      }), /* @__PURE__ */ jsx("div", {
        className: "memo-cal-days",
        children: cells.map((day, idx) => {
          var _a2;
          if (!day) {
            return /* @__PURE__ */ jsx("span", {
              className: "memo-cal-day empty"
            }, `empty-${idx}`);
          }
          const count = (_a2 = counts.days.get(day.format("YYYY-MM-DD"))) != null ? _a2 : 0;
          const classes = ["memo-cal-day", heatClass(count, monthMax), day.isSame(require$$0.moment(), "day") ? "today" : "", dayInRange(day) ? "in-range" : ""].filter(Boolean).join(" ");
          return /* @__PURE__ */ jsxs("button", {
            type: "button",
            className: classes,
            onClick: () => applyDay(day),
            children: [/* @__PURE__ */ jsx("span", {
              className: "memo-cal-day-num",
              children: day.date()
            }), count > 0 ? /* @__PURE__ */ jsx("span", {
              className: "memo-cal-day-count",
              children: count
            }) : null]
          }, day.format("YYYY-MM-DD"));
        })
      })]
    });
  };
  const renderYearView = () => {
    const year = anchor.year();
    const months = Array.from({
      length: 12
    }, (_, index) => {
      var _a;
      const key = require$$0.moment([year, index, 1]).format("YYYY-MM");
      return {
        index,
        key,
        name: require$$0.moment().month(index).format("MMM"),
        count: (_a = counts.months.get(key)) != null ? _a : 0
      };
    });
    const yearMax = Math.max(0, ...months.map((m2) => m2.count));
    return /* @__PURE__ */ jsx("div", {
      className: "memo-cal-tiles",
      children: months.map((m2) => {
        const classes = ["memo-cal-tile", heatClass(m2.count, yearMax), monthInRange(year, m2.index) ? "in-range" : ""].filter(Boolean).join(" ");
        return /* @__PURE__ */ jsxs("div", {
          className: classes,
          onClick: () => {
            setAnchor(require$$0.moment([year, m2.index, 1]));
            setLevel("month");
          },
          children: [/* @__PURE__ */ jsx("span", {
            className: "memo-cal-tile-label",
            children: m2.name
          }), m2.count > 0 ? /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "memo-cal-tile-count",
            title: t$1("Filter this month"),
            onClick: (event) => {
              event.stopPropagation();
              applyMonth(year, m2.index);
            },
            children: m2.count
          }) : null]
        }, m2.key);
      })
    });
  };
  const renderYearsView = () => {
    const years = Array.from({
      length: YEARS_PER_PAGE
    }, (_, i) => {
      var _a;
      const year = yearsPageStart + i;
      return {
        year,
        count: (_a = counts.years.get(String(year))) != null ? _a : 0
      };
    });
    const yearsMax = Math.max(0, ...years.map((y2) => y2.count));
    return /* @__PURE__ */ jsx("div", {
      className: "memo-cal-tiles",
      children: years.map((item) => {
        const classes = ["memo-cal-tile", heatClass(item.count, yearsMax), yearInRange(item.year) ? "in-range" : ""].filter(Boolean).join(" ");
        return /* @__PURE__ */ jsxs("div", {
          className: classes,
          onClick: () => {
            setAnchor(require$$0.moment([item.year, 0, 1]));
            setLevel("year");
          },
          children: [/* @__PURE__ */ jsx("span", {
            className: "memo-cal-tile-label",
            children: item.year
          }), item.count > 0 ? /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "memo-cal-tile-count",
            title: t$1("Filter this year"),
            onClick: (event) => {
              event.stopPropagation();
              applyYear(item.year);
            },
            children: item.count
          }) : null]
        }, item.year);
      })
    });
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "memo-calendar-popover",
    children: [/* @__PURE__ */ jsxs("div", {
      className: "memo-cal-header",
      children: [/* @__PURE__ */ jsx("button", {
        type: "button",
        className: "memo-cal-nav",
        onClick: () => shiftPage(-1),
        children: /* @__PURE__ */ jsx(SvgArrowLeft, {
          className: "icon-img"
        })
      }), /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "memo-cal-title",
        onClick: handleTitleClick,
        children: titleText
      }), /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "memo-cal-nav",
        onClick: () => shiftPage(1),
        children: /* @__PURE__ */ jsx(SvgArrowRight, {
          className: "icon-img"
        })
      })]
    }), level === "month" ? renderMonthView() : level === "year" ? renderYearView() : renderYearsView()]
  });
};
const SearchBar = () => {
  const {
    locationState: {
      query: {
        filter
      }
    },
    queryState: {
      queries
    }
  } = react.exports.useContext(appContext);
  const [isSearchBarShow, toggleSearchbar] = useToggle(false);
  const [quickOpen, toggleQuick] = useToggle(false);
  const [calendarOpen, toggleCalendar] = useToggle(false);
  const [quickEditMode, toggleQuickEditMode] = useToggle(false);
  const wrapperRef = react.exports.useRef(null);
  const quickQueries = queries.filter((q2) => q2.showIn === "quick");
  react.exports.useEffect(() => {
    if (!quickOpen && !calendarOpen) {
      return;
    }
    const closePanels = () => {
      toggleQuick(false);
      toggleCalendar(false);
      toggleQuickEditMode(false);
    };
    const handleClickOutside = (event) => {
      var _a;
      if (!((_a = wrapperRef.current) == null ? void 0 : _a.contains(event.target))) {
        closePanels();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closePanels();
      }
    };
    window.addEventListener("click", handleClickOutside, {
      capture: true
    });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleClickOutside, {
        capture: true
      });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [quickOpen, calendarOpen]);
  const handleTextQueryInput = (event) => {
    const text = event.currentTarget.value;
    if (!text.contains(" -time: ")) {
      locationService.setTextQuery(text);
      return;
    }
    const time = text.split(" -time: ")[1];
    const times = time.length > 10 ? time.match(/\d{4}-\d{2}-\d{2}/g) : null;
    if (times === null || times === void 0) {
      locationService.setTextQuery(text.split(" -time: ")[0]);
      return;
    }
    if (times.length === 1) {
      const startMoment = require$$0.moment(times[0]);
      locationService.setTimeQuery({
        from: startMoment.startOf("day").valueOf(),
        to: startMoment.endOf("day").valueOf()
      });
    } else if (times.length === 2) {
      const startMoment = require$$0.moment(times[0]);
      const endMoment = require$$0.moment(times[1]);
      locationService.setTimeQuery({
        from: startMoment.startOf("day").valueOf(),
        to: endMoment.endOf("day").valueOf()
      });
    }
    locationService.setTextQuery(text.split(" -time: ")[0]);
    return;
  };
  const mouseIn = () => {
    toggleSearchbar(true);
  };
  const mouseOut = () => {
    toggleSearchbar(false);
  };
  const handleQuickItemClick = (queryId) => {
    if (quickEditMode) {
      toggleQuick(false);
      toggleQuickEditMode(false);
      showCreateQueryDialog(queryId);
      return;
    }
    const quickQuery = queryService.getQueryById(queryId);
    if (quickQuery == null ? void 0 : quickQuery.random) {
      let filters;
      try {
        const parsed = JSON.parse(quickQuery.querystring);
        if (Array.isArray(parsed))
          filters = parsed;
      } catch {
      }
      showRandomMemoDialog({
        title: quickQuery.title,
        filters
      });
      toggleQuick(false);
      return;
    }
    if (filter === queryId) {
      locationService.setMemoFilter("");
    } else {
      locationService.setMemoFilter(queryId);
    }
    toggleQuick(false);
  };
  const handleQuickBtnClick = () => {
    const next = !quickOpen;
    toggleQuick(next);
    if (next) {
      toggleCalendar(false);
    } else {
      toggleQuickEditMode(false);
    }
  };
  const handleCalendarBtnClick = () => {
    const next = !calendarOpen;
    toggleCalendar(next);
    if (next) {
      toggleQuick(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "search-bar-container",
    ref: wrapperRef,
    children: [/* @__PURE__ */ jsxs("div", {
      className: "search-bar-inputer",
      children: [/* @__PURE__ */ jsx(SvgSearch, {
        className: "icon-img"
      }), /* @__PURE__ */ jsx("input", {
        className: "text-input",
        type: "text",
        onMouseOver: mouseIn,
        onMouseOut: mouseOut,
        placeholder: isSearchBarShow ? t$1("Type Here") : "",
        onChange: handleTextQueryInput
      })]
    }), /* @__PURE__ */ jsx("button", {
      type: "button",
      className: `search-tool-btn${quickOpen ? " active" : ""}`,
      title: t$1("Quick filter"),
      onClick: handleQuickBtnClick,
      children: /* @__PURE__ */ jsx(SvgFilter, {
        className: "icon-img"
      })
    }), /* @__PURE__ */ jsx("button", {
      type: "button",
      className: `search-tool-btn${calendarOpen ? " active" : ""}`,
      title: t$1("Calendar"),
      onClick: handleCalendarBtnClick,
      children: /* @__PURE__ */ jsx(SvgCalendar, {
        className: "icon-img"
      })
    }), quickOpen && /* @__PURE__ */ jsx("div", {
      className: "quickly-action-wrapper",
      children: /* @__PURE__ */ jsxs("div", {
        className: "quickly-action-container",
        children: [/* @__PURE__ */ jsxs("div", {
          className: "quick-panel-header",
          children: [/* @__PURE__ */ jsx("p", {
            className: "title-text",
            children: quickEditMode ? t$1("EDIT QUERY") : t$1("Quick filter")
          }), /* @__PURE__ */ jsxs("div", {
            className: "quick-panel-actions",
            children: [/* @__PURE__ */ jsx("button", {
              type: "button",
              className: `quick-icon-btn${quickEditMode ? " active" : ""}`,
              title: t$1("EDIT QUERY"),
              onClick: () => toggleQuickEditMode(!quickEditMode),
              children: /* @__PURE__ */ jsx(SvgEdit, {
                className: "icon-img"
              })
            }), /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "quick-icon-btn",
              title: t$1("CREATE QUERY"),
              onClick: () => {
                toggleQuick(false);
                showCreateQueryDialog(void 0, "quick");
              },
              children: "+"
            })]
          })]
        }), /* @__PURE__ */ jsxs("div", {
          className: `quick-items${quickEditMode ? " edit-mode" : ""}`,
          children: [quickQueries.map((q2) => /* @__PURE__ */ jsxs("button", {
            type: "button",
            className: `quick-item${filter === q2.id ? " selected" : ""}`,
            title: quickEditMode ? t$1("EDIT QUERY") : void 0,
            onClick: () => handleQuickItemClick(q2.id),
            children: [q2.random ? /* @__PURE__ */ jsx(SvgCasino, {
              className: "icon-img"
            }) : null, q2.title]
          }, q2.id)), quickQueries.length === 0 && /* @__PURE__ */ jsx("p", {
            className: "quick-empty",
            children: t$1("No quick filters yet")
          })]
        })]
      })
    }), calendarOpen && /* @__PURE__ */ jsx(MemoCalendar, {
      onClose: () => toggleCalendar(false)
    })]
  });
};
var memosHeader = "";
function SvgMenu(props) {
  return /* @__PURE__ */ react.exports.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    height: "24px",
    viewBox: "0 0 24 24",
    width: "24px",
    fill: "#37352f",
    ...props
  }, /* @__PURE__ */ react.exports.createElement("path", {
    d: "M0 0h24v24H0V0z",
    fill: "none"
  }), /* @__PURE__ */ react.exports.createElement("path", {
    d: "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"
  }));
}
const MemosHeader = () => {
  const {
    locationState: {
      query: {
        filter
      }
    },
    globalState: {
      isMobileView
    },
    queryState: {
      queries
    }
  } = react.exports.useContext(appContext);
  const [titleText, setTitleText] = react.exports.useState("Rememo");
  react.exports.useEffect(() => {
    const query = queryService.getQueryById(filter);
    if (query) {
      setTitleText(query.title);
    } else {
      setTitleText("Rememo");
    }
  }, [filter, queries]);
  const handleMemoTextClick = react.exports.useCallback(() => {
    memoService.fetchAllMemos().catch(() => {
    });
  }, []);
  const handleShowSidebarBtnClick = react.exports.useCallback(() => {
    globalStateService.setShowSiderbarInMobileView(true);
  }, []);
  return /* @__PURE__ */ jsxs("div", {
    className: "section-header-container memos-header-container",
    children: [/* @__PURE__ */ jsxs("div", {
      className: "title-text",
      onClick: handleMemoTextClick,
      children: [/* @__PURE__ */ jsx(Only, {
        when: isMobileView,
        children: /* @__PURE__ */ jsx("button", {
          className: "action-btn",
          onClick: handleShowSidebarBtnClick,
          children: /* @__PURE__ */ jsx(SvgMenu, {
            className: "icon-img"
          })
        })
      }), /* @__PURE__ */ jsx("span", {
        className: "normal-text",
        children: titleText
      })]
    }), /* @__PURE__ */ jsx(SearchBar, {})]
  });
};
var memoFilter = "";
const MemoFilter = () => {
  const {
    locationState: {
      query
    }
  } = react.exports.useContext(appContext);
  const {
    tag: tagQuery,
    duration,
    type: memoType,
    text: textQuery,
    filter
  } = query;
  const queryFilter = queryService.getQueryById(filter);
  const showFilter = Boolean(tagQuery || duration && duration.from < duration.to || memoType || textQuery || queryFilter);
  return /* @__PURE__ */ jsx("div", {
    className: `filter-query-container ${showFilter ? "" : "hidden"}`,
    children: /* @__PURE__ */ jsxs("div", {
      className: "filter-query",
      children: [/* @__PURE__ */ jsxs("span", {
        className: "tip-text",
        children: [t$1("FILTER"), ": "]
      }), /* @__PURE__ */ jsxs("div", {
        className: "filter-item-container " + (queryFilter ? "" : "hidden"),
        onClick: () => {
          locationService.setMemoFilter("");
        },
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F516}"
        }), " ", queryFilter == null ? void 0 : queryFilter.title]
      }), /* @__PURE__ */ jsxs("div", {
        className: "filter-item-container " + (tagQuery ? "" : "hidden"),
        onClick: () => {
          locationService.setTagQuery("");
        },
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F3F7}\uFE0F"
        }), " ", tagQuery]
      }), /* @__PURE__ */ jsxs("div", {
        className: "filter-item-container " + (memoType ? "" : "hidden"),
        onClick: () => {
          locationService.setMemoTypeQuery("");
        },
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F4E6}"
        }), " ", getTextWithMemoType(memoType)]
      }), duration && duration.from < duration.to ? /* @__PURE__ */ jsxs("div", {
        className: "filter-item-container",
        onClick: () => {
          locationService.setFromAndToQuery(0, 0);
        },
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F5D3}\uFE0F"
        }), " ", require$$0.moment(duration.from, "x").format("YYYY/MM/DD"), !require$$0.moment(duration.from, "x").isSame(require$$0.moment(duration.to, "x"), "day") ? /* @__PURE__ */ jsxs(Fragment, {
          children: [" ", t$1("to"), " ", require$$0.moment(duration.to, "x").format("YYYY/MM/DD")]
        }) : null]
      }) : null, /* @__PURE__ */ jsxs("div", {
        className: "filter-item-container " + (textQuery ? "" : "hidden"),
        onClick: () => {
          locationService.setTextQuery("");
        },
        children: [/* @__PURE__ */ jsx("span", {
          className: "icon-text",
          children: "\u{1F50D}"
        }), " ", textQuery]
      })]
    })
  });
};
var memolist = "";
var pagination = "";
const Pagination = ({
  currentPage,
  totalPages,
  onPageChange
}) => {
  if (totalPages <= 1)
    return null;
  const renderPageNumbers = () => {
    const pages = [];
    const showEllipsis = totalPages > 7;
    if (showEllipsis) {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push("ellipsis");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push("ellipsis");
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push("ellipsis");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("ellipsis");
        pages.push(totalPages);
      }
    } else {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    }
    return pages.map((page, index) => {
      if (page === "ellipsis") {
        return /* @__PURE__ */ jsx("span", {
          className: "ellipsis",
          children: "..."
        }, `ellipsis-${index}`);
      }
      return /* @__PURE__ */ jsx("button", {
        className: `page-number ${currentPage === page ? "active" : ""}`,
        onClick: () => onPageChange(page),
        children: page
      }, page);
    });
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "pagination-container",
    children: [/* @__PURE__ */ jsx("button", {
      className: "nav-button",
      onClick: () => onPageChange(currentPage - 1),
      disabled: currentPage === 1,
      children: t$1("Previous page")
    }), /* @__PURE__ */ jsx("div", {
      className: "page-numbers",
      children: renderPageNumbers()
    }), /* @__PURE__ */ jsx("button", {
      className: "nav-button",
      onClick: () => onPageChange(currentPage + 1),
      disabled: currentPage === totalPages,
      children: t$1("Next page")
    })]
  });
};
const ITEMS_PER_PAGE = 10;
const MemoList = () => {
  const {
    locationState: {
      query
    },
    memoState: {
      memos
    },
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  const [currentPage, setCurrentPage] = react.exports.useState(1);
  const [isFetching, setFetchStatus] = react.exports.useState(true);
  const [legacyRows, setLegacyRows] = react.exports.useState(() => legacySignal.total());
  react.exports.useEffect(() => legacySignal.subscribe(() => setLegacyRows(legacySignal.total())), []);
  const wrapperElement = react.exports.useRef(null);
  const layoutSnapRef = react.exports.useRef({
    keys: [],
    tops: []
  });
  const lastInsertAnimRef = react.exports.useRef(0);
  const {
    tag: tagQuery,
    duration,
    type: memoContentType,
    text: textQuery,
    filter: queryId
  } = query;
  const queryFilter = queryService.getQueryById(queryId);
  const showMemoFilter = Boolean(tagQuery || duration && duration.from < duration.to || memoContentType || textQuery || queryFilter);
  const shownMemos = showMemoFilter || queryFilter || settings.HideDoneTasks ? memos.filter((memo2) => {
    var _a, _b, _c;
    let shouldShow = true;
    if (memo2.isDeleted) {
      shouldShow = false;
    }
    if (memo2.memoType !== void 0) {
      if (settings.HideDoneTasks && memo2.memoType === "TASK-DONE") {
        shouldShow = false;
      }
    }
    if (memo2.linkId) {
      shouldShow = false;
    }
    if (queryFilter) {
      const filters = JSON.parse(queryFilter.querystring);
      if (Array.isArray(filters)) {
        shouldShow = checkShouldShowMemoWithFilters(memo2, filters);
      }
    }
    if (tagQuery) {
      const tagsSet = /* @__PURE__ */ new Set();
      for (const t2 of Array.from((_a = memo2.content.match(TAG_REG)) != null ? _a : [])) {
        const tag = t2.replace(TAG_REG, "$1").trim();
        const items = tag.split("/");
        let temp = "";
        for (const i of items) {
          temp += i;
          tagsSet.add(temp);
          temp += "/";
        }
      }
      for (const t2 of Array.from((_b = memo2.content.match(NOP_FIRST_TAG_REG)) != null ? _b : [])) {
        const tag = t2.replace(NOP_FIRST_TAG_REG, "$1").trim();
        const items = tag.split("/");
        let temp = "";
        for (const i of items) {
          temp += i;
          tagsSet.add(temp);
          temp += "/";
        }
      }
      for (const t2 of Array.from((_c = memo2.content.match(FIRST_TAG_REG)) != null ? _c : [])) {
        const tag = t2.replace(FIRST_TAG_REG, "$2").trim();
        const items = tag.split("/");
        let temp = "";
        for (const i of items) {
          temp += i;
          tagsSet.add(temp);
          temp += "/";
        }
      }
      if (!tagsSet.has(tagQuery)) {
        shouldShow = false;
      }
    }
    if (duration && duration.from < duration.to && (utils$1.getTimeStampByDate(memo2.createdAt) < duration.from || utils$1.getTimeStampByDate(memo2.createdAt) > duration.to)) {
      shouldShow = false;
    }
    if (memoContentType) {
      if (memoContentType === "NOT_TAGGED" && (memo2.content.match(TAG_REG) !== null || memo2.content.match(NOP_FIRST_TAG_REG) !== null)) {
        shouldShow = false;
      } else if (memoContentType === "LINKED" && memo2.content.match(LINK_REG) === null) {
        shouldShow = false;
      } else if (memoContentType === "IMAGED" && memo2.content.match(IMAGE_URL_REG) === null) {
        shouldShow = false;
      } else if (memoContentType === "CONNECTED" && memo2.content.match(MEMO_LINK_REG) === null) {
        shouldShow = false;
      }
    }
    if (textQuery && !memo2.content.toLowerCase().includes(textQuery.toLowerCase())) {
      shouldShow = false;
    }
    return shouldShow;
  }) : memos.filter((memo2) => {
    return !memo2.linkId && !memo2.isDeleted && !(settings.HideRefMemosInList && hasMemoReferences(memo2.content));
  });
  const totalPages = Math.ceil(shownMemos.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedMemos = shownMemos.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const handlePageChange = (page) => {
    var _a;
    setCurrentPage(page);
    (_a = wrapperElement.current) == null ? void 0 : _a.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };
  react.exports.useEffect(() => {
    setCurrentPage(1);
  }, [query, shownMemos.length]);
  react.exports.useEffect(() => {
    if (memoService.isInitialized) {
      setFetchStatus(false);
    } else {
      window.setTimeout(() => {
        const silent = memoService.getState().memos.length > 0;
        memoService.fetchAllMemos({
          silent
        }).then(() => {
          setFetchStatus(false);
        }).catch(() => {
          new require$$0.Notice(t$1("Fetch Error"));
        });
      }, 400);
    }
    dailyNotesService.getMyAllDailyNotes().then(() => {
      setFetchStatus(false);
    }).catch(() => {
      new require$$0.Notice("\u{1F62D} Failed to fetch daily notes");
    });
    dailyNotesService.getState();
    memoService.getState();
  }, []);
  react.exports.useEffect(() => {
    var _a;
    (_a = wrapperElement.current) == null ? void 0 : _a.scrollTo({
      top: 0
    });
  }, [query]);
  react.exports.useLayoutEffect(() => {
    var _a, _b, _c;
    const container = wrapperElement.current;
    if (!container) {
      return;
    }
    const cards = Array.from(container.querySelectorAll(".memo-wrapper"));
    const getMemoId = (el) => {
      var _a2, _b2;
      return (_b2 = (_a2 = /(?:^|\s)memos-([^\s]+)/.exec(el.className)) == null ? void 0 : _a2[1]) != null ? _b2 : "";
    };
    const keys = cards.map(getMemoId);
    const prev = layoutSnapRef.current;
    const containerTop = container.getBoundingClientRect().top;
    const tops = cards.map((c) => c.getBoundingClientRect().top - containerTop);
    const firstIsNew = prev.keys.length > 0 && keys[0] !== prev.keys[0] && !prev.keys.includes(keys[0]);
    const lengthOk = keys.length === prev.keys.length + 1 || keys.length === prev.keys.length;
    const tailIsPrevHead = lengthOk && keys.slice(1).join("|") === prev.keys.slice(0, keys.length - 1).join("|");
    const isTopInsert = firstIsNew && lengthOk && tailIsPrevHead && Date.now() - lastInsertAnimRef.current > 2500;
    if (isTopInsert) {
      lastInsertAnimRef.current = Date.now();
      cards.forEach((card, idx) => {
        var _a2;
        if (idx === 0) {
          return;
        }
        const delta = ((_a2 = prev.tops[idx - 1]) != null ? _a2 : 0) - tops[idx];
        if (Math.abs(delta) > 1) {
          const anim = card.animate([{
            transform: `translateY(${delta}px)`
          }, {
            transform: "none"
          }], {
            duration: 120,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)"
          });
          anim.onfinish = () => anim.cancel();
        }
      });
      const first = cards[0];
      const reduceMotion = (_c = (_b = (_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : _b.matches) != null ? _c : false;
      if (first) {
        if (reduceMotion) {
          const anim = first.animate([{
            opacity: 0
          }, {
            opacity: 1
          }], {
            duration: 140,
            easing: "ease-out"
          });
          anim.onfinish = () => anim.cancel();
        } else {
          const anim = first.animate([{
            transform: "translateY(-150px) rotate(1.5deg)",
            opacity: 0,
            offset: 0
          }, {
            transform: "translateY(14px) rotate(-0.8deg)",
            opacity: 1,
            offset: 0.45
          }, {
            transform: "translateY(-7px) rotate(0.4deg)",
            opacity: 1,
            offset: 0.66
          }, {
            transform: "translateY(3px) rotate(-0.2deg)",
            opacity: 1,
            offset: 0.83
          }, {
            transform: "translateY(0px) rotate(0deg)",
            opacity: 1,
            offset: 1
          }], {
            duration: 260,
            easing: "cubic-bezier(0.25, 0.7, 0.3, 1)"
          });
          anim.onfinish = () => anim.cancel();
        }
        if (!reduceMotion) {
          const flash = createSpan();
          flash.className = "memo-new-flash";
          flash.setAttribute("aria-hidden", "true");
          first.appendChild(flash);
          const flashAnim = flash.animate([{
            opacity: 0,
            offset: 0
          }, {
            opacity: 1,
            offset: 0.12
          }, {
            opacity: 0,
            offset: 1
          }], {
            duration: 900,
            delay: 140,
            easing: "ease-out"
          });
          flashAnim.onfinish = () => {
            flashAnim.cancel();
            flash.remove();
          };
        }
      }
    }
    let removalAt = -1;
    if (prev.keys.length > 0 && keys.length === prev.keys.length - 1) {
      let j = 0;
      let missing = -1;
      let okSeq = true;
      for (let i = 0; i < prev.keys.length; i++) {
        if (j < keys.length && prev.keys[i] === keys[j]) {
          j++;
        } else if (missing === -1) {
          missing = i;
        } else {
          okSeq = false;
          break;
        }
      }
      if (okSeq && j === keys.length) {
        removalAt = missing;
      }
    }
    if (removalAt >= 0) {
      cards.forEach((card, idx) => {
        var _a2;
        const prevIdx = idx < removalAt ? idx : idx + 1;
        const delta = ((_a2 = prev.tops[prevIdx]) != null ? _a2 : 0) - tops[idx];
        if (Math.abs(delta) > 1) {
          const anim = card.animate([{
            transform: `translateY(${delta}px)`
          }, {
            transform: "none"
          }], {
            duration: 160,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)"
          });
          anim.onfinish = () => anim.cancel();
        }
      });
    }
    layoutSnapRef.current = {
      keys,
      tops
    };
  });
  const handleMemoListClick = react.exports.useCallback((event) => {
    const {
      workspace
    } = appStore.getState().dailyNotesState.app;
    const targetEl = event.target;
    if (targetEl.tagName === "SPAN" && targetEl.className === "tag-span") {
      const tagName = targetEl.innerText.slice(1);
      const currTagQuery = locationService.getState().query.tag;
      if (currTagQuery === tagName) {
        locationService.setTagQuery("");
      } else {
        locationService.setTagQuery(tagName);
      }
    } else if (targetEl.tagName === "A" && targetEl.className === "internal-link") {
      const sourcePath = targetEl.getAttribute("data-filepath") || "";
      if (sourcePath) {
        if (require$$0.Platform.isMobile) {
          void workspace.openLinkText(sourcePath, sourcePath, false);
        } else {
          void workspace.openLinkText(sourcePath, sourcePath, true);
        }
      }
    }
  }, []);
  const statusKind = isFetching ? "is-fetching" : shownMemos.length === 0 ? "is-empty" : showMemoFilter ? "" : currentPage === totalPages ? "is-end" : "";
  const statusText = statusKind === "is-fetching" ? t$1("Fetching data...") : statusKind === "is-empty" ? t$1("Noooop!") : statusKind === "is-end" ? t$1("All Data is Loaded \u{1F389}") : "";
  return /* @__PURE__ */ jsxs("div", {
    className: `memolist-wrapper ${isFetching ? "" : "completed"}`,
    onClick: handleMemoListClick,
    ref: wrapperElement,
    children: [!isFetching && legacyRows > 0 && /* @__PURE__ */ jsxs("div", {
      className: "legacy-hint",
      children: [/* @__PURE__ */ jsx("p", {
        className: "legacy-hint-title",
        children: t$1("Your old memos are still here")
      }), /* @__PURE__ */ jsx("p", {
        className: "legacy-hint-body",
        children: tf$1("This vault contains {n} memo lines in the old Memos format, which Rememo does not render yet. Nothing is lost \u2014 run the data health check to convert them into card blocks.", {
          n: legacyRows
        })
      }), /* @__PURE__ */ jsx("button", {
        className: "legacy-hint-btn",
        onClick: () => locationService.pushHistory("/audit"),
        children: t$1("Open data health check")
      })]
    }), paginatedMemos.map((memo2) => /* @__PURE__ */ jsx(Memo, {
      memo: memo2
    }, `${memo2.id}-${memo2.updatedAt}`)), statusText && !(legacyRows > 0 && statusKind === "is-empty") && /* @__PURE__ */ jsx("div", {
      className: "status-text-container",
      children: /* @__PURE__ */ jsx("p", {
        className: `status-text ${statusKind}`,
        children: statusText
      })
    }), !isFetching && totalPages > 1 && /* @__PURE__ */ jsx(Pagination, {
      currentPage,
      totalPages,
      onPageChange: handlePageChange
    })]
  });
};
function Memos$1() {
  const {
    settingsState: {
      settings
    }
  } = react.exports.useContext(appContext);
  if (require$$0.Platform.isMobile && settings.DefaultEditorLocation === "Bottom") {
    return /* @__PURE__ */ jsxs(Fragment, {
      children: [/* @__PURE__ */ jsx(MemosHeader, {}), /* @__PURE__ */ jsx(MemoFilter, {}), /* @__PURE__ */ jsx(MemoList, {}), /* @__PURE__ */ jsx(MemoEditor, {})]
    });
  } else {
    return /* @__PURE__ */ jsxs(Fragment, {
      children: [/* @__PURE__ */ jsx(MemosHeader, {}), /* @__PURE__ */ jsx(MemoEditor, {}), /* @__PURE__ */ jsx(MemoFilter, {}), /* @__PURE__ */ jsx(MemoList, {})]
    });
  }
}
const DeletedMemo = (props) => {
  var _a;
  const {
    memo: propsMemo,
    handleDeletedMemoAction
  } = props;
  const showSeconds = appStore.getState().settingsState.settings.TimeFormat !== "HH:mm";
  const parseDeletedAt = (value) => /^\d{14}$/.test(value) ? require$$0.moment(value, "YYYYMMDDHHmmss") : require$$0.moment(value, "YYYY-MM-DD HH:mm:ss");
  const deletedAtStr = propsMemo.deletedAt ? parseDeletedAt(propsMemo.deletedAt).format(showSeconds ? "YYYY/MM/DD HH:mm:ss" : "YYYY/MM/DD HH:mm") : utils$1.getDateTimeString(Date.now(), showSeconds);
  const memo2 = {
    ...propsMemo,
    createdAtStr: utils$1.getDateTimeString(propsMemo.createdAt, showSeconds),
    deletedAtStr
  };
  const [showConfirmDeleteBtn, toggleConfirmDeleteBtn] = useToggle(false);
  const rootRef = react.exports.useRef(null);
  const [menuOpen, setMenuOpen] = react.exports.useState(false);
  react.exports.useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handleMouseDown = (e) => {
      const target = e.target;
      if (rootRef.current && !rootRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);
  const handleMoreMenuClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen((v2) => !v2);
  };
  const handleMoreActionClick = (e) => {
    const el = e.target;
    if (!el.closest(".delete-btn")) {
      setMenuOpen(false);
    }
  };
  const animateOut = (up) => {
    const el = rootRef.current;
    if (!el) {
      return Promise.resolve();
    }
    const anim = el.animate(up ? [{
      transform: "none",
      opacity: 1,
      offset: 0
    }, {
      transform: "translateY(-8px)",
      opacity: 1,
      offset: 0.4
    }, {
      transform: "translateY(-20px)",
      opacity: 0,
      offset: 1
    }] : [{
      transform: "none",
      opacity: 1,
      offset: 0
    }, {
      transform: "translateY(8px)",
      opacity: 1,
      offset: 0.3
    }, {
      transform: "translateY(20px)",
      opacity: 0,
      offset: 1
    }], {
      duration: 200,
      easing: "ease-in"
    });
    return anim.finished.catch(() => void 0);
  };
  const handleDeleteMemoClick = async () => {
    if (showConfirmDeleteBtn) {
      try {
        await animateOut(false);
        await memoService.deleteMemoById(memo2.id, memo2.hasId, memo2.path);
        handleDeletedMemoAction(memo2.id);
      } catch (error) {
        new require$$0.Notice(error.message);
      }
    } else {
      toggleConfirmDeleteBtn();
    }
  };
  const handleRestoreMemoClick = async () => {
    try {
      await animateOut(true);
      await memoService.restoreMemoById(memo2.id, memo2.hasId, memo2.path);
      handleDeletedMemoAction(memo2.id);
      new require$$0.Notice(t$1("RESTORE SUCCEED"));
    } catch (error) {
      new require$$0.Notice(error.message);
    }
  };
  const handleMouseLeaveMemoWrapper = () => {
    if (showConfirmDeleteBtn) {
      toggleConfirmDeleteBtn(false);
    }
  };
  const isTaskCard = propsMemo.memoType === "TASK-TODO" || propsMemo.memoType === "TASK-DONE";
  return /* @__PURE__ */ jsxs("div", {
    ref: rootRef,
    className: `memo-wrapper ${"memos-" + memo2.id} ${(_a = propsMemo.memoType) != null ? _a : ""}${menuOpen ? " menu-open" : ""}`,
    onMouseLeave: handleMouseLeaveMemoWrapper,
    children: [isTaskCard && /* @__PURE__ */ jsx("span", {
      className: `memo-task-corner ${propsMemo.memoType === "TASK-DONE" ? "done" : ""}`,
      "aria-hidden": "true"
    }), /* @__PURE__ */ jsxs("div", {
      className: "memo-top-wrapper",
      children: [/* @__PURE__ */ jsxs("span", {
        className: "time-text",
        children: [t$1("DELETE AT"), " ", memo2.deletedAtStr]
      }), /* @__PURE__ */ jsxs("div", {
        className: "btns-container",
        children: [/* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn more-action-btn",
          onClick: handleMoreMenuClick,
          "aria-haspopup": "menu",
          "aria-expanded": menuOpen,
          children: /* @__PURE__ */ jsx(SvgMore, {
            className: "icon-img"
          })
        }), /* @__PURE__ */ jsx("div", {
          className: "more-action-btns-wrapper",
          onClick: handleMoreActionClick,
          children: /* @__PURE__ */ jsxs("div", {
            className: "more-action-btns-container",
            children: [/* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn restore-btn",
              onClick: handleRestoreMemoClick,
              children: t$1("RESTORE")
            }), /* @__PURE__ */ jsx("button", {
              type: "button",
              className: `btn delete-btn ${showConfirmDeleteBtn ? "final-confirm" : ""}`,
              onClick: handleDeleteMemoClick,
              children: showConfirmDeleteBtn ? t$1("CONFIRM\uFF01") : t$1("DELETE")
            })]
          })
        })]
      })]
    }), /* @__PURE__ */ jsx("div", {
      className: "memo-content-text",
      dangerouslySetInnerHTML: {
        __html: formatMemoContent(memo2.content, {
          tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === "inline"
        })
      }
    }), /* @__PURE__ */ jsx(MemoImage, {
      memo: memo2.content
    }), /* @__PURE__ */ jsx(MemoRefBar, {
      content: memo2.content,
      currentPath: memo2.path,
      onOpenMemo: (tm) => showMemoCardDialog(tm)
    })]
  });
};
var memoTrash = "";
const MemoTrash = () => {
  const {
    locationState: {
      query
    },
    globalState: {
      isMobileView
    }
  } = react.exports.useContext(appContext);
  const loadingState = useLoading();
  const [deletedMemos, setDeletedMemos] = react.exports.useState([]);
  const {
    tag: tagQuery,
    duration,
    type: memoType,
    text: textQuery,
    filter: queryId
  } = query;
  const queryFilter = queryService.getQueryById(queryId);
  const showMemoFilter = Boolean(tagQuery || duration && duration.from < duration.to || memoType || textQuery || queryFilter);
  const shownMemos = showMemoFilter || queryFilter ? deletedMemos.filter((memo2) => {
    var _a, _b;
    let shouldShow = true;
    if (queryFilter) {
      const filters = JSON.parse(queryFilter.querystring);
      if (Array.isArray(filters)) {
        shouldShow = checkShouldShowMemoWithFilters(memo2, filters);
      }
    }
    if (tagQuery) {
      const tagsSet = /* @__PURE__ */ new Set();
      for (const t2 of Array.from((_a = memo2.content.match(TAG_REG)) != null ? _a : [])) {
        const tag = t2.replace(TAG_REG, "$1").trim();
        const items = tag.split("/");
        let temp = "";
        for (const i of items) {
          temp += i;
          tagsSet.add(temp);
          temp += "/";
        }
      }
      for (const t2 of Array.from((_b = memo2.content.match(NOP_FIRST_TAG_REG)) != null ? _b : [])) {
        const tag = t2.replace(NOP_FIRST_TAG_REG, "$1").trim();
        const items = tag.split("/");
        let temp = "";
        for (const i of items) {
          temp += i;
          tagsSet.add(temp);
          temp += "/";
        }
      }
      if (!tagsSet.has(tagQuery)) {
        shouldShow = false;
      }
    }
    if (duration && duration.from < duration.to && (utils$1.getTimeStampByDate(memo2.createdAt) < duration.from || utils$1.getTimeStampByDate(memo2.createdAt) > duration.to)) {
      shouldShow = false;
    }
    if (memoType) {
      if (memoType === "NOT_TAGGED" && memo2.content.match(TAG_REG) !== null) {
        shouldShow = false;
      } else if (memoType === "LINKED" && memo2.content.match(LINK_REG) === null) {
        shouldShow = false;
      } else if (memoType === "IMAGED" && memo2.content.match(IMAGE_URL_REG) === null) {
        shouldShow = false;
      } else if (memoType === "CONNECTED" && memo2.content.match(MEMO_LINK_REG) === null) {
        shouldShow = false;
      }
    }
    if (textQuery && !memo2.content.includes(textQuery)) {
      shouldShow = false;
    }
    return shouldShow;
  }) : deletedMemos;
  react.exports.useEffect(() => {
    if (!memoService.isInitialized) {
      void memoService.fetchAllMemos();
    }
    memoService.fetchDeletedMemos().then((result) => {
      if (result.length !== 0) {
        setDeletedMemos(result);
      }
    }).catch((error) => {
      new require$$0.Notice(t$1("Failed to fetch deleted memos: ") + error);
    }).finally(() => {
      loadingState.setFinish();
    });
    locationService.clearQuery();
  }, []);
  const handleDeletedMemoAction = react.exports.useCallback((memoId) => {
    setDeletedMemos((deletedMemos2) => deletedMemos2.filter((memo2) => memo2.id !== memoId));
  }, []);
  const handleShowSidebarBtnClick = react.exports.useCallback(() => {
    globalStateService.setShowSiderbarInMobileView(true);
  }, []);
  return /* @__PURE__ */ jsxs("div", {
    className: "memo-trash-wrapper",
    children: [/* @__PURE__ */ jsx("div", {
      className: "section-header-container",
      children: /* @__PURE__ */ jsxs("div", {
        className: "title-text",
        children: [/* @__PURE__ */ jsx(Only, {
          when: isMobileView,
          children: /* @__PURE__ */ jsx("button", {
            className: "action-btn",
            onClick: handleShowSidebarBtnClick,
            children: /* @__PURE__ */ jsx(SvgMenu, {
              className: "icon-img"
            })
          })
        }), /* @__PURE__ */ jsx("span", {
          className: "normal-text",
          children: t$1("Recycle bin")
        })]
      })
    }), /* @__PURE__ */ jsx(MemoFilter, {}), loadingState.isLoading ? /* @__PURE__ */ jsx("div", {
      className: "tip-text-container",
      children: /* @__PURE__ */ jsx("p", {
        className: "tip-text",
        children: t$1("Fetching data...")
      })
    }) : deletedMemos.length === 0 ? /* @__PURE__ */ jsx("div", {
      className: "tip-text-container",
      children: /* @__PURE__ */ jsx("p", {
        className: "tip-text",
        children: t$1("Here is No Zettels.")
      })
    }) : /* @__PURE__ */ jsx("div", {
      className: "deleted-memos-container",
      children: shownMemos.map((memo2) => /* @__PURE__ */ jsx(DeletedMemo, {
        memo: memo2,
        handleDeletedMemoAction
      }, `${memo2.id}-${memo2.updatedAt}`))
    })]
  });
};
const LEGACY_TIME_REG = /^(\s*[-*]\s(\[[^\]]{1}\]\s+)?)(\d{14})(?=\s|$)/;
function toClockTime(ts) {
  return `${ts.slice(8, 10)}:${ts.slice(10, 12)}:${ts.slice(12, 14)}`;
}
const legacyTimeRule = {
  id: "legacy-time",
  name: t$1("Legacy 14-digit timestamp"),
  why: t$1(
    "The line starts with a legacy 14-digit timestamp (YYYYMMDDHHmmss). Times are stored as HH:mm:ss \u2014 the old reader keeps asking to rewrite it. Fix: replace only the timestamp, keeping the content and the ^id."
  ),
  severity: "warning",
  detect(ctx) {
    const issues = [];
    ctx.lines.forEach((line, idx) => {
      if (!ctx.inScope[idx])
        return;
      const m2 = LEGACY_TIME_REG.exec(line);
      if (m2) {
        issues.push({
          ruleId: this.id,
          path: ctx.path,
          line: idx + 1,
          raw: line,
          fixedLine: `${m2[1]}${toClockTime(m2[3])}${line.slice(m2[0].length)}`
        });
      }
    });
    return issues;
  }
};
const ID_AT_END$1 = /\^([A-Za-z0-9]{6})\s*$/;
function randomId$1(exclude) {
  let id2;
  do {
    id2 = Math.random().toString(36).slice(-6);
  } while (exclude.has(id2));
  return id2;
}
const dupIdRule = {
  id: "dup-id",
  name: t$1("Duplicate ^id"),
  why: t$1(
    "The same ^id appears more than once in this file. ^id is the persistent key of a memo or comment: duplicates make comments, the recycle bin and references ambiguous. Fix: keep the first occurrence and give later duplicates a fresh random ^id."
  ),
  severity: "error",
  detect(ctx) {
    const seen = /* @__PURE__ */ new Map();
    const occupied = /* @__PURE__ */ new Set();
    ctx.lines.forEach((line) => {
      const m2 = ID_AT_END$1.exec(line);
      if (m2)
        occupied.add(m2[1]);
    });
    const issues = [];
    ctx.lines.forEach((line, idx) => {
      var _a;
      if (!ctx.inScope[idx])
        return;
      const m2 = ID_AT_END$1.exec(line);
      if (!m2)
        return;
      const id2 = m2[1];
      if (seen.has(id2)) {
        const fresh = randomId$1(occupied);
        occupied.add(fresh);
        issues.push({
          ruleId: this.id,
          path: ctx.path,
          line: idx + 1,
          raw: line,
          note: tf$1("first seen at line {n}", { n: (_a = seen.get(id2)) != null ? _a : 0 }),
          fixedLine: line.slice(0, m2.index) + "^" + fresh
        });
      } else {
        seen.set(id2, idx + 1);
      }
    });
    return issues;
  }
};
const TOP_BULLET = /^[-*]\s(\[[^\]]{1}\]\s+)?/;
const INDENT_BULLET = /^\s{1,}[-*]\s/;
const ID_AT_END = /\^([A-Za-z0-9]{6})\s*$/;
function randomId() {
  return Math.random().toString(36).slice(-6);
}
const missingIdRule = {
  id: "missing-id",
  name: t$1("Missing ^id"),
  why: t$1(
    "This list line has no trailing ^id. Without a persistent block id, a line cannot be edited, commented on, recycled or referenced once its line number changes. Fix: append a 6-character ^id."
  ),
  severity: "warning",
  detect(ctx) {
    const era = detectFileEra(ctx.lines);
    const issues = [];
    ctx.lines.forEach((line, idx) => {
      if (!ctx.inScope[idx])
        return;
      const isTop = TOP_BULLET.test(line);
      const isIndent = INDENT_BULLET.test(line);
      if (!isTop && !isIndent)
        return;
      if (era === "new" && isIndent)
        return;
      if (ID_AT_END.test(line))
        return;
      issues.push({
        ruleId: this.id,
        path: ctx.path,
        line: idx + 1,
        raw: line,
        fixedLine: `${line.trimEnd()} ^${randomId()}`
      });
    });
    return issues;
  }
};
const BR_REG$1 = /<br\s*\/?>|&lt;br\s*\/?&gt;/gi;
const bareBrRule = {
  id: "bare-br",
  name: t$1("Legacy <br> line breaks"),
  why: t$1(
    "This line contains the legacy <br> line-break encoding. The old single-line format is retired: <br> cannot express block-level Markdown, and it reads badly in the file itself. The fix is not line-by-line \u2014 migrate the whole file to the new card-block format."
  ),
  severity: "info",
  detect(ctx) {
    const affectedLines = ctx.lines.filter((l2) => BR_REG$1.test(l2));
    if (affectedLines.length === 0)
      return [];
    const issues = [];
    ctx.lines.forEach((line, idx) => {
      var _a;
      if (!ctx.inScope[idx])
        return;
      const count = ((_a = line.match(BR_REG$1)) != null ? _a : []).length;
      if (count > 0) {
        issues.push({
          ruleId: this.id,
          path: ctx.path,
          line: idx + 1,
          raw: line,
          note: tf$1("contains {n} <br>; {m} lines affected in this file \u2014 migrate the whole file", {
            n: count,
            m: affectedLines.length
          })
        });
      }
    });
    return issues;
  }
};
const legacyRowRule = {
  id: "legacy-row",
  name: t$1("Legacy format row"),
  why: t$1(
    "This top-level line is not a card heading (an old single-line memo, or text written by hand), so Rememo does not render it. Fix: use the migrate button on this file to convert everything at once \u2014 a backup is taken automatically and old comments fold into their parent card."
  ),
  severity: "warning",
  detect(ctx) {
    const issues = [];
    ctx.lines.forEach((line, idx) => {
      if (!ctx.inScope[idx])
        return;
      if (classifyMemoRow(line) !== "old-top-row")
        return;
      issues.push({
        ruleId: this.id,
        path: ctx.path,
        line: idx + 1,
        raw: line,
        note: t$1("legacy-format row: a whole-file migration converts it into a card block")
      });
    });
    return issues;
  }
};
const rules = [legacyTimeRule, dupIdRule, missingIdRule, bareBrRule, legacyRowRule];
const ruleById = Object.fromEntries(rules.map((r2) => [r2.id, r2]));
function readLines(file) {
  return file.vault.cachedRead(file).then((content) => content.split("\n"));
}
async function runAudit(onProgress) {
  var _a, _b;
  const dailyNotes = getAllDailyNotes_1();
  const files = Object.entries(dailyNotes).filter((entry) => entry[1] instanceof require$$0.TFile && entry[1].extension === "md").map(([, f2]) => f2).sort((a, b) => b.path.localeCompare(a.path));
  const issues = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress == null ? void 0 : onProgress(i + 1, files.length);
    let lines;
    try {
      lines = await readLines(file);
    } catch {
      continue;
    }
    const ctx = { path: file.path, lines, inScope: computeScope(lines, (_a = appStore.getState().settingsState.settings.MemoHeading) != null ? _a : "") };
    for (const rule of rules) {
      issues.push(...rule.detect(ctx));
    }
  }
  const byRule = {};
  for (const rule of rules)
    byRule[rule.id] = [];
  for (const issue of issues)
    (_b = byRule[issue.ruleId]) == null ? void 0 : _b.push(issue);
  return { issues, byRule, scannedFiles: files.length };
}
async function applyFixes(issues) {
  var _a;
  const empty = { applied: 0, skipped: 0, backupDir: "", changedFiles: 0, appliedLines: [] };
  const fixable = issues.filter((i) => i.fixedLine);
  if (fixable.length === 0)
    return empty;
  const app2 = appStore.getState().dailyNotesState.app;
  const vault = app2.vault;
  const adapter = vault.adapter;
  const picked = /* @__PURE__ */ new Map();
  let skipped = 0;
  for (const issue of fixable) {
    const key = `${issue.path}#${issue.line}`;
    if (picked.has(key))
      skipped++;
    else
      picked.set(key, issue);
  }
  const pickedIssues = [...picked.values()];
  const ts = require$$0.moment().format("YYYYMMDD-HHmmss");
  const backupDir = require$$0.normalizePath(".rememo-backup/audit-" + ts);
  try {
    await adapter.mkdir(require$$0.normalizePath(".rememo-backup"));
  } catch {
  }
  await adapter.mkdir(backupDir);
  const byPath = /* @__PURE__ */ new Map();
  for (const issue of pickedIssues) {
    const list = (_a = byPath.get(issue.path)) != null ? _a : [];
    list.push(issue);
    byPath.set(issue.path, list);
  }
  let applied = 0;
  let changedFiles = 0;
  const appliedLines = [];
  for (const [path, pathIssues] of byPath) {
    const file = vault.getAbstractFileByPath(path);
    if (!(file instanceof require$$0.TFile))
      continue;
    const lines = await readLines(file);
    const fileName = file.name;
    await adapter.write(require$$0.normalizePath(`${backupDir}/${fileName}`), lines.join("\n"));
    let changed = false;
    const handledLines = /* @__PURE__ */ new Set();
    for (const issue of pathIssues) {
      const lineIdx = issue.line - 1;
      if (lineIdx < 0 || lineIdx >= lines.length)
        continue;
      if (handledLines.has(lineIdx))
        continue;
      handledLines.add(lineIdx);
      lines[lineIdx] = issue.fixedLine;
      applied++;
      appliedLines.push({ path, line: issue.line, raw: issue.raw });
      changed = true;
    }
    if (changed) {
      await vault.modify(file, lines.join("\n"));
      changedFiles++;
    }
  }
  return { applied, skipped, backupDir, changedFiles, appliedLines };
}
const TIME_TAG_REG = /<\/?time>/gi;
const BR_REG = /<br\s*\/?>/gi;
const DELETED_AT_IN_LINE_REG = /\sdeletedAt:\s*(\d{14}|\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/;
const COMMENT_ROW_REG = /^ {4}- (?:\[[ xX]\] )?\d{14}/;
const FILE_DATE_REG = /(\d{4})-(\d{2})-(\d{2})\.md$/;
const randomId6 = () => Math.random().toString(36).slice(-6);
const indentOf = (line) => line.length - line.trimStart().length;
function decodeLegacyContent(text) {
  const segs = text.replace(BR_REG, "\n").split("\n");
  while (segs.length > 0 && segs[0].trim() === "")
    segs.shift();
  while (segs.length > 0 && segs[segs.length - 1].trim() === "")
    segs.pop();
  return segs;
}
function convertLegacyUnit(parent, subtree, fileDate, parentPath, parentFileName, report, cross) {
  let rest = parent.replace(/^[-*]\s/, "");
  let mark = "";
  const tm = /^\[([^\]]{1})\]\s?/.exec(rest);
  if (tm) {
    mark = tm[1];
    rest = rest.slice(tm[0].length);
  }
  rest = rest.replace(TIME_TAG_REG, "");
  const { time, rest: contentRest } = extractMemoTime(rest);
  if (!time)
    return null;
  const timeText = /^\d{1,2}:\d{2}$/.test(time) ? `${time}:00` : time;
  let tail = contentRest;
  const idM = /\^([A-Za-z0-9]{6})\s*$/.exec(tail);
  const parentId = idM ? idM[1] : randomId6();
  if (idM)
    tail = tail.slice(0, idM.index).trimEnd();
  let deletedAt = "";
  const del = extractDeletedAt(tail);
  if (del.isDeleted) {
    deletedAt = del.deletedAt;
    tail = del.rest;
  }
  const parentBody = [];
  if (tail.trim() !== "") {
    for (const seg of decodeLegacyContent(tail)) {
      parentBody.push(seg === "" ? "" : "    " + seg);
    }
  }
  const parentLabel = (decodeLegacyContent(tail).join(" ").trim() || timeText).slice(0, 24);
  let pendingBlank = 0;
  const flushBlank = () => {
    for (let b = 0; b < pendingBlank; b++)
      parentBody.push("");
    pendingBlank = 0;
  };
  for (const row of subtree) {
    if (row.trim() === "") {
      pendingBlank++;
      continue;
    }
    if (DELETED_AT_IN_LINE_REG.test(row)) {
      report.droppedComments++;
      pendingBlank = 0;
      continue;
    }
    const cm = COMMENT_ROW_REG.exec(row);
    if (cm) {
      flushBlank();
      const cRest = row.replace(COMMENT_ROW_REG, "").trimStart();
      const cTime = row.trimStart().replace(/^- (?:\[[ xX]\] )?/, "").slice(0, 14);
      const dateStr = `${cTime.slice(0, 4)}-${cTime.slice(4, 6)}-${cTime.slice(6, 8)}`;
      const timeStr = `${cTime.slice(8, 10)}:${cTime.slice(10, 12)}:${cTime.slice(12, 14)}`;
      const block = [
        `- ${timeStr} ^${randomId6()}`,
        `    [@${parentLabel}](${parentFileName}#^${parentId})`,
        ...decodeLegacyContent(cRest).map((seg) => seg === "" ? "" : "    " + seg)
      ];
      if (dateStr === fileDate) {
        parentBody.push("", ...block);
      } else {
        cross.push({ date: dateStr, block, parentPath, parentFileName });
      }
      continue;
    }
    flushBlank();
    parentBody.push("    " + unindentContentLine(row));
  }
  flushBlank();
  const header = `${mark !== "" ? `- [${mark}] ` : "- "}${timeText}${deletedAt ? ` deletedAt: ${deletedAt}` : ""} ^${parentId}`;
  return [header, ...parentBody];
}
function insertAtScopeEnd(lines, blocks, memoHeading) {
  const scope = computeScope(lines, memoHeading);
  const idx = scope.lastIndexOf(true);
  if (idx < 0)
    return null;
  let insertAt = idx + 1;
  while (insertAt < lines.length && lines[insertAt].trim() === "")
    insertAt++;
  const flat = [];
  for (const b of blocks) {
    if (flat.length > 0)
      flat.push("");
    flat.push(...b);
  }
  const next = [...lines];
  const needLead = insertAt > 0 && next[insertAt - 1] !== "";
  if (needLead)
    next.splice(insertAt, 0, "", ...flat);
  else
    next.splice(insertAt, 0, ...flat);
  return next;
}
async function migrateFiles(files) {
  var _a, _b, _c, _d, _e, _f, _g;
  const app2 = appStore.getState().dailyNotesState.app;
  const memoHeading = (_a = appStore.getState().settingsState.settings.MemoHeading) != null ? _a : "";
  const report = { files: 0, converted: 0, skipped: 0, droppedComments: 0, crossMoved: 0, failed: [] };
  if (files.length === 0)
    return report;
  const plans = [];
  for (const file of files) {
    try {
      const lines = (await file.vault.cachedRead(file)).split(/\r?\n/);
      const inScope = computeScope(lines, memoHeading);
      const fd2 = FILE_DATE_REG.exec(file.name);
      const fileDate = fd2 ? `${fd2[1]}-${fd2[2]}-${fd2[3]}` : "";
      const out = [];
      let converted = 0;
      let skipped = 0;
      let droppedComments = 0;
      const cross = [];
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        if (!inScope[i] || classifyMemoRow(line) !== "old-top-row") {
          out.push(line);
          i++;
          continue;
        }
        const unitLines = [line];
        let j = i + 1;
        while (j < lines.length && inScope[j]) {
          const l2 = lines[j];
          if (l2.trim() === "" || indentOf(l2) > 0) {
            unitLines.push(l2);
            j++;
            continue;
          }
          break;
        }
        const rpt = { droppedComments: 0 };
        const block = convertLegacyUnit(line, unitLines.slice(1), fileDate, file.path, file.name, rpt, cross);
        if (block === null) {
          out.push(...unitLines);
          skipped++;
        } else {
          out.push(...block);
          converted++;
        }
        droppedComments += rpt.droppedComments;
        i = j;
      }
      plans.push({ path: file.path, out, converted, skipped, droppedComments, cross });
      report.converted += converted;
      report.skipped += skipped;
      report.droppedComments += droppedComments;
    } catch {
      report.failed.push(file.name);
    }
  }
  const planByPath = new Map(plans.map((p2) => [p2.path, p2]));
  const fileByName = new Map(app2.vault.getFiles().filter((f2) => f2.extension === "md").map((f2) => [f2.name, f2]));
  const dirPrefix = (p2) => p2.includes("/") ? p2.slice(0, p2.lastIndexOf("/") + 1) : "";
  const appendWrites = /* @__PURE__ */ new Map();
  for (const plan of plans) {
    if (plan.cross.length === 0)
      continue;
    const fallback = [];
    const targetBlocks = /* @__PURE__ */ new Map();
    for (const c of plan.cross) {
      const targetPath = `${dirPrefix(plan.path)}${c.date}.md`;
      const target = fileByName.get(`${c.date}.md`);
      const sameDir = !plan.path.includes("/") || dirPrefix(targetPath) === dirPrefix(plan.path);
      if (target && sameDir && target.path === targetPath) {
        const list = (_b = targetBlocks.get(targetPath)) != null ? _b : [];
        list.push(c.block);
        targetBlocks.set(targetPath, list);
      } else {
        fallback.push(c.block);
      }
    }
    for (const [tPath, blocks] of targetBlocks) {
      const t2 = fileByName.get((_c = tPath.split("/").pop()) != null ? _c : "");
      if (!t2 || t2.path !== tPath) {
        fallback.push(...blocks);
        continue;
      }
      const tLines = (await t2.vault.cachedRead(t2)).split(/\r?\n/);
      const scope = computeScope(tLines, memoHeading);
      if (scope.lastIndexOf(true) < 0) {
        fallback.push(...blocks);
        continue;
      }
      const p2 = planByPath.get(tPath);
      if (p2) {
        const merged = insertAtScopeEnd(p2.out, blocks, memoHeading);
        if (merged)
          p2.out = merged;
        else
          fallback.push(...blocks);
      } else {
        const list = (_d = appendWrites.get(tPath)) != null ? _d : [];
        list.push(...blocks);
        appendWrites.set(tPath, list);
      }
      report.crossMoved += blocks.length;
    }
    if (fallback.length > 0) {
      const merged = insertAtScopeEnd(plan.out, fallback, memoHeading);
      if (merged)
        plan.out = merged;
    }
  }
  const changed = plans.filter((p2) => p2.converted > 0 || p2.droppedComments > 0);
  const writeTasks = [];
  const seen = /* @__PURE__ */ new Set();
  for (const plan of changed) {
    seen.add(plan.path);
    const f2 = (_f = fileByName.get((_e = plan.path.split("/").pop()) != null ? _e : "")) != null ? _f : app2.vault.getAbstractFileByPath(plan.path);
    if (f2 instanceof require$$0.TFile && f2.path === plan.path)
      writeTasks.push({ file: f2, lines: plan.out });
  }
  for (const [tPath, blocks] of appendWrites) {
    if (seen.has(tPath))
      continue;
    const f2 = fileByName.get((_g = tPath.split("/").pop()) != null ? _g : "");
    if (!(f2 instanceof require$$0.TFile) || f2.path !== tPath)
      continue;
    const original = (await f2.vault.cachedRead(f2)).split(/\r?\n/);
    const merged = insertAtScopeEnd(original, blocks, memoHeading);
    if (merged) {
      seen.add(tPath);
      writeTasks.push({ file: f2, lines: merged });
    }
  }
  if (writeTasks.length > 0) {
    const adapter = app2.vault.adapter;
    const ts = require$$0.moment().format("YYYYMMDD-HHmmss");
    const backupDir = require$$0.normalizePath(".rememo-backup/migrate-" + ts);
    try {
      await adapter.mkdir(require$$0.normalizePath(".rememo-backup"));
    } catch {
    }
    await adapter.mkdir(backupDir);
    for (const task of writeTasks) {
      try {
        const original = (await task.file.vault.cachedRead(task.file)).split(/\r?\n/);
        const safeName = task.file.path.replace(/\//g, "__");
        await adapter.write(require$$0.normalizePath(`${backupDir}/${safeName}`), original.join("\n"));
        await task.file.vault.modify(task.file, task.lines.join("\n"));
      } catch {
        report.failed.push(task.file.name);
      }
    }
  }
  report.files = writeTasks.length;
  return report;
}
var auditPage = "";
const IGNORED_KEY = "auditIgnoredLines";
const lineKey = (path, line) => `${path}#${line}`;
const loadIgnored = () => {
  var _a;
  return (_a = storage.get([IGNORED_KEY])[IGNORED_KEY]) != null ? _a : {};
};
const saveIgnored = (map) => storage.set({
  [IGNORED_KEY]: map
});
const SEVERITY_ORDER = {
  error: 0,
  warning: 1,
  info: 2
};
const FLASH_MAX = 8;
const AuditPage = () => {
  var _a, _b, _c;
  const [result, setResult] = react.exports.useState(null);
  const [busy, setBusy] = react.exports.useState(false);
  const [progress, setProgress] = react.exports.useState(null);
  const [ignored, setIgnored] = react.exports.useState(loadIgnored());
  const [collapsedFiles, setCollapsedFiles] = react.exports.useState({});
  const [fixedFlash, setFixedFlash] = react.exports.useState([]);
  const [msg, setMsg] = react.exports.useState("");
  const [page, setPage] = react.exports.useState(1);
  const FILE_PAGE_SIZE = 8;
  const scan = react.exports.useCallback(async (options) => {
    setBusy(true);
    if (!(options == null ? void 0 : options.silent))
      setMsg("");
    try {
      const res = await runAudit((done, total) => setProgress({
        done,
        total
      }));
      setResult(res);
    } catch (e) {
      setMsg(t$1("Scan failed: ") + errorMessage(e));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }, []);
  react.exports.useEffect(() => {
    void scan();
  }, [scan]);
  const pushFlash = (lines) => {
    if (lines.length === 0)
      return;
    setFixedFlash((prev) => {
      const seen = new Set(prev.map((f2) => lineKey(f2.path, f2.line)));
      const merged = [...prev];
      for (const f2 of lines) {
        if (!seen.has(lineKey(f2.path, f2.line))) {
          merged.push(f2);
          seen.add(lineKey(f2.path, f2.line));
        }
      }
      return merged.slice(-FLASH_MAX);
    });
  };
  const runFixLoop = async (pred, scopeLabel) => {
    setBusy(true);
    setMsg("");
    try {
      for (let round2 = 0; round2 < 6; round2++) {
        const res = await runAudit();
        setResult(res);
        const targets = res.issues.filter((i) => i.fixedLine && pred(i) && !ignored[lineKey(i.path, i.line)]);
        if (targets.length === 0) {
          if (round2 === 0)
            setMsg(`${scopeLabel}: ${t$1("no auto-fixable issues")}`);
          return;
        }
        const out = await applyFixes(targets);
        if (out.appliedLines.length > 0)
          pushFlash(out.appliedLines);
        if (out.applied === 0) {
          setMsg(`${scopeLabel}: ${t$1("cannot auto-fix further \u2014 the remaining issues need manual work or a migration")}`);
          return;
        }
      }
      setMsg(`${scopeLabel}: ${t$1("fix-round limit reached; re-scan to check what is left")}`);
    } finally {
      setBusy(false);
    }
    await scan({
      silent: true
    });
  };
  const fixOneLine = (path, line) => runFixLoop((i) => i.path === path && i.line === line, `L${line}`);
  const fixAll = () => runFixLoop(() => true, t$1("Fix all"));
  const toggleIgnore = (path, line) => {
    const key = lineKey(path, line);
    const next = {
      ...ignored
    };
    if (next[key])
      delete next[key];
    else
      next[key] = true;
    setIgnored(next);
    saveIgnored(next);
  };
  const openFile = async (path, line) => {
    const app2 = appStore.getState().dailyNotesState.app;
    const file = app2.vault.getAbstractFileByPath(path);
    if (file instanceof require$$0.TFile) {
      const leaf = app2.workspace.getLeaf(false);
      await leaf.openFile(file, {
        active: true,
        eState: {
          line: Math.max(line - 1, 0)
        }
      });
    }
  };
  const [migratingPath, setMigratingPath] = react.exports.useState("");
  const migrateOneFile = async (path) => {
    const app2 = appStore.getState().dailyNotesState.app;
    const file = app2.vault.getAbstractFileByPath(path);
    if (!(file instanceof require$$0.TFile))
      return;
    setBusy(true);
    setMigratingPath(path);
    setMsg("");
    try {
      const rep = await migrateFiles([file]);
      if (rep.files > 0) {
        setMsg(tf$1("Migration done: {n} entries converted", {
          n: rep.converted
        }) + (rep.crossMoved > 0 ? tf$1(", {n} cross-day comments moved to their daily notes", {
          n: rep.crossMoved
        }) : "") + (rep.droppedComments > 0 ? tf$1(", {n} deleted comments dropped", {
          n: rep.droppedComments
        }) : "") + (rep.skipped > 0 ? tf$1(", {n} entries kept as-is (could not be mapped)", {
          n: rep.skipped
        }) : "") + (rep.failed.length > 0 ? tf$1(", failed: {list}", {
          list: rep.failed.join(", ")
        }) : "") + t$1(". Backups are in .rememo-backup/migrate-*. Your old memos are now card blocks."));
      } else {
        setMsg(rep.skipped > 0 ? tf$1("Nothing to migrate ({n} lines lack a time and need manual work).", {
          n: rep.skipped
        }) : t$1("This file has no legacy-format lines \u2014 no migration needed."));
      }
      await scan({
        silent: true
      });
      await memoService.fetchAllMemos();
    } catch (e) {
      setMsg(t$1("Migration failed: ") + errorMessage(e));
    } finally {
      setBusy(false);
      setMigratingPath("");
    }
  };
  const migrateAllLegacy = async () => {
    if (!result)
      return;
    const app2 = appStore.getState().dailyNotesState.app;
    const paths = [...new Set(result.issues.filter((i) => i.ruleId === "legacy-row" && !ignored[lineKey(i.path, i.line)]).map((i) => i.path))];
    if (paths.length === 0)
      return;
    setBusy(true);
    setMsg("");
    try {
      const fileList = paths.map((p2) => app2.vault.getAbstractFileByPath(p2)).filter((f2) => f2 instanceof require$$0.TFile);
      const rep = await migrateFiles(fileList);
      setMsg(tf$1("Migrated all: {files} files \xB7 {n} entries converted", {
        files: rep.files,
        n: rep.converted
      }) + (rep.crossMoved > 0 ? tf$1(", {n} cross-day comments moved to their daily notes", {
        n: rep.crossMoved
      }) : "") + (rep.droppedComments > 0 ? tf$1(", {n} deleted comments dropped", {
        n: rep.droppedComments
      }) : "") + (rep.skipped > 0 ? tf$1(", {n} entries kept as-is (could not be mapped)", {
        n: rep.skipped
      }) : "") + (rep.failed.length > 0 ? tf$1(", failed: {list}", {
        list: rep.failed.join(", ")
      }) : "") + t$1(". Backups are in .rememo-backup/migrate-*."));
      await scan({
        silent: true
      });
      await memoService.fetchAllMemos();
    } catch (e) {
      setMsg(t$1("Migration failed: ") + errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const tree = react.exports.useMemo(() => {
    var _a2;
    if (!result)
      return [];
    const byPath = /* @__PURE__ */ new Map();
    for (const issue of result.issues) {
      if (ignored[lineKey(issue.path, issue.line)])
        continue;
      let byLine = byPath.get(issue.path);
      if (!byLine) {
        byLine = /* @__PURE__ */ new Map();
        byPath.set(issue.path, byLine);
      }
      const list = (_a2 = byLine.get(issue.line)) != null ? _a2 : [];
      list.push(issue);
      byLine.set(issue.line, list);
    }
    return [...byPath.entries()].map(([path, byLine]) => ({
      path,
      lines: [...byLine.entries()].sort((a, b) => a[0] - b[0]).map(([line, issues]) => ({
        line,
        issues: issues.sort((a, b) => {
          var _a3, _b2, _c2, _d;
          return SEVERITY_ORDER[(_b2 = (_a3 = ruleById[a.ruleId]) == null ? void 0 : _a3.severity) != null ? _b2 : "info"] - SEVERITY_ORDER[(_d = (_c2 = ruleById[b.ruleId]) == null ? void 0 : _c2.severity) != null ? _d : "info"] || a.ruleId.localeCompare(b.ruleId);
        })
      }))
    })).sort((a, b) => b.path.localeCompare(a.path));
  }, [result, ignored]);
  const stats = result ? {
    files: tree.length,
    legacyFiles: tree.filter((f2) => f2.lines.some((l2) => l2.issues.some((i) => i.ruleId === "legacy-row"))).length,
    lines: tree.reduce((n2, f2) => n2 + f2.lines.length, 0),
    issues: result.issues.filter((i) => !ignored[lineKey(i.path, i.line)]).length,
    fixableLines: tree.reduce((n2, f2) => n2 + f2.lines.filter((l2) => l2.issues.some((i) => i.fixedLine)).length, 0)
  } : null;
  const shortName = (path) => {
    var _a2;
    return (_a2 = path.split("/").pop()) != null ? _a2 : path;
  };
  const totalPages = Math.max(1, Math.ceil(tree.length / FILE_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageFiles = tree.slice((safePage - 1) * FILE_PAGE_SIZE, safePage * FILE_PAGE_SIZE);
  return /* @__PURE__ */ jsx("div", {
    className: "audit-page-wrapper",
    children: /* @__PURE__ */ jsxs("div", {
      className: "audit-page-inner",
      children: [/* @__PURE__ */ jsxs("div", {
        className: "audit-page-header",
        children: [/* @__PURE__ */ jsx("p", {
          className: "title-text",
          children: t$1("Data health check")
        }), /* @__PURE__ */ jsx("p", {
          className: "sub-text",
          children: t$1("Scans your daily notes for structural problems and for memos written by the old Memos plugin. Files are backed up before anything is written.")
        })]
      }), fixedFlash.length > 0 && /* @__PURE__ */ jsxs("div", {
        className: "audit-flash",
        children: [/* @__PURE__ */ jsxs("div", {
          className: "audit-flash-head",
          children: [/* @__PURE__ */ jsx("span", {
            children: t$1("Recently fixed")
          }), /* @__PURE__ */ jsx("button", {
            className: "btn clear-flash-btn",
            onClick: () => setFixedFlash([]),
            children: t$1("Clear")
          })]
        }), fixedFlash.map((f2) => /* @__PURE__ */ jsxs("div", {
          className: "audit-flash-item",
          children: [/* @__PURE__ */ jsx("span", {
            className: "audit-file-mini",
            children: shortName(f2.path)
          }), /* @__PURE__ */ jsxs("span", {
            className: "audit-line-mini",
            children: ["L", f2.line]
          }), /* @__PURE__ */ jsx("span", {
            className: "audit-flash-raw",
            title: f2.raw,
            children: f2.raw
          })]
        }, lineKey(f2.path, f2.line)))]
      }), /* @__PURE__ */ jsxs("div", {
        className: "audit-toolbar",
        children: [/* @__PURE__ */ jsxs("span", {
          className: "audit-stats",
          children: [tf$1("{files} files \xB7 {lines} memos \xB7 {issues} issues", {
            files: (_a = stats == null ? void 0 : stats.files) != null ? _a : 0,
            lines: (_b = stats == null ? void 0 : stats.lines) != null ? _b : 0,
            issues: (_c = stats == null ? void 0 : stats.issues) != null ? _c : 0
          }), stats && stats.legacyFiles > 0 ? tf$1(" (incl. {n} legacy-format files)", {
            n: stats.legacyFiles
          }) : "", stats && stats.fixableLines > 0 ? tf$1(" ({n} auto-fixable)", {
            n: stats.fixableLines
          }) : ""]
        }), /* @__PURE__ */ jsx("button", {
          className: "btn refresh-btn",
          onClick: () => scan(),
          disabled: busy,
          children: t$1("Re-scan")
        }), stats && stats.legacyFiles > 0 && /* @__PURE__ */ jsx("button", {
          className: "btn migrate-all-btn",
          onClick: migrateAllLegacy,
          disabled: busy,
          children: tf$1("Migrate all legacy files ({n})", {
            n: stats.legacyFiles
          })
        }), stats && stats.fixableLines > 0 && /* @__PURE__ */ jsx("button", {
          className: "btn fix-all-btn",
          onClick: fixAll,
          disabled: busy,
          children: tf$1("Auto-fix all ({n})", {
            n: stats.fixableLines
          })
        })]
      }), busy && /* @__PURE__ */ jsx("div", {
        className: "audit-busy",
        children: progress ? tf$1("Scanning\u2026 {done}/{total}", {
          done: progress.done,
          total: progress.total
        }) : t$1("Working\u2026")
      }), msg && /* @__PURE__ */ jsx("div", {
        className: "audit-msg",
        children: msg
      }), !busy && result && tree.length === 0 && /* @__PURE__ */ jsx("div", {
        className: "audit-empty",
        children: t$1("No problems found \u{1F389}")
      }), !busy && pageFiles.length > 0 && /* @__PURE__ */ jsx("div", {
        className: "audit-file-list",
        children: pageFiles.map((file) => {
          const collapsed = !!collapsedFiles[file.path];
          const errCount = file.lines.reduce((n2, l2) => n2 + l2.issues.filter((i) => {
            var _a2;
            return ((_a2 = ruleById[i.ruleId]) == null ? void 0 : _a2.severity) === "error";
          }).length, 0);
          const hasLegacy = file.lines.some((l2) => l2.issues.some((i) => i.ruleId === "legacy-row"));
          return /* @__PURE__ */ jsxs("section", {
            className: "audit-file",
            children: [/* @__PURE__ */ jsxs("header", {
              className: "audit-file-header",
              onClick: () => setCollapsedFiles({
                ...collapsedFiles,
                [file.path]: !collapsed
              }),
              children: [/* @__PURE__ */ jsx("span", {
                className: "chevron",
                children: collapsed ? "\u25B8" : "\u25BE"
              }), /* @__PURE__ */ jsx("span", {
                className: "audit-file-name",
                title: file.path,
                children: shortName(file.path)
              }), errCount > 0 && /* @__PURE__ */ jsx("span", {
                className: "audit-file-err",
                children: tf$1("{n} errors", {
                  n: errCount
                })
              }), /* @__PURE__ */ jsx("span", {
                className: "audit-file-count",
                children: tf$1("{n} memos", {
                  n: file.lines.length
                })
              }), hasLegacy && /* @__PURE__ */ jsx("button", {
                className: "btn migrate-btn",
                title: t$1("Convert the legacy rows of this file into card blocks (automatic backup). Your memos show up in the feed again afterwards."),
                onClick: (e) => {
                  e.stopPropagation();
                  void migrateOneFile(file.path);
                },
                disabled: busy,
                children: migratingPath === file.path ? t$1("Migrating\u2026") : t$1("Migrate file")
              })]
            }), !collapsed && /* @__PURE__ */ jsx("div", {
              className: "audit-line-list",
              children: file.lines.map(({
                line,
                issues
              }) => {
                const key = lineKey(file.path, line);
                const fixableIssues = issues.filter((i) => i.fixedLine && i.fixedLine !== issues[0].raw);
                const raw = issues[0].raw;
                return /* @__PURE__ */ jsxs("div", {
                  className: "audit-line",
                  children: [/* @__PURE__ */ jsxs("div", {
                    className: "audit-line-head",
                    children: [/* @__PURE__ */ jsxs("span", {
                      className: "audit-line-no",
                      children: ["L", line]
                    }), /* @__PURE__ */ jsx("span", {
                      className: "audit-line-preview",
                      title: raw,
                      children: raw
                    })]
                  }), /* @__PURE__ */ jsx("div", {
                    className: "audit-line-badges",
                    children: issues.map((issue) => {
                      var _a2, _b2;
                      const rule = ruleById[issue.ruleId];
                      return /* @__PURE__ */ jsx("span", {
                        className: `badge badge-${(_a2 = rule == null ? void 0 : rule.severity) != null ? _a2 : "info"}`,
                        title: rule == null ? void 0 : rule.why,
                        children: (_b2 = rule == null ? void 0 : rule.name) != null ? _b2 : issue.ruleId
                      }, issue.ruleId);
                    })
                  }), fixableIssues.length > 0 && fixableIssues.map((issue) => {
                    var _a2, _b2;
                    return /* @__PURE__ */ jsxs("div", {
                      className: "audit-fix-preview",
                      title: issue.fixedLine,
                      children: [/* @__PURE__ */ jsx("span", {
                        className: "audit-fix-label",
                        children: tf$1("{rule} \u2014 fix to:", {
                          rule: (_b2 = (_a2 = ruleById[issue.ruleId]) == null ? void 0 : _a2.name) != null ? _b2 : issue.ruleId
                        })
                      }), issue.fixedLine]
                    }, `fix-${issue.ruleId}`);
                  }), /* @__PURE__ */ jsxs("div", {
                    className: "audit-line-actions",
                    children: [fixableIssues.length > 0 && /* @__PURE__ */ jsx("button", {
                      className: "btn fix-one-btn",
                      onClick: () => fixOneLine(file.path, line),
                      disabled: busy,
                      children: t$1("Fix this line")
                    }), /* @__PURE__ */ jsx("button", {
                      className: "btn view-btn",
                      onClick: () => openFile(file.path, line),
                      children: t$1("View")
                    }), /* @__PURE__ */ jsx("button", {
                      className: "btn ignore-btn",
                      onClick: () => toggleIgnore(file.path, line),
                      children: t$1("Ignore")
                    })]
                  })]
                }, key);
              })
            })]
          }, file.path);
        })
      }), !busy && /* @__PURE__ */ jsx(Pagination, {
        currentPage: safePage,
        totalPages,
        onPageChange: setPage
      })]
    })
  });
};
const getHomeRouter = (enableRecycleBin) => {
  const router = {
    "/audit": /* @__PURE__ */ jsx(AuditPage, {}),
    "*": /* @__PURE__ */ jsx(Memos$1, {})
  };
  if (enableRecycleBin) {
    router["/recycle"] = /* @__PURE__ */ jsx(MemoTrash, {});
  }
  return router;
};
const routerSwitch = (router) => {
  return (pathname) => {
    for (const key of Object.keys(router)) {
      if (key === pathname) {
        return router[key];
      }
    }
    return router["*"];
  };
};
const appRouterSwitch = routerSwitch(appRouter);
const homeRouterSwitch = (enableRecycleBin) => routerSwitch(getHomeRouter(enableRecycleBin));
function StrictApp() {
  return /* @__PURE__ */ jsx(Provider, {
    store: appStore,
    context: appContext,
    children: /* @__PURE__ */ jsx(App, {})
  });
}
function App() {
  const {
    locationState: {
      pathname
    }
  } = react.exports.useContext(appContext);
  if (!appHasDailyNotesPluginLoaded_1() && !window.app.plugins.getPlugin("periodic-notes")) {
    new require$$0.Notice(t$1("Check if you opened Daily Notes Plugin Or Periodic Notes Plugin"));
  }
  return /* @__PURE__ */ jsx(Fragment, {
    children: appRouterSwitch(pathname)
  });
}
class Memos extends require$$0.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.modeObserver = null;
    this.modeTimer = 0;
    this.syncResponsiveMode = () => {
      var _a, _b;
      const width = (_b = (_a = this.containerEl) == null ? void 0 : _a.clientWidth) != null ? _b : 0;
      if (!width) {
        return;
      }
      const drawer = require$$0.Platform.isMobile || width <= 875 && !this.plugin.settings.ShowLeftSideBar;
      this.containerEl.classList.toggle("mobile-view", drawer);
      globalStateService.setIsMobileView(drawer);
      if (!drawer) {
        globalStateService.setShowSiderbarInMobileView(false);
      }
    };
    this.plugin = plugin;
  }
  getDisplayText() {
    return "Rememo";
  }
  getIcon() {
    return "bubbles";
  }
  getViewType() {
    return MEMOS_VIEW_TYPE;
  }
  async onFileDeleted(file) {
    if (getDateFromFile_1(file, "day")) {
      await dailyNotesService.getMyAllDailyNotes();
      memoService.clearMemos();
      void memoService.fetchAllMemos();
    }
  }
  async onFileModified(file) {
    const date = getDateFromFile_1(file, "day");
    if (date && this.memosComponent) {
      void memoService.fetchMemosFromFile(file);
    }
  }
  onFileCreated(file) {
    if (this.app.workspace.layoutReady && this.memosComponent) {
      if (getDateFromFile_1(file, "day")) {
        void dailyNotesService.getMyAllDailyNotes();
      }
    }
  }
  startModeObserver() {
    var _a;
    (_a = this.modeObserver) == null ? void 0 : _a.disconnect();
    this.modeObserver = new ResizeObserver(() => {
      window.clearTimeout(this.modeTimer);
      this.modeTimer = window.setTimeout(() => this.syncResponsiveMode(), 120);
    });
    this.modeObserver.observe(this.containerEl);
  }
  async onOpen() {
    this.registerEvent(this.app.vault.on("create", (file) => this.onFileCreated(file)));
    this.registerEvent(this.app.vault.on("delete", (file) => this.onFileDeleted(file)));
    this.registerEvent(this.app.vault.on("modify", require$$0.debounce((file) => this.onFileModified(file), 2e3, true)));
    dailyNotesService.getApp(this.app);
    memoService.invalidate();
    appStore.dispatch({ type: "SET_SETTINGS", payload: { settings: this.plugin.settings } });
    applyContentFontSize(this.plugin.settings);
    preloadSendSound(this.plugin.settings);
    MemoHeading = this.plugin.settings.MemoHeading;
    this.plugin.settings.DefaultPrefix;
    this.plugin.settings.DefaultEditorLocation;
    this.plugin.settings.UseButtonToShowEditor;
    FocusOnEditor = this.plugin.settings.FocusOnEditor;
    this.plugin.settings.HideDoneTasks;
    this.plugin.settings.OpenMemosAutomatically;
    this.plugin.settings.AutoSaveWhenOnMobile;
    this.plugin.settings.DefaultDarkBackgroundImage;
    this.plugin.settings.DefaultLightBackgroundImage;
    this.startModeObserver();
    this.syncResponsiveMode();
    this.memosComponent = React.createElement(StrictApp);
    ReactDOM.render(this.memosComponent, this.contentEl);
  }
  async onClose() {
    var _a;
    (_a = this.modeObserver) == null ? void 0 : _a.disconnect();
    this.modeObserver = null;
    window.clearTimeout(this.modeTimer);
  }
}
let MemoHeading;
let FocusOnEditor;
class MemosPlugin extends require$$0.Plugin {
  async onload() {
    await this.loadSettings();
    this.registerView(MEMOS_VIEW_TYPE, (leaf) => new Memos(leaf, this));
    this.app.workspace.onLayoutReady(this.onLayoutReady.bind(this));
  }
  async loadSettings() {
    var _a;
    const loaded = (_a = await this.loadData()) != null ? _a : {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS);
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (loaded[key] !== void 0) {
        this.settings[key] = loaded[key];
      }
    }
    if (!loaded.MemoHeading && typeof loaded.InsertAfter === "string" && loaded.InsertAfter.trim() !== "") {
      this.settings.MemoHeading = loaded.InsertAfter;
    }
    if (!loaded.SendSoundSource && typeof loaded.SendSoundPath === "string" && loaded.SendSoundPath.trim() !== "") {
      this.settings.SendSoundSource = "custom";
    }
  }
  async saveSettings() {
    await this.saveData(this.settings);
    appStore.dispatch({ type: "SET_SETTINGS", payload: { settings: this.settings } });
    applyContentFontSize(this.settings);
    this.app.workspace.getLeavesOfType(MEMOS_VIEW_TYPE).forEach((leaf) => {
      var _a, _b;
      (_b = (_a = leaf.view).syncResponsiveMode) == null ? void 0 : _b.call(_a);
    });
  }
  registerMobileEvent() {
    this.registerEvent(
      this.app.workspace.on("receive-text-menu", (menu, source) => {
        menu.addItem((item) => {
          item.setIcon("popup-open").setTitle(t$1("Insert as Memo")).onClick(async () => {
            const newMemo = await memoService.createMemo(source, false);
            memoService.pushMemo(newMemo);
          });
        });
      })
    );
    this.registerEvent(
      this.app.workspace.on("receive-files-menu", (menu, source) => {
        menu.addItem((item) => {
          item.setIcon("popup-open").setTitle(t$1("Insert file as memo content")).onClick(async () => {
            const fileName = source.map((file) => {
              return this.app.fileManager.generateMarkdownLink(file, file.path);
            });
            const newMemo = await memoService.createMemo(fileName.join("\n"), false);
            memoService.pushMemo(newMemo);
          });
        });
      })
    );
  }
  onRegisterProjectView(data, contentEl) {
    contentEl.createEl("h1", { text: "Debug" });
    const ul = contentEl.createEl("ul");
    for (const field of data.fields) {
      ul.createEl("li", {
        text: field.name
      });
    }
  }
  async onLayoutReady() {
    var _a;
    this.addSettingTab(new MemosSettingTab(this.app, this));
    this.addCommand({
      id: "open-memos",
      name: "Open memos",
      callback: () => this.openMemos()
    });
    if (require$$0.Platform.isMobile) {
      this.registerMobileEvent();
    }
    this.addRibbonIcon("bubbles", t$1("ribbonIconTitle"), () => {
      void this.openMemos();
    });
    const leaves = this.app.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
    if (!(leaves.length > 0)) {
      return;
    }
    if (this.settings.FocusOnEditor) {
      const leaf = leaves[0];
      (_a = leaf.view.containerEl.querySelector(".cm-content")) == null ? void 0 : _a.focus();
      return;
    }
    if (!this.settings.OpenMemosAutomatically) {
      return;
    }
    void this.openMemos();
  }
  async openMemos() {
    var _a, _b;
    const workspace = this.app.workspace;
    const existing = workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
    if (existing.length > 0) {
      workspace.setActiveLeaf(existing[0]);
      void workspace.revealLeaf(existing[0]);
      if (FocusOnEditor) {
        (_a = existing[0].view.containerEl.querySelector(".cm-content")) == null ? void 0 : _a.focus();
      }
      return;
    }
    const leaf = workspace.getLeaf(true);
    await leaf.setViewState({ type: MEMOS_VIEW_TYPE });
    void workspace.revealLeaf(leaf);
    if (!FocusOnEditor) {
      return;
    }
    (_b = leaf.view.containerEl.querySelector(".cm-content")) == null ? void 0 : _b.focus();
  }
}
module.exports = MemosPlugin;
