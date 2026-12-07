import { File as FsFile } from 'expo-file-system';
import { IntegrityError, verifyExtensionCode } from 'react-native-consumet/core';
import { storage } from '@/lib/MMKV';
import { UWUMI_DIR, ensureDirectory, fsFile } from '@/lib/files';

// Installed extension and extractor code: downloaded, checked against its registry entry's sha256, kept in a file,
// and its version under an MMKV key. useExtensionStore decides what to install and from which repository.

const EXTENSIONS_CACHE_DIR = `${UWUMI_DIR}/extensions`;
const EXTRACTORS_CACHE_DIR = `${UWUMI_DIR}/extractors`;
const EXTENSION_PREFIX = 'ext_';
const EXTRACTOR_PREFIX = 'extr_';

// No absolute path is stored: iOS moves the app container on reinstall, so paths are rebuilt with getFilePath.
interface CachedItem {
  version: string;
  /** An extension's: the repository it was installed from, the only one it updates from (unset before repositories) */
  repository?: string;
}

export type CodeEntry = { version: string; main: string; sha256?: string };
/** Extension ids are unique across repositories (the first added keeps one); extractor names only within one */
export type Code =
  | { type: 'extension'; id: string; repository?: string }
  | { type: 'extractor'; id: string; scope: string };

export const loadJSON = <T>(key: string): T | null => {
  try {
    const value = storage.getString(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error(`❌ Failed to parse storage for key ${key}`, error);
    return null;
  }
};

export const saveJSON = (key: string, data: unknown) => {
  try {
    storage.set(key, JSON.stringify(data));
  } catch (error) {
    console.error(`❌ Failed to save JSON for key ${key}:`, error);
  }
};

// FNV-1a: a short, stable folder and key name for a repository's extractors
const shortHash = (text: string) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
};

/** Where a repository's extractors are cached, apart from every other repository's */
export const extractorScope = (repositoryUrl: string) => shortHash(repositoryUrl);

const getCacheKey = (code: Code) =>
  code.type === 'extension'
    ? `${EXTENSION_PREFIX}${code.id}`
    : `${EXTRACTOR_PREFIX}${code.scope}_${code.id.toLowerCase()}`;

const getFilePath = (code: Code, version: string) =>
  code.type === 'extension'
    ? `${EXTENSIONS_CACHE_DIR}/${code.id}_v${version}.js`
    : `${EXTRACTORS_CACHE_DIR}/${code.scope}/${code.id.toLowerCase()}_v${version}.js`;

const deleteFile = (path: string) => {
  try {
    const file = fsFile(path);
    if (file.exists) file.delete();
  } catch (err) {
    console.warn(`⚠️ Failed to delete ${path}:`, err);
  }
};

/** Before repositories, extractors were cached by name alone (`extr_megacloud`); they install again on first use */
export const forgetLegacyExtractors = () => {
  for (const key of storage.getAllKeys()) {
    if (!/^extr_[a-z0-9]+$/.test(key)) continue;
    const version = loadJSON<CachedItem>(key)?.version;
    if (version) deleteFile(`${EXTRACTORS_CACHE_DIR}/${key.slice(EXTRACTOR_PREFIX.length)}_v${version}.js`);
    storage.remove(key);
  }
};

// Queries that find the same stale code at once share one download instead of writing the file together
const pendingInstalls = new Map<string, Promise<boolean>>();

export const installCode = (code: Code, entry: CodeEntry, force = false): Promise<boolean> => {
  const key = getCacheKey(code);
  let pending = pendingInstalls.get(key);
  if (!pending) {
    pending = downloadCode(code, entry, force).finally(() => pendingInstalls.delete(key));
    pendingInstalls.set(key, pending);
  }
  return pending;
};

/** Downloads an entry's code and keeps it only if it matches the entry's sha256; false when it couldn't. */
const downloadCode = async (code: Code, entry: CodeEntry, force: boolean): Promise<boolean> => {
  const cacheKey = getCacheKey(code);
  const cached = loadJSON<CachedItem>(cacheKey);
  if (cached?.version === entry.version && !force) return true;

  const filePath = getFilePath(code, entry.version);
  // The current file stays in place until the new one has passed its check
  const downloadPath = `${filePath}.download`;
  try {
    ensureDirectory(filePath.substring(0, filePath.lastIndexOf('/')));
    // Rejects on a non-2xx response
    await FsFile.downloadFileAsync(entry.main, fsFile(downloadPath), { idempotent: true });
    verifyExtensionCode(await fsFile(downloadPath).text(), { id: code.id, sha256: entry.sha256 });
    deleteFile(filePath);
    fsFile(downloadPath).moveSync(fsFile(filePath), { overwrite: true });
  } catch (error) {
    console.error(`❌ Couldn't install ${code.id} ${entry.version}:`, error);
    deleteFile(downloadPath);
    return false;
  }

  if (cached && cached.version !== entry.version) deleteFile(getFilePath(code, cached.version));
  const cache: CachedItem = {
    version: entry.version,
    ...(code.type === 'extension' && { repository: code.repository }),
  };
  saveJSON(cacheKey, cache);
  return true;
};

const readCode = async (code: Code): Promise<string | null> => {
  const cache = loadJSON<CachedItem>(getCacheKey(code));
  if (!cache) return null;
  try {
    return await fsFile(getFilePath(code, cache.version)).text();
  } catch {
    return null;
  }
};

export const uninstallCode = (code: Code) => {
  const key = getCacheKey(code);
  const cached = loadJSON<CachedItem>(key);
  if (cached) deleteFile(getFilePath(code, cached.version));
  storage.remove(key);
};

/** Deletes every extractor cached for a repository */
export const uninstallExtractors = (scope: string) => {
  const prefix = `${EXTRACTOR_PREFIX}${scope}_`;
  for (const key of storage.getAllKeys()) {
    if (key.startsWith(prefix)) uninstallCode({ type: 'extractor', id: key.slice(prefix.length), scope });
  }
};

/** Installed extensions by id, from their cache keys */
export const loadInstalled = (): Record<string, CachedItem> =>
  Object.fromEntries(
    storage.getAllKeys().flatMap((key) => {
      const item = key.startsWith(EXTENSION_PREFIX) ? loadJSON<CachedItem>(key) : null;
      return item?.version ? [[key.slice(EXTENSION_PREFIX.length), item]] : [];
    }),
  );

/** Runs cached code, downloading it again once if it no longer matches its registry entry's sha256. */
export const runCachedCode = async <T>(
  code: Code,
  install: (force: boolean) => Promise<boolean>,
  installIfMissing: boolean,
  run: (source: string) => Promise<T>,
): Promise<T> => {
  let source = await readCode(code);
  const installed = !!loadJSON<CachedItem>(getCacheKey(code));
  if (source === null && (installIfMissing || installed) && (await install(installed))) {
    source = await readCode(code);
  }
  if (source === null) throw new Error(`The ${code.id} ${code.type} isn't installed`);
  try {
    return await run(source);
  } catch (error) {
    if (!(error instanceof IntegrityError) || !(await install(true))) throw error;
    return run((await readCode(code))!);
  }
};
