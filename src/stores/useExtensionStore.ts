import { useShallow } from 'zustand/react/shallow';
import { create } from 'zustand';
import {
  ExtractorManager,
  META,
  ProviderManager,
  REGISTRY_SIGNING_KEYS,
  RegistryError,
  RegistrySignatureError,
  isCompatibleEntry,
  parseRepository,
  validateRegistry,
  type ExtensionManifest,
  type ExtensionRegistryData,
  type IAnimeProvider,
  type IMovieProvider,
  type IVideoExtractor,
  type RegistryRepository,
} from 'react-native-consumet/core';
import { IS_PLAY_BUILD, OFFICIAL_REPOSITORY_URL } from '@/constants/config';
import { UWUMI_DIR, fsFile } from '@/lib/files';
import { fetchText } from '@/lib/http';
import {
  extractorScope,
  forgetLegacyExtractors,
  installCode,
  loadInstalled,
  loadJSON,
  runCachedCode,
  saveJSON,
  uninstallCode,
  uninstallExtractors,
} from './extensionCode';

const REPOSITORIES_KEY = 'extension_repositories';
// The single registry before repositories; GitHub builds read it once, to add it as their repository
const LEGACY_REGISTRY_KEY = 'extension_registry_v2';

/** A registry the user added by URL, as last verified with the keys pinned when it was added */
export interface Repository {
  url: string;
  /** The keys trusted to sign it: pinned when it was added, rotated only by a file signed with one of them */
  keys: string[];
  /** The key that verified the version it has, which says whether it's uwumi's own (isOfficialRepository) */
  signedBy?: string;
  repo: RegistryRepository;
  registry: ExtensionRegistryData;
  /** When it was last verified; unset until the first refresh */
  updatedAt?: string;
  /** Why the last refresh failed, worded for the screen; the registry above is kept */
  error?: string;
}

/** A repository fetched and verified against the keys it names, for the user to trust or not */
export type RepositoryPreview = Pick<Repository, 'url' | 'keys' | 'repo' | 'registry'> & { signedBy: string };

/**
 * Whether a repository is uwumi's own: its file was signed with a key this library bundles. The name, website and
 * listed keys don't count, as any repository can copy those; only a signature by the key itself does.
 */
export const isOfficialRepository = (repository: Pick<Repository, 'signedBy'> | undefined) =>
  !!repository?.signedBy && REGISTRY_SIGNING_KEYS.includes(repository.signedBy);

// What META.Anilist.Manga takes (the package doesn't export the MangaParser type itself)
type MangaParser = NonNullable<ConstructorParameters<typeof META.Anilist.Manga>[0]>;

interface ExtensionStoreState {
  repositories: Repository[];
  /** Every repository's extensions in one list, as the screens show them */
  registry: ExtensionRegistryData;
  /** Installed version by extension id, also for extensions no repository lists any more */
  installed: Record<string, string>;
  /** The repository each installed extension came from, the only one it loads and updates from */
  installedFrom: Record<string, string>;
  isLoading: boolean;
  /** Set when a repository couldn't be refreshed; each repository's `error` says why */
  error: string | null;
  /** Fetches every repository again; one that fails keeps what it had */
  refreshRepositories: () => Promise<void>;
  /**
   * Fetches and verifies a repository by URL without trusting it: against the keys it names, or against `keys` (a
   * backup's) when given. Throws an Error worded for the screen
   */
  previewRepository: (url: string, keys?: string[]) => Promise<RepositoryPreview>;
  /** Trusts a previewed repository, pinning its keys */
  addRepository: (preview: RepositoryPreview) => void;
  /** Forgets a repository and uninstalls the extensions it served */
  removeRepository: (url: string) => void;
  /** Installs (or updates) the extension and its extractors; false when it couldn't be. Never throws */
  installExtension: (extensionId: string, force?: boolean) => Promise<boolean>;
  uninstallExtension: (extensionId: string) => void;
  getExtensionInfo: (extensionId: string) => ExtensionManifest | null;
}

