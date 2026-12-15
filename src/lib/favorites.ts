'use client';

import { createLocalPreference } from './local-preference';

const favorites = createLocalPreference<readonly string[]>({
  key: 'wash-favorites',
  initial: [],
  decode(raw) {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string'))] : [];
  },
  encode: JSON.stringify,
});

export const useFavoriteState = favorites.useSnapshot;

export function useFavorites(): readonly string[] {
  return useFavoriteState().value;
}

export function toggleFavorite(id: string) {
  const ids = favorites.read().value;
  favorites.write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
}
