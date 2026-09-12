import { BaseRepository } from './BaseRepository';
import type { Staff } from '../types';
import { StaffSchema } from '../schemas/entities';

class StaffRepository extends BaseRepository<Staff> {
  constructor() {
    super('staff', StaffSchema);
  }
}

export const staffRepository = new StaffRepository();
