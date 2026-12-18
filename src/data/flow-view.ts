import { imageSrc } from './product-view.ts';
import { stepsOf, productsOfStep } from './records.ts';
import type { FlowEntry, FlowStep, StepVariant, Product } from './types';

// 流程卡不提供水量换算。只传原文，去掉分支和变体里的结构化配方。
function variantView({ ratio, ...rest }: StepVariant) {
  return { ...rest, ...(ratio && { ratio: ratio.originalText }) };
}

function stepView({ ratio, variants, ...rest }: FlowStep) {
  return {
    ...rest,
    ...(ratio && { ratio: ratio.originalText }),
    ...(variants && { variants: variants.map(variantView) }),
  };
}

export function flowView({ steps, branch, ...rest }: FlowEntry) {
  return {
    ...rest,
    steps: steps.map(stepView),
    ...(branch && { branch: { ...branch, steps: branch.steps.map(stepView) } }),
  };
}

export type FlowView = ReturnType<typeof flowView>;
export type FlowStepView = ReturnType<typeof stepView>;
export type StepVariantView = ReturnType<typeof variantView>;

/** 独立流程页只发送本页实际用到的产品标签，包含分支和所有备选方案。 */
export function chipsFor(flows: readonly FlowEntry[], getProduct: (id: string) => Product) {
  const ids = new Set(flows.flatMap((f) => stepsOf(f).flatMap(productsOfStep)));
  return Array.from(ids, (id) => {
    const p = getProduct(id);
    return { id, name: p.name, ...(p.code ? { code: p.code } : {}), brand: p.brand, image: imageSrc(p) };
  });
}
