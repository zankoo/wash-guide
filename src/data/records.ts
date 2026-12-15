import type { Flow, FlowStep, Product } from './types';

/** 统计保留洗车泥和含泥块的套装；纯工具从覆盖率分母排除。 */
export function isToolAccessory(p: Pick<Product, 'category' | 'form'>): boolean {
  return p.category === 'acc' && p.form === 'tool';
}

export const stepsOf = (f: Flow): FlowStep[] => [...f.steps, ...(f.branch?.steps ?? [])];
export const productsOfStep = (x: FlowStep): string[] => [
  ...(x.products ?? []), ...(x.variants ?? []).flatMap((v) => v.products ?? []),
];
