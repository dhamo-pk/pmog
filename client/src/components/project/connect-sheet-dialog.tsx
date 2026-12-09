import { useState, useEffect, useRef } from 'react';
import {
  X,
  Loader2,
  AlertCircle,
  Plus,
  FileSpreadsheet,
  ChevronRight,
  ArrowLeft,
  Lock,
  Eye,
  EyeOff,
  Shield,
  Check,
  HardDrive,
  Cloud,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useProjectStore } from '@/stores/project-store';
import { cn } from '@/lib/utils';
import type { DriveSpreadsheet, SheetTab, SheetPermissions } from '@/types';

interface ConnectSheetDialogProps {
  open: boolean;
  onClose: () => void;
}

type Step =
  | 'main'              // Name + storage radio (single screen)
  | 'pick-spreadsheet'  // Google: pick existing file
  | 'pick-tab'          // Google: pick tab in file
  | 'confirm';          // Google existing: confirm + permissions

type StorageChoice = 'local' | 'google-new' | 'google-existing';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function ConnectSheetDialog({ open, onClose }: ConnectSheetDialogProps) {
  const addProject = useProjectStore((s) => s.addProject);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Main screen state
  const [step, setStep] = useState<Step>('main');
  const [projectName, setProjectName] = useState('');
  const [storage, setStorage] = useState<StorageChoice>('local');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Google existing flow
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheet[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpreadsheet, setSelectedSpreadsheet] = useState<DriveSpreadsheet | null>(null);
  const [tabs, setTabs] = useState<SheetTab[]>([]);
  const [selectedTab, setSelectedTab] = useState<SheetTab | null>(null);
  const [permissions, setPermissions] = useState<SheetPermissions | null>(null);

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [open]);

  const reset = () => {
    setStep('main');
    setProjectName('');
    setStorage('local');
    setError('');
    setLoading(false);
    setSpreadsheets([]);
    setSearchQuery('');
    setSelectedSpreadsheet(null);
    setTabs([]);
    setSelectedTab(null);
    setPermissions(null);
  };

  const handleClose = () => { reset(); onClose(); };

  // --- Create project based on storage choice ---
  const handleCreate = async () => {
    if (!projectName.trim()) {
      setError('Please enter a project name');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (storage === 'local') {
        const pid = slugify(projectName);
        await api.local.createProject(pid, projectName.trim());
        addProject({ projectId: pid, sheetId: pid, name: projectName.trim(), mode: 'local' });
        handleClose();
      } else if (storage === 'google-new') {
        const result = await api.projects.createSheet(projectName.trim());
        addProject({
          projectId: slugify(projectName),
          sheetId: result.spreadsheetId,
          name: projectName.trim(),
          mode: 'google',
        });
        handleClose();
      } else if (storage === 'google-existing') {
        // Load spreadsheets and go to picker
        const result = await api.projects.listSpreadsheets();
        setSpreadsheets(result);
        setStep('pick-spreadsheet');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  // --- Google existing: pick spreadsheet ---
  const handleSelectSpreadsheet = async (spreadsheet: DriveSpreadsheet) => {
    setSelectedSpreadsheet(spreadsheet);
    if (!projectName.trim()) setProjectName(spreadsheet.name);
    setStep('pick-tab');
    setLoading(true);
    setError('');
    try {
      const result = await api.projects.getSheetTabs(spreadsheet.id);
      setTabs(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sheet tabs');
    } finally {
      setLoading(false);
    }
  };

  // --- Google existing: pick tab ---
  const handleSelectTab = async (tab: SheetTab) => {
    if (tab.hidden) return;
    setSelectedTab(tab);
    setStep('confirm');
    setLoading(true);
    setError('');
    try {
      const perms = await api.projects.checkPermissions(selectedSpreadsheet!.id, tab.title);
      setPermissions(perms);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check permissions');
    } finally {
      setLoading(false);
    }
  };

  // --- Google existing: confirm connect ---
  const handleConfirmConnect = async () => {
    if (!selectedSpreadsheet || !selectedTab || !projectName.trim()) return;
    if (permissions && !permissions.canEdit) {
      setError('You need edit access to use this sheet');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const validation = await api.sheets.validate(selectedSpreadsheet.id);
      if (!validation.valid) {
        setError(`Invalid schema: ${validation.errors.join(', ')}`);
        setLoading(false);
        return;
      }
      addProject({
        projectId: slugify(projectName),
        sheetId: selectedSpreadsheet.id,
        name: projectName.trim(),
        mode: 'google',
      });
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect');
    } finally {
      setLoading(false);
    }
  };

  const filteredSpreadsheets = spreadsheets.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const stepTitle = {
    main: 'New Project',
    'pick-spreadsheet': 'Choose Spreadsheet',
    'pick-tab': 'Choose Tab',
    confirm: 'Confirm & Connect',
  }[step];

  const handleBack = () => {
    setError('');
    if (step === 'pick-spreadsheet') setStep('main');
    else if (step === 'pick-tab') setStep('pick-spreadsheet');
    else if (step === 'confirm') setStep('pick-tab');
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="w-full max-w-md rounded-xl border-0 bg-white p-0 shadow-xl backdrop:bg-black/50"
      onClose={handleClose}
      aria-labelledby="new-project-title"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-2">
          {step !== 'main' && (
            <button onClick={handleBack} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Go back">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <h2 id="new-project-title" className="text-lg font-semibold text-gray-900">{stepTitle}</h2>
        </div>
        <button onClick={handleClose} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-6 py-5">
        {/* Error */}
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ===== MAIN SCREEN ===== */}
        {step === 'main' && (
          <div className="space-y-5">
            {/* Project name */}
            <div>
              <label htmlFor="project-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                Project name
              </label>
              <input
                id="project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && projectName.trim()) handleCreate(); }}
                placeholder="e.g. Sprint Board, Bug Tracker..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                autoFocus
              />
            </div>

            {/* Storage choice */}
            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">Where to store tasks</p>
              <div className="space-y-2">
                {/* Local Excel */}
                <label
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                    storage === 'local'
                      ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-200'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                  )}
                >
                  <input
                    type="radio"
                    name="storage"
                    value="local"
                    checked={storage === 'local'}
                    onChange={() => setStorage('local')}
                    className="mt-0.5 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <HardDrive className="h-3.5 w-3.5 text-gray-500" />
                      <span className="text-sm font-medium text-gray-900">Local Excel file</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Fast, offline, opens in Excel/Numbers.
                      Upgrade to Google Sheets anytime from settings.
                    </p>
                  </div>
                </label>

                {/* Google Sheets — new */}
                <label
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                    storage === 'google-new'
                      ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-200'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                  )}
                >
                  <input
                    type="radio"
                    name="storage"
                    value="google-new"
                    checked={storage === 'google-new'}
                    onChange={() => setStorage('google-new')}
                    className="mt-0.5 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <Cloud className="h-3.5 w-3.5 text-green-600" />
                      <span className="text-sm font-medium text-gray-900">New Google Sheet</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Synced to Drive. Invite team members to collaborate.
                    </p>
                  </div>
                </label>

                {/* Google Sheets — existing */}
                <label
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                    storage === 'google-existing'
                      ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-200'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                  )}
                >
                  <input
                    type="radio"
                    name="storage"
                    value="google-existing"
                    checked={storage === 'google-existing'}
                    onChange={() => setStorage('google-existing')}
                    className="mt-0.5 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <FileSpreadsheet className="h-3.5 w-3.5 text-green-600" />
                      <span className="text-sm font-medium text-gray-900">Existing Google Sheet</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Pick a spreadsheet from your Google Drive.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Create button */}
            <button
              type="button"
              onClick={handleCreate}
              disabled={loading || !projectName.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {storage === 'google-existing' ? 'Choose file...' : 'Create Project'}
            </button>
          </div>
        )}

        {/* ===== PICK SPREADSHEET ===== */}
        {step === 'pick-spreadsheet' && (
          <div className="space-y-3">
            {loading ? (
              <div className="flex h-48 items-center justify-center" role="status">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search spreadsheets..."
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400"
                  autoFocus
                />
                <div className="max-h-72 overflow-y-auto rounded-md border border-gray-200">
                  {filteredSpreadsheets.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-gray-500">
                      {spreadsheets.length === 0 ? 'No spreadsheets found' : 'No matches'}
                    </div>
                  ) : (
                    <ul role="listbox">
                      {filteredSpreadsheets.map((s) => (
                        <li key={s.id}>
                          <button
                            onClick={() => handleSelectSpreadsheet(s)}
                            className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-gray-50"
                          >
                            <FileSpreadsheet className="h-5 w-5 shrink-0 text-green-600" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-gray-900">{s.name}</p>
                              <p className="text-xs text-gray-500">
                                {s.ownedByMe ? 'Owned by you' : 'Shared with you'} · {timeAgo(s.modifiedTime)}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-gray-400" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ===== PICK TAB ===== */}
        {step === 'pick-tab' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              <span className="font-medium">{selectedSpreadsheet?.name}</span> — choose a tab:
            </p>
            {loading ? (
              <div className="flex h-32 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-indigo-500" /></div>
            ) : (
              <div className="space-y-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.sheetId}
                    onClick={() => handleSelectTab(tab)}
                    disabled={tab.hidden}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                      tab.hidden ? 'cursor-not-allowed border-gray-100 bg-gray-50 opacity-60' : 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50',
                    )}
                  >
                    {tab.hidden ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-600" />}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{tab.title}</p>
                      <p className="text-xs text-gray-500">{tab.rowCount} rows · {tab.columnCount} cols{tab.hidden && ' · Hidden'}</p>
                    </div>
                    {!tab.hidden && <ChevronRight className="h-4 w-4 text-gray-400" />}
                  </button>
                ))}
                <button
                  onClick={() => handleSelectTab({ sheetId: -1, title: 'Tasks', hidden: false, rowCount: 0, columnCount: 0 })}
                  className="flex w-full items-center gap-3 rounded-lg border border-dashed border-gray-300 px-4 py-3 text-left hover:border-indigo-300 hover:bg-indigo-50"
                >
                  <Plus className="h-4 w-4 text-indigo-500" />
                  <div>
                    <p className="text-sm font-medium text-indigo-600">Create new tab</p>
                    <p className="text-xs text-gray-500">Add a "Tasks" tab with PMOG columns</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ===== CONFIRM ===== */}
        {step === 'confirm' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Spreadsheet</dt>
                  <dd className="font-medium text-gray-900">{selectedSpreadsheet?.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Tab</dt>
                  <dd className="font-medium text-gray-900">{selectedTab?.title}</dd>
                </div>
              </dl>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
                <span className="ml-2 text-sm text-gray-500">Checking permissions...</span>
              </div>
            ) : permissions ? (
              <div className="space-y-2">
                <div className={cn('flex items-center gap-2 rounded-md px-3 py-2 text-sm', permissions.canEdit ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')}>
                  {permissions.canEdit ? <Check className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span>
                    {permissions.permission === 'owner' ? 'You own this spreadsheet'
                      : permissions.permission === 'editor' ? 'You have edit access'
                      : 'View-only — cannot make changes'}
                  </span>
                </div>
                {permissions.hasLockedCells && (
                  <div className="flex items-center gap-2 rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-700">
                    <Shield className="h-4 w-4" />
                    <span>Some cells are protected</span>
                  </div>
                )}
              </div>
            ) : null}

            <div>
              <label htmlFor="confirm-name" className="mb-1 block text-sm font-medium text-gray-700">Project name</label>
              <input
                id="confirm-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
              <button onClick={() => setStep('pick-tab')} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Back</button>
              <button
                onClick={handleConfirmConnect}
                disabled={loading || !projectName.trim() || (permissions !== null && !permissions.canEdit)}
                className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Connect Project
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
