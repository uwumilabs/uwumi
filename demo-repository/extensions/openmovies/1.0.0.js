'use strict';

// Open Movies: films their makers released for anyone to watch and share, served by the makers themselves. uwumi's
// demo repository (demo-repository/README.md). Extension code: uwumi runs `createOpenMovies(ctx)` and calls the four
// methods every movie provider has.

const FILMS = [
  {
    id: 'tears-of-steel',
    title: 'Tears of Steel',
    year: 2012,
    duration: 12,
    url: 'https://download.blender.org/demo/movies/ToS/tears_of_steel_720p.mov',
    license: 'CC BY 3.0, Blender Foundation (mango.blender.org)',
  },
  {
    id: 'elephants-dream',
    title: 'Elephants Dream',
    year: 2006,
    duration: 11,
    url: 'https://download.blender.org/ED/elephantsdream-720-h264-st-aac.mov',
    license: 'CC BY 2.5, Blender Foundation and Netherlands Media Art Institute (orange.blender.org)',
  },
];

const MOVIE = 'Movie';

const filmOf = (id) => {
  const film = FILMS.find((candidate) => candidate.id === id);
  if (!film) throw new Error(`Open Movies has no film '${id}'`);
  return film;
};

// eslint-disable-next-line unused-imports/no-unused-vars -- uwumi finds the factory by its name when it loads this code
function createOpenMovies() {
  return {
    name: 'Open Movies',
    baseUrl: 'https://studio.blender.org/films/',
    logo: 'https://download.blender.org/branding/blender_logo_socket.png',
    classPath: 'MOVIES.OpenMovies',
    supportedTypes: new Set([MOVIE]),
    isWorking: true,

    // Every film: the app picks the one whose title matches
    search: async () => ({
      currentPage: 1,
      hasNextPage: false,
      results: FILMS.map((film) => ({
        id: film.id,
        title: film.title,
        url: film.url,
        releaseDate: String(film.year),
        type: MOVIE,
      })),
    }),

    fetchMediaInfo: async (id) => {
      const film = filmOf(id);
      return {
        id: film.id,
        title: film.title,
        url: film.url,
        type: MOVIE,
        releaseDate: String(film.year),
        description: `Released under ${film.license}.`,
        duration: film.duration,
        episodes: [{ id: film.id, title: film.title, url: film.url }],
      };
    },

    fetchEpisodeServers: async (episodeId) => [{ name: 'Blender', url: filmOf(episodeId).url }],

    fetchEpisodeSources: async (episodeId) => ({
      sources: [{ url: filmOf(episodeId).url, quality: '720p', isM3U8: false }],
      subtitles: [],
    }),
  };
}
