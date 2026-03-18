/**
 * Production-grade markdown + LaTeX renderer for AI chat responses.
 * Uses react-markdown with remark-math (parses $...$ and $$...$$)
 * and rehype-katex (renders LaTeX via KaTeX).
 *
 * Custom component overrides ensure the rendered output uses
 * our design system's typography and spacing tokens.
 */

import type { ComponentPropsWithoutRef } from 'react';

import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import { cn } from '@/lib/cn';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const components = {
  // Headings
  h1: ({ children, ...props }: ComponentPropsWithoutRef<'h1'>) => (
    <h1 className="mb-4 mt-8 text-2xl font-bold tracking-tight text-foreground" {...props}>
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: ComponentPropsWithoutRef<'h2'>) => (
    <h2 className="mb-3 mt-6 text-xl font-semibold tracking-tight text-foreground" {...props}>
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: ComponentPropsWithoutRef<'h3'>) => (
    <h3 className="mb-2 mt-5 text-lg font-medium tracking-tight text-foreground" {...props}>
      {children}
    </h3>
  ),

  // Paragraphs
  p: ({ children, ...props }: ComponentPropsWithoutRef<'p'>) => (
    <p className="mb-4 text-[16px] leading-[1.75] text-foreground/90" {...props}>
      {children}
    </p>
  ),

  // Lists
  ol: ({ children, ...props }: ComponentPropsWithoutRef<'ol'>) => (
    <ol
      className="mb-4 list-decimal space-y-2 pl-6 text-[16px] leading-[1.75] marker:font-medium marker:text-foreground/70"
      {...props}
    >
      {children}
    </ol>
  ),
  ul: ({ children, ...props }: ComponentPropsWithoutRef<'ul'>) => (
    <ul
      className="mb-4 list-disc space-y-2 pl-6 text-[16px] leading-[1.75] marker:text-foreground/70"
      {...props}
    >
      {children}
    </ul>
  ),
  li: ({ children, ...props }: ComponentPropsWithoutRef<'li'>) => (
    <li className="leading-relaxed" {...props}>
      {children}
    </li>
  ),

  // Inline code
  code: ({ children, className: codeClassName, ...props }: ComponentPropsWithoutRef<'code'>) => {
    // Block code (has language class from markdown fences)
    const isBlock = typeof codeClassName === 'string' && codeClassName.startsWith('language-');
    if (isBlock) {
      return (
        <code
          className={cn(
            'block overflow-x-auto rounded-lg bg-sunken p-4 font-mono text-sm text-foreground',
            codeClassName,
          )}
          {...props}
        >
          {children}
        </code>
      );
    }

    // Inline code
    return (
      <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-xs text-primary" {...props}>
        {children}
      </code>
    );
  },

  // Code blocks (pre wrapper)
  pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
    <pre className="mb-3 overflow-x-auto rounded-lg border border-border bg-sunken p-4" {...props}>
      {children}
    </pre>
  ),

  // Blockquotes
  blockquote: ({ children, ...props }: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote
      className="mb-3 border-l-4 border-primary/40 bg-primary/4 py-2 pl-4 pr-3 text-muted italic"
      {...props}
    >
      {children}
    </blockquote>
  ),

  // Strong
  strong: ({ children, ...props }: ComponentPropsWithoutRef<'strong'>) => (
    <strong className="font-semibold text-foreground" {...props}>
      {children}
    </strong>
  ),

  // Horizontal rule
  hr: (props: ComponentPropsWithoutRef<'hr'>) => <hr className="my-4 border-border" {...props} />,

  // Tables
  table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
    <div className="mb-3 overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm" {...props}>
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }: ComponentPropsWithoutRef<'th'>) => (
    <th
      className="bg-sunken px-3 py-2 text-left text-xs font-semibold uppercase text-muted"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: ComponentPropsWithoutRef<'td'>) => (
    <td className="border-t border-border px-3 py-2" {...props}>
      {children}
    </td>
  ),
};

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <div className={cn('text-[16px] text-foreground/90 font-normal', className)}>
      <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
