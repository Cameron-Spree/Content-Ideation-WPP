import { ConnectorSyncResult } from './types';

/**
 * Google Search Console Search Analytics API adapter.
 * Pending service-account / OAuth confirmation from Section 3.4 Q15.
 * Use parseGscCsv() in csvParsers.ts as the zero-blocker v1 fallback.
 */
export async function syncGscApi(): Promise<ConnectorSyncResult> {
  const email = process.env.GSC_CLIENT_EMAIL;
  const key = process.env.GSC_PRIVATE_KEY;

  if (
    !email ||
    !key ||
    email.includes('your-service-account') ||
    key.includes('your_private_key')
  ) {
    return {
      source: 'gsc',
      status: 'skipped',
      recordsIngested: 0,
      signals: [],
      errorMessage:
        'GSC service account credentials not configured yet. Use GSC CSV upload in /pipeline.',
    };
  }

  return {
    source: 'gsc',
    status: 'skipped',
    recordsIngested: 0,
    signals: [],
    errorMessage:
      'GSC API credentials detected; live JWT token exchange will be enabled once GSC property URLs are confirmed in Section 3.4.',
  };
}
