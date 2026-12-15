'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { fragmentId } from '@/lib/filters';
import { useCatalogData } from './catalog-state';
import { useOpenProduct } from './product-link';

/** 兼容旧版静态站的链接：/#产品id → /p/产品id，/#flows 或 /#流程id → /flows */
export function LegacyHashRedirect() {
  const router = useRouter();
  const { products } = useCatalogData();
  const openProduct = useOpenProduct();
  useEffect(() => {
    const go = () => {
      if (location.pathname !== '/') return;
      const h = fragmentId(location.hash);
      if (!h) return;
      if (h === 'flows') router.replace('/flows');
      else if (/^[fc]-/.test(h)) router.replace(`/flows#${h}`);
      else if (products.some((p) => p.id === h)) {
        // 先去掉 hash，再以弹出面板打开产品，关闭后回到列表
        history.replaceState(history.state, '', location.pathname + location.search);
        openProduct(h);
      }
    };
    go();
    // 已经在首页时再打开旧链接只改变 hash，页面不会重新加载
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, [router, products, openProduct]);
  return null;
}
