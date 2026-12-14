import type { App } from 'obsidian';

interface PluginRegistryLike {
  plugins?: Record<string, { manifest?: { dir?: string; }; }>;
}

/** 插件自己的数据目录（开发期是 obsidian-rememo，生产是 rememo，以 manifest.dir 为准） */
export function getPluginDataDir(app: App): string {
  const registry = (app as unknown as { plugins?: PluginRegistryLike; }).plugins;
  return registry?.plugins?.rememo?.manifest?.dir ?? `${app.vault.configDir}/plugins/rememo`;
}

export async function ensureParentFolder(app: App, filePath: string): Promise<void> {
  const folder = filePath.slice(0, filePath.lastIndexOf('/'));
  if (folder && !(await app.vault.adapter.exists(folder))) {
    await app.vault.adapter.mkdir(folder);
  }
}
