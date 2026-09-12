export interface MappingConfig {
  [csvHeader: string]: string; // Maps to system field key
}

export function mapCsvRowToSystemObject<T = any>(
  row: Record<string, string>,
  mapping: MappingConfig
): Partial<T> {
  const result: any = {};

  for (const [csvHeader, value] of Object.entries(row)) {
    const systemField = mapping[csvHeader];
    if (systemField) {
      result[systemField] = value?.trim() || undefined;
    }
  }

  return result as Partial<T>;
}

export function generateAutoMapping(
  csvHeaders: string[],
  availableFields: Array<{ key: string; label: string; aliases: string[] }>
): MappingConfig {
  const mapping: MappingConfig = {};

  for (const header of csvHeaders) {
    const normalizedHeader = header.toLowerCase().trim().replace(/[^a-z0-9]/g, '');

    // Find matching field by exact key, label, or aliases
    const match = availableFields.find(field => {
      if (field.key.toLowerCase() === normalizedHeader) return true;
      if (field.label.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedHeader) return true;
      return field.aliases.some(alias => alias.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedHeader);
    });

    if (match) {
      mapping[header] = match.key;
    }
  }

  return mapping;
}
