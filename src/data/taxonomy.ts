import type { BrandId, CategoryId, SceneId } from './types';

export const BRANDS: BrandId[] = ['L', 'M', 'F', 'K', 'C', 'G', 'B', 'N', 'P'];

export const BRAND: Record<BrandId, string> = {
  L: 'Labocosmetica',
  M: 'Maniac Line',
  F: 'MAFRA',
  K: 'Koch-Chemie',
  C: 'CarPro',
  G: 'GYEON',
  B: 'BolaSolution',
  N: 'FEYNLAB',
  P: 'P&S',
};

export const BRAND_SHORT: Record<BrandId, string> = { L: 'Labo', M: 'Maniac', F: 'MAFRA', K: 'Koch', C: 'CarPro', G: 'GYEON', B: 'Bola', N: 'FEYNLAB', P: 'P&S' };

/** 官方循环的来源说明（流程页的分组标题） */
export const FLOW_SOURCE: Record<BrandId, string> = {
  L: ' 3pH® 页面与产品页的官方完整流程',
  M: '官方宣传册的完整流程',
  F: '官方产品页给出的用法与搭配（MAFRA 没有成套流程，按产品页互相推荐的顺序整理）',
  K: '官方产品页与技术资料给出的施工顺序',
  C: '官方产品页与施工手册（How-to PDF）给出的施工顺序',
  G: '官方镀膜说明书（Coatings Manual）与产品页给出的施工顺序',
  B: '日本正规代理乐天店的官方流程图与产品页给出的施工顺序',
  N: '官方镀膜施工手册（Installation Instructions）与产品页给出的施工顺序',
  P: '官方商城产品说明与瓶身标签（DIRECTIONS）给出的施工顺序',
};

export const CATS: [CategoryId, string, string][] = [
  ['pre', '预洗', 'Pre-wash · TFR'],
  ['wash', '正洗', 'Car Shampoo'],
  ['rinseless', '免冲洗 / 无水洗', 'Rinseless · Waterless'],
  ['wheel', '轮清', 'Wheel & Tyre Cleaner'],
  ['bug', '虫尸', 'Bug & Bird Dropping'],
  ['iron', '铁粉', 'Iron & Fallout'],
  ['tar', '柏油 / 除胶', 'Tar, Glue & Sap'],
  ['waterspot', '水垢 / 除染', 'Water Spot & Decon'],
  ['glass', '玻璃', 'Glass Care'],
  ['apc', 'APC', 'All Purpose Cleaner'],
  ['seal', '封体 / 蜡 / QD', 'Sealant · Wax · QD'],
  ['tyre', '轮胎养护', 'Tyre Dressing'],
  ['trim', '塑料 / 外饰养护', 'Trim & Engine Care'],
  ['int', '内饰', 'Interior'],
  ['polish', '抛光 / 脱脂', 'Polish & Prep'],
  ['coat', '镀膜', 'Ceramic Coating'],
  ['towel', '毛巾洗剂', 'Microfiber Wash'],
  ['acc', '配件', 'Accessories'],
];

export const CAT_NAME = Object.fromEntries(CATS.map(([k, n]) => [k, n])) as Record<CategoryId, string>;
export const CAT_EN = Object.fromEntries(CATS.map(([k, , en]) => [k, en])) as Record<CategoryId, string>;

export const SCENES: [SceneId, string][] = [
  ['daily', '日常洗车'],
  ['coated', '保护 / 镀膜车'],
  ['tfr', '交通膜 / 深度清洁'],
  ['ppf', 'PPF / 改色膜'],
  ['nowater', '无水 / 少水条件'],
  ['self', '自助洗车房'],
  ['wheel', '轮毂'],
  ['engine', '发动机舱'],
  ['int', '内饰'],
];

export const SCENE_NAME = Object.fromEntries(SCENES) as Record<SceneId, string>;

export const PH_LABEL = { alk: '碱性 pH', neu: '中性 pH', acid: '酸性 pH' } as const;
export const PH_SHORT = { alk: '碱性', neu: '中性', acid: '酸性' } as const;
