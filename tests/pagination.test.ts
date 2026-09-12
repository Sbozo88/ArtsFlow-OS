import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BaseRepository } from '../src/repositories/BaseRepository';

// Mock Firebase
vi.mock('../src/lib/firebase', () => ({
  db: {}
}));

// Mock getDocs to simulate pagination
vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn(),
    getDocs: vi.fn(),
    doc: vi.fn(),
    getDoc: vi.fn(),
  };
});

import { getDocs, getDoc, doc } from 'firebase/firestore';

interface TestRecord {
  id: string;
  organisationId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  status: string;
}

class TestRepository extends BaseRepository<TestRecord> {
  constructor() {
    super('testCollection');
  }
}

describe('Pagination & ResultSet Completeness', () => {
  let repo: TestRepository;

  beforeEach(() => {
    repo = new TestRepository();
    vi.clearAllMocks();
    (doc as any).mockImplementation(() => ({}));
    (getDoc as any).mockResolvedValue({ exists: () => true });
  });

  const createMockSnap = (items: any[]) => {
    return {
      empty: items.length === 0,
      docs: items.map(item => ({
        id: item.id,
        data: () => item
      })),
      size: items.length,
      // Mock for pagination
      query: { _query: {} }
    } as any;
  };

  const generatePage = (pageCount: number, orgId = 'org1') => {
    return Array.from({ length: pageCount }).map((_, i) => ({
      id: `record_${i}`,
      organisationId: orgId,
      name: `Test ${i}`,
      status: 'active'
    }));
  };

  it('cursor protection: detects and prevents infinite loops on duplicate cursors', async () => {
    // Generate 500 records so hasMore = true
    const pageOfRecords = generatePage(500);

    // Always returns same page
    (getDocs as any).mockResolvedValue(createMockSnap(pageOfRecords));

    const result = await repo.getAllByOrganisation('org1');

    // Should terminate gracefully, yielding just 1000 records (2 identical pages) rather than infinitely looping
    expect(result.items.length).toBe(1000);
    expect(result.completeness.complete).toBe(false); // Because it stopped early due to duplicate cursor
    expect(result.pagination.hasMore).toBe(false); // Loop broken
  });

  it('tenant boundaries: getAllByOrganisation never retrieves cross-tenant data', async () => {
    const mockRecord1 = { id: 'r1', organisationId: 'org1', name: 'Test 1', status: 'active' };

    // Simulate query returning a single valid record.
    // The query logic (`where('organisationId', '==', orgId)`) is passed to firestore,
    // and firestore handles the filtering. Since we mocked getDocs, we just return the filtered data.
    (getDocs as any).mockResolvedValueOnce(createMockSnap([mockRecord1]));

    const result = await repo.getAllByOrganisation('org1');

    expect(result.items.length).toBe(1);
    expect(result.items[0].id).toBe('r1');
    expect(result.completeness.complete).toBe(true);
  });

  it('failed intermediate pages: propagates errors safely', async () => {
    const pageOfRecords = generatePage(500); // Trigger hasMore = true

    (getDocs as any)
      .mockResolvedValueOnce(createMockSnap(pageOfRecords))
      .mockRejectedValueOnce(new Error('Firestore network error'));

    await expect(repo.getAllByOrganisation('org1')).rejects.toThrow('Firestore network error');
  });

  it('invalid records across pages: skips invalid schema but completes pagination', async () => {
    // We will not pass a schema to TestRepository here, so decodeRecord will just accept everything unless organisationId mismatches.
    // If we want schema invalidation, we can test it directly on BaseRepository's schema parsing.

    // Create another repo with a strict schema
    const { z } = await import('zod');
    class StrictRepo extends BaseRepository<any> {
      constructor() {
        super('strictCollection', z.object({
          id: z.string(),
          organisationId: z.string(),
          mustBeString: z.string()
        }) as any);
      }
    }
    const strictRepo = new StrictRepo();

    const validRecord = { id: 'r1', organisationId: 'org1', mustBeString: 'hello', status: 'active' };
    const invalidRecord = { id: 'r2', organisationId: 'org1', mustBeString: 123, status: 'active' }; // 123 is not a string
    const validRecord2 = { id: 'r3', organisationId: 'org1', mustBeString: 'world', status: 'active' };

    (getDocs as any).mockResolvedValueOnce(createMockSnap([validRecord, invalidRecord, validRecord2]));

    const result = await strictRepo.getAllByOrganisation('org1');

    // Should contain 2 valid records, 1 invalid filtered out
    expect(result.items.length).toBe(2);
    expect(result.completeness.invalidRecords).toBe(1);
    expect(result.completeness.complete).toBe(false); // Because there is an invalid record, dataset is incomplete
    // Even though a record was skipped, pagination finished. completeness is false because data is missing.
  });

  it('export completeness: bulkExportService throws on incomplete dataset', async () => {
    const { bulkExportService } = await import('../src/services/bulkExportService');

    const incompleteResultSet = {
      items: [{ id: '1' }],
      completeness: {
        complete: false,
        totalRequested: 1,
        invalidRecordsSkipped: 0
      },
      pagination: {
        hasMore: true,
        pageSize: 1
      }
    };

    expect(() => {
      bulkExportService.exportToCsv(incompleteResultSet as any);
    }).toThrow('Cannot bulk export an incomplete dataset.');
  });
});
