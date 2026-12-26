import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Info, Lightbulb, ShieldAlert, Zap } from "lucide-react";
import type { WikiBlock, WikiCalloutType } from "@/lib/wiki-markdown";
import { cn } from "@/lib/utils";

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isSafe = /^(https?:\/\/|\/|#|mailto:)/i.test(href);
        if (isSafe) {
          const isExternal = /^https?:\/\//i.test(href);
          nodes.push(
            isExternal ? (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            ) : (
              <Link key={key} href={href}>
                {label}
              </Link>
            )
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("`")) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("**")) {
      nodes.push(
        <strong key={key}>
          {renderInlineMarkdown(token.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith("*")) {
      nodes.push(
        <em key={key}>
          {renderInlineMarkdown(token.slice(1, -1), `${key}-i`)}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

const CALLOUT_STYLES: Record<
  WikiCalloutType,
  { border: string; bg: string; iconColor: string; Icon: typeof Info }
> = {
  note: {
    border: "border-l-arcade-cyan border-charcoal",
    bg: "bg-arcade-cyan/5",
    iconColor: "text-arcade-cyan",
    Icon: Info,
  },
  tip: {
    border: "border-l-arcade-amber border-charcoal",
    bg: "bg-arcade-amber/5",
    iconColor: "text-arcade-amber",
    Icon: Lightbulb,
  },
  important: {
    border: "border-l-arcade-magenta border-charcoal",
    bg: "bg-arcade-magenta/5",
    iconColor: "text-arcade-magenta",
    Icon: Zap,
  },
  warning: {
    border: "border-l-amber-400 border-charcoal",
    bg: "bg-amber-400/5",
    iconColor: "text-amber-400",
    Icon: AlertTriangle,
  },
  caution: {
    border: "border-l-red-500 border-charcoal",
    bg: "bg-red-500/5",
    iconColor: "text-red-400",
    Icon: ShieldAlert,
  },
};

export function WikiMarkdownRenderer({ blocks }: { blocks: WikiBlock[] }) {
  return (
    <div className="wiki-prose">
      {blocks.map((block, index) => {
        const key = `blk-${index}`;
        switch (block.type) {
          case "heading": {
            const Tag = block.level === 2 ? "h2" : block.level === 3 ? "h3" : "h4";
            return (
              <Tag key={key} id={block.id} className="group flex items-center gap-2">
                <span>{renderInlineMarkdown(block.text, key)}</span>
                <a
                  href={`#${block.id}`}
                  aria-label={`Enlace a ${block.text}`}
                  className="opacity-0 group-hover:opacity-100 text-muted-gray hover:text-arcade-magenta no-underline font-mono text-xs transition-opacity"
                >
                  #
                </a>
              </Tag>
            );
          }
          case "paragraph":
            return <p key={key}>{renderInlineMarkdown(block.text, key)}</p>;
          case "list": {
            const ListTag = block.ordered ? "ol" : "ul";
            return (
              <ListTag key={key}>
                {block.items.map((item, idx) => (
                  <li key={`${key}-li-${idx}`}>
                    {renderInlineMarkdown(item, `${key}-li-${idx}`)}
                  </li>
                ))}
              </ListTag>
            );
          }
          case "code":
            return (
              <pre key={key}>
                <code data-lang={block.lang}>{block.code}</code>
              </pre>
            );
          case "callout": {
            const style = CALLOUT_STYLES[block.variant] ?? CALLOUT_STYLES.note;
            const CalloutIcon = style.Icon;
            return (
              <aside
                key={key}
                className={cn(
                  "my-5 border border-l-4 p-4 rounded-none max-w-[72ch]",
                  style.border,
                  style.bg
                )}
              >
                <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-pure-white mb-1.5">
                  <CalloutIcon className={cn("h-4 w-4 shrink-0", style.iconColor)} aria-hidden="true" />
                  <span>{block.title}</span>
                </div>
                <div className="space-y-1.5 text-sm leading-relaxed text-silver-gray">
                  {block.body.map((line, i) => (
                    <p key={`${key}-c-${i}`} className="mb-0 last:mb-0">
                      {renderInlineMarkdown(line, `${key}-c-${i}`)}
                    </p>
                  ))}
                </div>
              </aside>
            );
          }
          case "table":
            return (
              <div key={key} className="my-5 overflow-x-auto border border-charcoal">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-carbon border-b border-charcoal">
                    <tr>
                      {block.headers.map((header, i) => (
                        <th
                          key={`${key}-th-${i}`}
                          className="px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-pure-white whitespace-nowrap"
                        >
                          {renderInlineMarkdown(header, `${key}-th-${i}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal/70">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-tr-${rIdx}`} className="hover:bg-carbon/60">
                        {row.map((cell, cIdx) => (
                          <td
                            key={`${key}-td-${rIdx}-${cIdx}`}
                            className="px-3.5 py-2.5 text-silver-gray align-top"
                          >
                            {renderInlineMarkdown(cell, `${key}-td-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "hr":
            return <hr key={key} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
