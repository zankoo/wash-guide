import { StarIcon } from './icons';

/** 收藏状态由目录统一读取，读屏提示包含在卡片链接的名称中。 */
export function FavMark() {
  return (
    <span className="fav-mark" title="已加入常用" aria-hidden="true">
      <StarIcon filled />
    </span>
  );
}
