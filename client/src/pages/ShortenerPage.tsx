import { useState, useEffect, type FormEvent } from "react";
import RecentLinks from "../components/RecentLinks";
import {
  addRecentLink,
  loadRecentLinks,
  saveRecentLinks,
} from "../lib/recentLinks";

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

        <form
          onSubmit={handleSubmit}
          aria-busy={pending}
          className="grid gap-7 border-y border-[#CBC9C0] py-6 sm:grid-cols-[minmax(0,1fr)_17rem] sm:gap-10 sm:py-8"
        >
          <div className="min-w-0">
            <label htmlFor="destinationUrl" className="text-sm font-semibold">
              Destination URL
            </label>
            <input
              id="destinationUrl"
              name="destinationUrl"
              type="url"
              required
              autoComplete="url"
              spellCheck={false}
              placeholder="https://example.com/your-long-link"
              className="mt-2 block h-14 w-full rounded-sm border border-[#8A8D83] bg-white px-4 text-base outline-none placeholder:text-[#666C62] focus-visible:border-[#AD3522] focus-visible:ring-2 focus-visible:ring-[#AD3522]"
            />
            <button
              type="submit"
              disabled={pending}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-between gap-6 rounded-sm bg-[#AD3522] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8B291A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AD3522] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
            >
              <span>{pending ? "Creating link…" : "Shorten URL"}</span>
              <span aria-hidden="true">→</span>
            </button>

            {error && (
              <p
                role="alert"
                className="mt-4 border-l-2 border-[#AD3522] pl-3 text-sm text-[#922C1C]"
              >
                {error}
              </p>
            )}
          </div>

          <details className="mt-5 border-t border-[#CBC9C0] pt-4">
            <summary className="cursor-pointer text-sm font-semibold text-[#20231F]">
              Campaign tracking (optional)
            </summary>

            <div className="mt-3 grid gap-3">
              {[
                { name: "utmSource", label: "Source", placeholder: "linkedin" },
                { name: "utmMedium", label: "Medium", placeholder: "social" },
                {
                  name: "utmCampaign",
                  label: "Campaign",
                  placeholder: "spring_launch",
                },
              ].map(({ name, label, placeholder }) => (
                <label
                  key={name}
                  htmlFor={name}
                  className="block text-sm font-semibold"
                >
                  {label}
                  <input
                    id={name}
                    name={name}
                    type="text"
                    placeholder={placeholder}
                    className="mt-1 block h-11 w-full rounded-sm border border-[#8A8D83] bg-white px-3 text-sm font-normal focus-visible:ring-2 focus-visible:ring-[#AD3522]"
                  />
                </label>
              ))}
            </div>
          </details>

          <fieldset className="min-w-0 border-t border-[#CBC9C0] pt-5 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
            <legend className="sr-only">Optional link settings</legend>
            <p
              aria-hidden="true"
              className="mb-4 text-xs font-semibold uppercase tracking-widest text-[#5A6057]"
            >
              Optional settings
            </p>

            <label htmlFor="slug" className="block text-sm font-semibold">
              Custom slug
            </label>
            <input
              id="slug"
              name="slug"
              maxLength={32}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="slug-help"
              placeholder="my-link"
              className="mt-2 block h-11 w-full rounded-sm border border-[#8A8D83] bg-white px-3 font-mono text-sm outline-none placeholder:text-[#666C62] focus-visible:border-[#AD3522] focus-visible:ring-2 focus-visible:ring-[#AD3522]"
            />
            <p
              id="slug-help"
              className="mt-1.5 text-xs leading-relaxed text-[#5A6057]"
            >
              Leave blank for an automatic code.
            </p>

            <label
              htmlFor="expiresAt"
              className="mt-4 block text-sm font-semibold"
            >
              Expires at{" "}
              <span className="font-normal text-[#5A6057]">(local time)</span>
            </label>
            <input
              id="expiresAt"
              name="expiresAt"
              type="datetime-local"
              className="mt-2 block h-11 w-full min-w-0 rounded-sm border border-[#8A8D83] bg-white px-3 text-sm outline-none focus-visible:border-[#AD3522] focus-visible:ring-2 focus-visible:ring-[#AD3522]"
            />
          </fieldset>
        </form>

        <div role="status" className="sr-only">
          {shortUrl ? "Your short link is ready." : ""}
        </div>

        {shortUrl && (
          <section
            aria-labelledby="result-title"
            className="mt-5 border-l-4 border-[#AD3522] bg-[#202A24] px-5 py-5 text-white sm:px-7"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2
                  id="result-title"
                  className="text-xs font-semibold uppercase tracking-widest text-[#C5D0C7]"
                >
                  Your short link
                </h2>
                <a
                  href={shortUrl}
                  className="mt-2 block break-all font-mono text-base text-[#FFF1DC] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {shortUrl}
                </a>
              </div>
              <button
                type="button"
                onClick={copyLink}
                className="min-h-11 shrink-0 self-start rounded-sm bg-[#FFF1DC] px-4 py-2 text-sm font-semibold text-[#202A24] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:self-center"
              >
                {copyStatus === "Copied!" ? "Copied!" : "Copy link"}
              </button>
            </div>
            <p
              role="status"
              className="mt-2 text-sm text-[#C5D0C7] [overflow-wrap:anywhere]"
            >
              {copyStatus}
            </p>
          </section>
        )}
        <RecentLinks links={recentLinks} onClear={() => setRecentLinks([])} />
        <footer className="pb-8 pt-6 text-xs leading-relaxed text-[#5A6057]">
          Links stay active unless you set an expiry.
        </footer>
      </div>
    </main>
  );
}
