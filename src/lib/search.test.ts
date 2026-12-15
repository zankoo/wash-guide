import { describe, expect, it } from 'vitest';
import { codeTokens, fold, initials, matchesQuery, relevance } from './search';

describe('搜索', () => {
  it('忽略重音和大小写', () => {
    expect(matchesQuery(fold('PRÌMUS 2.0 碱性泡沫预洗'), 'primus')).toBe(true);
    expect(matchesQuery(fold('SÈMPER'), 'Semper')).toBe(true);
  });

  it('按用途同义词搜索，同时保留多个条件取交集', () => {
    expect(matchesQuery(fold('大灯 / 金属 抛光修复'), '大灯发黄')).toBe(true);
    expect(matchesQuery(fold('大灯 / 金属 抛光修复'), '大灯发黄 皮革')).toBe(false);
    expect(matchesQuery(fold('玻璃水斑去除剂'), '水印')).toBe(true);
    expect(matchesQuery(fold('飞虫鸟粪清洁剂'), '鸟屎')).toBe(true);
    expect(matchesQuery(fold('高透玻璃清洁剂'), '玻清')).toBe(true);
    expect(matchesQuery(fold('即用型轮胎上光凝胶'), '胎油')).toBe(true);
    expect(matchesQuery(fold('烤漆轮毂陶瓷镀膜'), '镀晶')).toBe(true);
  });

  it('普通输入不会读到对象继承属性', () => {
    for (const input of ['constructor', '__proto__', 'iron constructor']) {
      expect(matchesQuery('iron wash', input)).toBe(false);
      expect(matchesQuery(`iron wash ${input}`, input)).toBe(true);
    }
  });

  it('同一缩写在瓶身下标、全角与普通数字输入下等价', () => {
    expect(fold('Cg₀₁')).toBe('cg01');
    expect(fold('Ｈ９₀₂')).toBe('h902');
    expect(fold('Ｓ０．０２')).toBe('s0.02');
    expect(fold('Ｑｓ＋')).toBe('qs+');
    expect(matchesQuery('headlight polish', 'Hlp1/Hlp2', [], ['hlp1', 'hlp2'])).toBe(true);
  });

  it('全角冒号等同半角', () => {
    expect(matchesQuery(fold('喷雾壶 1:10'), '1：10')).toBe(true);
  });

  it('多个词都要命中', () => {
    expect(matchesQuery(fold('IronX 铁粉去除剂'), '铁粉 ironx')).toBe(true);
    expect(matchesQuery(fold('IronX 铁粉去除剂'), '铁粉 柏油')).toBe(false);
  });

  it('名称命中 > 类型开头 > 类型其他位置 > 分类 / 材质 > 其他字段', () => {
    const f = (name: string, type: string, tags = '') => ({ name: fold(name), type: fold(type), tags: fold(tags), abbr: initials(name) });
    const q = '铁粉';
    const scores = [
      relevance(f('铁粉 X', ''), q),
      relevance(f('SIDERO', '铁粉去除凝胶'), q),
      relevance(f('IronX', '中性（pH 7）铁粉去除剂'), q),
      relevance(f('Magic Wheel Cleaner', '无酸粘稠轮毂清洁剂', '无酸 / 中性（铁粉变色）'), q),
      relevance(f('Reset', '洗车香波'), q),
    ];
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(scores.length);
  });

  it('按首字母搜索', () => {
    expect(initials('Vorreiniger B')).toEqual(['vb']);
    expect(initials('ReactiveWheelCleaner')).toEqual(['rwc']);
    expect(initials('NanoMagic Shampoo')).toEqual(['ns', 'nms']);
    expect(initials('Heavy Cut H9.02')).toEqual(['hch']);
    expect(initials('Felgenblitz säurefrei')).toEqual(['fs']);
    expect(initials('Eulex')).toEqual([]);
    const name = 'Magic Wheel Cleaner';
    expect(matchesQuery(fold(name), 'mwc', initials(name))).toBe(true);
    expect(matchesQuery(fold(name), 'MW', initials(name))).toBe(true);
    expect(matchesQuery(fold(name), 'wc', initials(name))).toBe(false);
    expect(matchesQuery(fold('Vorreiniger B 预洗剂'), 'vb 预洗', initials('Vorreiniger B'))).toBe(true);
  });

  it('首字母命中和名称开头同样排在前面', () => {
    const f = (name: string, type: string) => ({ name: fold(name), type: fold(type), tags: '', abbr: initials(name) });
    expect(relevance(f('Vorreiniger B', '预洗剂'), 'vb')).toBeGreaterThan(relevance(f('Other', 'vb 型'), 'vb'));
  });

  it('官方瓶身缩写支持精确、前缀与省略小数点/加号写法，且排序高于普通首字母与名称', () => {
    expect(codeTokens('Gs')).toEqual(['gs']);
    expect(codeTokens('S0.02')).toEqual(['s0.02', 's002', 's02']);
    expect(codeTokens('Cg0.01')).toEqual(['cg0.01', 'cg001', 'cg01']);
    expect(codeTokens('H9.02')).toEqual(['h9.02', 'h902']);
    expect(codeTokens('Qs+')).toEqual(['qs+', 'qs']);
    expect(codeTokens('Hlp1 / Hlp2')).toEqual(['hlp1', 'hlp2']);

    expect(matchesQuery(fold('Spray Sealant'), 's0.02', initials('Spray Sealant'), codeTokens('S0.02'))).toBe(true);
    expect(matchesQuery(fold('Spray Sealant'), 's002', initials('Spray Sealant'), codeTokens('S0.02'))).toBe(true);
    expect(matchesQuery(fold('Spray Sealant'), 's0.', initials('Spray Sealant'), codeTokens('S0.02'))).toBe(true);
    expect(matchesQuery(fold('Quick & Shine +'), 'qs+', initials('Quick & Shine +'), codeTokens('Qs+'))).toBe(true);
    expect(matchesQuery(fold('Quick & Shine +'), 'qs', initials('Quick & Shine +'), codeTokens('Qs+'))).toBe(true);
    expect(matchesQuery(fold('Pol Star 皮革清洁剂'), 'po 皮革', initials('Pol Star'), codeTokens('Po'))).toBe(true);

    const f = (name: string, code?: string) => ({ name: fold(name), codes: codeTokens(code), type: '', tags: '', abbr: initials(name) });
    expect(relevance(f('Green Star', 'Gs'), 'gs')).toBeGreaterThan(relevance(f('Gentle Snow Foam', 'Gsf'), 'gs'));
    expect(relevance(f('Gentle Snow Foam', 'Gsf'), 'gs')).toBeGreaterThan(relevance(f('Glas Star', 'Gla'), 'gs'));
    expect(relevance(f('Pol Star', 'Po'), 'po')).toBeGreaterThan(relevance(f('Polish Express'), 'po'));
    expect(relevance(f('Motorplast', 'Mp'), 'mp')).toBeGreaterThan(relevance(f('Metal Polish', 'Mep'), 'mp'));
  });
});
