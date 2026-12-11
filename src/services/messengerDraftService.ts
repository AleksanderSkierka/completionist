const STORAGE_PREFIX =
  "completionist:messenger:draft";

function getStorageKey(
  userId: string,
  conversationId: string
) {
  return `${STORAGE_PREFIX}:${userId}:${conversationId}`;
}

export function readMessageDraft(
  userId: string,
  conversationId: string
): string {
  if (!userId || !conversationId) {
    return "";
  }

  try {
    return localStorage.getItem(
      getStorageKey(userId, conversationId)
    ) ?? "";
  } catch {
    return "";
  }
}

export function saveMessageDraft(
  userId: string,
  conversationId: string,
  text: string
): void {
  if (!userId || !conversationId) {
    return;
  }

  try {
    const key = getStorageKey(
      userId,
      conversationId
    );

    if (!text.trim()) {
      localStorage.removeItem(key);
      return;
    }

    localStorage.setItem(
      key,
      text.slice(0, 2000)
    );
  } catch {
    // Storage may be unavailable.
  }
}

export function clearMessageDraft(
  userId: string,
  conversationId: string
): void {
  saveMessageDraft(
    userId,
    conversationId,
    ""
  );
}