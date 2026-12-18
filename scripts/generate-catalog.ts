import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { summarizeProducts } from '../src/data/product-view.ts';
import { flowView, chipsFor } from '../src/data/flow-view.ts';
import { readCatalog } from './catalog.ts';

const output = fileURLToPath(new URL('../src/data/generated/', import.meta.url));

/** 全部资料通过校验后才落盘。内容未变时不触发开发服务器重载。 */
export function generateCatalog() {
  const { products, flows, subcategories } = readCatalog();
  mkdirSync(output, { recursive: true });
  const byId = new Map(products.map((p) => [p.id, p]));
  const getProduct = (id: string) => byId.get(id)!;
  const artifacts = {
    products, flows, subcategories,
    'product-summaries': summarizeProducts(subcategories, getProduct),
    'flow-list': {
      cards: flows.map(flowView),
      chips: chipsFor(flows, getProduct).map((p) => ({ ...p, type: getProduct(p.id).type })),
    },
    'product-ids': products.map((p) => p.id),
    'flow-ids': flows.filter((f) => f.kind === 'off').map((f) => f.id),
    navigation: subcategories.map(({ ids, ...sub }) => ({ ...sub, count: ids.length })),
  };
  for (const [name, data] of Object.entries(artifacts)) {
    const path = join(output, `${name}.json`);
    const content = JSON.stringify(data) + '\n';
    if (existsSync(path) && readFileSync(path, 'utf8') === content) continue;
    const tmp = `${path}.${process.pid}.tmp`;
    writeFileSync(tmp, content);
    renameSync(tmp, path);
  }
}

if (import.meta.main) {
  try {
    generateCatalog();
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
