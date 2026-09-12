import { BaseRepository } from './BaseRepository';
import type { Guardian } from '../types';
import { GuardianSchema } from '../schemas/entities';

class GuardianRepository extends BaseRepository<Guardian> {
  constructor() {
    super('guardians', GuardianSchema);
  }
}

export const guardianRepository = new GuardianRepository();
