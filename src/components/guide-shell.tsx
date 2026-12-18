import type { ReactNode } from 'react';
import { BRAND, BRANDS } from '@/data/taxonomy';
import { brandPath } from '@/lib/brand-path';
import { FilterBar } from './filter-bar';
import { Footer, Masthead } from './hero';
import { PageSlide } from './page-slide';
import { Sidebar } from './sidebar';
import { ViewTabs } from './view-tabs';

/** 共用界面，各路由在外层提供自己需要的目录数据。 */
export function GuideShell({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <div className="main-col">
        <Masthead />
        <FilterBar />
        <div className="wrap">
          <main>
            <div className="guide-heading">
              <h1>{heading}</h1>
              <details>
                <summary>品牌目录</summary>
                <nav aria-label="品牌目录">
                  {BRANDS.map((id) => <a key={id} href={brandPath(id)}>{BRAND[id]}</a>)}
                </nav>
              </details>
            </div>
            <PageSlide>{children}</PageSlide>
          </main>
        </div>
        <Footer />
      </div>
      <ViewTabs className="tabs bottom" />
    </div>
  );
}
