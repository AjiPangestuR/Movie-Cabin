import type { Movie } from './index';

export type ExportTemplateId =
  | 'youtube'
  | 'reels'
  | 'twitter'
  | 'letterboxd'
  | 'generic';

export interface ExportTemplateOption {
  id: ExportTemplateId;
  label: string;
  shortLabel: string;
  description: string;
  targetPlatform: string;
  icon: string;
}

export interface ContentExportParams {
  movie: Movie;
  templateId: ExportTemplateId;
}

export interface BatchDossierParams {
  movies: Movie[];
  topic?: string;
  includeCrossFilmNotes?: boolean;
}

export interface ExportDocumentData {
  title: string;
  subtitle?: string;
  templateId?: ExportTemplateId;
  totalMovies: number;
  markdownContent: string;
  htmlContent: string;
  filenameBase: string;
}
