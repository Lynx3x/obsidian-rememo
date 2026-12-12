import { BUILTIN_DICE_SOUND_URI } from './builtinDiceSound';
import type { MemosSettings } from '../setting';

type DiceSoundSettings = Pick<MemosSettings, 'RandomSound' | 'RandomSoundVolume'>;

/**
 * 随机访问抽取音效（内置骰子摇动声，base64 内嵌）。
 * 开关走 RandomSound；音量走 RandomSoundVolume（设置里独立可调）。
 * 单元素缓存复用；播放失败只记 console，不打断抽取。
 */
let cachedAudio: HTMLAudioElement | null = null;

function ensureAudio(): HTMLAudioElement {
  if (!cachedAudio) {
    cachedAudio = new Audio(BUILTIN_DICE_SOUND_URI);
    cachedAudio.preload = 'auto';
    cachedAudio.load();
  }
  return cachedAudio;
}

/** 打开随机窗时预读，抽卡那一刻起播无加载延迟 */
export function preloadDiceSound(): void {
  ensureAudio();
}

export async function playDiceSound(settings: DiceSoundSettings): Promise<boolean> {
  if (!settings.RandomSound) return false;
  try {
    const audio = ensureAudio();
    const volume = typeof settings.RandomSoundVolume === 'number' ? settings.RandomSoundVolume : 25;
    audio.volume = Math.max(0, Math.min(1, volume / 100));
    if (audio.readyState > 0) audio.currentTime = 0;
    await audio.play();
    return true;
  } catch (error: unknown) {
    console.error('[rememo] dice sound failed:', error);
    return false;
  }
}
