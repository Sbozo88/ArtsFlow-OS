import { importJobRepository } from '../repositories/importJobRepository';
import { auditService } from './auditService';
import type { ImportJob, ImportJobStatus, ResultSet } from '../types';

export const importJobService = {
  async createJob(
    orgId: string,
    actorId: string,
    data: Omit<ImportJob, 'id' | 'organisationId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'jobStatus' | 'status'>
  ): Promise<ImportJob> {
    const job = await importJobRepository.create(orgId, actorId, {
      ...data,
      jobStatus: 'draft'
    } as any);

    await auditService.log(orgId, actorId, 'CREATE', 'importJob', job.id, undefined, job);
    return job;
  },

  async updateJobStatus(
    orgId: string,
    actorId: string,
    jobId: string,
    jobStatus: ImportJobStatus,
    stats?: Partial<Pick<ImportJob, 'validRows' | 'invalidRows' | 'importedRows' | 'updatedRows' | 'skippedRows' | 'failedRows' | 'validationSummary'>>
  ): Promise<void> {
    const updates: Partial<Omit<ImportJob, keyof import('../types').BaseRecord>> = { jobStatus };
    if (stats) {
      Object.assign(updates, stats);
    }

    if (jobStatus === 'processing') {
      updates.startedAt = new Date().toISOString();
    } else if (['completed', 'failed', 'cancelled'].includes(jobStatus)) {
      updates.completedAt = new Date().toISOString();
    }

    await importJobRepository.update(orgId, actorId, jobId, updates);
  },

  async getJobs(orgId: string): Promise<ResultSet<ImportJob>> {
    return importJobRepository.getByOrganisation(orgId);
  },

  async getJob(orgId: string, jobId: string): Promise<ImportJob | null> {
    return importJobRepository.getById(orgId, jobId);
  }
};
