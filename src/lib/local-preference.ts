'use client';

import { useSyncExternalStore } from 'react';

interface Preference<T> {
  key: string;
  initial: T;
  decode: (raw: string) => T;
  encode: (value: T) => string;
}

/** 每项偏好共享一个订阅。读写受限时保留本页操作，明确区分临时值与已保存值。 */
export function createLocalPreference<T>({ key, initial, decode, encode }: Preference<T>) {
  const server = { value: initial, ready: false, temporary: false };
  const listeners = new Set<() => void>();
  let snapshot = { ...server, ready: true };
  let previous: string | null = null;

  function read() {
    // 不让旧的磁盘值覆盖刚刚写入失败的选择。下次主动修改时会再尝试保存。
    if (snapshot.temporary) return snapshot;
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return snapshot;
    }
    if (raw !== previous) {
      previous = raw;
      let value = initial;
      if (raw !== null) {
        try {
          value = decode(raw);
        } catch {
          // 兼容损坏的历史记录，用户主动修改前不回写。
        }
      }
      snapshot = { value, ready: true, temporary: false };
    }
    return snapshot;
  }

  const notify = () => listeners.forEach((listener) => listener());
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) notify();
  }
  function subscribe(listener: () => void) {
    if (!listeners.size) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) window.removeEventListener('storage', onStorage);
    };
  }

  function write(value: T) {
    const raw = encode(value);
    try {
      localStorage.setItem(key, raw);
      previous = raw;
      snapshot = { value, ready: true, temporary: false };
    } catch {
      snapshot = { value, ready: true, temporary: true };
    }
    notify();
  }

  function useSnapshot() {
    return useSyncExternalStore(subscribe, read, () => server);
  }

  return { useSnapshot, read, write };
}
