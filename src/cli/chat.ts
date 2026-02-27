#!/usr/bin/env node
/**
 * Interactive CLI for testing multi-turn Socratic tutoring.
 *
 * Usage:
 *   pnpm chat                          # defaults: grade 7, pre_technical_studies
 *   pnpm chat -- --grade 8 --subject mathematics
 *
 * Commands inside the chat:
 *   /clear   — reset conversation history
 *   /grade N — switch grade
 *   /exit    — quit
 */

import 'dotenv/config';
import { createInterface } from 'node:readline';

const API = process.env.API_URL ?? 'http://localhost:8080';

// ─── Parse CLI args ──────────────────────────────────────────────────────────

function parseArgs() {
  const args = process.argv.slice(2);
  let grade = 7;
  let subject = 'pre_technical_studies';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--grade' && args[i + 1]) grade = parseInt(args[++i]!, 10);
    if (args[i] === '--subject' && args[i + 1]) subject = args[++i]!;
  }
  return { grade, subject };
}

// ─── Colours (ANSI) ──────────────────────────────────────────────────────────

const DIM   = '\x1b[2m';
const CYAN  = '\x1b[36m';
const GREEN = '\x1b[32m';
const BOLD  = '\x1b[1m';
const RESET = '\x1b[0m';

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  let { grade, subject } = parseArgs();
  const history: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${GREEN}You → ${RESET}`,
  });

  console.log(`\n${BOLD}${CYAN}╔══════════════════════════════════════════════╗${RESET}`);
  console.log(`${BOLD}${CYAN}║       Graspd — CBC Socratic Tutor CLI        ║${RESET}`);
  console.log(`${BOLD}${CYAN}╚══════════════════════════════════════════════╝${RESET}`);
  console.log(`${DIM}  Grade: ${grade} | Subject: ${subject.replace(/_/g, ' ')}${RESET}`);
  console.log(`${DIM}  /clear = reset · /grade N = switch · /exit = quit${RESET}\n`);

  rl.prompt();

  rl.on('line', async (line) => {
    const input = line.trim();
    if (!input) { rl.prompt(); return; }

    // ── Slash commands ─────────────────────────────────────────────────
    if (input === '/exit') { console.log('\nBye! 👋'); process.exit(0); }
    if (input === '/clear') {
      history.length = 0;
      console.log(`${DIM}  ↻ Conversation cleared.${RESET}\n`);
      rl.prompt(); return;
    }
    if (input.startsWith('/grade ')) {
      grade = parseInt(input.split(' ')[1]!, 10);
      history.length = 0;
      console.log(`${DIM}  ↻ Switched to Grade ${grade}. History cleared.${RESET}\n`);
      rl.prompt(); return;
    }

    // ── Send query to API ──────────────────────────────────────────────
    try {
      const body: Record<string, unknown> = {
        query: input,
        grade,
        subject,
      };
      if (history.length > 0) body.history = history.slice(-10);

      const res = await fetch(`${API}/api/rag/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        console.error(`\n${DIM}  ✗ API ${res.status}: ${err.slice(0, 200)}${RESET}\n`);
        rl.prompt(); return;
      }

      // ── Stream response token by token ─────────────────────────────
      process.stdout.write(`\n${CYAN}${BOLD}Graspd → ${RESET}`);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullResponse += chunk;
        process.stdout.write(chunk);
      }

      console.log('\n');

      // ── Update history ─────────────────────────────────────────────
      history.push({ role: 'user', content: input });
      history.push({ role: 'assistant', content: fullResponse });

    } catch (err) {
      console.error(`\n${DIM}  ✗ ${err instanceof Error ? err.message : err}${RESET}\n`);
    }

    rl.prompt();
  });

  rl.on('close', () => { console.log('\nBye! 👋'); process.exit(0); });
}

main();
