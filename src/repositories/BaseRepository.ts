import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  limit,
  DocumentData,
  QueryConstraint,
  QueryCompositeFilterConstraint,
  startAfter
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { BaseRecord, ResultSet, CompletenessMetadata, PaginationMetadata } from '../types';
import { validationQuarantine } from '../services/telemetry/validationQuarantine';

import { z } from 'zod';

export class BaseRepository<T extends BaseRecord> {
  private static readonly MAX_ORGANISATION_QUERY_RESULTS = 250;
  protected collectionName: string;
  protected schema?: z.ZodType<T>;

  constructor(collectionName: string, schema?: z.ZodType<T>) {
    this.collectionName = collectionName;
    this.schema = schema;
  }

  public getCollection() {
    return collection(db, this.collectionName);
  }

  /**
   * Override this method in subclasses to perform specific
   * normalizations (e.g., mapping legacy fields) before Zod validation.
   */
  protected normalizeLegacyRecord(data: DocumentData): DocumentData {
    // Basic migration: inject default schemaVersion if missing
    if (!('schemaVersion' in data)) {
      return { ...data, schemaVersion: 1 };
    }
    return data;
  }

  protected decodeRecord(data: DocumentData, docId?: string): T | null {
    const normalizedData = this.normalizeLegacyRecord(data);

    if (this.schema) {
      const result = this.schema.safeParse(normalizedData);
      if (!result.success) {
        validationQuarantine.logFailure({
          collection: this.collectionName,
          recordId: docId || data.id || 'unknown',
          organisationId: data.organisationId,
          schemaVersion: data.schemaVersion,
          validationErrors: result.error.format(),
          timestamp: new Date().toISOString(),
          schemaUsed: this.schema.constructor.name || 'ZodSchema',
          legacyNormalizationAttempted: true, // Assuming true as it passes through normalizeLegacyRecord
        });
        return null; // Return null so we can filter it out cleanly
      }
      return result.data;
    }

    return normalizedData as T;
  }

  protected decodeResultSet(
    docs: import('firebase/firestore').QueryDocumentSnapshot<DocumentData, DocumentData>[],
    queryLimit: number = BaseRepository.MAX_ORGANISATION_QUERY_RESULTS,
    fetchedAt: number = Date.now()
  ): ResultSet<T> {
    const validRecords: T[] = [];
    const metadata: CompletenessMetadata = {
      recordsRequested: docs.length,
      recordsReturned: 0,
      invalidRecords: 0,
      validationFailuresPresent: false,
      complete: docs.length < queryLimit // If we got fewer than the limit, it's complete
    };

    for (const doc of docs) {
      const data = this.decodeRecord(doc.data() as DocumentData, doc.id);
      if (data) {
        if (data.status !== 'deleted') {
          validRecords.push(data);
        }
      } else {
        metadata.invalidRecords = (metadata.invalidRecords ?? 0) + 1;
        metadata.validationFailuresPresent = true;
      }
    }

    metadata.recordsReturned = validRecords.length;

    const hasMore = docs.length === queryLimit;
    const nextCursor = hasMore ? docs[docs.length - 1].id : null;

    const pagination: PaginationMetadata = {
      hasMore,
      nextCursor,
      queryLimit,
      fetchedAt
    };

    return Object.assign([...validRecords], {
      items: validRecords,
      completeness: metadata,
      pagination: pagination
    }) as ResultSet<T>;
  }



  async create(orgId: string, actorId: string, data: Omit<T, keyof BaseRecord>): Promise<T> {
    const docRef = doc(this.getCollection());
    const now = new Date().toISOString();

    const record = {
      ...data,
      id: docRef.id,
      organisationId: orgId,
      createdAt: now,
      updatedAt: now,
      createdBy: actorId,
      updatedBy: actorId,
      status: 'active'
    } as unknown as T;

    await setDoc(docRef, record);
    return record;
  }

  async update(orgId: string, actorId: string, id: string, updates: Partial<Omit<T, keyof BaseRecord>>): Promise<void> {
    // Prevent cross-organisation updates by verifying first or relying on security rules.
    // We will rely on security rules but also defensively query.
    const docRef = doc(db, this.collectionName, id);
    const snap = await getDoc(docRef);

    if (!snap.exists()) throw new Error('Record not found');
    const existing = snap.data() as T;

    if (existing.organisationId !== orgId) {
      throw new Error('Cross-organisation update prevented');
    }

    const payload = {
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: actorId
    };

    await updateDoc(docRef, payload);
  }

