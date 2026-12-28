import { randomBytes } from "node:crypto";
import { db } from "../db/knex";

type ShortLink = {
  slug: string;
  destination_url: string;
  expires_at: Date | null;
  created_at: Date;
};

const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 500;

const linkCache = new Map<
  string,
  { link: ShortLink; validUntil: number }
>();

export async function createLink(
  destinationUrl: string,
  customSlug: string | undefined,
  expiresAt: Date | null,
): Promise<ShortLink | undefined> {
  const attempts = customSlug ? 1 : 5;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const slug = customSlug ?? randomBytes(4).toString("hex");

    const [link] = await db<ShortLink>("short_links")
      .insert({
        slug,
        destination_url: destinationUrl,
        expires_at: expiresAt,
      })
      .onConflict("slug")
      .ignore()
      .returning("*");

    if (link) return link;
  }

  return undefined;
}

export async function findLink(slug: string): Promise<ShortLink | undefined> {
  const cached = linkCache.get(slug);

  if (cached && Date.now() < cached.validUntil) {
    // Move the hit to the end so frequently used links stay in the cache.
    linkCache.delete(slug);
    linkCache.set(slug, cached);
    return cached.link;
  }

  linkCache.delete(slug);

  const link = await db<ShortLink>("short_links").where({ slug }).first();
  if (!link) return undefined;

  const now = Date.now();
  const expiresAt = link.expires_at
    ? new Date(link.expires_at).getTime()
    : Infinity;
  const validUntil = Math.min(now + CACHE_TTL_MS, expiresAt);

  if (validUntil > now) {
    if (linkCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = linkCache.keys().next().value;
      if (oldestKey !== undefined) linkCache.delete(oldestKey);
    }

    linkCache.set(slug, { link, validUntil });
  }

  return link;
}