import { useState } from "react";
import type { RecentLink } from "../lib/recentLinks";

type Props = {
  links: RecentLink[];
  onClear: () => void;
};

export default function RecentLinks({ links, onClear }: Props) {
  const [status, setStatus] = useState("");

  if (links.length === 0) return null;

  async function copyLink(shortUrl: string) {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setStatus(`Copied ${new URL(shortUrl).pathname}.`);
    } catch {
      setStatus(
        "Couldn’t copy automatically. Select and copy the link instead.",
      );
    }
  }

  return (
    <section
      aria-labelledby="recent-links-title"
      className="mt-10 border-t border-[#CBC9C0] pt-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="recent-links-title" className="text-lg font-semibold">
          Recent links
        </h2>
        <button
          type="button"
          onClick={() => {
            setStatus("");
            onClear();
          }}
          className="text-sm text-[#922C1C] underline underline-offset-4"
        >
          Clear local history
        </button>
      </div>

      <p className="mt-1 text-sm text-[#5A6057]">
        Saved in this browser. Clearing history doesn’t delete your links.
      </p>

      <ul className="mt-3 divide-y divide-[#CBC9C0] border-y border-[#CBC9C0]">
        {links.map((link) => (
          <li
            key={link.shortUrl}
            className="flex items-start justify-between gap-4 py-3"
          >
            <div className="min-w-0">
              <a
                href={link.shortUrl}
                className="break-all font-mono text-sm underline underline-offset-4"
              >
                {link.shortUrl}
              </a>
              <p className="mt-1 break-all text-xs text-[#5A6057]">
                {link.destinationHost}
                {link.expiresAt && (
                  <>
                    {" "}
                    · Expires{" "}
                    <time dateTime={link.expiresAt}>
                      {new Date(link.expiresAt).toLocaleString()}
                    </time>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Copy ${link.shortUrl}`}
              onClick={() => void copyLink(link.shortUrl)}
              className="shrink-0 rounded-sm border border-[#8A8D83] px-3 py-2 text-sm font-semibold hover:bg-white"
            >
              Copy
            </button>
          </li>
        ))}
      </ul>

      <p role="status" className="mt-2 text-xs text-[#5A6057]">
        {status}
      </p>
    </section>
  );
}
