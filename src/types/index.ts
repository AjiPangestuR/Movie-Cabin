export interface WatchLog {
  rating: number; // 1-10
  contentPotential: number; // 1-10
  theme: string;
  scene: string;
  angle: string;
  notes: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  watchedAt?: string | null;
}

export interface Movie {
  id: string; // UUID from PostgreSQL
  tmdbId: number | null;
  title: string;
  originalTitle?: string | null;
  originalLanguage?: string | null;
  year: number | string;
  runtime: number | string;
  moods: string[];
  synopsis: string;
  watchUrl: string;
  done: boolean;
  log?: WatchLog;
  posterUrl?: string | null;
  posterPath?: string | null;
  watchSources?: import('./watchSource').WatchSource[];
  watchSourceSync?: import('./watchSource').WatchSourceSyncStatus;
  createdAt?: string | null;
}

export interface UpdateMovieMetadataInput {
  movieId: string;
  title: string;
  originalTitle?: string | null;
  originalLanguage?: string | null;
  year?: number | string | null;
  runtime?: number | string | null;
  synopsis?: string;
  posterPath?: string | null;
  moods?: string[];
  tmdbId?: number | null;
}

export interface Mood {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogMovie {
  tmdb: number;
  title: string;
  year: number;
  runtime: number;
  syn: string;
}

export type StatusFilter = 'all' | 'no' | 'yes';
export type SortOption = 'new' | 'title' | 'pot';

export * from './journal';
export * from './watchSource';
export * from './contentExport';
