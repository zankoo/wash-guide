import { WebsiteData } from '@/components/breadcrumbs';
import { pageMetadata } from '@/lib/seo';
import { GuideShell } from '@/components/guide-shell';
import { PRODUCT_IDS } from '@/data/product-ids';
import { LegacyHashRedirect } from '@/components/legacy-hash-redirect';
import { ProductBrowser, ProductCatalog } from '@/components/product-browser';

export const metadata = pageMetadata({
  path: '/',
  title: '洗车液稀释比例、配比换算与施工步骤',
  description: `按品牌、用途和材质查询 ${PRODUCT_IDS.length} 款洗车及汽车美容产品。对照 PA 壶、喷雾壶和桶洗的稀释比例，按水量换算原液用量，查看施工步骤、pH 依据和安全数据表（SDS）。`,
});

export default function ProductsPage() {
  return (
    <ProductCatalog>
      <GuideShell heading="洗车产品与稀释比例">
        <WebsiteData />
        <LegacyHashRedirect />
        <ProductBrowser />
      </GuideShell>
    </ProductCatalog>
  );
}
