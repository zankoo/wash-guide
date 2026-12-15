'use client';

import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from 'react';
import { useCatalogResults } from './catalog-state';
import { useFilters } from './filter-state';
import { useGuide } from './guide-state';

const DIRECTION = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' };

/**
 * 页面内容的方向转场：去流程（前进）时内容向左滑出、新内容从右滑入，回产品（后退）时相反。
 * 必须放在 page 里而不是 layout：layout 跨导航保持不变，不会触发进入 / 离开。
 */
export function PageSlide({ children }: { children: ReactNode }) {
  const { isFlows } = useGuide();
  const { category, scene, brand } = useFilters();
  const { query } = useCatalogResults();
  const scope = isFlows ? `${brand}/${scene}` : category;
  const top = useRef<HTMLDivElement>(null);
  const previous = useRef({ scope, query });

  // 等查询结果真正提交再回到开头。打开或关闭详情不改变查询，保留原来的阅读位置。
  // 产品页的品牌与材质变更由 GuideProvider 单独保留分类锚点。
  useLayoutEffect(() => {
    if (previous.current.scope === scope && previous.current.query === query) return;
    previous.current = { scope, query };
    const el = top.current;
    if (el && el.getBoundingClientRect().top < parseFloat(getComputedStyle(el).scrollMarginTop)) {
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [scope, query]);

  return (
    <ViewTransition enter={DIRECTION} exit={DIRECTION} default="none">
      <div className="list" ref={top}>{children}</div>
    </ViewTransition>
  );
}
