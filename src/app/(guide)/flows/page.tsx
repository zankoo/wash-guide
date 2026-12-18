import { BreadcrumbData } from '@/components/breadcrumbs';
import { pageMetadata } from '@/lib/seo';
import { FlowBrowser } from '@/components/flow-browser';
import { FLOWS } from '@/data';
import { flowView } from '@/data/flow-view';
import { flowChips, flowItems } from '@/data/catalog';
import { CatalogProvider } from '@/components/catalog-state';
import { GuideShell } from '@/components/guide-shell';

const cards = FLOWS.map(flowView);
const chips = flowChips(FLOWS);

export const metadata = pageMetadata({
  path: '/flows',
  title: '洗车流程与产品组合 · 预洗、正洗和镀膜养护',
  description: `按日常洗车、镀膜车养护、内饰清洁等场景查找 ${FLOWS.length} 套洗车流程与产品组合。对照 Labocosmetica 3pH® 等品牌流程的施工顺序、用量和注意事项。`,
});

const intro = (
  <div className="ph-explain">
    <div className="phx">
      <span className="phtag alk">碱性 pH</span>
      <b>去有机污垢</b>
      <p>路面油污、机油、飞虫、尾气烟尘、交通膜。代表：PRÌMUS 2.0、LIBERA、DÙCTILE。</p>
    </div>
    <div className="phx">
      <span className="phtag neu">中性 pH</span>
      <b>手洗时去静态污垢</b>
      <p>配合手套的机械作用，不影响前后步骤的化学作用，也不伤保护层。代表：SÈMPER、REVÌTAX。</p>
    </div>
    <div className="phx">
      <span className="phtag acid">酸性 pH</span>
      <b>去无机污垢</b>
      <p>水垢、水斑、酸雨残留和矿物盐，恢复镀膜和封体性能。代表：PURÌFICA、RENOVA、ÈNERGO。</p>
    </div>
  </div>
);

export default function FlowsPage() {
  return (
    <CatalogProvider products={[]} flows={flowItems} chips={chips}>
      <GuideShell heading="洗车流程与产品组合">
        <BreadcrumbData items={[{ name: '洗车流程与产品组合', path: '/flows' }]} />
        <FlowBrowser cards={cards} intro={intro} />
      </GuideShell>
    </CatalogProvider>
  );
}
