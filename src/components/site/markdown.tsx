import ReactMarkdown from "react-markdown";

/** Renderiza conteúdo editável do painel (Markdown, sem HTML bruto). Trechos [VALIDAR] ficam destacados. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-nd">
      <ReactMarkdown
        components={{
          h2: (p) => <h2 className="mt-10 text-2xl font-bold first:mt-0" {...p} />,
          h3: (p) => <h3 className="mt-6 text-lg font-semibold" {...p} />,
          p: ({ children }) => <p className="mt-4 leading-relaxed text-ink-soft">{highlight(children)}</p>,
          ul: (p) => <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft marker:text-navy-300" {...p} />,
          ol: (p) => <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink-soft marker:text-navy-400" {...p} />,
          li: ({ children }) => <li className="leading-relaxed">{highlight(children)}</li>,
          strong: (p) => <strong className="font-semibold text-navy-900" {...p} />,
          blockquote: (p) => <blockquote className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-1 text-amber-900 [&_p]:text-amber-900" {...p} />,
          a: ({ href, children }) => <a href={href} className="font-medium text-navy-900 underline underline-offset-4" rel="noopener noreferrer">{children}</a>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

function highlight(children: React.ReactNode): React.ReactNode {
  if (typeof children === "string") return mark(children);
  if (Array.isArray(children)) return children.map((c, i) => (typeof c === "string" ? <span key={i}>{mark(c)}</span> : c));
  return children;
}

function mark(text: string) {
  const parts = text.split(/(\[VALIDAR[^\]]*\])/g);
  return parts.map((p, i) =>
    p.startsWith("[VALIDAR") ? <mark key={i} className="rounded bg-amber-100 px-1 text-amber-900">{p}</mark> : p,
  );
}
