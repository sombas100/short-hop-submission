type ShortLinkResultProps = {
  shortUrl: string;
  copyStatus: string;
  onCopy: () => void;
};

export default function ShortLinkResult({
  shortUrl,
  copyStatus,
  onCopy,
}: ShortLinkResultProps) {
  return (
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
          onClick={onCopy}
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
  );
}
