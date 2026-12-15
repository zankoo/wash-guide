import { CatalogProvider } from '@/components/catalog-state';
import { GuideShell } from '@/components/guide-shell';
import { productSummaries } from '@/data/catalog';
import { LegacyHashRedirect } from '@/components/legacy-hash-redirect';
import { ProductBrowser } from '@/components/product-browser';

export default function ProductsPage() {
  return (
    <CatalogProvider products={productSummaries} flows={[]}>
      <GuideShell>
        <LegacyHashRedirect />
        <ProductBrowser />
      </GuideShell>
    </CatalogProvider>
  );
}