const EMPTY_REGISTRY: ExtensionRegistryData = { schemaVersion: 1, extensions: [], extractors: [] };

const validRegistry = (registry: unknown): ExtensionRegistryData => {
  try {
    return validateRegistry(registry);
  } catch (error) {
    console.warn('⚠️ Stored extension registry is invalid:', error);
    return EMPTY_REGISTRY;
  }
};

const loadRepositories = (): Repository[] => {
  const stored = loadJSON<Repository[]>(REPOSITORIES_KEY);
  if (stored) return stored.map((repository) => ({ ...repository, registry: validRegistry(repository.registry) }));
  const legacy = loadJSON<ExtensionRegistryData>(LEGACY_REGISTRY_KEY);
  // A new install starts with none, on GitHub builds too: people add the repositories they choose (the empty
  // Extensions screen links the guide)
  if (!OFFICIAL_REPOSITORY_URL || (!legacy && Object.keys(loadInstalled()).length === 0)) return [];
  // A GitHub install from before repositories: the registry it used becomes its repository, trusting the keys
  // the library bundles; the first refresh fills in the rest
  forgetLegacyExtractors();
  const keys = [...REGISTRY_SIGNING_KEYS];
  const repositories: Repository[] = [
    {
      url: OFFICIAL_REPOSITORY_URL,
      keys,
      // The registry it had was verified with these keys when it was downloaded
      signedBy: keys[0],
      repo: { name: 'uwumilabs', author: { name: 'uwumilabs' }, publicKeys: keys },
      registry: legacy ? validRegistry(legacy) : EMPTY_REGISTRY,
    },
  ];
  saveJSON(REPOSITORIES_KEY, repositories);
  return repositories;
};

type Ownership = Pick<ExtensionStoreState, 'repositories' | 'installed' | 'installedFrom'>;

/**
 * The repository an extension comes from. An installed one only ever comes from the repository it was installed
 * from, so another repository listing the same id can't replace its code; any other, from the first added that
 * lists it.
 */
export const repositoryOf = (id: string, state: Ownership = useExtensionStore.getState()) =>
  state.installed[id]
    ? state.repositories.find(({ url }) => url === state.installedFrom[id])
    : state.repositories.find(({ registry }) => registry.extensions.some((extension) => extension.id === id));

/** Every repository's extensions in one list, each id from the repository it comes from; Play builds list no adult ones */
const mergeRepositories = (state: Ownership): ExtensionRegistryData => ({
  schemaVersion: 1,
  extensions: state.repositories.flatMap((repository) =>
    repository.registry.extensions.filter(
      (extension) => repositoryOf(extension.id, state) === repository && !(IS_PLAY_BUILD && extension.nsfw),
    ),
  ),
  extractors: [],
});

const repositoryError = (error: unknown, refreshing: boolean): string => {
  if (error instanceof RegistrySignatureError) {
    switch (error.code) {
      case 'KEY_CHANGED':
        return "It's now signed with a different key, so it isn't updated. If its publisher changed the key, remove it and add it again.";
      case 'NO_REPOSITORY_KEYS':
        return refreshing
          ? "Its latest version names no signing keys, so it isn't updated. Keeping the one you have."
          : "This isn't an extension repository: it names no signing keys.";
      case 'SIGNATURE_MISMATCH':
        return refreshing
          ? "Its latest version isn't signed yet. Keeping the one you have; try again in a few minutes."
          : "Its signature doesn't match the file, so it can't be trusted.";
      default:
        return "Its signature couldn't be checked, so it can't be trusted.";
    }
  }
  if (error instanceof RegistryError) {
    return error.updateRequired ? 'It needs a newer version of uwumi.' : "This isn't a valid extension repository.";
  }
  return "Couldn't reach it. Check the address and your connection.";
};

