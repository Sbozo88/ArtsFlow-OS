import Papa from 'papaparse';
import { ResultSet } from '../types/ResultSet';

export interface BulkExportOptions {
  filename?: string;
  fields?: string[];
}

export const bulkExportService = {
  /**
   * Exports an array or ResultSet to a CSV file and triggers a download in the browser.
   */
  exportToCsv<T extends Record<string, any>>(data: T[] | ResultSet<T>, options: BulkExportOptions = {}): void {
    if ('completeness' in data && data.completeness?.complete === false) {
      throw new Error('Cannot bulk export an incomplete dataset. Please ensure all records are fetched.');
    }
    const dataArray: T[] = ('items' in data && data.items) ? data.items : data;

    if (dataArray.length === 0) {
      console.warn('bulkExportService: No data to export.');
      return;
    }

    const csvConfig: Papa.UnparseConfig = {
      header: true,
      skipEmptyLines: true,
    };

    if (options.fields && options.fields.length > 0) {
      csvConfig.columns = options.fields;
    }

    const csvString = Papa.unparse(dataArray, csvConfig);

    // Trigger browser download
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', options.filename || 'export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
