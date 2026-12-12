import appStore from '../stores/appStore';

/**
 * 轻量交互音效（WebAudio 合成，无素材、无加载延迟）：
 * - 任务勾选：上行两音；取消勾选：下行两音
 * - 列表/任务滑块切换：方向相关两音（切到任务上行、切回列表下行）
 * 开关走 UiSound；任务与切换各自独立音量（TaskSoundVolume / ModeSoundVolume）。
 */
let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function clampVolume(volume: number | undefined, fallback: number): number {
  const value = typeof volume === 'number' ? volume : fallback;
  return Math.max(0, Math.min(1, value / 100));
}

function scheduleNote(
  ctx: AudioContext,
  master: GainNode,
  frequency: number,
  start: number,
  duration: number,
  peak: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.001), start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playPair(
  freqA: number,
  freqB: number,
  duration: number,
  gap: number,
  peak: number,
  volume: number,
): void {
  const ctx = getContext();
  if (!ctx) {
    return;
  }
  const master = ctx.createGain();
  master.gain.value = clampVolume(volume, 25);
  // 新增的正弦音峰值可超过 1：末尾加轻量压缩器，防止高音量下滑块拉满时硬削波
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.1;
  master.connect(limiter);
  limiter.connect(ctx.destination);
  const start = ctx.currentTime + 0.005;
  scheduleNote(ctx, master, freqA, start, duration, peak);
  scheduleNote(ctx, master, freqB, start + gap, duration, peak * 0.9);
}

/** 任务勾选（done=true 上行） / 取消勾选（done=false 下行） */
export function playTaskToggleSound(done: boolean): void {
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

/** 列表 ⇄ 任务切换：切到任务上行、切回列表下行 */
export function playModeSwitchSound(toTask: boolean): void {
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
