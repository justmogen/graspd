/**
 * lint-staged.config.js — runs on git staged files only (pre-commit).
 *
 * Monorepo strategy: use function tasks that return a fixed command,
 * so each package's ESLint runs with its own config and tsconfig
 * rather than trying to lint files from the wrong root.
 *
 * Prettier runs across all matched staged files in one pass.
 */

export default {
  // Run each package's ESLint when its files are staged.
  // Function form → lint-staged ignores the file list and runs the
  // command once, letting ESLint figure out which staged files belong
  // to it via its own ignore/include rules.
  'frontend/**/*.{ts,tsx}': () => 'pnpm --filter frontend lint:fix',
  'backend/**/*.ts': () => 'pnpm --filter graspd lint:fix',

  // Prettier formats everything in one pass (--ignore-unknown skips
  // files Prettier doesn't handle like .env)
  '**/*.{ts,tsx,js,mjs,cjs,json,jsonc,md,mdx,css,yaml,yml}': 'prettier --write --ignore-unknown',
};
