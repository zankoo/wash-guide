# 维护产品和流程

这里是站点的资料源。每个品牌目录有两份 UTF-8 JSON，产品写入 `products.json`，官方流程和产品组合分别写入 `flows.json` 的 `flows` 与 `combos`。两份文件的 `brand` 使用同一个品牌 ID。

| 品牌 | 目录 | 品牌 | 目录 | 品牌 | 目录 |
| --- | --- | --- | --- | --- | --- |
| L · Labocosmetica | [labocosmetica](labocosmetica/) | M · Maniac Line | [maniac-line](maniac-line/) | F · MAFRA | [mafra](mafra/) |
| K · Koch-Chemie | [koch](koch/) | C · CarPro | [carpro](carpro/) | G · GYEON | [gyeon](gyeon/) |
| B · BolaSolution | [bola](bola/) | N · FEYNLAB | [feynlab](feynlab/) | P · P&S | [ps](ps/) |

[术语说明](../CONTEXT.md) · [资料来源与收录范围](SOURCES.md) · [字段校验](../src/data/schema.ts) · [配比校验](../src/data/recipe.ts)

## 新增产品

1. 在对应品牌的 `products` 数组里增加记录。可参考 [K-gsf](koch/products.json) 或 [C-cq-aqua](carpro/products.json)。ID 采用品牌大写字母加短横线和小写标识符。已有 ID 用于链接、流程引用、收藏和离线缓存，修改显示名时保留 ID。
2. 从 [子分类表](subcategories.json) 选择 `subcategory`。同一子分类跨品牌按 `order` 从小到大排列，序号必须是唯一的正整数。在 10 和 20 之间插入时可选 15。大类由子分类推导。配件大类还要填 `form`，纯工具填 `tool`，洗车泥或含泥块的套装填 `clay`。
3. 填写名称、说明、规格、材质、配比、操作步骤、备注与来源 URL。没有用量或步骤时保留空数组。固定注意事项使用 [cautions.ts](../src/data/cautions.ts) 中的标识。
4. 将 WebP 图放到 `public/img/<id>.webp`，缺图时显式写 `"image": null`。pH 和 SDS 只记录有依据的字段，保留原液或 1% 的测量口径、证据、版本、来源和冲突说明。R2 文件需要 SHA-256 和原始链接，历史链接缺失时保留 `provenanceNote`。
5. 运行 `pnpm data:generate` 和 `pnpm test`。目录、路由 ID 和索引由源文件生成。只提交源文件、图片与有意修改的代码，`src/data/generated/` 不需要加入 Git。

## 材质

`originalText` 供详情和全文搜索使用。`include` 列出可筛选的材质，`exclude` 列出明确排除的材质。同一标签只能出现一次。没有资料时保留两个空数组，不推断适用范围。标签见 [materials.ts](../src/data/materials.ts)。

```json
{
  "originalText": "车身外部各表面（玻璃除外）",
  "include": ["paint"],
  "exclude": ["glass"]
}
```

## 产品配比

一条 `dilutions` 记录描述一个场景。`originalText` 保留单位、括号和例子。换算器只使用 `ratio` 与 [工具 ID](../src/data/tools.ts)。修改用量时同步核对原文。`role: "limit"` 标识最高使用浓度，保留在详情中，卡片选取常用场景时跳过。

```json
{
  "scene": "手洗",
  "tool": "bucket",
  "originalText": "1:200（50 ml / 10 L）",
  "ratio": { "kind": "ratio", "concentrate": 1, "water": 200 }
}
```

| kind | 数据含义 | 随用户水量换算 |
| --- | --- | --- |
| `ratio` | `concentrate` 固定为 1，`water` 为正整数。`bound` 可标记最少或最多兑水份数 `minWater`、`maxWater` | 是 |
| `range` | `fromWater` 至 `toWater`，保留原方向。端点可以是 `"neat"` | 分别显示端点 |
| `choices` | `water` 数组按原文列出多个可选值 | 分别显示选项 |
| `neat` | 独立原液端点 | 显示直接用原液 |
| `ready` | 即用产品 | 否 |
| `fixedVolume` | `concentrateMl` 是原液量，`totalMl` 是成品总量 | 否 |
| `dose` | 用量 `amount`、可选上限 `maxAmount` 和 `unit`。`per` 标明基准数量及单位，还可标明近似用量和附加剂 | 否 |
| `instruction` | `method` 标记按瓶身刻度、说明或其他非数值方法使用 | 否 |

`range` 与 `choices` 同样按一份原液计。例子见 [CarPro 的倒序区间](carpro/products.json)、[Maniac Line 的瓶盖与多选用量](maniac-line/products.json) 和 [GYEON 的固定成品总量](gyeon/products.json)。

## 流程和组合

官方流程 ID 以 `f-` 开头，组合 ID 以 `c-` 开头。组合的 `base` 指向同品牌的官方流程，`at` 说明套用位置。`scene` 用于主场景筛选，`tags` 为附加场景。`steps` 下的 `products` 引用产品 ID，`alt` 表示任选其一，`extras` 记录尚未收录的产品或工具。

主步骤、分支 `branch.steps` 和变体 `variants` 都可以带配比。流程配比与单品资料有时采用不同设备和条件，分别维护。`ratio.originalText` 保存完整说明，`ratio.parts` 依原文顺序列出各项，每项的 `recipe` 沿用上表结构。`context` 标注季节、产品或用途，已知工具可填 `tool`。可参考 [Maniac Line 外部清洗](maniac-line/flows.json) 及 [Koch-Chemie 组合](koch/flows.json)。

## 核对结果

`pnpm dev` 和 `pnpm dev:next` 监听本目录。资料校验失败时查看终端里的文件名和字段路径，修正后会重新生成。`pnpm data:report` 直接读取源文件，`pnpm build` 在预渲染前校验全部资料。发布前再执行 `pnpm check:payload` 和 `pnpm test:e2e`。
