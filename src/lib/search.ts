/** 索引和输入共用兼容分解，统一重音、全角符号和瓶身下标（PRÌMUS、１：１０、Cg₀₁）。 */
export function fold(s: string): string {
  return s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * 名称的首字母缩写，用于按首字母搜索（Vorreiniger B → vb、Magic Wheel Cleaner → mwc）。
 * 驼峰写法再拆一次（ReactiveWheelCleaner → rwc、NanoMagic Shampoo → nms，同时保留 ns），
 * 纯数字词（H9.02 的 02）不计入，带字母的型号取首字母（H9.02 → h）。只有一个词的名称不生成缩写。
 */
export function initials(name: string): string[] {
  const variants = [name, name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')].map((s) =>
    (fold(s).match(/[a-z0-9]+/g) ?? []).filter((w) => /[a-z]/.test(w)).map((w) => w[0]).join(''),
  );
  return [...new Set(variants)].filter((a) => a.length >= 2);
}

/**
 * 将官方瓶身缩写展开为可匹配的规范形式（如 S0.02 → s0.02 / s002 / s02、Qs+ → qs+ / qs、Hlp1 / Hlp2 → hlp1 / hlp2）。
 * 既支持原样输入，也支持省略小数点或末尾 + 的常见写法（如 Cg0.01 瓶身印作 Cg₀₁）。
 */
export function codeTokens(code?: string): string[] {
  if (!code) return [];
  const out = new Set<string>();
  for (const part of fold(code).split(/\s*\/\s*/)) {
    const t = part.trim();
    if (!t) continue;
    out.add(t);
    if (t.includes('.')) {
      out.add(t.replace(/\./g, ''));
      const compactZero = t.replace(/^([a-z]+)0\.(\d+)$/, '$1$2');
      if (compactZero !== t) out.add(compactZero);
    }
    if (t.endsWith('+')) out.add(t.slice(0, -1));
  }
  return [...out];
}

/** 可以按首字母 / 官方缩写匹配的搜索词：至少 2 个字符，含字母，允许小数点与末尾 +（如 gs、s0.02、qs+） */
const isAbbrQuery = (w: string) => w.length >= 2 && /[a-z]/.test(w) && /^[a-z0-9][a-z0-9.]*\+?$/.test(w);

const abbrHit = (abbr: readonly string[], w: string) => isAbbrQuery(w) && abbr.some((a) => a.startsWith(w));

/** 用途词扩展；每组内取任一同义词，空格分开的组仍取交集。 */
const SYNONYMS: Record<string, string[]> = {
  '大灯发黄': ['大灯', 'headlight'], '车灯发黄': ['大灯', 'headlight'],
  '发黄': ['发黄', '大灯', '氧化'], '黄灯': ['大灯', 'headlight'],
  '铁锈': ['铁锈', '铁粉', '锈迹'], '铁粉': ['铁粉', '除铁'],
  '水印': ['水印', '水斑', '水垢'], '水渍': ['水渍', '水斑', '水垢'],
  '油膜': ['油膜', '玻璃抛光'], '树胶': ['树胶', '树脂'],
  '鸟屎': ['鸟屎', '鸟粪'], '虫子': ['虫尸', '飞虫'], '虫屎': ['虫尸', '鸟粪'],
  '轮胎发褐': ['轮胎', '橡胶'], '皮座椅': ['皮革'],
  '玻清': ['玻清', '玻璃清洁'], '轮清': ['轮清', '轮毂'],
  '胎油': ['胎油', '轮胎上光', '轮胎油', '轮胎封体'],
  '正洗': ['正洗', '洗车香波', '香波'], '洗车液': ['洗车液', '洗车香波', '香波'],
  '镀晶': ['镀晶', '镀膜'], '车衣': ['车衣', 'ppf'],
  '洗车泥': ['洗车泥', '清洁泥', '黏土', '粘土'], '粘土': ['粘土', '黏土', '清洁泥'],
};

/** 每次查询只做一次归一化和同义词扩展，产品、流程和排序共用。 */
export function prepareQuery(input: string) {
  const normalized = fold(input).trim().replace(/\s+/g, ' ').replace(/([a-z0-9.+]) ?\/ ?(?=[a-z])/g, '$1/');
  // Hlp1/Hlp2 这样的复合代号按两个条件查找，不拆分 1/2 等普通数字表达式。
  const words = normalized.split(' ').filter(Boolean).flatMap((w) =>
    /^[a-z][a-z0-9.+]*(?:\/[a-z][a-z0-9.+]*)+$/.test(w) ? w.split('/') : [w],
  );
  const terms = words.map((w) => Object.hasOwn(SYNONYMS, w) ? SYNONYMS[w] : [w]);
  return { words, terms };
}

type Query = string | ReturnType<typeof prepareQuery>;

export function matchesQuery(text: string, query: Query, abbr: readonly string[] = [], codes: readonly string[] = []): boolean {
  const { terms } = typeof query === 'string' ? prepareQuery(query) : query;
  return terms.every((group) => group.some((w) => text.includes(w) || abbrHit(codes, w) || abbrHit(abbr, w)));
}

export function suggestions(query: string): string[] {
  const related = Object.entries(SYNONYMS).filter(([k]) => k.includes(query) || query.includes(k)).flatMap(([, words]) => words);
  return [...new Set(related.length ? related : ['大灯', '铁粉', '水斑', '皮革'])].slice(0, 4);
}

/** 搜索结果排序用的字段，都需要先 fold */
export interface RankFields {
  /** 产品名 */
  name: string;
  /** 官方瓶身缩写（如 gs、po、s0.02） */
  codes?: string[];
  /** 一句话类型说明，如「铁粉去除凝胶」 */
  type: string;
  /** 分类、子分类、适用材质 */
  tags: string;
  /** 产品名的首字母缩写（见 initials） */
  abbr: string[];
}

/**
 * 搜索结果的相关度，按每个搜索词累加：官方缩写精确命中 8、官方缩写前缀命中 7、名称开头 / 首字母缩写 6、
 * 名称其他位置 5、类型开头 4、类型其他位置 3、分类 / 材质 2、其他字段 1。
 * 这样搜「gs」时 Green Star（Gs）排在 Gs9 / Gsf 和 Glas Star 前面；搜「铁粉」时铁粉去除剂排在前面。
 */
export function relevance(f: RankFields, query: Query): number {
  const { words } = typeof query === 'string' ? prepareQuery(query) : query;
  const codes = f.codes ?? [];
  return words.reduce((sum, w) => {
    if (isAbbrQuery(w) && codes.includes(w)) return sum + 8;
    if (abbrHit(codes, w)) return sum + 7;
    if (f.name.startsWith(w)) return sum + 6;
    if (abbrHit(f.abbr, w)) return sum + 6;
    if (f.name.includes(w)) return sum + 5;
    if (f.type.startsWith(w)) return sum + 4;
    if (f.type.includes(w)) return sum + 3;
    if (f.tags.includes(w)) return sum + 2;
    return sum + 1;
  }, 0);
}
