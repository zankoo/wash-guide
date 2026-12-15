import ids from './generated/product-ids.json' with { type: 'json' };

// proxy 只加载 ID，不引入完整资料。
export const PRODUCT_IDS: readonly string[] = ids;
