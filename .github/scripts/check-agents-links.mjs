/* global process */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ignoredDirectories = new Set([
  '.git',
  '.next',
  '.turbo',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'out',
]);

const rootDir = process.cwd();
const rootAgentsPath = path.join(rootDir, 'AGENTS.md');

const toPosixPath = (value) => value.replace(/\\/g, '/');

async function findAgentsFiles(directory, relativeDirectory = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) continue;
      files.push(
        ...(await findAgentsFiles(
          path.join(directory, entry.name),
          path.join(relativeDirectory, entry.name)
        ))
      );
      continue;
    }
    if (entry.isFile() && entry.name === 'AGENTS.md') {
      files.push(toPosixPath(path.join(relativeDirectory, entry.name)));
    }
  }
  return files;
}

function linkTargets(markdown) {
  const targets = new Set();
  const pattern = /\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;
  for (const match of markdown.matchAll(pattern)) {
    let target = match[1];
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target) || target.startsWith('#')) continue;
    target = target.split('#', 1)[0].split('?', 1)[0];
    try {
      target = decodeURI(target);
    } catch {
      // Keep the original target if it is not valid URI encoding.
    }
    target = toPosixPath(target).replace(/^\.\//, '').replace(/^\//, '');
    target = path.posix.normalize(target);
    if (target && target !== '.' && !target.startsWith('../')) {
      targets.add(target);
    }
  }
  return targets;
}

const rootAgents = await readFile(rootAgentsPath, 'utf8').catch(() => {
  console.error(`Missing root AGENTS.md file at ${rootAgentsPath}.`);
  process.exit(1);
});

const linked = linkTargets(rootAgents);
const nested = (await findAgentsFiles(rootDir))
  .filter((agentsPath) => agentsPath !== 'AGENTS.md')
  .sort();
const missing = nested.filter((agentsPath) => !linked.has(agentsPath));

if (missing.length > 0) {
  console.error('Root AGENTS.md is missing links to nested AGENTS.md files:');
  for (const agentsPath of missing) console.error(`- ${agentsPath}`);
  process.exit(1);
}

console.log(`AGENTS.md links are complete (${nested.length} nested file(s)).`);
