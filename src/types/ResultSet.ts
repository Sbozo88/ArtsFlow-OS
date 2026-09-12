export interface PaginationMetadata {
  hasMore?: boolean;
  nextCursor?: string | null;
  queryLimit?: number;
  fetchedAt?: number;
}

export interface CompletenessMetadata {
  recordsRequested?: number;
  recordsReturned?: number;
  invalidRecords?: number;
  validationFailuresPresent?: boolean;
  complete?: boolean;
}

export type ResultSet<T> = T[] & {
  items?: T[];
  completeness?: CompletenessMetadata;
  pagination?: PaginationMetadata;
};

export function filterResultSet<T>(source: ResultSet<T>, predicate: (item: T) => boolean): ResultSet<T> {
  const filteredItems = source.filter(predicate);
  const result = Object.assign(filteredItems, {
    items: filteredItems,
    completeness: {
      recordsRequested: source.completeness?.recordsRequested ?? source.length,
      recordsReturned: filteredItems.length,
      invalidRecords: source.completeness?.invalidRecords ?? 0,
      validationFailuresPresent: source.completeness?.validationFailuresPresent ?? false,
      complete: source.completeness?.complete ?? true,
    },
    pagination: source.pagination ?? {
      hasMore: false,
      nextCursor: null,
      queryLimit: source.length,
      fetchedAt: Date.now(),
    },
  }) as ResultSet<T>;
  return result;
}

export function emptyResultSet<T>(): ResultSet<T> {
  const items: T[] = [];
  return Object.assign(items, {
    items,
    completeness: {
      recordsRequested: 0,
      recordsReturned: 0,
      invalidRecords: 0,
      validationFailuresPresent: false,
      complete: true,
    },
    pagination: {
      hasMore: false,
      nextCursor: null,
      queryLimit: 0,
      fetchedAt: Date.now(),
    },
  });
}
