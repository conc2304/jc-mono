export type FileSystemSearchKind =
  | 'project'
  | 'file'
  | 'folder'
  | 'app'
  | 'link'
  | string;

export type SearchMatchKind =
  | 'exact_filename'
  | 'exact_title'
  | 'exact_extension'
  | 'phrase'
  | 'exact_token'
  | 'prefix'
  | 'substring'
  | 'fuzzy';

export interface FileSystemSearchDocument<TItem = unknown> {
  targetKey: string;
  runtimeId: string;
  kind: FileSystemSearchKind;
  title: string;
  filename: string;
  extension: string | null;
  path: string;
  parentPath: string;
  subtitle?: string;
  editorialRank?: number;
  /** Allowlisted public values only. The engine never inspects `sourceItem`. */
  fields: Readonly<Record<string, readonly string[]>>;
  sourceItem: TItem;
}

export interface FileSystemSearchMatchEvidence {
  field: string;
  fieldLabel: string;
  value: string;
  queryTerm: string;
  matchKind: SearchMatchKind;
  reason: string;
}

export interface FileSystemSearchHit<TItem = unknown> {
  targetKey: string;
  runtimeId: string;
  kind: FileSystemSearchKind;
  title: string;
  filename: string;
  extension: string | null;
  path: string;
  parentPath: string;
  subtitle?: string;
  score: number;
  matchTier: SearchMatchKind;
  match: FileSystemSearchMatchEvidence;
  sourceItem: TItem;
}

export interface SearchIndex<TItem = unknown> {
  readonly size: number;
  readonly documents: readonly FileSystemSearchDocument<TItem>[];
}

export interface QuerySearchIndexOptions {
  /**
   * Defaults to every indexed document. Folder scope is recursive by path
   * segment and never inferred from an active folder.
   */
  scope?: 'all' | { folderPath: string };
  limit?: number;
}

export interface SearchQueryToken {
  raw: string;
  forms: readonly string[];
}
