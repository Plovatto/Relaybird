import { parseMarkdown, type InlineNode } from '@relaybird/embed/markdown';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type SafeMarkdownProps = Readonly<{
  text: string;
  renderCitation?: (index: number) => ReactNode;
  className?: string;
}>;

function renderInline(
  nodes: readonly InlineNode[],
  renderCitation: SafeMarkdownProps['renderCitation'],
): ReactNode[] {
  return nodes.map((node, position) => {
    switch (node.type) {
      case 'text':
        return node.value;
      case 'break':
        return <br key={`br-${position}`} />;
      case 'bold':
        return (
          <strong key={`bold-${position}`}>{renderInline(node.children, renderCitation)}</strong>
        );
      case 'italic':
        return <em key={`italic-${position}`}>{renderInline(node.children, renderCitation)}</em>;
      case 'link':
        return (
          <a
            key={`link-${position}`}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="focus-visible:ring-ring rounded-sm font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none"
          >
            {renderInline(node.children, renderCitation)}
          </a>
        );
      case 'citation':
        return renderCitation ? (
          <span key={`citation-${position}`}>{renderCitation(node.index)}</span>
        ) : (
          `[${node.index}]`
        );
    }
  });
}

export function SafeMarkdown({ text, renderCitation, className }: SafeMarkdownProps) {
  return (
    <div className={cn('text-foreground space-y-3 text-sm leading-relaxed break-words', className)}>
      {parseMarkdown(text).map((block, position) => {
        switch (block.type) {
          case 'paragraph':
            return <p key={`block-${position}`}>{renderInline(block.children, renderCitation)}</p>;
          case 'unordered-list':
            return (
              <ul key={`block-${position}`} className="list-disc space-y-1 ps-5">
                {block.items.map((item, itemPosition) => (
                  <li key={`item-${itemPosition}`}>{renderInline(item, renderCitation)}</li>
                ))}
              </ul>
            );
          case 'ordered-list':
            return (
              <ol
                key={`block-${position}`}
                start={block.start}
                className="list-decimal space-y-1 ps-5"
              >
                {block.items.map((item, itemPosition) => (
                  <li key={`item-${itemPosition}`}>{renderInline(item, renderCitation)}</li>
                ))}
              </ol>
            );
        }
      })}
    </div>
  );
}
