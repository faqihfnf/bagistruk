import type { ReceiptPreview } from "@/hooks/use-receipt-scan";

/**
 * A scan line sweeping over the receipt while the AI reads it. Shows the host's own photo once
 * it is ready, and a drawn receipt before that. With reduced motion the line stays put.
 */
export function ReceiptScan({ preview }: { preview: ReceiptPreview | null }) {
  return (
    <div className="relative mx-auto h-64 w-full max-w-60 overflow-hidden rounded-lg border-2 border-ink bg-surface">
      {preview ? (
        <img
          src={preview.url}
          width={preview.width}
          height={preview.height}
          alt="Struk yang sedang dibaca"
          className="size-full object-cover object-top"
        />
      ) : (
        <DrawnReceipt />
      )}
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 animate-receipt-scan motion-reduce:animate-none">
        <span className="block h-8 -translate-y-full bg-cta/15" />
        <span className="block h-1 -translate-y-8 border-y border-ink bg-cta" />
      </span>
    </div>
  );
}

/** Stand-in receipt: header, item rows with prices, and a total, drawn as plain bars. */
function DrawnReceipt() {
  const rows = ["w-3/5", "w-1/2", "w-2/3", "w-2/5", "w-3/5"];
  return (
    <div aria-hidden="true" className="space-y-3 p-4">
      <span className="mx-auto block h-3 w-2/3 rounded bg-ink/20" />
      <span className="mx-auto block h-2 w-1/3 rounded bg-ink/10" />
      <div className="space-y-2.5 border-y-2 border-dashed border-ink/20 py-3">
        {rows.map((width, index) => (
          <div key={index} className="flex items-center justify-between gap-3">
            <span className={`block h-2 rounded bg-ink/15 ${width}`} />
            <span className="block h-2 w-1/5 rounded bg-ink/15" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="block h-2.5 w-1/4 rounded bg-ink/25" />
        <span className="block h-2.5 w-1/3 rounded bg-ink/25" />
      </div>
    </div>
  );
}