// The signature covers the exact bytes, so both are kept as downloaded, and both are asked for again: the system's
// cache could pair a new file with the signature of the one before. A network that hangs fails as unreachable,
// rather than leaving the add sheet and the refresh spinning.
const FETCH_TIMEOUT_MS = 20_000;
const fetchSigned = async (url: string) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const init = { headers: { 'Cache-Control': 'no-cache' }, signal: controller.signal };
  try {
    return await Promise.all([fetchText(url, init), fetchText(`${url}.sig`, init)]);
  } finally {
    clearTimeout(timer);
  }
};

const refreshRepository = async (repository: Repository): Promise<Repository> => {
  try {
    const [text, signature] = await fetchSigned(repository.url);
    const { keys, repo, registry, signedBy } = parseRepository(text, signature, { pinnedKeys: repository.keys });
    return { url: repository.url, keys, signedBy, repo, registry, updatedAt: new Date().toISOString() };
  } catch (error) {
    console.warn(`⚠️ Couldn't refresh ${repository.url}:`, error);
    return { ...repository, error: repositoryError(error, true) };
  }
};

const initialRepositories = loadRepositories();
const initialCache = Object.entries(loadInstalled());
const initialOwnership: Ownership = {
  repositories: initialRepositories,
  installed: Object.fromEntries(initialCache.map(([id, { version }]) => [id, version])),
  // Installed before repositories, from the one registry there was
  installedFrom: Object.fromEntries(
    initialCache.map(([id, { repository }]) => [id, repository ?? OFFICIAL_REPOSITORY_URL ?? '']),
  ),
};

export const useExtensionStore = create<ExtensionStoreState>((set, get) => {
  /** Sets repositories or installs, with the merged list that follows from them */
  const setOwnership = (next: Partial<Ownership>) => {
    const ownership = { ...get(), ...next };
    set({ ...next, registry: mergeRepositories(ownership) });
  };
  const saveRepositories = (repositories: Repository[]) => {
    saveJSON(REPOSITORIES_KEY, repositories);
    setOwnership({ repositories });
    set({ error: repositories.find((repository) => repository.error)?.error ?? null });
  };

  return {
    ...initialOwnership,
    registry: mergeRepositories(initialOwnership),
    isLoading: false,
    error: null,

    refreshRepositories: async () => {
      set({ isLoading: true });
      const refreshed = new Map(
        (await Promise.all(get().repositories.map(refreshRepository))).map((repository) => [
          repository.url,
          repository,
        ]),
      );
      // Repositories added or removed while it ran stay as they are now
      saveRepositories(get().repositories.map((repository) => refreshed.get(repository.url) ?? repository));
      set({ isLoading: false });
    },

    previewRepository: async (input, pinnedKeys) => {
      const url = input.trim();
      // Dev builds also take one served from this computer, to try a repository before publishing it
      const local = __DEV__ && /^http:\/\/(127\.0\.0\.1|localhost|10\.0\.2\.2)(:\d+)?\//i.test(url);
      if (!local && !/^https:\/\/\S+$/i.test(url)) {
        throw new Error("Enter the repository's address, starting with https://");
      }
      try {
        const [text, signature] = await fetchSigned(url);
        const { keys, repo, registry, signedBy } = parseRepository(text, signature, { pinnedKeys });
        return { url, keys, repo, registry, signedBy };
      } catch (error) {
        throw new Error(repositoryError(error, false));
      }
    },

    addRepository: ({ url, keys, signedBy, repo, registry }) => {
      const added: Repository = { url, keys, signedBy, repo, registry, updatedAt: new Date().toISOString() };
      const { repositories } = get();
      // Adding one again (after its key changed) keeps its place, so the ids it holds stay its own
      saveRepositories(
        repositories.some((repository) => repository.url === url)
          ? repositories.map((repository) => (repository.url === url ? added : repository))
          : [...repositories, added],
      );
    },

    removeRepository: (url) => {
      const { repositories, installedFrom, uninstallExtension } = get();
      for (const [id, from] of Object.entries(installedFrom)) if (from === url) uninstallExtension(id);
      uninstallExtractors(extractorScope(url));
      saveRepositories(repositories.filter((repository) => repository.url !== url));
    },

    installExtension: async (extensionId, force = false) => {
      const repository = repositoryOf(extensionId, get());
      const extension = repository?.registry.extensions.find((e) => e.id === extensionId);
      if (!repository || !extension || !isCompatibleEntry(extension)) return false;

      for (const extractor of extension.extractors ?? []) await installExtractor(repository, extractor);
      const code = { type: 'extension', id: extensionId, repository: repository.url } as const;
      if (!(await installCode(code, extension, force))) return false;
      const { installed, installedFrom } = get();
      if (installed[extensionId] !== extension.version || installedFrom[extensionId] !== repository.url) {
        setOwnership({
          installed: { ...installed, [extensionId]: extension.version },
          installedFrom: { ...installedFrom, [extensionId]: repository.url },
        });
      }
      return true;
    },

    uninstallExtension: (id) => {
      uninstallCode({ type: 'extension', id });
      const { [id]: _version, ...installed } = get().installed;
      const { [id]: _from, ...installedFrom } = get().installedFrom;
      setOwnership({ installed, installedFrom });
    },

    getExtensionInfo: (id) => get().registry.extensions.find((e) => e.id === id) || null,
  };
});

