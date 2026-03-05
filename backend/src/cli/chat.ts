#!/usr/bin/env node
/**
 * Interactive CLI for multi-turn Socratic tutoring.
 *
 * Usage:
 *   pnpm chat                                            # grade 7, pre_technical_studies
 *   pnpm chat -- --grade 8 --subject mathematics
 *
 * Commands:
 *   /clear        — reset conversation
 *   /grade N      — switch grade (clears history)
 *   /subject X    — switch subject (clears history)
 *   /info         — show current RAG metadata from last response
 *   /exit         — quit
 */

import 'dotenv/config';
import { createInterface } from 'node:readline';

const API = process.env.API_URL ?? 'http://localhost:8080';

// ─── CLI args ────────────────────────────────────────────────────────────────

function parseArgs() {
  const args = process.argv.slice(2);
  let grade = 7;
  let subject = 'pre_technical_studies';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--grade' && args[i + 1]) grade = parseInt(args[++i] ?? '', 10);
    if (args[i] === '--subject' && args[i + 1]) subject = args[++i] ?? '';
  }
  return { grade, subject };
}

// ─── ANSI ────────────────────────────────────────────────────────────────────

const DIM = '\x1b[2m';
const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

const SUBJECTS = [
  'mathematics',
  'english',
  'kiswahili',
  'integrated_science',
  'social_studies',
  'agriculture_and_nutrition',
  'creative_arts_and_sports',
  'pre_technical_studies',
  'cre',
  'ire',
  'hre',
];

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  let { grade, subject } = parseArgs();
  const history: { role: 'user' | 'assistant'; content: string }[] = [];
  let turn = 0;
  let lastMeta = { intent: '', chunks: 0, rewritten: '', latency: '' };

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  function showBanner() {
    console.log(`\n${BOLD}${CYAN}╔══════════════════════════════════════════════════╗${RESET}`);
    console.log(`${BOLD}${CYAN}║         Graspd — CBC Socratic Tutor CLI          ║${RESET}`);
    console.log(`${BOLD}${CYAN}╚══════════════════════════════════════════════════╝${RESET}`);
    console.log(`${DIM}  Grade ${String(grade)} | ${subject.replace(/_/g, ' ')}${RESET}`);
    console.log(`${DIM}  /clear  /grade N  /subject X  /info  /exit${RESET}\n`);
  }

  function prompt() {
    const turnLabel = turn > 0 ? `${DIM}[${String(turn)}]${RESET} ` : '';
    rl.question(`${turnLabel}${GREEN}${BOLD}You → ${RESET}`, handleInput);
  }

  async function handleInput(line: string) {
    const input = line.trim();
    if (!input) {
      prompt();
      return;
    }

    // ── Slash commands ───────────────────────────────────────────────
    if (input === '/exit') {
      console.log(`\n${DIM}Kwaheri! 👋${RESET}`);
      process.exit(0);
    }

    if (input === '/clear') {
      history.length = 0;
      turn = 0;
      console.log(`${DIM}  ↻ Conversation cleared.${RESET}\n`);
      prompt();
      return;
    }

    if (input.startsWith('/grade ')) {
      const parts = input.split(' ');
      const n = parseInt(parts[1] ?? '', 10);
      if (isNaN(n) || n < 4 || n > 10) {
        console.log(`${DIM}  Grade must be 4–10.${RESET}`);
        prompt();
        return;
      }
      grade = n;
      history.length = 0;
      turn = 0;
      console.log(`${DIM}  ↻ Grade ${String(grade)}. History cleared.${RESET}\n`);
      prompt();
      return;
    }

    if (input.startsWith('/subject ')) {
      const s = input.split(' ')[1];
      if (!s || !SUBJECTS.includes(s)) {
        console.log(`${DIM}  Valid: ${SUBJECTS.join(', ')}${RESET}`);
        prompt();
        return;
      }
      subject = s;
      history.length = 0;
      turn = 0;
      console.log(`${DIM}  ↻ Subject: ${subject.replace(/_/g, ' ')}. History cleared.${RESET}\n`);
      prompt();
      return;
    }

    if (input === '/info') {
      if (!lastMeta.intent) {
        console.log(`${DIM}  No response yet.${RESET}`);
      } else {
        console.log(`${DIM}  Intent:   ${lastMeta.intent}`);
        console.log(`  Chunks:   ${String(lastMeta.chunks)}`);
        console.log(`  Rewritten: ${lastMeta.rewritten}`);
        console.log(`  Retrieval: ${lastMeta.latency}${RESET}`);
      }
      console.log('');
      prompt();
      return;
    }

    // ── API call ─────────────────────────────────────────────────────
    const t0 = Date.now();
    try {
      const body: Record<string, unknown> = { query: input, grade, subject };
      const validHistory = history.filter((m) => m.content.trim().length > 0).slice(-10);
      if (validHistory.length > 0) body.history = validHistory;

      const res = await fetch(`${API}/api/rag/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        console.error(`\n${DIM}  ✗ API ${String(res.status)}: ${err.slice(0, 300)}${RESET}\n`);
        prompt();
        return;
      }

      // Capture RAG metadata from response headers
      lastMeta = {
        intent: res.headers.get('x-graspd-intent') ?? '',
        chunks: parseInt(res.headers.get('x-graspd-chunks') ?? '0', 10),
        rewritten: res.headers.get('x-graspd-rewritten') ?? '',
        latency: res.headers.get('x-graspd-latency-retrieval') ?? '',
      };

      // Stream response
      process.stdout.write(`\n${CYAN}${BOLD}Graspd → ${RESET}`);
      if (!res.body) {
        console.error(`\n${DIM}  ✗ Response body is empty${RESET}\n`);
        prompt();
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      for (;;) {
        const readResultUnknown: unknown = await reader.read();
        if (!readResultUnknown || typeof readResultUnknown !== 'object') break;

        const readResult = readResultUnknown as { done: boolean; value?: Uint8Array };
        if (readResult.done) break;
        if (!(readResult.value instanceof Uint8Array)) continue;

        const chunk = decoder.decode(readResult.value, { stream: true });
        fullResponse += chunk;
        process.stdout.write(chunk);
      }

      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(
        `\n${DIM}  [${lastMeta.intent} · ${String(lastMeta.chunks)} chunks · ${elapsed}s]${RESET}\n`,
      );

      // Store in history (skip empty responses to avoid validation errors)
      turn++;
      history.push({ role: 'user', content: input });
      if (fullResponse.trim()) {
        history.push({ role: 'assistant', content: fullResponse.trim() });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error(`\n${DIM}  ✗ ${errorMessage}${RESET}\n`);
    }

    prompt();
  }

  showBanner();
  prompt();
}

main();
