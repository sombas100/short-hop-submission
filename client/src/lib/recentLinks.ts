export type RecentLink = {
  shortUrl: string;
  destinationHost: string;
  expiresAt: string | null;
};

const STORAGE_KEY = "short-hop:recent-links";
const MAX_RECENT_LINKS = 5;

function isRecentLink(value: unknown): value is RecentLink {
  if (typeof value !== "object" || value === null) return false;

  const { shortUrl, destinationHost, expiresAt } = value as Record<string, unknown>;

  if (typeof shortUrl !== "string" || typeof destinationHost !== "string") {
    return false;
  }

  if (
    expiresAt !== null &&
    (typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt)))
  ) {
    return false;
  }

  try {
    const { protocol } = new URL(shortUrl);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export function loadRecentLinks(): RecentLink[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(saved)
      ? saved.filter(isRecentLink).slice(0, MAX_RECENT_LINKS)
      : [];
  } catch {
    return [];
  }
}

export function saveRecentLinks(links: RecentLink[]): void {
  try {
    if (links.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
    }
  } catch {
    // Shortening and in-session history still work if storage is disabled.
  }
}

export function addRecentLink(
  links: RecentLink[],
  link: RecentLink,
): RecentLink[] {
  return [
    link,
    ...links.filter((existing) => existing.shortUrl !== link.shortUrl),
  ].slice(0, MAX_RECENT_LINKS);
}