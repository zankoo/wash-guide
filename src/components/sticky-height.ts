/** 将吸顶元素的边框盒高度写到所属范围，锚点偏移与实际换行、字体和缩放同步。 */
function observeHeight(element: HTMLElement, scope: HTMLElement, property: string) {
  const measure = () => scope.style.setProperty(property, `${element.getBoundingClientRect().height}px`);
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(element, { box: 'border-box' });
  return () => {
    observer.disconnect();
    scope.style.removeProperty(property);
  };
}

// React 19 的回调 ref 在卸载时执行返回的清理函数。
export function measureFilterBar(element: HTMLDivElement | null) {
  if (element) return observeHeight(element, document.documentElement, '--bar-h');
}

export function measureSectionHeader(element: HTMLDivElement | null) {
  if (element?.parentElement) return observeHeight(element, element.parentElement, '--section-h');
}
