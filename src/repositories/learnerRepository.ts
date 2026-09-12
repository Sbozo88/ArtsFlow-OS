import { BaseRepository } from './BaseRepository';
import type { Learner } from '../types';
import { LearnerSchema } from '../schemas/entities';

class LearnerRepository extends BaseRepository<Learner> {
  constructor() {
    super('learners', LearnerSchema);
  }
}

export const learnerRepository = new LearnerRepository();
