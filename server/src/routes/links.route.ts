import { Router } from "express";
import { createLink, findLink } from "../services/links.service";

export const linksRouter = Router();

const slugPattern = /^[a-z0-9][a-z0-9-]{0,31}$/;
const reservedSlugs = new Set(["api", "examples"]);

linksRouter.post("/api/links", async (req, res, next) => {
  try {
    const { destinationUrl, slug: rawSlug, expiresAt: rawExpiry } = req.body ?? {};

    let destination: URL;
    try {
      if (typeof destinationUrl !== "string") throw new Error();
      destination = new URL(destinationUrl.trim());

      if (!["http:", "https:"].includes(destination.protocol)) {
        throw new Error();
      }
    } catch {
      res.status(400).json({ error: "Enter a valid HTTP or HTTPS URL." });
      return;
    }

    let customSlug: string | undefined;
    if (rawSlug != null && rawSlug !== "") {
      if (
        typeof rawSlug !== "string" ||
        !slugPattern.test(rawSlug) ||
        reservedSlugs.has(rawSlug)
      ) {
        res.status(400).json({
          error: "Use 1–32 lowercase letters, numbers or hyphens, starting with a letter or number. Reserved slugs are unavailable.",
        });
        return;
      }
      customSlug = rawSlug;
    }

    let expiresAt: Date | null = null;
    if (rawExpiry != null && rawExpiry !== "") {
      expiresAt = typeof rawExpiry === "string" ? new Date(rawExpiry) : null;
      if (!expiresAt || !Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
        res.status(400).json({ error: "Choose a valid expiration date in the future." });
        return;
      }
    }
        const campaignFields = [
      ["utm_source", req.body?.utmSource],
      ["utm_medium", req.body?.utmMedium],
      ["utm_campaign", req.body?.utmCampaign],
    ] as const;

    for (const [key, value] of campaignFields) {
      if (typeof value === "string" && value.trim() !== "") {
        destination.searchParams.set(key, value.trim());
      }
    }
    const link = await createLink(destination.href, customSlug, expiresAt);
    if (!link) {
      res.status(customSlug ? 409 : 503).json({
        error: customSlug ? "That slug is already in use." : "Could not generate a link. Try again.",
      });
      return;
    }

    const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 8000}`;
    res.status(201).json({
      slug: link.slug,
      shortUrl: new URL(`/${link.slug}`, baseUrl).href,
      destinationUrl: link.destination_url,
      expiresAt: link.expires_at,
    });
  } catch (error) {
    next(error);
  }
});

linksRouter.get("/:slug", async (req, res, next) => {
  try {
    const link = await findLink(req.params.slug);

    if (!link) {
      res.status(404).json({ error: "Short link not found." });
      return;
    }

    if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
      res.status(410).json({ error: "This short link has expired." });
      return;
    }

    res.set("Cache-Control", "no-store");
    res.redirect(302, link.destination_url);
  } catch (error) {
    next(error);
  }
});