import type { Metadata } from 'next';
import { BRAND, TOOL_NAME, imageSrc, type DilutionRow, type Product } from '@/data';
import { codeForLabel } from './catalog';
import { SITE_NAME, siteUrl } from './site';

interface PageInfo {
  path: `/${string}`;
  title: string;
  description: string;
  image?: { src: string; alt: string };
}

/** 只在可索引的页面调用，筛选条件和分享参数不产生新网址。 */
export function pageMetadata({ path, title, description, image }: PageInfo): Metadata {
  const url = siteUrl(path);
  const fullTitle = path === '/' ? `${SITE_NAME} · ${title}` : `${title} · ${SITE_NAME}`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    robots: { 'max-image-preview': 'large' },
    openGraph: {
      type: 'website', siteName: SITE_NAME, locale: 'zh_CN', url,
      title: fullTitle, description,
      images: image ? [{ url: new URL(image.src, url).href, alt: image.alt }] : undefined,
    },
  };
}

export function productLabel(p: Pick<Product, 'name' | 'code'>): string {
  const code = codeForLabel(p);
  return code ? `${p.name} (${code})` : p.name;
}

function recipeExample({ scene, tool, originalText }: DilutionRow) {
  const name = TOOL_NAME[tool];
  const explicit = tool === 'none' || scene.includes(name)
    || (tool === 'sprayer' && scene.includes('喷壶'))
    || (tool === 'bucket' && /手洗|水桶/.test(scene));
  return `${explicit ? '' : name + ' '}${scene} ${originalText}`;
}

export function productMetadata(p: Product): Metadata {
  const name = productLabel(p);
  const label = `${BRAND[p.brand]} ${name}`;
  // 认证限值、即用说明和滴数都不能当作原液加水比例。
  const uses = p.dilutions.filter((d) => d.role !== 'limit');
  const mixes = uses.filter(({ ratio }) => ['ratio', 'range', 'choices', 'fixedVolume'].includes(ratio.kind));
  const amounts = mixes.length ? mixes : uses.filter((d) => d.ratio.kind === 'dose');
  const material = p.materials.originalText;
  const subject = mixes.length ? '稀释比例' : amounts.length ? '施工用量' : p.steps.length ? '施工步骤' : '';
  const type = p.type.split(' · ')[0].replace(/（[^（）]*）$/, '').trim();
  const title = `${name}${subject ? ' ' + subject : ''} · ${BRAND[p.brand]} ${type}`;
  const details = [`${label}，${p.hazard ? type : p.type}。`];
  if (p.hazard) {
    // 短摘要中不展示脱离安全提示的调配数字。
    details.push(`含${p.hazard.ingredient}。请先查看安全提示和安全数据表（SDS），再核对具体场景的用法。`);
  } else if (amounts.length) {
    // 保留原目录的首选场景，第二个示例优先给另一种工具。
    const first = amounts[0];
    const other = amounts.find((row) => row.tool !== first.tool) ?? amounts[1];
    const examples = other ? [first, other] : [first];
    details.push(`${examples.map(recipeExample).join('；')}。`);
  } else {
    const ready = uses.find((d) => d.ratio.kind === 'ready');
    if (ready) details.push(`${ready.scene}，${ready.originalText}。`);
    if (p.steps.length) details.push(`查看 ${p.steps.length} 步施工说明。`);
    else if (p.sizes !== '—') details.push(`规格为 ${p.sizes}。`);
    else if (p.notes[0]) details.push(p.notes[0]);
  }
  // 使用材质原文，保留“玻璃除外”等限制。
  if (material !== '—') details.push(`适用材质为${material}。`);
  const src = imageSrc(p);
  return pageMetadata({
    path: `/p/${p.id}`, title, description: details.join(''),
    image: src ? { src, alt: `${label} 产品图` } : undefined,
  });
}
