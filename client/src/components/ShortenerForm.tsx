import type { FormEvent } from "react";

type ShortenerFormProps = {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending: boolean;
  error: string;
};

const campaignFields = [
  { name: "utmSource", label: "Source", placeholder: "linkedin" },
  { name: "utmMedium", label: "Medium", placeholder: "social" },
  { name: "utmCampaign", label: "Campaign", placeholder: "spring_launch" },
];

const optionalInputClass =
  "mt-2 block h-11 w-full min-w-0 rounded-sm border border-[#8A8D83] bg-white px-3 text-sm outline-none placeholder:text-[#666C62] focus-visible:border-[#AD3522] focus-visible:ring-2 focus-visible:ring-[#AD3522]";

export default function ShortenerForm({
  onSubmit,
  pending,
  error,
}: ShortenerFormProps) {
  return (
    <form
      onSubmit={onSubmit}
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
          className={`${optionalInputClass} font-mono`}
        />
        <p
          id="slug-help"
          className="mt-1.5 text-xs leading-relaxed text-[#5A6057]"
        >
          Leave blank for an automatic code.
        </p>

        <label htmlFor="expiresAt" className="mt-4 block text-sm font-semibold">
          Expires at{" "}
          <span className="font-normal text-[#5A6057]">(local time)</span>
        </label>
        <input
          id="expiresAt"
          name="expiresAt"
          type="datetime-local"
          className={optionalInputClass}
        />

        <details className="mt-5 border-t border-[#CBC9C0] pt-4">
          <summary className="cursor-pointer text-sm font-semibold">
            Campaign tracking (optional)
          </summary>

          <div className="mt-3 grid gap-3">
            {campaignFields.map(({ name, label, placeholder }) => (
              <div key={name}>
                <label htmlFor={name} className="block text-sm font-semibold">
                  {label}
                </label>
                <input
                  id={name}
                  name={name}
                  type="text"
                  placeholder={placeholder}
                  className={optionalInputClass}
                />
              </div>
            ))}
          </div>
        </details>
      </fieldset>
    </form>
  );
}
