import type { FlowEntry, FlowStep, StepVariant } from './types';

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
