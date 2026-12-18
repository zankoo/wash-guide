'use client';

import { useEffect, useState } from 'react';
import { NAVIGATION } from '@/data/subcategories';
import { BRAND, BRANDS, CATS, SCENES } from '@/data/taxonomy';
import type { SceneId } from '@/data/types';
import { highlight } from './highlight-flow';
import { useGuide } from './guide-state';
import { useFilters } from './filter-state';
import { useCatalogResults } from './catalog-state';
import { isDead } from '@/lib/catalog-results';
import { StarIcon } from './icons';
import { Indicator } from './indicator';
import { Logo } from './hero';
import { ViewTabs } from './view-tabs';

/** 用当前 DOM 顺序选择观察区域内的首项，反向滚动时同样适用。 */
function useScrollSpy(selector: string, sections: readonly unknown[], expanded?: ReadonlySet<string>) {
  const [active, setActive] = useState('');
  useEffect(() => {
    const elements = [...document.querySelectorAll<HTMLElement>(selector)];
    if (!elements.length) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      const top = elements.find((element) => visible.has(element));
      if (top) setActive(top.id);
    }, { rootMargin: '-90px 0px -60% 0px' });
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [selector, sections, expanded]);
  return active;
}

interface Pin {
  cat?: string;
  sub?: string;
  flow?: string;
}

/**
 * 钉住目标后，等这次滚动停下来（150ms 内没有新的 scroll 事件）再恢复跟随滚动；
 * 用户中途自己滚动（滚轮、手指、键盘）时立即恢复。
 */
function usePin(): [Pin | null, (p: Pin) => void] {
  const [pin, setPin] = useState<Pin | null>(null);
  useEffect(() => {
    if (!pin) return;
    let timer = 0;
    const release = () => setPin(null);
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(release, 150);
    };
    const opts = { passive: true } as const;
    addEventListener('scroll', onScroll, opts);
    addEventListener('wheel', release, opts);
    addEventListener('touchstart', release, opts);
    addEventListener('keydown', release);
    return () => {
      clearTimeout(timer);
      removeEventListener('scroll', onScroll);
      removeEventListener('wheel', release);
      removeEventListener('touchstart', release);
      removeEventListener('keydown', release);
    };
  }, [pin]);
  return [pin, setPin];
}

