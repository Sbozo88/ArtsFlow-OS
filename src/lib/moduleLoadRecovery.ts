const STALE_BUNDLE_PATTERNS = [
  /ChunkLoadError/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Unable to preload CSS/i,
];

export function isStaleBundleError(error: unknown): boolean {
  const value = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
  return STALE_BUNDLE_PATTERNS.some((pattern) => pattern.test(value));
}

export function buildModuleRecoveryUrl(href: string, timestamp = Date.now()): string {
  const url = new URL(href);
  url.searchParams.set('_app_refresh', String(timestamp));
  return url.toString();
}
