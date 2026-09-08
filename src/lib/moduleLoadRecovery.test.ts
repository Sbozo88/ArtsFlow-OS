import { describe, expect, it } from 'vitest';
import { buildModuleRecoveryUrl, isStaleBundleError } from './moduleLoadRecovery';

describe('module load recovery', () => {
  it('detects stale lazy-loaded JavaScript and CSS failures', () => {
    expect(isStaleBundleError(new TypeError('Failed to fetch dynamically imported module: /assets/old.js'))).toBe(true);
    expect(isStaleBundleError(new Error('Unable to preload CSS for /assets/old.css'))).toBe(true);
  });

  it('does not classify ordinary render exceptions as stale bundles', () => {
    expect(isStaleBundleError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('builds a same-route cache-busting recovery URL', () => {
    expect(buildModuleRecoveryUrl('https://artflow-os.web.app/music?tab=practice', 1234))
      .toBe('https://artflow-os.web.app/music?tab=practice&_app_refresh=1234');
  });
});