/** The listed extensions that are installed */
export const installedExtensions = ({ registry, installed }: Pick<ExtensionStoreState, 'registry' | 'installed'>) =>
  registry.extensions.filter((extension) => !!installed[extension.id]);

// Versions are major.minor.patch (the registry schema checks)
const isNewer = (version: string, than: string) => {
  const [a, b] = [version, than].map((text) => text.split('.').map(Number));
  const index = a!.findIndex((part, i) => part !== b![i]);
  return index >= 0 && a![index]! > b![index]!;
};

/**
 * Whether an installed extension's repository has a newer version of it that this app can run. Only newer: an old
 * index served again, signed as it was then, can't roll an extension back.
 */
export const updateAvailable = (extension: ExtensionManifest, installed: ExtensionStoreState['installed']) => {
  const version = installed[extension.id];
  return !!version && isNewer(extension.version, version) && isCompatibleEntry(extension);
};

/** Installed sources and how many have an update, for the Settings row and More's badge */
export const useExtensionCounts = () =>
  useExtensionStore(
    useShallow(({ registry, installed }) => {
      const sources = installedExtensions({ registry, installed });
      return {
        installed: sources.length,
        updates: sources.filter((source) => updateAvailable(source, installed)).length,
      };
    }),
  );

/** How many of a repository's extensions the merged list shows (another repository can hold an id) */
export const listedExtensionCount = (repository: Repository, registry: ExtensionRegistryData) =>
  repository.registry.extensions.filter((extension) => registry.extensions.includes(extension)).length;

/** A repository as it travels to another device (a backup file, a phone sending to a TV): its link and pinned keys */
export interface SavedRepository {
  url: string;
  name?: string;
  keys: string[];
}

/** The repositories added here, as they travel */
export const savedRepositories = (): SavedRepository[] =>
  useExtensionStore.getState().repositories.map(({ url, keys, repo }) => ({ url, name: repo.name, keys }));

/** Whether a value read from elsewhere is a SavedRepository */
export const isSavedRepository = (value: unknown): value is SavedRepository => {
  if (typeof value !== 'object' || value === null) return false;
  const { url, name, keys } = value as Record<string, unknown>;
  return (
    typeof url === 'string' &&
    (name === undefined || typeof name === 'string') &&
    Array.isArray(keys) &&
    keys.length > 0 &&
    keys.every((key) => typeof key === 'string')
  );
};

/**
 * The ones not added here. Adding them trusts the keys they bring, so a screen names them first: a backup file or a
 * phone could carry someone else's repository.
 */
