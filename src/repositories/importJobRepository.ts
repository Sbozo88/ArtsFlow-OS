import { BaseRepository } from './BaseRepository';
import type { ImportJob } from '../types';
import { ImportJobSchema } from '../schemas/entities';

export class ImportJobRepository extends BaseRepository<ImportJob> {
  constructor() {
    super('importJobs', ImportJobSchema);
  }

  protected prepareCreate(data: any, actorId: string, organisationId: string) {
    const now = new Date();
    return {
      organisationId,
      createdBy: actorId,
      updatedBy: actorId,
      createdAt: now,
      updatedAt: now,
      status: 'active', // BaseRecord status
      jobStatus: data.jobStatus, // ImportJob specific status
      ...data
    } as Omit<ImportJob, 'id'>;
  }
}

export const importJobRepository = new ImportJobRepository();
