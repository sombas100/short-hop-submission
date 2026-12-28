import { useState, useEffect, type FormEvent } from "react";
import RecentLinks from "../components/RecentLinks";
import {
  addRecentLink,
  loadRecentLinks,
  saveRecentLinks,
} from "../lib/recentLinks";

import ShortenerForm from "../components/ShortenerForm";
import ShortLinkResult from "../components/ShortLinkResult";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function ShortenerPage() {
  const [shortUrl, setShortUrl] = useState("");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [recentLinks, setRecentLinks] = useState(loadRecentLinks);

  useEffect(() => {
    saveRecentLinks(recentLinks);
  }, [recentLinks]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setShortUrl("");
    setCopyStatus("");
    setPending(true);

    try {
      const destinationUrl = String(form.get("destinationUrl") ?? "").trim();
      const parsedUrl = new URL(destinationUrl);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Enter a URL starting with http:// or https://.");
      }

      const slug = String(form.get("slug") ?? "").trim();
      const expiry = String(form.get("expiresAt") ?? "");
      const utmSource = String(form.get("utmSource") ?? "").trim();
      const utmMedium = String(form.get("utmMedium") ?? "").trim();
      const utmCampaign = String(form.get("utmCampaign") ?? "").trim();
      const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl,
          ...(slug && { slug }),
          ...(expiry && { expiresAt: new Date(expiry).toISOString() }),
          ...(utmSource && { utmSource }),
          ...(utmMedium && { utmMedium }),
          ...(utmCampaign && { utmCampaign }),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not create a short link.");
      }

      setShortUrl(data.shortUrl);
      setRecentLinks((current) =>
        addRecentLink(current, {
          shortUrl: data.shortUrl,
          destinationHost: parsedUrl.hostname,
          expiresAt: data.expiresAt ?? null,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopyStatus("Copied!");
    } catch {
      setCopyStatus(
        "Couldn’t copy automatically. Select and copy the link above.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F5EF] text-[#20231F]">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-[#CBC9C0] py-5">
          <div className="flex items-center gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6 text-[#AD3522]"
            >
              <path
                d="M3 17h6l6-10h6m-5 0h5v5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-lg font-bold tracking-tight">Short Hop</span>
          </div>
          <span className="text-xs text-[#5A6057]">URL shortener</span>
        </header>

        <section
          aria-labelledby="page-title"
          className="pb-9 pt-10 sm:pb-12 sm:pt-16"
        >
          <h1
            id="page-title"
            className="max-w-2xl text-5xl font-bold leading-none tracking-tight sm:text-6xl"
          >
            Long link<span className="text-[#AD3522]">?</span>
            <br />
            Shorten it.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#5A6057]">
            Paste a URL to get a shorter link you can copy and share. Give it a
            name or set an expiry if you need one.
          </p>
        </section>

        <ShortenerForm
          onSubmit={handleSubmit}
          pending={pending}
          error={error}
        />

        <div role="status" className="sr-only">
          {shortUrl ? "Your short link is ready." : ""}
        </div>

        {shortUrl && (
          <ShortLinkResult
            shortUrl={shortUrl}
            copyStatus={copyStatus}
            onCopy={copyLink}
          />
        )}

        <RecentLinks links={recentLinks} onClear={() => setRecentLinks([])} />

        <footer className="pb-8 pt-6 text-xs leading-relaxed text-[#5A6057]">
          Links stay active unless you set an expiry.
        </footer>
      </div>
    </main>
  );
}
