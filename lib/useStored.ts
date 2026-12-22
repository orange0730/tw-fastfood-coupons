'use client';

import { useCallback, useEffect, useState } from 'react';

/** 存在瀏覽器的個人設定。首次渲染用預設值以吻合靜態 HTML，掛載後再讀取；無痕模式等無法存取時照常運作，只是不記住 */
export function useStored<T>(key: string, initial: T, valid: (v: unknown) => v is T): [T, (next: T) => void] {
  const [value, setValue] = useState(initial);

  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (valid(raw)) setValue(raw);
    } catch {}
  }, [key, valid]);

  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
    },
    [key],
  );
  return [value, save];
}

export const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
