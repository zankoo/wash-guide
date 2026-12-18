/** 侧栏和页内目录共享定位行为，不依赖流程列表数据。 */
export function highlight(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  // 远距离动画会经过尚未布局的卡片，高度修正会让预先计算的终点失效。
  const nearby = Math.abs(el.getBoundingClientRect().top) <= window.innerHeight;
  const smooth = nearby && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
  el.classList.add('hl');
  setTimeout(() => el.classList.remove('hl'), 2200);
  history.replaceState(history.state, '', `#${id}`);
  return true;
}