/** 桌面左侧索引栏：品牌、分类目录（产品页）或场景与流程目录（流程页） */
export function Sidebar() {
  const { isFlows, jumpTo, expanded, setBrand } = useGuide();
  const { ready, brand, category, setCategory, scene, setScene } = useFilters();
  const {
    browsing, productGroups, flows: shownFlows, indexCounts, subCounts,
    productBrandCounts, flowBrandCounts, flowSceneCounts, favoriteCount, favoriteTotal,
  } = useCatalogResults();
  const counts = isFlows ? flowBrandCounts : productBrandCounts;
  // 按实际提交的分组重新观察。结果数量相同，分类顺序和节点仍可能改变。
  const spyCat = useScrollSpy('.sec', productGroups, expanded);
  const spySub = useScrollSpy('.subgrp', productGroups, expanded);
  const spyFlow = useScrollSpy('.flow', shownFlows);
  const [pin, setPin] = usePin();
  const activeCat = pin ? pin.cat : spyCat;
  const activeSub = pin ? pin.sub : spySub;
  const activeFlow = pin ? pin.flow : spyFlow;

  // 「我的常用」是一个独立范围：分类目录照常用于跳转，只统计常用里的产品
  const favMode = !isFlows && category === 'fav';

  return (
    <aside className="side" aria-label="索引" inert={!ready}>
      <div className="side-id">
        <Logo />
        <span>洗车施工速查</span>
      </div>
      <ViewTabs className="tabs side-tabs" />

      {!isFlows && (
        <ul className="side-list" role="list">
          <li>
            {/* 还没收藏时仍可点开，看到如何加入常用的说明；收藏了但当前条件下一款都没有时不可点 */}
            <button
              type="button"
              className="side-fav"
              aria-pressed={favMode}
              disabled={!favMode && favoriteTotal > 0 && !favoriteCount}
              onClick={() => setCategory(favMode ? '' : 'fav')}
            >
              {favMode && <Indicator name="ind-fav" />}
              <StarIcon filled />
              我的常用
              <small>{favoriteCount}</small>
            </button>
          </li>
        </ul>
      )}
      <div className="side-sec">
        <h2>品牌</h2>
        <ul className="side-list" role="list">
          {(['', ...BRANDS] as const).map((b) => (
            <li key={b || 'all'}>
              <button
                type="button"
                aria-pressed={brand === b}
                disabled={isDead(counts[b], brand === b, !b)}
                onClick={() => setBrand(b)}
              >
                {brand === b && <Indicator name="ind-brand" />}
                {b ? BRAND[b] : '全部品牌'}
                <small>{counts[b] ?? 0}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {isFlows ? (
        <>
          <div className="side-sec">
            <h2>场景</h2>
            <ul className="side-list compact" role="list">
              {([['', '全部场景'] as const, ...SCENES] as const)
                .map(([k, n]) => (
                  <li key={k || 'all'}>
                    <button
                      type="button"
                      aria-pressed={scene === k}
                      disabled={isDead(flowSceneCounts[k], scene === k, !k)}
                      onClick={() => setScene(k as SceneId | '')}
                    >
                      {scene === k && <Indicator name="ind-scene" />}
                      {n}
                      <small>{flowSceneCounts[k] ?? 0}</small>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
          <nav className="side-sec" aria-label="流程目录">
            <h2>流程目录</h2>
            {BRANDS.map((b) => {
              const own = shownFlows.filter((f) => f.brand === b);
              if (!own.length) return null;
              return (
                <div className="side-group" key={b}>
                  <span className={`br ${b}`}>{BRAND[b]}</span>
                  <ul className="side-index" role="list">
                    {own.map((f) => (
                      <li key={f.id}>
                        <a
                          href={`#${f.id}`}
                          className={f.kind}
                          aria-current={activeFlow === f.id ? 'location' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            setPin({ flow: f.id });
                            highlight(f.id);
                          }}
                        >
                          {f.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        </>
      ) : (
        <nav className="side-sec side-categories" aria-label="分类目录">
          <h2>{favMode ? '分类（我的常用）' : '分类'}</h2>
          <ul className="side-index" role="list">
            {CATS.filter(([k]) => indexCounts[k]).map(([k, n]) => {
              const here = activeCat === `cat-${k}`;
              const subs = NAVIGATION.filter((s) => s.category === k && subCounts[s.id]);
              return (
                <li key={k}>
                  <a
                    href={`#cat-${k}`}
                    aria-current={here ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setPin({ cat: `cat-${k}` });
                      // 链接进来时可能只看某一个分类（窄屏的分类筛选）：点别的分类时先回到全部分类再跳
                      if (category && !favMode && category !== k) setCategory('');
                      // 常用列表不折叠，不改动全部产品里各分类的展开状态
                      jumpTo(`cat-${k}`, favMode ? undefined : k);
                    }}
                  >
                    {n}
                    <small>{indexCounts[k]}</small>
                  </a>
                  {/* 常用和筛选后的列表不分子分类，没有可跳转的子分类位置 */}
                  {here && browsing && subs.length > 1 && (
                    <ul className="side-subs" role="list">
                      {subs.map((s) => (
                        <li key={s.id}>
                          <a
                            href={`#sub-${s.id}`}
                            aria-current={activeSub === `sub-${s.id}` ? 'location' : undefined}
                            onClick={(e) => {
                              e.preventDefault();
                              setPin({ cat: `cat-${k}`, sub: `sub-${s.id}` });
                              jumpTo(`sub-${s.id}`, k);
                            }}
                          >
                            {s.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </aside>
  );
}
