import { mutate as globalMutate } from 'swr';

export type ChatsPage<T = any> = {
  chats: T[];
  nextCursor: string | null;
  hasMore: boolean;
};

export function invalidateChats() {
  return globalMutate((key) => typeof key === 'string' && key.startsWith('/api/chats'));
}

export function updateChatsOptimistic<T extends { id: number }>(
  updater: (chats: T[]) => T[]
) {
  return globalMutate(
    (key) => typeof key === 'string' && key.startsWith('/api/chats'),
    (currentData: any) => {
      if (!currentData) return currentData;
      if (Array.isArray(currentData) && currentData.length > 0 && currentData[0]?.chats) {
        const pages = currentData as ChatsPage<T>[];
        const allChats = pages.flatMap(p => p?.chats || []);
        const updated = updater(allChats);
        const pageSizes = pages.map(p => p?.chats?.length || 0);
        return pages.map((page, idx) => {
          const start = pageSizes.slice(0, idx).reduce((a, b) => a + b, 0);
          const end = idx === pages.length - 1 ? updated.length : start + pageSizes[idx];
          return { ...page, chats: updated.slice(start, end) };
        });
      }
      if (Array.isArray(currentData)) {
        return updater(currentData);
      }
      return currentData;
    },
    { revalidate: false }
  );
}
