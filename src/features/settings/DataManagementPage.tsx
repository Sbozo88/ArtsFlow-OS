import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { SettingsNav } from './components/SettingsNav';
import { BulkImportWizard } from '../import/components/BulkImportWizard';
import { Upload, Download, Users, UserCog, HeartHandshake, BookOpen, Layers } from 'lucide-react';

type ImportEntity = 'learner' | 'staff' | 'guardian' | 'programme' | 'group' | 'enrolment';

interface EntityConfig {
  key: ImportEntity;
  label: string;
  icon: React.ElementType;
  fields: Array<{ key: string; label: string; aliases: string[] }>;
}

export const DataManagementPage: React.FC = () => {
  const { organisationId, authUser } = useAuth();
  const [selectedEntity, setSelectedEntity] = useState<ImportEntity | null>(null);

  const configs: EntityConfig[] = [
    {
      key: 'learner',
      label: 'Learners',
      icon: Users,
      fields: [
        { key: 'firstName', label: 'First Name', aliases: ['first name', 'given name', 'name'] },
        { key: 'lastName', label: 'Last Name', aliases: ['last name', 'surname', 'family name'] },
        { key: 'email', label: 'Email', aliases: ['email address', 'e-mail'] },
        { key: 'phone', label: 'Phone', aliases: ['phone number', 'mobile'] },
        { key: 'dateOfBirth', label: 'Date of Birth', aliases: ['dob', 'birth date'] },
        { key: 'school', label: 'School', aliases: ['school name'] },
        { key: 'gradeOrClass', label: 'Grade / Class', aliases: ['grade', 'class'] },
      ]
    },
    {
      key: 'staff',
      label: 'Staff Members',
      icon: UserCog,
      fields: [
        { key: 'firstName', label: 'First Name', aliases: ['first name', 'given name'] },
        { key: 'lastName', label: 'Last Name', aliases: ['last name', 'surname'] },
        { key: 'email', label: 'Email', aliases: ['email address'] },
        { key: 'mobileNumber', label: 'Mobile Number', aliases: ['mobile', 'phone'] },
        { key: 'role', label: 'Role', aliases: ['job title', 'position'] },
      ]
    },
    {
      key: 'guardian',
      label: 'Guardians',
      icon: HeartHandshake,
      fields: [
        { key: 'firstName', label: 'First Name', aliases: ['first name', 'given name'] },
        { key: 'lastName', label: 'Last Name', aliases: ['last name', 'surname'] },
        { key: 'email', label: 'Email', aliases: ['email address'] },
        { key: 'mobileNumber', label: 'Mobile Number', aliases: ['mobile', 'phone'] },
      ]
    },
    {
      key: 'programme',
      label: 'Programmes',
      icon: BookOpen,
      fields: [
        { key: 'name', label: 'Programme Name', aliases: ['name', 'title'] },
        { key: 'programmeType', label: 'Programme Type', aliases: ['type', 'category'] },
        { key: 'description', label: 'Description', aliases: ['desc'] },
      ]
    },
    {
      key: 'group',
      label: 'Groups',
      icon: Layers,
      fields: [
        { key: 'name', label: 'Group Name', aliases: ['name', 'class name'] },
        { key: 'groupType', label: 'Group Type', aliases: ['type'] },
        { key: 'level', label: 'Level', aliases: ['grade', 'skill level'] },
        { key: 'capacity', label: 'Capacity', aliases: ['max size', 'limit'] },
      ]
    }
  ];

  if (!organisationId || !authUser) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <SettingsNav />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Data Management</h1>

        {selectedEntity ? (
          <BulkImportWizard
            orgId={organisationId}
            actorId={authUser.uid}
            entityType={selectedEntity}
            availableFields={configs.find(c => c.key === selectedEntity)?.fields || []}
            existingRecords={[]} // We fetch duplicates in validation phase later or provide via context
            onComplete={() => setSelectedEntity(null)}
            onCancel={() => setSelectedEntity(null)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                  <Upload className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold">Bulk Import</h2>
              </div>
              <p className="text-sm text-slate-600 mb-6">
                Upload CSV files to import multiple records at once. Our wizard will guide you through mapping columns and validating data.
              </p>
              <div className="space-y-3">
                {configs.map(config => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={config.key}
                      onClick={() => setSelectedEntity(config.key)}
                      className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                        <span className="font-medium text-slate-700 group-hover:text-indigo-700">Import {config.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                  <Download className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold">Bulk Export</h2>
              </div>
              <p className="text-sm text-slate-600 mb-6">
                Export your organisation's data to CSV files for external analysis or backup.
              </p>
              <div className="space-y-3">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-500">
                  You can export data directly from the respective list pages (e.g., Learners, Staff) using the "Export" button on those tables.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
