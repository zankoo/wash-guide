import { mkdir, readdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const originals = new URL('../public/img/', import.meta.url);
const output = new URL('../public/thumb/', import.meta.url);
const productFile = /^[\w-]+\.webp$/;

/** 手机列表显示 82 CSS 像素，256px 可覆盖 3 倍屏。原图仍用于详情、分享和站点地图。 */
export async function generateThumbnails() {
  const files = (await readdir(originals)).filter((name) => productFile.test(name));
  await mkdir(output, { recursive: true });
  // 限制并发，避免在构建机上同时解码全部原图。
  for (let i = 0; i < files.length; i += 4) {
    await Promise.all(files.slice(i, i + 4).map(async (name) => {
      await sharp(fileURLToPath(new URL(name, originals)))
        .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toFile(fileURLToPath(new URL(name, output)));
    }));
  }
  // 只清理生成目录里不再有对应原图的缩略图。
  const current = new Set(files);
  for (const name of await readdir(output)) {
    if (productFile.test(name) && !current.has(name)) await unlink(new URL(name, output));
  }
  console.log(`Generated ${files.length} product thumbnails.`);
}

if (import.meta.main) await generateThumbnails();
