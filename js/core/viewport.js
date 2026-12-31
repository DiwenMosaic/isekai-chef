/**
 * 视口比例锁定（横屏 960x640 / 竖屏 420x760）与舞台坐标转换
 */
const STAGE_DIMS = {
  landscape: { w: 960, h: 640 },
  portrait: { w: 420, h: 760 }
};
let orientation = (() => {
  try {
    const saved = localStorage.getItem('chef_orientation');
    if (saved === 'landscape' || saved === 'portrait') return saved;
  } catch (e) {}
  return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
})();
let STAGE_W = STAGE_DIMS[orientation].w;
let STAGE_H = STAGE_DIMS[orientation].h;
function setOrientation(mode) {
  orientation = (mode === 'portrait') ? 'portrait' : 'landscape';
  STAGE_W = STAGE_DIMS[orientation].w;
  STAGE_H = STAGE_DIMS[orientation].h;
  try { localStorage.setItem('chef_orientation', orientation); } catch (e) {}
  const stage = document.getElementById('game-stage');
  if (stage) stage.classList.toggle('mode-portrait', orientation === 'portrait');
  const bL = document.getElementById('btn-orient-landscape');
  const bP = document.getElementById('btn-orient-portrait');
  if (bL) bL.classList.toggle('active', orientation === 'landscape');
  if (bP) bP.classList.toggle('active', orientation === 'portrait');
  const bh = document.getElementById('btn-hud-orient');
  if (bh) bh.textContent = orientation === 'portrait' ? '🖥️横屏' : '📱竖屏';
  const dragSvg = document.getElementById('hs-drag-overlay');
  if (dragSvg) dragSvg.setAttribute('viewBox', `0 0 ${STAGE_W} ${STAGE_H}`);
  if (window.hideCardPreview) window.hideCardPreview();
  fitGameStage();
  if (state.screen === 'game') {
    if (typeof renderHand === 'function') renderHand();
    requestAnimationFrame(updateCoach);
  }
}
function fitGameStage() {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
function toStageRect(el) {
  const stage = document.getElementById('game-stage');
  const sr = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const sx = STAGE_W / (sr.width || STAGE_W);
  const sy = STAGE_H / (sr.height || STAGE_H);
  return {
    left: (r.left - sr.left) * sx,
    top: (r.top - sr.top) * sy,
    width: r.width * sx,
    height: r.height * sy,
    bottom: (r.bottom - sr.top) * sy
  };
}

