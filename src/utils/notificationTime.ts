import type { Timestamp } from "firebase/firestore";

export function formatNotificationTime(
  timestamp: Timestamp | null
): string {
  if (!timestamp) {
    return "Przed chwilą";
  }

  const date = timestamp.toDate();

  const seconds = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) / 1000
    )
  );

  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) {
    return "Przed chwilą";
  }

  if (minutes < 60) {
    return `${minutes} min temu`;
  }

  if (hours < 24) {
    return `${hours} godz. temu`;
  }

  if (days < 7) {
    return `${days} dni temu`;
  }

  return date.toLocaleDateString("pl-PL");
}
