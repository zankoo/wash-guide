import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const pages = new URL('../dist/server/prerendered-routes/', import.meta.url);
const assets = new URL('../.cloudflare/output/v1/workers/default/assets/', import.meta.url);
const budgets = {
  index: { html: 23000, rsc: 8000, js: 302000 },
  flows: { html: 65000, rsc: 9500, js: 260000 },
};
// 以原图为准检查部署产物。只看生成目录会漏掉整批缩略图未生成的情况。
const originals = readdirSync(new URL('../public/img/', import.meta.url)).filter((name) => /^[\w-]+\.webp$/.test(name));
if (!originals.length) throw new Error('找不到产品原图');
const missing = originals.filter((name) => !statSync(new URL(`thumb/${name}`, assets), { throwIfNoEntry: false })?.size);
if (missing.length) throw new Error(`部署产物缺少 ${missing.length} 张缩略图或文件为空：${missing.slice(0, 5).join(', ')}`);
console.log(`Verified ${originals.length} deployed product thumbnails.`);

let failed = false;

function check(label, raw, budget) {
  const bytes = gzipSync(raw).length;
  console.log(`${label}: raw ${raw.length} B; gzip ${bytes} / ${budget} B`);
  if (bytes > budget) failed = true;
}

// 按初始 HTML 实际引用的哈希脚本逐个压缩、去重求和，避免只把 HTML 的负担移到 JS。
// 不含运行时预取、图片、样式和字体，手机整页传输量另外用浏览器测量。
for (const [page, budget] of Object.entries(budgets)) {
  const html = readFileSync(new URL(`${page}.html`, pages), 'utf8');
  check(`${page}.html`, Buffer.from(html), budget.html);
  check(`${page}.rsc`, readFileSync(new URL(`${page}.rsc`, pages)), budget.rsc);

  const scripts = new Set(Array.from(html.matchAll(/(?:src|href)="\/(_next\/static\/(?:[\w-]+\/)*[\w.-]+\.js)"/g), (m) => m[1]));
  if (!scripts.size) throw new Error(`${page}: 未识别到脚本，请检查构建输出格式。`);
  let js = 0;
  for (const file of scripts) js += gzipSync(readFileSync(new URL(file, assets))).length;
  console.log(`${page} JS: ${scripts.size} files; gzip ${js} / ${budget.js} B`);
  if (js > budget.js) failed = true;
}
if (failed) {
  console.error('页面传输超过预算，请检查是否意外发送了完整详情或另一视图的数据。');
  process.exitCode = 1;
}
