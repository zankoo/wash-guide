import { readCatalog } from './catalog.ts';
import { auditCatalog, formatCatalogAudit } from '../src/data/audit.ts';

const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => !['--json', '--help'].includes(arg))) {
  console.error('用法：pnpm data:report [--json | --help]');
  process.exit(1);
}
if (args.includes('--help')) {
  console.log('用法：pnpm data:report [--json]\n读取当前产品数据，默认打印摘要；--json 输出含产品清单的 JSON。不联网、不修改文件。');
  process.exit(0);
}

try {
  const report = auditCatalog(readCatalog().products);
  console.log(args.includes('--json') ? JSON.stringify(report, null, 2) : formatCatalogAudit(report));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
