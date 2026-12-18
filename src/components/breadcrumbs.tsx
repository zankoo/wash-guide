import Link from 'next/link';
import { SITE_NAME, siteUrl } from '@/lib/site';

type Crumb = { name: string; path: `/${string}` };
const home: Crumb = { name: SITE_NAME, path: '/' };

function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function WebsiteData() {
  return <JsonLd data={{ '@type': 'WebSite', name: SITE_NAME, url: siteUrl('/') }} />;
}

export function BreadcrumbData({ items }: { items: Crumb[] }) {
  return (
    <JsonLd data={{
      '@type': 'BreadcrumbList',
      itemListElement: [home, ...items].map(({ name, path }, i) => ({
        '@type': 'ListItem', position: i + 1, name, item: siteUrl(path),
      })),
    }} />
  );
}

/** 独立页面的可见路径与结构化数据共用同一份名称和链接。 */
export function Breadcrumbs({ items, action }: { items: Crumb[]; action?: Crumb }) {
  return (
    <>
      <BreadcrumbData items={items} />
      <nav className="page-nav" aria-label="面包屑">
        <ol>
          {[home, ...items].map(({ name, path }, i) => (
            <li key={path}>
              {i === items.length ? <span aria-current="page">{name}</span> : <a href={path}>{name}</a>}
            </li>
          ))}
        </ol>
        {action ? <a href={action.path}>{action.name}</a> : <Link href="/flows" prefetch={false}>洗车流程</Link>}
      </nav>
    </>
  );
}
