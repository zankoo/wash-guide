import summaries from './generated/product-summaries.json' with { type: 'json' };
import type { ProductSummary } from '../lib/catalog';

// 只在产品速查页加载，和页面脚本一起按内容哈希缓存。
export const productSummaries = summaries as ProductSummary[];
