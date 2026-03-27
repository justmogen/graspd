import { FlaskConical, GitBranch, ListChecks, Sigma } from 'lucide-react';

import type { ParsedAssistantContent } from '@/lib/conversation-api';
import { cn } from '@/lib/cn';

export type RichContentType = 'math' | 'chem' | 'quiz' | 'diagram';

interface RichContentChipsProps {
  content: string;
  parsedContent?: ParsedAssistantContent | null;
  onSelectType?: (type: RichContentType) => void;
  className?: string;
}

const CHIP_ORDER: RichContentType[] = ['math', 'chem', 'quiz', 'diagram'];

function inferRichContentTypes(content: string): RichContentType[] {
  const hasMath = /\$\$[\s\S]+?\$\$|(^|[^$])\$(?!\$)[^$\n]+?\$(?!\$)/m.test(content);
  const hasChem = /\\ce\{[^}]+\}/.test(content);
  const hasQuiz = /```quiz-json[\s\S]*?```/m.test(content);
  const hasDiagram = /```mermaid[\s\S]*?```/m.test(content);

  const result: RichContentType[] = [];
  if (hasMath) result.push('math');
  if (hasChem) result.push('chem');
  if (hasQuiz) result.push('quiz');
  if (hasDiagram) result.push('diagram');
  return result;
}

function resolveRichContentTypes(
  content: string,
  parsedContent?: ParsedAssistantContent | null,
): RichContentType[] {
  const fromParsed = Array.isArray(parsedContent?.contentTypes)
    ? parsedContent.contentTypes.filter((type): type is RichContentType =>
        CHIP_ORDER.includes(type as RichContentType),
      )
    : [];

  const selected = fromParsed.length > 0 ? fromParsed : inferRichContentTypes(content);
  return CHIP_ORDER.filter((type) => selected.includes(type));
}

function countByType(
  type: RichContentType,
  parsedContent?: ParsedAssistantContent | null,
): number | null {
  if (!parsedContent?.blocks?.length) return null;

  const total = parsedContent.blocks.filter((block) => {
    if (type === 'math') return block.type === 'math';
    if (type === 'chem') return block.type === 'chem';
    if (type === 'quiz') return block.type === 'quiz';
    return block.type === 'diagram';
  }).length;

  return total > 0 ? total : null;
}

function Chip({
  type,
  count,
  onClick,
}: {
  type: RichContentType;
  count?: number | null;
  onClick?: () => void;
}) {
  const baseClass =
    'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold tracking-wide transition-colors sm:gap-1.5 sm:px-2.5 sm:text-[11px]';
  const content = (
    <>
      {type === 'math' && <Sigma className="h-3.5 w-3.5" />}
      {type === 'chem' && <FlaskConical className="h-3.5 w-3.5" />}
      {type === 'quiz' && <ListChecks className="h-3.5 w-3.5" />}
      {type === 'diagram' && <GitBranch className="h-3.5 w-3.5" />}

      <span>
        {type === 'math' && 'Math'}
        {type === 'chem' && 'Chemistry'}
        {type === 'quiz' && 'Quiz'}
        {type === 'diagram' && 'Diagram'}
      </span>

      {typeof count === 'number' && (
        <span className="rounded-full bg-background/75 px-1.5 py-0.5 text-[9px] font-bold leading-none sm:text-[10px]">
          {count}
        </span>
      )}
    </>
  );

  if (type === 'math') {
    const className = cn(
      baseClass,
      onClick
        ? 'border-primary/35 bg-primary/8 text-primary hover:bg-primary/14 cursor-pointer'
        : 'border-primary/35 bg-primary/8 text-primary',
    );
    return onClick ? (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    ) : (
      <span className={className}>{content}</span>
    );
  }

  if (type === 'chem') {
    const className = cn(
      baseClass,
      onClick
        ? 'border-info/35 bg-info/10 text-info hover:bg-info/16 cursor-pointer'
        : 'border-info/35 bg-info/10 text-info',
    );
    return onClick ? (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    ) : (
      <span className={className}>{content}</span>
    );
  }

  if (type === 'quiz') {
    const className = cn(
      baseClass,
      onClick
        ? 'border-success/35 bg-success/10 text-success hover:bg-success/18 cursor-pointer'
        : 'border-success/35 bg-success/10 text-success',
    );
    return onClick ? (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    ) : (
      <span className={className}>{content}</span>
    );
  }

  const className = cn(
    baseClass,
    onClick
      ? 'border-accent-blue/35 bg-accent-blue-muted text-accent-blue hover:bg-accent-blue/20 cursor-pointer'
      : 'border-accent-blue/35 bg-accent-blue-muted text-accent-blue',
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  ) : (
    <span className={className}>{content}</span>
  );
}

export function RichContentChips({
  content,
  parsedContent,
  onSelectType,
  className,
}: RichContentChipsProps) {
  const types = resolveRichContentTypes(content, parsedContent);
  if (types.length === 0) return null;

  return (
    <div
      className={cn('mb-1.5 mt-1 flex flex-wrap items-center gap-1 sm:mb-2 sm:gap-1.5', className)}
      aria-label="Detected rich content"
    >
      {types.map((type) => (
        <Chip
          key={type}
          type={type}
          count={countByType(type, parsedContent)}
          onClick={onSelectType ? () => onSelectType(type) : undefined}
        />
      ))}
    </div>
  );
}
