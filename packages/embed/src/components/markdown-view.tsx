import type { ComponentChild } from 'preact';
import { type InlineNode, parseMarkdown } from '../markdown/parse';

type MarkdownViewProps = Readonly<{
  text: string;
  renderCitation?: (index: number) => ComponentChild;
}>;

function renderInline(
  nodes: readonly InlineNode[],
  renderCitation: MarkdownViewProps['renderCitation'],
): ComponentChild[] {
  return nodes.map((node) => {
    switch (node.type) {
      case 'text':
        return node.value;
      case 'break':
        return <br />;
      case 'bold':
        return <strong>{renderInline(node.children, renderCitation)}</strong>;
      case 'italic':
        return <em>{renderInline(node.children, renderCitation)}</em>;
      case 'link':
        return (
          <a href={node.href} target="_blank" rel="noopener noreferrer nofollow">
            {renderInline(node.children, renderCitation)}
          </a>
        );
      case 'citation':
        return renderCitation ? renderCitation(node.index) : `[${node.index}]`;
    }
  });
}

export function MarkdownView({ text, renderCitation }: MarkdownViewProps) {
  return (
    <>
      {parseMarkdown(text).map((block) => {
        switch (block.type) {
          case 'paragraph':
            return <p>{renderInline(block.children, renderCitation)}</p>;
          case 'unordered-list':
            return (
              <ul>
                {block.items.map((item) => (
                  <li>{renderInline(item, renderCitation)}</li>
                ))}
              </ul>
            );
          case 'ordered-list':
            return (
              <ol start={block.start}>
                {block.items.map((item) => (
                  <li>{renderInline(item, renderCitation)}</li>
                ))}
              </ol>
            );
        }
      })}
    </>
  );
}
