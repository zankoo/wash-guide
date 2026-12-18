'use client';

import Image from 'next/image';
import { useState } from 'react';
import { BRAND } from '@/data/taxonomy';
import type { BrandId } from '@/data/types';

interface Props {
  src: string | undefined;
  name: string;
  brand: BrandId;
  alt?: string;
  sizes: string;
  card?: boolean;
  /** 首屏大图：立即加载并提高优先级 */
  eager?: boolean;
}

const smallScreen = '(max-width: 600px)';
const thumbnail = (src: string) => src.replace(/^\/img\//, '/thumb/');

/** 手机卡片优先用缩略图，资源不可用时重试原图。详情和分享仍使用完整产品图。 */
export function ProductImage({ src, name, brand, alt = name, sizes, card, eager }: Props) {
  const [failed, setFailed] = useState<'thumb' | 'original'>();
  if (!src || failed === 'original') return <Placeholder name={name} brand={brand} />;
  const small = card && !failed ? thumbnail(src) : undefined;
  const image = (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      onError={(event) => setFailed(small && event.currentTarget.currentSrc.endsWith(small) ? 'thumb' : 'original')}
    />
  );
  if (!small) return image;
  return (
    <>
      {eager && (
        <>
          <link rel="preload" as="image" href={small} media={smallScreen} fetchPriority="high" />
          <link rel="preload" as="image" href={src} media="(width > 600px)" fetchPriority="high" />
        </>
      )}
      <picture>
        <source media={smallScreen} srcSet={small} />
        {image}
      </picture>
    </>
  );
}

export function Placeholder({ name, brand }: { name: string; brand: BrandId }) {
  return (
    <div className={`ph-img ${brand}`} role="img" aria-label={`${BRAND[brand]} ${name}，暂无产品图`}>
      <i />
      <b>{name}</b>
      <span>{BRAND[brand]} · 暂无产品图</span>
    </div>
  );
}

/** 流程小图旁已有完整名称，读屏时只播报一次。 */
export function ProductThumb({ src, name, brand }: { src: string | undefined; name: string; brand: BrandId }) {
  const [failed, setFailed] = useState<'thumb' | 'original'>();
  if (!src || failed === 'original') return <i className={`ph-mini ${brand}`} aria-hidden="true">{name.slice(0, 2)}</i>;
  return <Image src={failed ? src : thumbnail(src)} alt="" width={32} height={32} onError={() => setFailed(failed ? 'original' : 'thumb')} />;
}