  async getById(orgId: string, id: string): Promise<T | null> {
    const docRef = doc(db, this.collectionName, id);
    const snap = await getDoc(docRef);

    if (!snap.exists()) return null;

    const data = this.decodeRecord(snap.data());
    if (!data) return null; // Failed schema validation
    if (data.organisationId !== orgId) return null; // Enforce org scope

    return data;
  }

  async getByOrganisation(
    orgId: string,
    additionalConstraints: Array<QueryConstraint | QueryCompositeFilterConstraint> = [],
    cursorId?: string | null,
    limitCount: number = BaseRepository.MAX_ORGANISATION_QUERY_RESULTS
  ): Promise<ResultSet<T>> {
    try {
      const constraints: Array<QueryConstraint | QueryCompositeFilterConstraint> = [
        where('organisationId', '==', orgId),
        ...additionalConstraints
      ];

      if (cursorId) {
        const cursorDocRef = doc(db, this.collectionName, cursorId);
        const cursorDocSnap = await getDoc(cursorDocRef);
        if (cursorDocSnap.exists()) {
          constraints.push(startAfter(cursorDocSnap));
        }
      }

      const q = query(this.getCollection(), ...(constraints as QueryConstraint[]), limit(limitCount));
      const snapshot = await getDocs(q);

      return this.decodeResultSet(snapshot.docs, limitCount, Date.now());
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (additionalConstraints.length === 0 && firebaseErr?.code === 'failed-precondition' && firebaseErr?.message?.includes('index')) {
        console.warn(`[BaseRepository] Index required or building for ${this.collectionName}, using resilient fallback.`);
        const constraints: Array<QueryConstraint | QueryCompositeFilterConstraint> = [
          where('organisationId', '==', orgId)
        ];

        if (cursorId) {
          const cursorDocRef = doc(db, this.collectionName, cursorId);
          const cursorDocSnap = await getDoc(cursorDocRef);
          if (cursorDocSnap.exists()) {
            constraints.push(startAfter(cursorDocSnap));
          }
        }

        const fallbackQ = query(this.getCollection(), ...(constraints as QueryConstraint[]), limit(limitCount));
        const snapshot = await getDocs(fallbackQ);
        return this.decodeResultSet(snapshot.docs, limitCount, Date.now());
      }
      throw err;
    }
  }

  async getAllByOrganisation(
    orgId: string,
    additionalConstraints: Array<QueryConstraint | QueryCompositeFilterConstraint> = []
  ): Promise<ResultSet<T>> {
    const allItems: T[] = [];
    let currentCursor: string | null = null;
    let hasMore = true;
    let totalRequested = 0;
    let totalInvalid = 0;
    let failuresPresent = false;
    let earlyTermination = false;
    const fetchTime = Date.now();

    const MAX_RECORDS = 10000;
    const seenCursors = new Set<string>();

    while (hasMore) {
      if (currentCursor) {
        if (seenCursors.has(currentCursor)) {
          console.warn(`[BaseRepository] Duplicate cursor detected: ${currentCursor}. Terminating pagination to prevent infinite loop.`);
          earlyTermination = true;
          break;
        }
        seenCursors.add(currentCursor);
      }

      if (totalRequested >= MAX_RECORDS) {
        console.warn(`[BaseRepository] Maximum record limit of ${MAX_RECORDS} reached. Terminating early.`);
        earlyTermination = true;
        break;
      }

      const page = await this.getByOrganisation(orgId, additionalConstraints, currentCursor, 500);

      allItems.push(...page);
      totalRequested += page.completeness?.recordsRequested ?? page.length;
      totalInvalid += page.completeness?.invalidRecords ?? 0;
      failuresPresent = failuresPresent || (page.completeness?.validationFailuresPresent ?? false);

      hasMore = page.pagination?.hasMore ?? false;
      currentCursor = page.pagination?.nextCursor ?? null;

      if (!currentCursor) hasMore = false;
    }

    const result = allItems as ResultSet<T>;
    result.items = result;
    result.completeness = {
        recordsRequested: totalRequested,
        recordsReturned: allItems.length,
        invalidRecords: totalInvalid,
        validationFailuresPresent: failuresPresent,
        complete: !earlyTermination && !failuresPresent
      };
    result.pagination = {
        hasMore: false,
        nextCursor: null,
        queryLimit: totalRequested,
        fetchedAt: fetchTime
      };
    return result;
  }


  async archive(orgId: string, actorId: string, id: string): Promise<void> {
    await this.update(orgId, actorId, id, { status: 'archived' } as unknown as Partial<Omit<T, keyof BaseRecord>>);
  }

  async softDelete(orgId: string, actorId: string, id: string): Promise<void> {
    await this.update(orgId, actorId, id, { status: 'deleted' } as unknown as Partial<Omit<T, keyof BaseRecord>>);
  }
}
