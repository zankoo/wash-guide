'use client';

import { Fragment } from 'react';
import { BRAND, PH_LABEL, SCENE_NAME } from '@/data/taxonomy';
import type { FlowStepView, StepVariantView } from '@/data/flow-view';
import { codeForLabel, type FlowView } from '@/lib/catalog';
import { flowHref } from '@/lib/flow-path';
import { useCatalogData } from './catalog-state';
import { Notes } from './notes';
import { FlowLink } from './flow-link';
import { ProductLink } from './product-link';
import { ProductThumb } from './product-image';
import { VariantTabs } from './variant-tabs';

function ProductChip({ id }: { id: string }) {
  const p = useCatalogData().chips.get(id)!;
  const code = codeForLabel(p);
  return (
    <ProductLink className="pc" id={id}>
      <ProductThumb src={p.image} name={p.name} brand={p.brand} />
      <span>{p.name}</span>
      {code && <span className="code">{code}</span>}
    </ProductLink>
  );
}

function StepTop({ name, x }: { name: string; x: StepVariantView | FlowStepView }) {
  return (
    <div className="fs-top">
      <b>{name}</b>
      {x.pH && <span className={`phtag ${x.pH}`}>{PH_LABEL[x.pH]}</span>}
      {x.ratio && <span className="fs-r">{x.ratio}</span>}
    </div>
  );
}

function StepBody({ x }: { x: StepVariantView | FlowStepView }) {
  const ids = x.products ?? [];
  const others = 'extras' in x ? (x.extras ?? []) : [];
  const alt = 'alt' in x && x.alt;
  return (
    <>
      {(ids.length > 0 || others.length > 0) && (
        <div className="prods">
          {ids.map((id, i) => (
            <Fragment key={id}>
              {alt && i > 0 && <span className="or">或</span>}
              <ProductChip id={id} />
            </Fragment>
          ))}
          {others.map((o) => (
            <span className="oc" key={o}>
              {o}
            </span>
          ))}
        </div>
      )}
      {x.how && <p className="fs-how">{x.how}</p>}
      {x.src && <p className="fs-src">{x.src}</p>}
    </>
  );
}

function Step({ x, standalone }: { x: FlowStepView; standalone: boolean }) {
  if (!x.variants) {
    return (
      <li>
        <StepTop name={x.phase} x={x} />
        <StepBody x={x} />
      </li>
    );
  }
  const variants = x.variants.map((v) => ({
    label: v.name,
    content: (
      <>
        <StepTop name={v.name} x={v} />
        <StepBody x={v} />
      </>
    ),
  }));
  return (
    <li>
      <div className="fs-top">
        <b>{x.phase}</b>
        <span className="vhint">{variants.length} 种选择</span>
      </div>
      {standalone
        ? variants.map(({ label, content }) => <div key={label} className="vbox">{content}</div>)
        : <VariantTabs label={x.phase} variants={variants} />}
    </li>
  );
}

export function FlowCard({ f, standalone = false }: { f: FlowView; standalone?: boolean }) {
  const { flows } = useCatalogData();
  const base = !standalone && f.kind === 'combo' ? flows.find((b) => b.id === f.base) : undefined;
  return (
    <article className={`flow ${f.brand} ${f.kind}`} id={f.id}>
      <div className="fl-h">
        <div className="sh-tag">
          <span className={`br ${f.brand}`}>{BRAND[f.brand]}</span>
          <span className="sep" aria-hidden="true">·</span>
          <span>{f.en || '产品组合'}</span>
        </div>
        {standalone && f.kind === 'off'
          ? <h1>{f.name}</h1>
          : <h3>{standalone ? f.name : <a href={flowHref(f)}>{f.name}</a>}</h3>}
        {standalone && f.kind === 'combo' && (
          <a className="basechip" href={`#${f.base}`}>基础流程 <em>{f.at}</em></a>
        )}
        {base && f.kind === 'combo' && (
          <FlowLink className="basechip" flow={{ id: base.id, brand: base.brand, scene: base.scene }}>
            套用官方：{base.name}
            <em>{f.at}</em>
          </FlowLink>
        )}
        <p>{f.summary}</p>
        <div className="scn">
          <span className="main">{SCENE_NAME[f.scene]}</span>
          {f.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
      <ol className="fsteps">
        {f.steps.map((x, i) => (
          <Step key={i} x={x} standalone={standalone} />
        ))}
      </ol>
      {f.branch && (
        <div className="branch">
          <div className="br-h">分支 · {f.branch.name}</div>
          <ol className="fsteps sub">
            {f.branch.steps.map((x, i) => (
              <Step key={i} x={x} standalone={standalone} />
            ))}
          </ol>
        </div>
      )}
      <div className="fl-x">
        {f.notes.length > 0 && <Notes items={f.notes} />}
        <a className="fl-src" href={f.url} target="_blank" rel="noopener">
          查看官方来源
        </a>
      </div>
    </article>
  );
}
