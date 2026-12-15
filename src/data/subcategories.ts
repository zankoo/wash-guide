import navigation from './generated/navigation.json' with { type: 'json' };
import type { Subcategory } from './types';

/** 浏览器只需要名称和数量，带完整产品 ID 的导航留在服务端。 */
export const NAVIGATION = navigation as (Omit<Subcategory, 'ids'> & { count: number })[];
