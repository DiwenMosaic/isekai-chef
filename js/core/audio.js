/**
 * 音效模块（Web Audio API 合成）
 */
// ==================== AUDIO ====================
let soundEnabled = true;
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}
function playTone(freq, dur = 0.08, type = 'triangle', vol = 0.07, delay = 0) {
  if (!soundEnabled) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.01);
}
const SFX = {
  click: () => playTone(520, 0.04, 'sine', 0.05),
  coin: () => { playTone(880, 0.07, 'triangle', 0.07); playTone(1174, 0.12, 'triangle', 0.07, 0.06); },
  cook: () => { playTone(320, 0.09, 'sawtooth', 0.05); playTone(520, 0.12, 'triangle', 0.06, 0.07); playTone(680, 0.16, 'triangle', 0.07, 0.14); },
  serve: () => { playTone(523, 0.08, 'triangle', 0.07); playTone(659, 0.08, 'triangle', 0.07, 0.07); playTone(784, 0.18, 'triangle', 0.08, 0.14); },
  poison: () => { playTone(210, 0.16, 'sawtooth', 0.08); playTone(150, 0.25, 'sawtooth', 0.07, 0.1); },
  hit: () => { playTone(180, 0.08, 'square', 0.07); playTone(120, 0.11, 'sawtooth', 0.06, 0.04); },
  huntWin: () => { [440, 554, 659, 880].forEach((f, i) => playTone(f, 0.12, 'triangle', 0.08, i * 0.08)); },
  enemy: () => { playTone(240, 0.11, 'sawtooth', 0.05); playTone(190, 0.15, 'sawtooth', 0.05, 0.09); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.08, i * 0.1)); },
  lose: () => { [392, 349, 311, 261].forEach((f, i) => playTone(f, 0.25, 'sawtooth', 0.06, i * 0.13)); }
};

