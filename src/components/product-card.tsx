import { BRAND_SHORT } from '@/data/taxonomy';
import { codeForLabel, type ProductItem } from '@/lib/catalog';
import { FavMark } from './fav-mark';
import { WarnIcon } from './icons';
import { ProductImage } from './product-image';
import { ProductLink } from './product-link';

/** 目录只提高第一张卡片的请求优先级，其他图片交给浏览器按视口加载。 */
export function ProductCard({ p, eager, favorite }: { p: ProductItem; eager?: boolean; favorite: boolean }) {
  const { ratio } = p;
  const extraCode = codeForLabel(p);
  const fullPh = p.ph.basis ? `${p.ph.label} · ${p.ph.basis}` : p.ph.label;
  return (
    <ProductLink className="card" id={p.id}>
      <div className="stage" aria-hidden="true">
        <ProductImage src={p.image} name={p.name} brand={p.brand} sizes="(max-width: 600px) 82px, 268px" card eager={eager} />
        {favorite && <FavMark />}
        {p.hazard && (
          <span className="toxic-mark" title={`极危险化学品：含${p.hazard}`}>
            <WarnIcon />
            <span>含{p.hazard.split(/\s+/)[0]}</span>
          </span>
        )}
      </div>
      {p.hazard && <span className="sr">极危险化学品，含{p.hazard}。</span>}
      {favorite && <span className="sr">已加入常用。</span>}
      <div className="bd">
        <span className={`br ${p.brand}`}>
          <span className="br-t">{BRAND_SHORT[p.brand]}</span>
          {p.code && <span className="code" aria-hidden={!extraCode}>{p.code}</span>}
        </span>
        <span className="nm">{p.name}</span>
        <span className="ty">{p.type}</span>
        <span className={`phtag ${p.ph.category} card-ph`} title={fullPh}>
          {p.ph.compact}
        </span>
        <div className="pills">
          <span className={ratio.tone ? `pill ${ratio.tone}` : 'pill'}>
            <span className="pill-ctx">{ratio.context}</span>
            <span className="pill-val">{ratio.value}</span>
          </span>
        </div>
      </div>
    </ProductLink>
  );
}
