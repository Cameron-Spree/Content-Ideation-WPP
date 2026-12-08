import { ConnectorSyncResult } from './types';

/**
 * Google Sheets Planned Content Roadmap ("Trix") adapter.
 * Pending exact Sheet ID, tab name, and column headers from Section 3.3 Q10.
 * Use parseRoadmapCsv() in csvParsers.ts as the zero-blocker v1 fallback.
 */
export async function syncSheetsTrix(): Promise<ConnectorSyncResult> {
  const sheetId = process.env.GOOGLE_SHEETS_ROADMAP_ID;

  if (!sheetId) {
    return {
      source: 'sheets_trix',
      status: 'skipped',
      recordsIngested: 0,
      roadmap: [],
      errorMessage:
        'GOOGLE_SHEETS_ROADMAP_ID not configured yet. Use Roadmap CSV upload in /pipeline.',
    };
  }

  return {
    source: 'sheets_trix',
    status: 'skipped',
    recordsIngested: 0,
    roadmap: [],
    errorMessage:
      'Sheet ID detected; column mapping will be finalized once Trix headers are confirmed in Section 3.3.',
  };
}
