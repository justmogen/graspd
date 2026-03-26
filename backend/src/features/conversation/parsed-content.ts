export type ParsedContentBlock =
  | { type: 'math'; mode: 'inline' | 'block'; latex: string }
  | { type: 'chem'; latex: string }
  | { type: 'quiz'; rawJson: string; isValidJson: boolean }
  | { type: 'diagram'; syntax: 'mermaid'; source: string };

export interface ParsedAssistantContent {
  version: 1;
  rendererVersion: 'rich-chat-v1';
  contentTypes: Array<'math' | 'chem' | 'quiz' | 'diagram'>;
  parseStatus: 'ok';
  blocks: ParsedContentBlock[];
}

const MAX_BLOCKS = 30;
const MAX_SNIPPET_LEN = 500;

function truncateSnippet(value: string): string {
  return value.trim().slice(0, MAX_SNIPPET_LEN);
}

function extractBlockMath(content: string): ParsedContentBlock[] {
  const blocks: ParsedContentBlock[] = [];
  const blockRegex = /\$\$([\s\S]+?)\$\$/g;
  let match: RegExpExecArray | null = null;

  while ((match = blockRegex.exec(content)) !== null && blocks.length < MAX_BLOCKS) {
    const latex = truncateSnippet(match[1] ?? '');
    if (!latex) continue;

    blocks.push({ type: 'math', mode: 'block', latex });
    if (latex.includes('\\ce{')) {
      blocks.push({ type: 'chem', latex });
    }
  }

  return blocks;
}

function extractInlineMath(content: string): ParsedContentBlock[] {
  const blocks: ParsedContentBlock[] = [];
  const inlineRegex = /(^|[^$])\$(?!\$)([^$\n]+?)\$(?!\$)/gm;
  let match: RegExpExecArray | null = null;

  while ((match = inlineRegex.exec(content)) !== null && blocks.length < MAX_BLOCKS) {
    const latex = truncateSnippet(match[2] ?? '');
    if (!latex) continue;

    blocks.push({ type: 'math', mode: 'inline', latex });
    if (latex.includes('\\ce{')) {
      blocks.push({ type: 'chem', latex });
    }
  }

  return blocks;
}

function extractQuizBlocks(content: string): ParsedContentBlock[] {
  const blocks: ParsedContentBlock[] = [];
  const quizRegex = /```quiz-json\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null = null;

  while ((match = quizRegex.exec(content)) !== null && blocks.length < MAX_BLOCKS) {
    const rawJson = truncateSnippet(match[1] ?? '');
    if (!rawJson) continue;

    let isValidJson = true;
    try {
      JSON.parse(rawJson);
    } catch {
      isValidJson = false;
    }

    blocks.push({ type: 'quiz', rawJson, isValidJson });
  }

  return blocks;
}

function extractMermaidBlocks(content: string): ParsedContentBlock[] {
  const blocks: ParsedContentBlock[] = [];
  const diagramRegex = /```mermaid\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null = null;

  while ((match = diagramRegex.exec(content)) !== null && blocks.length < MAX_BLOCKS) {
    const source = truncateSnippet(match[1] ?? '');
    if (!source) continue;
    blocks.push({ type: 'diagram', syntax: 'mermaid', source });
  }

  return blocks;
}

export function buildParsedAssistantContent(content: string): ParsedAssistantContent {
  const blocks = [
    ...extractBlockMath(content),
    ...extractInlineMath(content),
    ...extractQuizBlocks(content),
    ...extractMermaidBlocks(content),
  ].slice(0, MAX_BLOCKS);

  const contentTypes = Array.from(new Set(blocks.map((block) => block.type))).map((type) =>
    type === 'chem' ? 'chem' : type,
  ) as ParsedAssistantContent['contentTypes'];

  return {
    version: 1,
    rendererVersion: 'rich-chat-v1',
    contentTypes,
    parseStatus: 'ok',
    blocks,
  };
}
