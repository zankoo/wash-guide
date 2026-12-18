import type { FlowStep, Product, StepVariant } from './types';

/** 统计保留洗车泥和含泥块的套装；纯工具从覆盖率分母排除。 */
export function isToolAccessory(p: Pick<Product, 'category' | 'form'>): boolean {
  return p.category === 'acc' && p.form === 'tool';
}

/** 完整配方和列表原文使用相同的主步骤、分支与变体顺序。 */
export function stepsOf<T>({ steps, branch }: { steps: T[]; branch?: { steps: T[] } }): T[] {
  return [...steps, ...(branch?.steps ?? [])];
}

type StepProducts = Pick<FlowStep, 'products'> & { variants?: Pick<StepVariant, 'products'>[] };
export const productsOfStep = (x: StepProducts): string[] => [
  ...(x.products ?? []), ...(x.variants ?? []).flatMap((v) => v.products ?? []),
];
