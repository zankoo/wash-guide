// 两个开发服务器共用同一份目录。文件保存过程中出现暂时的非法 JSON 时，保留上次可用版本。
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { catalogDir } from './catalog.ts';
import { generateCatalog } from './generate-catalog.ts';
import { generateThumbnails } from './generate-thumbnails.ts';

generateCatalog();
await generateThumbnails();
const require = createRequire(import.meta.url);
const [, , engine, ...args] = process.argv;
const bin = engine === 'next'
  ? require.resolve('next/dist/bin/next')
  : join(dirname(require.resolve('vite/package.json')), 'bin/vite.js');
const child = spawn(process.execPath, [bin, 'dev', ...args], { stdio: 'inherit' });

let timer: NodeJS.Timeout;
const watcher = watch(catalogDir, { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      generateCatalog();
    } catch (error) {
      console.error((error as Error).message);
    }
  }, 120);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => child.kill(signal));
}
child.once('exit', (code) => {
  clearTimeout(timer);
  watcher.close();
  process.exitCode = code ?? 0;
});
