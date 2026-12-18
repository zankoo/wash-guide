/** 预览与正式部署都指向同一规范站点。 */
export const SITE_URL = new URL(process.env.SITE_URL || 'https://wash.kokoda.fun').origin;
export const SITE_NAME = '洗车施工速查';

export function siteUrl(path: `/${string}`): string {
  return `${SITE_URL}${path}`;
}
