import { NextResponse, type NextRequest } from 'next/server';
import { brandFromSlug } from '@/lib/brand-path';
import flowIds from '@/data/generated/flow-ids.json' with { type: 'json' };
import { PRODUCT_IDS } from '@/data/product-ids';

const products = new Set(PRODUCT_IDS);
const flows = new Set(flowIds);

/**
 * 未知产品、流程或品牌在开始流式渲染前设置 404，
 * 页面组件的 notFound() 负责呈现站点的错误页面和返回链接。
 */
export function proxy(request: NextRequest) {
  const [, section, segment] = request.nextUrl.pathname.split('/');
  let id: string;
  try {
    id = decodeURIComponent(segment);
  } catch {
    id = '';
  }
  const known = section === 'brands' ? brandFromSlug(id) : section === 'flows' ? flows.has(id) : products.has(id);
  return known ? NextResponse.next() : NextResponse.next({ status: 404 });
}

export const config = { matcher: ['/p/:id', '/brands/:slug', '/flows/:id'] };
