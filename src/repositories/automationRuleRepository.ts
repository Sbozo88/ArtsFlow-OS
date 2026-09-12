import { BaseRepository } from './BaseRepository';
import { AutomationRule, RuleCategory, RuleStatus, ResultSet } from '../types';
import { where } from 'firebase/firestore';

class AutomationRuleRepository extends BaseRepository<AutomationRule> {
  constructor() {
    super('automationRules');
  }

  async getActiveRules(organisationId: string): Promise<ResultSet<AutomationRule>> {
    return this.getAllByOrganisation(organisationId, [where('ruleStatus', '==', 'active')]);
  }

  async getByCategory(organisationId: string, category: RuleCategory): Promise<ResultSet<AutomationRule>> {
    return this.getAllByOrganisation(organisationId, [where('ruleCategory', '==', category)]);
  }

  async getByStatus(organisationId: string, status: RuleStatus): Promise<ResultSet<AutomationRule>> {
    return this.getAllByOrganisation(organisationId, [where('ruleStatus', '==', status)]);
  }
}

export const automationRuleRepository = new AutomationRuleRepository();
