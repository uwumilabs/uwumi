#!/usr/bin/env node
/**
 * Lists every component and hook the React Compiler skips, and why. A skipped one runs with no memoization at all,
 * which is easy to miss: the app still works, it just re-renders everything under it.
 *
 *   node scripts/check-react-compiler.js            # every file in src/
 *   node scripts/check-react-compiler.js <files…>   # just these
 *
 * Exits 1 when anything is skipped. Expected: `useShowFilters` and its two store-bound hooks in
 * src/stores/useEpisodeFilterStore.ts (they take a store hook by design, and are tiny), and the cold Data and storage,
 * Repositories and OTA code.
 */
const path = require('path');
const { execSync } = require('child_process');
const babel = require('@babel/core');

// eslint-disable-next-line no-undef
const root = path.resolve(__dirname, '..');
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : execSync("git ls-files 'src/*.ts' 'src/*.tsx'", { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter((file) => file && !file.endsWith('.d.ts') && !file.includes('__tests__'));

let skipped = 0;
for (const file of files) {
  const events = [];
  try {
    babel.transformFileSync(path.resolve(root, file), {
      babelrc: false,
      configFile: false,
      filename: file,
      plugins: [
        ['@babel/plugin-syntax-typescript', { isTSX: file.endsWith('.tsx') }],
        [
          'babel-plugin-react-compiler',
          { target: '19', panicThreshold: 'none', logger: { logEvent: (_, e) => events.push(e) } },
        ],
      ],
    });
  } catch (error) {
    console.log(`${file}: could not be read: ${error.message.split('\n')[0]}`);
    skipped += 1;
    continue;
  }
  for (const event of events) {
    if (event.kind !== 'CompileError' && event.kind !== 'PipelineError') continue;
    const detail = event.detail ?? {};
    const reason = detail.reason ?? detail.options?.reason ?? detail.message ?? 'unknown reason';
    const loc = detail.loc ?? detail.options?.loc ?? event.fnLoc;
    console.log(`${file}:${loc?.start?.line ?? '?'}  ${reason.split('. See')[0]}`);
    skipped += 1;
  }
}
console.log(skipped ? `\n${skipped} skipped` : `All ${files.length} files compile`);
process.exit(skipped ? 1 : 0);
