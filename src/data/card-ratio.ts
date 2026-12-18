import { isToolAccessory } from './records.ts';
import { TOOL_NAME } from './tools.ts';
import type { Product, Recipe } from './types';

export interface CardRatio {
  context: string;
  value: string;
  tone?: 'ghost' | 'ready';
}

const accessory: CardRatio = { context: '配件', value: '无需稀释', tone: 'ghost' };
const noRatio: CardRatio = { context: '稀释比例', value: '见包装说明', tone: 'ghost' };
const ready: CardRatio = { context: '即用', value: '无需稀释', tone: 'ready' };

const stripNotes = (text: string) => text.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').trim();
const isReadyRatio = (r: Recipe) =>
  r.kind === 'ready' || (r.kind === 'dose' && (r.unit === 'drop' || r.unit === 'spray'));

function cardScene(tool: string, rawScene: string): string {
  const cleaned = stripNotes(rawScene).replace(/\s*·\s*/g, ' / ');
  if (!cleaned || cleaned === tool) return '';
  if (/^(视脏污程度|视脏污|按污垢和表面|视用途|常规|最高稀释)$/.test(cleaned)) return '';
  if (tool === '桶洗') {
    const bucket = cleaned.replace(/^手洗(?:\s*\/\s*|\s*或\s*)?/, '').trim();
    if (!bucket || /^(水桶|洗车桶|水桶手洗|洗车设备|泡沫)$/.test(bucket)) return '';
    return bucket.includes(' / ') || bucket.includes('、') ? bucket.split(/\s*\/\s*|、/)[0].trim() : bucket;
  }
  if (tool === '喷雾壶' && /^(泡沫喷壶|压力喷壶|泡沫喷壶\s*\/\s*压力喷壶|手工)$/.test(cleaned)) return '';
  if (cleaned === '洗衣机洗超纤布') return '洗衣机';
  const concise = cleaned.includes(' / ') || cleaned.includes('、') ? cleaned.split(/\s*\/\s*|、/)[0].trim() : cleaned;
  return concise === tool ? '' : concise;
}

/** 只展示一个常用场景。场景与用量分别投影，保留「即用版」等带用量关键词的场景。 */
export function cardRatio(p: Product): CardRatio {
  if (isToolAccessory(p)) return accessory;
  const valid = p.dilutions.filter((d) => d.role !== 'limit' && d.ratio.kind !== 'instruction');
  if (!valid.length) return noRatio;
  if (valid.every(({ ratio }) => isReadyRatio(ratio))) return ready;

  const { scene: rawScene, originalText, tool: toolId, ratio } = valid[0];
  let value = stripNotes(originalText);
  if (ratio.kind === 'ratio' && ratio.bound === 'maxWater' && stripNotes(rawScene) === '最高稀释' && !value.startsWith('最稀')) {
    value = `最稀 ${value}`;
  }
  const tool = toolId === 'none' ? '' : TOOL_NAME[toolId];
  const scene = cardScene(tool, rawScene);
  const context = tool && scene && !scene.includes(tool) ? `${tool} · ${scene}` : scene || tool;
  return { context: context || '推荐比例', value };
}
