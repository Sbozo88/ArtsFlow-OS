export interface ValidationFailureDetails {
  collection: string;
  recordId: string;
  organisationId?: string;
  schemaVersion?: number;
  validationErrors: any;
  timestamp: string;
  schemaUsed: string;
  legacyNormalizationAttempted: boolean;
}

class ValidationQuarantine {
  public logFailure(details: ValidationFailureDetails) {
    // In a real application, this might ship to Datadog, Sentry, or a specific Firestore collection
    console.error(
      `[ValidationQuarantine] Data contract violation in '${details.collection}' ` +
      `(Record: ${details.recordId}, Org: ${details.organisationId || 'unknown'})`,
      JSON.stringify(details, null, 2)
    );
  }
}

export const validationQuarantine = new ValidationQuarantine();
