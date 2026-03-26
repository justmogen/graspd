import { useEffect, useMemo, useState } from 'react';
import { ChartNetwork, CircleAlert, LoaderCircle } from 'lucide-react';

interface MermaidBlockProps {
  chart: string;
}

const MAX_MERMAID_CHARS = 4000;
const MAX_MERMAID_LINES = 120;
const MERMAID_INIT_PATTERN = /%%\{init:[\s\S]*?\}%%\s*/gi;
const ENFORCED_MERMAID_INIT = `%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#eaf2ff', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'tertiaryColor': '#f8fafc', 'fontFamily': 'Inter Variable, system-ui, sans-serif' }}}%%`;

let isMermaidInitialized = false;

function emitDiagramEvent(eventName: string, payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
}

function validateMermaidChart(chart: string): string | null {
  const trimmed = chart.trim();
  if (!trimmed) return 'Empty mermaid block.';
  if (trimmed.length > MAX_MERMAID_CHARS) {
    return `Mermaid block too large (max ${MAX_MERMAID_CHARS} chars).`;
  }

  const lineCount = trimmed.split('\n').length;
  if (lineCount > MAX_MERMAID_LINES) {
    return `Mermaid block has too many lines (max ${MAX_MERMAID_LINES}).`;
  }

  return null;
}

function normalizeMermaidSource(chart: string): string {
  const stripped = chart.replace(MERMAID_INIT_PATTERN, '').trim();
  return `${ENFORCED_MERMAID_INIT}\n${stripped}`;
}

function makeSvgResponsive(svg: string): string {
  const responsiveStyle = 'max-width:100%;height:auto;display:block;';
  if (!svg.includes('<svg')) return svg;

  if (svg.includes(' style=')) {
    return svg.replace(' style="', ` style="${responsiveStyle}`);
  }

  return svg.replace('<svg', `<svg style="${responsiveStyle}"`);
}

export function MermaidBlock({ chart }: MermaidBlockProps) {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() => validateMermaidChart(chart));
  const [isLoading, setIsLoading] = useState(false);

  const diagramId = useMemo(() => `graspd-mermaid-${Math.random().toString(36).slice(2, 10)}`, []);

  useEffect(() => {
    const validationError = validateMermaidChart(chart);
    setError(validationError);
    setSvg(null);

    if (validationError) return;

    let isMounted = true;

    async function renderDiagram(): Promise<void> {
      setIsLoading(true);
      try {
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default;
        const normalizedChart = normalizeMermaidSource(chart);

        if (!isMermaidInitialized) {
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: 'base',
            themeVariables: {
              primaryColor: '#eaf2ff',
              primaryTextColor: '#0f172a',
              lineColor: '#334155',
              tertiaryColor: '#f8fafc',
              background: '#ffffff',
            },
          });
          isMermaidInitialized = true;
        }

        const output = await mermaid.render(diagramId, normalizedChart);
        if (!isMounted) return;
        setSvg(makeSvgResponsive(output.svg));
        emitDiagramEvent('graspd.diagram.rendered', {
          diagramId,
          lineCount: normalizedChart.trim().split('\n').length,
        });
      } catch {
        if (!isMounted) return;
        setError('Failed to render mermaid diagram.');
        emitDiagramEvent('graspd.diagram.failed', {
          diagramId,
          reason: 'render_failed',
        });
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void renderDiagram();

    return () => {
      isMounted = false;
    };
  }, [chart, diagramId]);

  if (error) {
    return (
      <section
        className="my-4 rounded-2xl border border-warning/35 bg-warning-muted p-4"
        aria-label="Diagram fallback"
      >
        <div className="mb-2 flex items-center gap-1.5 text-warning">
          <CircleAlert className="h-4 w-4" />
          <p className="text-xs font-semibold uppercase tracking-wide">Diagram unavailable</p>
        </div>
        <p className="mb-3 text-sm text-foreground/85">{error}</p>
        <pre className="overflow-x-auto rounded-lg border border-border bg-sunken p-3 text-xs text-foreground">
          <code>{chart}</code>
        </pre>
      </section>
    );
  }

  return (
    <section
      className="my-4 rounded-2xl border border-info/35 bg-info/8 p-4"
      aria-label="Diagram block"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-full bg-info px-2.5 py-1 text-[11px] font-semibold tracking-wide text-inverse">
          Diagram
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Mermaid</span>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-muted">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Rendering diagram...
        </div>
      )}

      {!isLoading && svg && (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface p-2.5 sm:p-3 scrollbar-thin">
          <div className="mx-auto w-full min-w-0" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
      )}

      {!isLoading && !svg && !error && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-muted">
          <ChartNetwork className="h-4 w-4" />
          No diagram output.
        </div>
      )}
    </section>
  );
}
