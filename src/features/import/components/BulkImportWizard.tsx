import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { generateAutoMapping, mapCsvRowToSystemObject } from '../../../lib/import/mappingEngine';
import { validateSystemObject, detectDuplicates } from '../../../lib/import/validationEngine';
import { trustedBackendService } from '../../../services/trustedBackendService';

export interface BulkImportWizardProps {
  orgId: string;
  actorId: string;
  entityType: 'learner' | 'staff' | 'guardian' | 'programme' | 'group' | 'enrolment';
  availableFields: Array<{ key: string; label: string; aliases: string[] }>;
  existingRecords: any[];
  onComplete: () => void;
  onCancel: () => void;
}

type WizardStep = 'upload' | 'map' | 'validate' | 'importing' | 'completed';

export const BulkImportWizard: React.FC<BulkImportWizardProps> = ({
  orgId,
  entityType,
  availableFields,
  existingRecords,
  onComplete,
  onCancel
}) => {
  const [step, setStep] = useState<WizardStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Validation stats
  const [validatedData, setValidatedData] = useState<any[]>([]);
  const [validCount, setValidCount] = useState(0);
  const [invalidCount, setInvalidCount] = useState(0);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [validationErrors, setValidationErrors] = useState<Array<{ row: number; errors: string[] }>>([]);
  const [progress, setProgress] = useState({ imported: 0, failed: 0 });
  const idempotencyKey = useRef(crypto.randomUUID());

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      idempotencyKey.current = crypto.randomUUID();
      setFile(selectedFile);

      Papa.parse(selectedFile, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setRawHeaders(results.meta.fields || []);
          setRawRows(results.data);
          setMapping(generateAutoMapping(results.meta.fields || [], availableFields));
          setStep('map');
        }
      });
    }
  };

  const handleValidate = async () => {
    const dataToImport: any[] = [];
    let valid = 0;
    let invalid = 0;

    const errors: Array<{ row: number; errors: string[] }> = [];

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const mapped = mapCsvRowToSystemObject(row, mapping);
      const validation = validateSystemObject(entityType, mapped);
      if (validation.isValid) {
        dataToImport.push(validation.data);
        valid++;
      } else {
        invalid++;
        errors.push({ row: i + 2, errors: validation.errors || [] }); // +2 for 1-based indexing + header row
      }
    }

    const duplicateIndices = await detectDuplicates(entityType, dataToImport, existingRecords);

    // Filter out duplicates from valid data
    const finalData = dataToImport.filter((_, index) => !duplicateIndices.includes(index));

    setValidatedData(finalData);
    setValidCount(valid - duplicateIndices.length);
    setInvalidCount(invalid);
    setDuplicateCount(duplicateIndices.length);
    setValidationErrors(errors);

    setStep('validate');
  };

  const handleImport = async () => {
    setStep('importing');

    try {
      const result = await trustedBackendService.executeBulkImport({
        organisationId: orgId,
        idempotencyKey: idempotencyKey.current,
        entityType,
        fileName: file?.name || 'unknown.csv',
        rows: validatedData,
      });
      setProgress({ imported: result.importedRows, failed: result.failedRows });
      setStep('completed');
    } catch (err) {
      console.error('Trusted import request failed', err);
      alert('Import could not be completed. No retry was submitted automatically.');
      setStep('completed');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-xl font-semibold mb-4">Bulk Import: {entityType}</h2>

      {step === 'upload' && (
        <div>
          <p className="mb-4 text-gray-600">Select a CSV file to import {entityType}s.</p>
          <input type="file" accept=".csv" onChange={handleFileUpload} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
          <div className="mt-4 flex gap-2">
            <button onClick={onCancel} className="px-4 py-2 border rounded-md">Cancel</button>
          </div>
        </div>
      )}

      {step === 'map' && (
        <div>
          <p className="mb-4 text-gray-600">Map your CSV columns to system fields.</p>
          <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
            {rawHeaders.map(header => (
              <div key={header} className="flex items-center gap-4">
                <span className="w-1/3 font-medium text-sm">{header}</span>
                <span className="text-gray-400">→</span>
                <select
                  value={mapping[header] || ''}
                  onChange={e => setMapping({...mapping, [header]: e.target.value})}
                  className="flex-1 rounded-md border-gray-300 shadow-sm"
                >
                  <option value="">-- Ignore Column --</option>
                  {availableFields.map(f => (
                    <option key={f.key} value={f.key}>{f.label}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep('upload')} className="px-4 py-2 border rounded-md">Back</button>
            <button onClick={handleValidate} className="px-4 py-2 bg-blue-600 text-white rounded-md">Validate (Dry Run)</button>
          </div>
        </div>
      )}

      {step === 'validate' && (
        <div>
          <h3 className="font-semibold mb-2">Data Quality Dashboard</h3>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-green-50 p-4 rounded-md">
              <span className="text-sm text-green-700 font-medium">Valid Records</span>
              <p className="text-2xl font-bold text-green-800">{validCount}</p>
            </div>
            <div className="bg-red-50 p-4 rounded-md">
              <span className="text-sm text-red-700 font-medium">Validation Errors</span>
              <p className="text-2xl font-bold text-red-800">{invalidCount}</p>
            </div>
            <div className="bg-yellow-50 p-4 rounded-md">
              <span className="text-sm text-yellow-700 font-medium">Duplicates Detected</span>
              <p className="text-2xl font-bold text-yellow-800">{duplicateCount}</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-6">
            Only valid, non-duplicate records will be imported. Ensure you resolve errors in your CSV and re-upload if you need all rows imported.
          </p>
          {validationErrors.length > 0 && (
            <div className="mb-6">
              <h4 className="font-semibold text-red-700 mb-2">Validation Errors</h4>
              <div className="max-h-64 overflow-y-auto border rounded-md">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Row</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Errors</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {validationErrors.map((err, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{err.row}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          <ul className="list-disc list-inside">
                            {err.errors.map((msg, j) => <li key={j}>{msg}</li>)}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => setStep('map')} className="px-4 py-2 border rounded-md">Back</button>
            <button onClick={handleImport} disabled={validCount === 0} className="px-4 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50">
              Start Import
            </button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div>
          <p className="mb-2 font-medium">Importing records in batches...</p>
          <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4">
            <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${(progress.imported / validCount) * 100}%` }}></div>
          </div>
          <p className="text-sm text-gray-600">Imported: {progress.imported} / {validCount}</p>
          {progress.failed > 0 && <p className="text-sm text-red-600">Failed: {progress.failed}</p>}
        </div>
      )}

      {step === 'completed' && (
        <div>
          <h3 className="font-semibold text-green-700 mb-2">Import Completed!</h3>
          <p className="mb-4">Successfully imported {progress.imported} records.</p>
          <button onClick={onComplete} className="px-4 py-2 bg-blue-600 text-white rounded-md">Done</button>
        </div>
      )}
    </div>
  );
};
