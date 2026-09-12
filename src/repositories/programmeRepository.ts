import { BaseRepository } from './BaseRepository';
import type { Programme } from '../types';
import { ProgrammeSchema } from '../schemas/entities';

class ProgrammeRepository extends BaseRepository<Programme> {
  constructor() {
    super('programmes', ProgrammeSchema);
  }
}

export const programmeRepository = new ProgrammeRepository();
