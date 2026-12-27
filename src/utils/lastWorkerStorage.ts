const LAST_WORKER_KEY_PREFIX = 'lastWorkerId';

const getStorageKey = (userId: string) =>
    `${LAST_WORKER_KEY_PREFIX}:${userId}`;

export const getLastWorkerId = (userId?: string): string | null => {
    if (!userId) return null;
    try {
        return localStorage.getItem(getStorageKey(userId));
    } catch {
        return null;
    }
};

export const setLastWorkerId = (
    userId: string | undefined,
    workerId: string
): void => {
    if (!userId || !workerId) return;
    try {
        localStorage.setItem(getStorageKey(userId), workerId);
    } catch {
        // Ignore storage errors (e.g. private mode or quota exceeded)
    }
};

export const clearLastWorkerId = (userId?: string): void => {
    if (!userId) return;
    try {
        localStorage.removeItem(getStorageKey(userId));
    } catch {
        // Ignore storage errors
    }
};
