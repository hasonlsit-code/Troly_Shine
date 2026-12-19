"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-code)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-mono text-[var(--text-muted)]">
        <span>{lang || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Đã chép" : "Sao chép"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-[13px] leading-relaxed font-mono text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|(https?:\/\/[^\s<]+))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      nodes.push(
        <a
          key={key++}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 transition hover:decoration-[var(--accent)]"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={key++}
          className="rounded-md bg-[var(--bg-code)] px-1.5 py-0.5 font-mono text-[0.86em] text-[var(--accent-soft)]"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      nodes.push(
        <strong key={key++} className="font-semibold text-[var(--text-primary)]">
          {match[5]}
        </strong>
      );
    } else if (match[6]) {
      nodes.push(
        <em key={key++} className="italic">
          {match[6]}
        </em>
      );
    } else if (match[7]) {
      nodes.push(
        <a
          key={key++}
          href={match[7]}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 transition hover:decoration-[var(--accent)]"
        >
          {match[7]}
        </a>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function RichMessage({ content }: { content: string }) {
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[14.5px] leading-[1.68] text-[var(--text-primary)]">
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang = firstNewline > -1 ? inner.slice(0, firstNewline).trim() : "";
          const code = firstNewline > -1 ? inner.slice(firstNewline + 1).replace(/\n$/, "") : inner;
          return <CodeBlock key={idx} code={code} lang={lang} />;
        }

        const lines = part.split("\n");
        const blocks: React.ReactNode[] = [];
        let listItems: { ordered: boolean; items: React.ReactNode[] } | null = null;

        const flushList = (keyBase: string) => {
          if (!listItems) return;
          if (listItems.ordered) {
            blocks.push(
              <ol key={keyBase} className="my-1.5 list-decimal space-y-1 pl-5">
                {listItems.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            );
          } else {
            blocks.push(
              <ul key={keyBase} className="my-1.5 list-disc space-y-1 pl-5 marker:text-[var(--accent)]">
                {listItems.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );
          }
          listItems = null;
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();

          if (!trimmed) {
            flushList(`${idx}-l-${lineIdx}`);
            return;
          }

          const ulMatch = trimmed.match(/^[-•*]\s+(.+)$/);
          if (ulMatch) {
            if (!listItems || listItems.ordered) {
              flushList(`${idx}-ul-${lineIdx}`);
              listItems = { ordered: false, items: [] };
            }
            listItems.items.push(renderInline(ulMatch[1]));
            return;
          }

          const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
          if (olMatch) {
            if (!listItems || !listItems.ordered) {
              flushList(`${idx}-ol-${lineIdx}`);
              listItems = { ordered: true, items: [] };
            }
            listItems.items.push(renderInline(olMatch[1]));
            return;
          }

          flushList(`${idx}-p-${lineIdx}`);

          const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
          if (hMatch) {
            const level = hMatch[1].length;
            const cls =
              level === 1
                ? "mt-3 text-base font-semibold text-[var(--text-primary)]"
                : level === 2
                  ? "mt-2.5 text-[15px] font-semibold text-[var(--text-primary)]"
                  : "mt-2 text-[14.5px] font-semibold text-[var(--accent-soft)]";
            blocks.push(
              <p key={`${idx}-h-${lineIdx}`} className={cls}>
                {renderInline(hMatch[2])}
              </p>
            );
            return;
          }

          if (trimmed.startsWith("> ")) {
            blocks.push(
              <blockquote
                key={`${idx}-q-${lineIdx}`}
                className="my-1.5 border-l-2 border-[var(--accent)]/60 pl-3 text-[var(--text-secondary)] italic"
              >
                {renderInline(trimmed.slice(2))}
              </blockquote>
            );
            return;
          }

          blocks.push(
            <p key={`${idx}-t-${lineIdx}`} className="whitespace-pre-wrap">
              {renderInline(line)}
            </p>
          );
        });

        flushList(`${idx}-end`);
        return <React.Fragment key={idx}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}
