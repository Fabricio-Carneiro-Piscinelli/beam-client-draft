import ReactMarkdown, { type Components } from 'react-markdown';

/** Markdown typography with the DS tokens, element by element. */
const COMPONENTS: Components = {
  h1: ({ node: _node, ...props }) => <h1 className="text-2xl font-semibold text-fg-heading" {...props} />,
  h2: ({ node: _node, ...props }) => <h2 className="mt-6 text-lg font-semibold text-fg-heading" {...props} />,
  h3: ({ node: _node, ...props }) => <h3 className="mt-5 text-md font-semibold text-fg-heading" {...props} />,
  h4: ({ node: _node, ...props }) => <h4 className="mt-5 text-md font-semibold text-fg-heading" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="list-disc space-y-1 pl-5" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="list-decimal space-y-1 pl-5" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a className="text-link underline-offset-3 hover:underline" target="_blank" rel="noreferrer" {...props} />
  ),
  code: ({ node: _node, ...props }) => (
    <code className="rounded-sm bg-surface-muted px-1 py-px font-mono text-[0.9em] [pre_&]:bg-transparent [pre_&]:p-0" {...props} />
  ),
  pre: ({ node: _node, ...props }) => <pre className="overflow-x-auto rounded-md bg-surface-muted p-3" {...props} />,
  blockquote: ({ node: _node, ...props }) => <blockquote className="border-l-3 border-line-strong pl-3 text-fg-muted" {...props} />,
  table: ({ node: _node, ...props }) => <table className="w-full border-collapse text-sm" {...props} />,
  th: ({ node: _node, ...props }) => (
    <th className="border-b border-line-subtle p-2 text-left align-top font-medium text-fg-heading" {...props} />
  ),
  td: ({ node: _node, ...props }) => <td className="border-b border-line-subtle p-2 text-left align-top" {...props} />,
  hr: ({ node: _node, ...props }) => <hr className="border-0 border-t border-line-subtle" {...props} />,
};

/** Markdown for the agent replies and BRIEF.md, with the DS typography. Links open in a new tab. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-3 wrap-anywhere text-fg">
      <ReactMarkdown components={COMPONENTS}>{children}</ReactMarkdown>
    </div>
  );
}
