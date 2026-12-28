import { useState, type FormEvent } from "react";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function ShortenerPage() {
  const [shortUrl, setShortUrl] = useState("");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [pending, setPending] = useState(false);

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
      const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl,
          ...(slug && { slug }),
          ...(expiry && { expiresAt: new Date(expiry).toISOString() }),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not create a short link.");
      }

      setShortUrl(data.shortUrl);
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
    <main className="mx-auto max-w-xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">URL Shortener</h1>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <label>
          Destination URL
          <input
            name="destinationUrl"
            type="url"
            required
            placeholder="https://example.com"
            className="block w-full rounded border p-2"
          />
        </label>
        <label>
          Custom slug (optional)
          <input
            name="slug"
            maxLength={32}
            placeholder="my-link"
            className="block w-full rounded border p-2"
          />
        </label>
        <label>
          Expiration (optional, your local time)
          <input
            name="expiresAt"
            type="datetime-local"
            className="block w-full rounded border p-2"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-blue-700 p-2 text-white disabled:opacity-50"
        >
          {pending ? "Creating link…" : "Shorten URL"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-red-700">
          {error}
        </p>
      )}

      {shortUrl && (
        <section className="mt-6 rounded border p-4">
          <h2 className="font-semibold">Your short link</h2>
          <a href={shortUrl} className="break-all text-blue-700 underline">
            {shortUrl}
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="mt-3 block rounded border px-3 py-1"
          >
            Copy link
          </button>
          <p role="status">{copyStatus}</p>
        </section>
      )}
    </main>
  );
}
