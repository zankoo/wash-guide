import type { infer as Infer } from 'zod';
import type { comboRecord, flowRecord, productRecord, subcategory } from './schema';

export type { Recipe } from './recipe';
export type { ToolId } from './tools';
export type { SdsSourceId } from './sds-sources';

export type BrandId = 'L' | 'M' | 'F' | 'K' | 'C' | 'G' | 'B' | 'N' | 'P';
export type CategoryId =
  | 'pre' | 'wash' | 'rinseless' | 'wheel' | 'bug' | 'iron' | 'tar' | 'waterspot'
  | 'glass' | 'apc' | 'seal' | 'tyre' | 'trim' | 'int' | 'polish' | 'coat' | 'towel' | 'acc';
export type SceneId =
  | 'daily' | 'coated' | 'tfr' | 'ppf' | 'nowater' | 'self' | 'wheel' | 'engine' | 'int';
export type PH = 'alk' | 'neu' | 'acid';
export type CautionId =
  | 'sun' | 'sunOk' | 'hot' | 'dry' | 'test' | 'shake'
  | 'gloves' | 'ppe' | 'ventilate' | 'flammable' | 'storage' | 'pro';

/** 文件内的子分类和顺序在编译时生成导航，品牌和分类由文件和子分类推导。 */
export type ProductRecord = Infer<typeof productRecord>;
export type Product = Omit<ProductRecord, 'subcategory' | 'order'> & { brand: BrandId; category: CategoryId };
export type Subcategory = Infer<typeof subcategory> & { ids: string[] };
export type DilutionRow = Product['dilutions'][number];
export type SafetyDataSheet = NonNullable<Product['sds']>;
export type ProductHazard = NonNullable<Product['hazard']>;
export type ProductPh = NonNullable<Product['ph']>;
export type PhBasis = ProductPh['basis'];
export type PhSourceKind = ProductPh['source']['kind'];
export type PhEvidence = ProductPh['evidence'][number];

export type Flow = Infer<typeof flowRecord> & { brand: BrandId };
export type Combo = Infer<typeof comboRecord> & { brand: BrandId };
export type FlowEntry = (Flow & { kind: 'off' }) | (Combo & { kind: 'combo' });
export type FlowStep = Flow['steps'][number];
export type StepVariant = NonNullable<FlowStep['variants']>[number];