export const missingRepositories = (repositories: SavedRepository[] = []) => {
  const added = useExtensionStore.getState().repositories;
  return repositories.filter(({ url }) => !added.some((repository) => repository.url === url));
};

const installExtractor = async (repository: Repository, name: string, force = false) => {
  const extractor = repository.registry.extractors.find((e) => e.name.toLowerCase() === name.toLowerCase());
  if (!extractor || !isCompatibleEntry(extractor)) return false;
  return installCode({ type: 'extractor', id: name, scope: extractorScope(repository.url) }, extractor, force);
};

// The managers cache compiled code per id and sha256, so keep one pair per repository's registry
const managers = new Map<
  string,
  { registry: ExtensionRegistryData; providerManager: ProviderManager; extractorManager: ExtractorManager }
>();

const managersOf = (repository: Repository) => {
  let entry = managers.get(repository.url);
  if (entry?.registry !== repository.registry) {
    const extractorManager = new ExtractorManager(repository.registry);
    entry = {
      registry: repository.registry,
      extractorManager,
      providerManager: new ProviderManager(repository.registry, { extractorManager }),
    };
    managers.set(repository.url, entry);
  }
  return entry;
};

/** Dev builds: a bundle at UWUMI_DIR/dev-extensions/<id>.js runs instead of the installed one, to try a fix unpublished */
const readDevExtension = async (id: string): Promise<string | null> => {
  if (!__DEV__) return null;
  const file = fsFile(`${UWUMI_DIR}/dev-extensions/${id}.js`);
  return file.exists ? file.text() : null;
};

const repositoryFor = (id: string) => {
  const repository = repositoryOf(id);
  if (!repository) throw new Error(`No repository lists the ${id} extension`);
  return repository;
};

async function loadInstalledProvider(id: string, category: 'anime' | 'movies' | 'manga') {
  const { providerManager } = managersOf(repositoryFor(id));
  const metadata = providerManager.getExtensionMetadata(id);
  if (metadata.category !== category) throw new Error(`${metadata.name} isn't a ${category} provider`);
  const devCode = await readDevExtension(id);
  if (devCode) return providerManager.executeProviderCode(devCode, metadata, { skipIntegrity: true });
  return runCachedCode(
    { type: 'extension', id },
    (force) => useExtensionStore.getState().installExtension(id, force),
    false,
    (code) => providerManager.executeProviderCode(code, metadata),
  );
}

export const loadAnimeProvider = async (id: string) => (await loadInstalledProvider(id, 'anime')) as IAnimeProvider;

export const loadMovieProvider = async (id: string) => (await loadInstalledProvider(id, 'movies')) as IMovieProvider;

// One instance per installed version: some sources look things up once and reuse them (Flame Comics reads the
// site's build id)
const mangaInstances = new Map<string, Promise<MangaParser>>();

export const loadMangaProvider = (id: string): Promise<MangaParser> => {
  const key = `${id}@${useExtensionStore.getState().installed[id]}`;
  let instance = mangaInstances.get(key);
  if (!instance) {
    instance = loadInstalledProvider(id, 'manga').then((provider) => provider as unknown as MangaParser);
    instance.catch(() => mangaInstances.delete(key));
    mangaInstances.set(key, instance);
  }
  return instance;
};

/** The extractor for a server of an extension ('megacloud-hd-1' → MegaCloud), from its repository, installed on first use. */
export async function loadServerExtractor(serverName: string, extensionId: string): Promise<IVideoExtractor> {
  const repository = repositoryFor(extensionId);
  const { extractorManager } = managersOf(repository);
  const name = extractorManager.extractBaseExtractorName(serverName);
  const metadata = name ? extractorManager.getExtractorMetadata(name) : undefined;
  if (!name || !metadata) throw new Error(`No extractor found for server: "${serverName}"`);
  return runCachedCode(
    { type: 'extractor', id: name, scope: extractorScope(repository.url) },
    (force) => installExtractor(repository, name, force),
    true,
    (code) => extractorManager.executeExtractorCode(code, metadata),
  );
}
