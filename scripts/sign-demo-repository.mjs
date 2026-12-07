// Builds and signs demo-repository/index.json, the extension repository Google Play's reviewers add to try playback
// (demo-repository/README.md). Run after changing an extension: `node scripts/sign-demo-repository.mjs`.
// The signing key is a hex ed25519 private key in ~/.uwumi-keys/demo-repository.key (DEMO_REPOSITORY_KEY to move it);
// `--new-key` makes one. Its public key goes in the index's `repo` header, which apps pin when they add it.
import { Buffer } from 'node:buffer';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { ed25519 } from '@noble/curves/ed25519';

const ROOT = path.join(import.meta.dirname, '..', 'demo-repository');
const BASE_URL = 'https://raw.githubusercontent.com/uwumilabs/uwumi/refs/heads/main/demo-repository';
const KEY_FILE = process.env.DEMO_REPOSITORY_KEY ?? path.join(homedir(), '.uwumi-keys', 'demo-repository.key');

const EXTENSIONS = [
  {
    id: 'openmovies',
    name: 'Open Movies',
    description: "Films their makers released for anyone to watch, such as the Blender Foundation's open movies",
    version: '1.0.0',
    minContextVersion: 1,
    author: { name: 'uwumilabs', url: 'https://github.com/uwumilabs' },
    category: 'movies',
    factoryName: 'createOpenMovies',
    baseUrl: 'https://studio.blender.org/films/',
    logo: 'https://download.blender.org/branding/blender_logo_socket.png',
    languages: ['en'],
    nsfw: false,
    status: 'stable',
    recommended: true,
    lastUpdated: '2026-12-07T00:00:00Z',
    extractors: [],
    isSourceDirect: true,
    haveMultiServers: false,
  },
];

const hex = (bytes) => Buffer.from(bytes).toString('hex');

if (process.argv.includes('--new-key')) {
  if (existsSync(KEY_FILE)) throw new Error(`${KEY_FILE} exists; move it first to make a new key`);
  mkdirSync(path.dirname(KEY_FILE), { recursive: true, mode: 0o700 });
  writeFileSync(KEY_FILE, `${hex(randomBytes(32))}\n`, { mode: 0o600 });
  chmodSync(KEY_FILE, 0o600);
  console.log(`Made ${KEY_FILE}. Back it up: without it the repository can't be updated for apps that added it.`);
}

const secret = Buffer.from(readFileSync(KEY_FILE, 'utf8').trim(), 'hex');
const publicKey = hex(ed25519.getPublicKey(secret));

const extensions = EXTENSIONS.map((entry) => {
  const file = `extensions/${entry.id}/${entry.version}.js`;
  const code = readFileSync(path.join(ROOT, file), 'utf8');
  return { ...entry, main: `${BASE_URL}/${file}`, sha256: createHash('sha256').update(code, 'utf8').digest('hex') };
});
const index = {
  schemaVersion: 1,
  repo: {
    name: 'uwumi demo',
    author: { name: 'uwumilabs', url: 'https://github.com/uwumilabs' },
    website: 'https://github.com/uwumilabs/uwumi/tree/main/demo-repository',
    publicKeys: [publicKey],
  },
  extensions,
  extractors: [],
};
const text = `${JSON.stringify(index, null, 2)}\n`;
writeFileSync(path.join(ROOT, 'index.json'), text);
writeFileSync(path.join(ROOT, 'index.json.sig'), `${hex(ed25519.sign(Buffer.from(text, 'utf8'), secret))}\n`);
console.log(`Signed demo-repository/index.json with ${publicKey.slice(0, 16)}… (${extensions.length} extension)`);
