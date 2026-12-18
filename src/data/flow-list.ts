import list from './generated/flow-list.json' with { type: 'json' };
import type { FlowItem, ProductChip } from '../lib/catalog';
import { codeTokens, fold, initials } from '../lib/search';
import type { FlowView } from './flow-view';
import { productsOfStep, stepsOf } from './records';
import { SCENE_NAME } from './taxonomy';

// 只携带流程涉及的产品。检索词由展示字段构建，避免随页面重复发送步骤原文。
type Chip = ProductChip & { type: string };
export const { cards, chips } = list as { cards: FlowView[]; chips: Chip[] };
const byId = new Map(chips.map((p) => [p.id, p]));
const getProduct = (id: string) => byId.get(id)!;

/** 流程按首字母与产品官方缩写搜索（搜 vb / s0.02 找到对应流程） */
function flowInitials(f: FlowView): string[] {
  const products = stepsOf(f).flatMap((x) => productsOfStep(x).map(getProduct));
  const names = [f.en ?? '', ...products.map((p) => p.name)];
  return [...new Set([...names.flatMap(initials), ...products.flatMap((p) => codeTokens(p.code))])];
}

function flowSearchText(f: FlowView): string {
  return fold([
    f.name, f.en ?? '', f.summary, SCENE_NAME[f.scene], ...f.tags, ...f.notes,
    f.kind === 'combo' ? f.at : '', f.branch?.name ?? '',
    ...stepsOf(f).flatMap((x) => [
      x.phase, x.ratio ?? '', x.how ?? '', ...(x.extras ?? []),
      ...(x.variants ?? []).flatMap((v) => [v.name, v.ratio ?? '', v.how ?? '']),
      ...productsOfStep(x).map((id) => {
        const p = getProduct(id);
        return [p.name, ...codeTokens(p.code), p.type].join(' ');
      }),
    ]),
  ].join(' '));
}

export const flowItems: FlowItem[] = cards.map((f) => ({
  id: f.id, brand: f.brand, scene: f.scene, kind: f.kind, name: f.name,
  text: flowSearchText(f), abbr: flowInitials(f),
}));
