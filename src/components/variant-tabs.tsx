'use client';

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';

/** 流程步骤的多种可选做法，内容由服务端渲染后传入 */
export function VariantTabs({ label, variants }: {
  label: string;
  variants: { label: string; content: ReactNode }[];
}) {
  const [selected, setSelected] = useState(0);
  const id = useId();

  // Tab 只停在当前选择上，方向键在同一步骤内切换并带走焦点。
  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const count = variants.length;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (selected + count - 1) % count; break;
      case 'ArrowRight': next = (selected + 1) % count; break;
      case 'Home': next = 0; break;
      case 'End': next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    event.currentTarget.querySelectorAll('button')[next].focus();
  }

  return (
    <>
      <div className="vtabs" role="tablist" aria-label={label} onKeyDown={move}>
        {variants.map((v, i) => (
          <button
            key={v.label}
            type="button"
            role="tab"
            id={`${id}-t${i}`}
            aria-controls={`${id}-p`}
            aria-selected={i === selected}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => setSelected(i)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="vbox" role="tabpanel" tabIndex={0} id={`${id}-p`} aria-labelledby={`${id}-t${selected}`}>
        {variants[selected].content}
      </div>
    </>
  );
}
