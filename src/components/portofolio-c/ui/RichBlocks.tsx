import { cn } from "@/lib/utils";

/**
 * Renders the lightweight block format used by pages, news and reading
 * materials: "## " heading, "- " list item, "> " callout, otherwise paragraph.
 * Content is plain text (never HTML), so nothing needs sanitising here.
 */
export function RichBlocks({ blocks, className }: { blocks: string[]; className?: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: number) => {
    if (!list.length) return;
    out.push(
      <ul key={`ul-${key}`} className="my-4 space-y-2 pl-1">
        {list.map((li, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-teal-600" aria-hidden />
            <span>{li}</span>
          </li>
        ))}
      </ul>,
    );
    list = [];
  };
  blocks.forEach((b, i) => {
    if (b.startsWith("- ")) {
      list.push(b.slice(2));
      return;
    }
    flush(i);
    if (b.startsWith("## ")) out.push(<h2 key={i} className="mt-8 mb-2 text-lg font-bold tracking-tight text-stone-900 first:mt-0">{b.slice(3)}</h2>);
    else if (b.startsWith("> ")) out.push(<blockquote key={i} className="my-5 rounded-r-xl border-l-4 border-amber-400 bg-amber-50/70 px-4 py-3 font-medium text-stone-800">{b.slice(2)}</blockquote>);
    else out.push(<p key={i} className="my-3">{b}</p>);
  });
  flush(blocks.length);
  return <div className={cn("text-[15.5px] leading-[1.75] text-stone-700", className)}>{out}</div>;
}
