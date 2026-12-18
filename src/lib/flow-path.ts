/** 单步追加或替换依附于基础流程，单独打开时直接定位到组合。 */
type FlowLinkTarget = { kind: 'off'; id: string } | { kind: 'combo'; id: string; base: string };

export function flowPath(f: FlowLinkTarget) {
  return `/flows/${f.kind === 'combo' ? f.base : f.id}` as const;
}

export function flowHref(f: FlowLinkTarget) {
  return f.kind === 'combo' ? `${flowPath(f)}#${f.id}` : flowPath(f);
}
