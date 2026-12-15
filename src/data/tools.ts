/** 工具标识用于计算，名称用于页面和检索。 */
export const TOOL_NAME = {
  sprayer: '喷雾壶',
  foam: 'PA壶',
  bucket: '桶洗',
  none: '—',
  sponge: '海绵',
  sandpaper: '砂纸',
  microfiber: '超纤布',
  brush: '附带刷头',
  ultraPad: 'Ultra Pad',
  orangePad: 'Orange Pad',
  cuttingPad: '羊毛盘 / 海绵切削盘',
  polishingPad: '羊毛盘 / 海绵盘',
  applicator: '施工块 / 毛巾',
  extractor: '喷抽机',
} as const;

export type ToolId = keyof typeof TOOL_NAME;
