import { PH_SHORT } from './taxonomy.ts';
import { isToolAccessory } from './records.ts';
import type { PH, PhBasis, PhEvidence, PhSourceKind, Product, ProductPh } from './types';

export const PH_SOURCE_LABEL: Record<PhSourceKind, string> = {
  'product-page': '品牌官网',
  'technical-sheet': '厂商技术资料表',
  sds: 'SDS 第 9 节',
  'korean-registration': '韩国生活化学品申报',
  unrecorded: '尚未关联具体资料',
};

export const PH_BASIS_LABEL: Record<PhBasis, string> = {
  raw: '原液',
  '1%': '1% 稀释液',
};

export function phEvidenceText(evidence: PhEvidence): string {
  if (evidence.kind === 'statement') return evidence.text;
  if (evidence.rule === 'sds-overrides-na') {
    return '其他官方资料写「不适用」，SDS 第 9 节给出了 pH 数值；本站按 SDS 第 9 节标注。';
  }
  return `其他官方资料写「${PH_SHORT[evidence.previousCategory]}」，与 SDS 第 9 节不一致；本站按 SDS 第 9 节标注。`;
}

export function phEvidenceNotes(ph?: ProductPh): string[] {
  return ph?.evidence.map(phEvidenceText) ?? [];
}

export interface PhDisplay {
  category: PH | 'none';
  label: string;
  compact: string;
  basis?: string;
}

function phName(category: PH, value?: string): string {
  if (category === 'acid' && value && /^\d+(?:\.\d+)?$/.test(value) && Number(value) >= 5 && Number(value) <= 6) return '弱酸';
  return PH_SHORT[category];
}

/** 用于检索的完整 pH 说明，保留非原液的测量口径。 */
export function phText({ ph }: Product): string | undefined {
  if (!ph || ph.category === 'na') return undefined;
  const label = [phName(ph.category, ph.value), ph.value].filter(Boolean).join(' ');
  return ph.basis === 'raw' ? label : `${label} · ${PH_BASIS_LABEL[ph.basis]}`;
}

/** 从同一条证据生成详情和卡片文字，避免再解析页面文案。 */
export function phDisplay(p: Product): PhDisplay {
  if (isToolAccessory(p)) return { category: 'none', label: '配件，无 pH', compact: '配件' };
  const { ph } = p;
  if (!ph) return { category: 'none', label: 'pH 暂未收录', compact: '未收录' };
  if (ph.category === 'na') return { category: 'none', label: 'pH 不适用（官方标注）', compact: '不适用' };

  const name = phName(ph.category, ph.value);
  const basis = ph.basis === 'raw' ? undefined : PH_BASIS_LABEL[ph.basis];
  const short = ph.value ? `${name.replace(/性$/, '')} ${ph.value}` : name;
  return {
    category: ph.category,
    label: ph.value ? `${name} · pH ${ph.value}` : `${name} · 无具体数值`,
    compact: basis ? `${short} · ${ph.basis}` : short,
    basis,
  };
}
