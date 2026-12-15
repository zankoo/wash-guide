'use client';

import { useId, useState } from 'react';
import { createLocalPreference } from '@/lib/local-preference';
import { TOOL_NAME } from '@/data/tools';
import type { DilutionRow } from '@/data/types';
import { VOLUMES, conversionLines, formatWater, isVolume, parseWater, type Volume } from '@/lib/dilution';

// 沿用旧版的存储键，各产品共用上一次有效的水量。
const { useSnapshot: useWater, write: writeVolume } = createLocalPreference<Volume>({
  key: 'mafra-water',
  initial: 'auto',
  decode(raw) {
    const ml = Number(raw);
    return isVolume(ml) ? Math.round(ml) : 'auto';
  },
  encode: String,
});

function splitRatio(ratio: string): [string, string] {
  const i = ratio.indexOf('（');
  const single = i > 0 && i === ratio.lastIndexOf('（') && ratio.indexOf('）') === ratio.length - 1;
  return single ? [ratio.slice(0, i).trim(), ratio.slice(i + 1, -1)] : [ratio, ''];
}

export function DilutionTable({ rows, heading: Heading }: { rows: DilutionRow[]; heading: 'h2' | 'h3' }) {
  // 公网慢速加载时，先显示配比；事件处理器就绪后才开放换算按钮，避免吞掉首次点击。
  const { value: saved, ready, temporary } = useWater();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const parsed = parseWater(draft);
  const invalid = draft !== '' && parsed === null;
  const errorId = useId();
  // 编辑期间只显示当前有效输入的换算值，避免沿用旧数字或被其他标签页的水量覆盖。
  const vol = editing && parsed ? parsed : saved;
  const conversions = rows.map(({ ratio, tool }) => conversionLines(ratio, tool, vol));
  const canConvert = conversions.some((lines) => lines.length > 0);
  const isCustom = vol !== 'auto' && !VOLUMES.some(([v]) => v === vol);

  function commit() {
    if (parsed) {
      writeVolume(parsed);
      setEditing(false);
    }
  }

  return (
    <>
      <div className="dil-h">
        <Heading>稀释比例</Heading>
        {canConvert && (
          <>
            <span className="vol" role="group" aria-label="按水量换算">
              {VOLUMES.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  disabled={!ready}
                  aria-pressed={!editing && vol === v}
                  onClick={() => {
                    setEditing(false);
                    writeVolume(v);
                  }}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                disabled={!ready}
                aria-pressed={editing || isCustom}
                onClick={() => {
                  setDraft(isCustom ? String(vol) : '');
                  setEditing(true);
                }}
              >
                {isCustom && !editing ? formatWater(vol) : '自定义'}
              </button>
            </span>
            {editing ? (
              <form
                className="vcustom"
                onSubmit={(e) => {
                  e.preventDefault();
                  commit();
                }}
              >
                <label>
                  我的水量
                  <input
                    autoFocus
                    inputMode="decimal"
                    enterKeyHint="done"
                    value={draft}
                    onChange={(e) => {
                      const value = e.target.value;
                      setDraft(value);
                      const water = parseWater(value);
                      if (water) writeVolume(water);
                    }}
                    placeholder="如 750、1.5L"
                    aria-invalid={invalid}
                    aria-describedby={invalid ? errorId : undefined}
                  />
                </label>
                <button type="submit" disabled={!parsed}>
                  完成
                </button>
                <button type="button" className="ghost" onClick={() => setEditing(false)}>
                  收起
                </button>
                {invalid && <span id={errorId} className="verr">请输入 10 ml 到 100 L 之间的水量</span>}
              </form>
            ) : (
              <span className="vnote">
                {vol === 'auto'
                  ? '常用水量：PA壶 300 ml，喷雾壶 2 L，桶洗 10 L，其他 1 L'
                  : `按每 ${formatWater(vol)} 水换算原液用量`}
              </span>
            )}
            {temporary && <span className="save-note" role="status">水量仅本页有效，刷新后将丢失。</span>}
          </>
        )}
      </div>
      <div className="dil">
        {rows.map(({ scene, originalText, tool }, i) => {
          const lines = conversions[i];
          // 「1:50（20 ml/L）」：比例本身大字显示，括号里的官方原文写法放到下面
          const [main, note] = splitRatio(originalText);
          return (
            <div className="dl" key={i}>
              <div>
                <div className="sc">{scene}</div>
                {tool !== 'none' && <span className="tl">{TOOL_NAME[tool]}</span>}
              </div>
              <div className="rt">
                <div className={main.length > 12 ? 'rv long' : 'rv'}>{main}</div>
                {note && <span className="rn">{note}</span>}
                {lines.length > 0 && (!editing || parsed !== null) && (
                  // 换水量时重新挂载，播放一次短暂的入场动画，提示数字变了
                  <span className="cc" key={String(vol)}>
                    {lines.map((line, endpoint) => (
                      <span key={endpoint}>{line}</span>
                    ))}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
