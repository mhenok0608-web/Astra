import {
  ActivityRecord,
  EssayEntry,
  ExtracurricularRecord,
  FoundationBackupSnapshot,
  JournalEntry,
  OpportunityRecord,
  PlatformSettings,
  StudentAcademicProfile,
  UniversityProfile,
  UniversityResearchNote,
} from '../types/foundation';
import {
  DEFAULT_CORE_19_MATRIX,
  DEFAULT_STUDENT_PROFILE,
  normalizeUniversityCountry,
  REFERENCE_UNIVERSITIES,
} from '../data/referenceCatalog';
import { DEFAULT_PERSONAL_THEME, getPresetById } from '../data/themePresets';

export const DB_SCHEMA_VERSION = 1;
export const DEFAULT_DB_NAME = 'cosmos_scholar_foundation_db';

export const STORE_NAMES = [
  'activities',
  'essays',
  'journals',
  'universities',
  'universityNotes',
  'extracurriculars',
  'opportunities',
  'studentProfile',
  'settings',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

export interface FoundationStateData {
  activities: ActivityRecord[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universities: UniversityProfile[];
  universityNotes: UniversityResearchNote[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  studentProfile: StudentAcademicProfile;
  settings: PlatformSettings;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getDefaultSettings(): PlatformSettings {
  return {
    id: 'primary',
    theme: DEFAULT_PERSONAL_THEME.mode,
    personalTheme: {
      ...DEFAULT_PERSONAL_THEME,
      colors: { ...DEFAULT_PERSONAL_THEME.colors },
    },
    matrixCategories: DEFAULT_CORE_19_MATRIX.map((item) => ({ ...item })),
    customCollections: ['Independent Study Notes', 'Reading Summaries'],
    savedUniversities: [],
    savedReadinessReports: [],
    dailyStudyTargetMinutes: 720, // 12 learning hours reference target
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Opens the IndexedDB database and runs versioned migrations safely without destroying existing user data.
 */
export function openFoundationDb(dbName: string = DEFAULT_DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }

    const request = indexedDB.open(dbName, DB_SCHEMA_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const oldVersion = event.oldVersion;

      // Version 0 -> 1 initial schema migration
      if (oldVersion < 1) {
        if (!db.objectStoreNames.contains('activities')) {
          const store = db.createObjectStore('activities', { keyPath: 'id' });
          store.createIndex('activityDate', 'activityDate', { unique: false });
          store.createIndex('categoryId', 'categoryId', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('dedupeKey', 'dedupeKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('essays')) {
          const store = db.createObjectStore('essays', { keyPath: 'id' });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('isTrashed', 'isTrashed', { unique: false });
        }
        if (!db.objectStoreNames.contains('journals')) {
          const store = db.createObjectStore('journals', { keyPath: 'id' });
          store.createIndex('section', 'section', { unique: false });
          store.createIndex('date', 'date', { unique: false });
        }
        if (!db.objectStoreNames.contains('universities')) {
          const store = db.createObjectStore('universities', { keyPath: 'id' });
          store.createIndex('country', 'country', { unique: false });
        }
        if (!db.objectStoreNames.contains('universityNotes')) {
          const store = db.createObjectStore('universityNotes', { keyPath: 'id' });
          store.createIndex('universityId', 'universityId', { unique: false });
        }
        if (!db.objectStoreNames.contains('extracurriculars')) {
          db.createObjectStore('extracurriculars', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('opportunities')) {
          db.createObjectStore('opportunities', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('studentProfile')) {
          db.createObjectStore('studentProfile', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB database.'));
  });
}

export function deleteFoundationDb(dbName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(dbName);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error(`Failed to delete IndexedDB ${dbName}`));
    req.onblocked = () => resolve();
  });
}

function getAllFromStore<T>(db: IDBDatabase, storeName: StoreName): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading store: ${storeName}`));
  });
}

export async function putRecord<T extends { id: string }>(
  storeName: StoreName,
  record: T,
  dbName: string = DEFAULT_DB_NAME
): Promise<T> {
  if (!record || typeof record.id !== 'string' || !record.id.trim()) {
    throw new Error(`Invalid record for store "${storeName}": missing string id.`);
  }

  const db = await openFoundationDb(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed writing record to ${storeName}`));
      tx.onabort = () => reject(tx.error ?? new Error(`Transaction aborted on ${storeName}`));
    });
    return record;
  } finally {
    db.close();
  }
}

export async function deleteRecord(
  storeName: StoreName,
  id: string,
  dbName: string = DEFAULT_DB_NAME
): Promise<void> {
  const db = await openFoundationDb(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed deleting ${id} from ${storeName}`));
    });
  } finally {
    db.close();
  }
}

export async function putRecordsBatch<T extends { id: string }>(
  storeName: StoreName,
  records: T[],
  dbName: string = DEFAULT_DB_NAME
): Promise<void> {
  if (records.length === 0) return;
  const db = await openFoundationDb(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed batch saving to ${storeName}`));
    });
  } finally {
    db.close();
  }
}

/**
 * Duplicate-safe activity write: checks dedupeKey so connected modules never double-log XP or time.
 */
export async function putActivitySafe(
  record: ActivityRecord,
  dbName: string = DEFAULT_DB_NAME
): Promise<{ saved: ActivityRecord; deduplicated: boolean }> {
  const db = await openFoundationDb(dbName);
  try {
    if (record.dedupeKey) {
      const existing = await new Promise<ActivityRecord | undefined>((resolve, reject) => {
        const tx = db.transaction('activities', 'readonly');
        const idx = tx.objectStore('activities').index('dedupeKey');
        const req = idx.get(record.dedupeKey!);
        req.onsuccess = () => resolve(req.result as ActivityRecord | undefined);
        req.onerror = () => reject(req.error);
      });

      if (existing && existing.id !== record.id) {
        // Update existing record safely while preserving its original id, createdAt, and history
        const merged: ActivityRecord = {
          ...existing,
          ...record,
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
          history: [
            ...existing.history,
            {
              id: createId('hist'),
              timestamp: new Date().toISOString(),
              action: 'updated',
              summary: 'Merged duplicate-key update without duplicating XP or recorded time.',
              previousStatus: existing.status,
              newStatus: record.status,
            },
          ],
        };
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('activities', 'readwrite');
          tx.objectStore('activities').put(merged);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return { saved: merged, deduplicated: true };
      }
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('activities', 'readwrite');
      tx.objectStore('activities').put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return { saved: record, deduplicated: false };
  } finally {
    db.close();
  }
}

/**
 * Loads all foundation data from IndexedDB.
 * Preserves existing records; seeds ONLY reference catalog universities and default settings/profile if absent.
 * NEVER seeds fake user progress, fake essays, fake study sessions, or fake assessments.
 */
export async function loadAllFoundationData(
  dbName: string = DEFAULT_DB_NAME
): Promise<FoundationStateData> {
  const db = await openFoundationDb(dbName);
  try {
    const [
      activities,
      essays,
      journals,
      storedUniversities,
      universityNotes,
      extracurriculars,
      opportunities,
      profiles,
      settingsList,
    ] = await Promise.all([
      getAllFromStore<ActivityRecord>(db, 'activities'),
      getAllFromStore<EssayEntry>(db, 'essays'),
      getAllFromStore<JournalEntry>(db, 'journals'),
      getAllFromStore<UniversityProfile>(db, 'universities'),
      getAllFromStore<UniversityResearchNote>(db, 'universityNotes'),
      getAllFromStore<ExtracurricularRecord>(db, 'extracurriculars'),
      getAllFromStore<OpportunityRecord>(db, 'opportunities'),
      getAllFromStore<StudentAcademicProfile>(db, 'studentProfile'),
      getAllFromStore<PlatformSettings>(db, 'settings'),
    ]);

    // Always keep the official reference catalog synchronized with the latest Stage 5.1/5.2 directory
    // while strictly preserving any user-added custom universities and normalizing legacy country keys.
    const refById = new Map(REFERENCE_UNIVERSITIES.map((u) => [u.id, u]));
    const customUniversities = storedUniversities
      .filter((u) => !u.isReferenceCatalog && !refById.has(u.id))
      .map((u) => ({
        ...u,
        country: normalizeUniversityCountry(u.country),
      }));

    const storedIds = new Set(storedUniversities.map((u) => u.id));
    const needsCatalogSync =
      storedUniversities.length < REFERENCE_UNIVERSITIES.length ||
      REFERENCE_UNIVERSITIES.some((u) => !storedIds.has(u.id)) ||
      storedUniversities.some(
        (u) =>
          (u.country as string) === 'UK & Global' ||
          (u.isReferenceCatalog && !u.specificCountry)
      );

    let universities: UniversityProfile[];
    if (needsCatalogSync) {
      universities = [...REFERENCE_UNIVERSITIES, ...customUniversities];
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('universities', 'readwrite');
        const store = tx.objectStore('universities');
        for (const uni of universities) {
          store.put(uni);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } else {
      universities = storedUniversities.map((u) => ({
        ...u,
        country: normalizeUniversityCountry(u.country),
      }));
    }

    let studentProfile = profiles[0];
    if (!studentProfile) {
      studentProfile = { ...DEFAULT_STUDENT_PROFILE };
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('studentProfile', 'readwrite');
        tx.objectStore('studentProfile').put(studentProfile);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } else {
      studentProfile = {
        ...DEFAULT_STUDENT_PROFILE,
        ...studentProfile,
        courses: Array.isArray(studentProfile.courses) ? studentProfile.courses : [],
        gpaHistory: Array.isArray(studentProfile.gpaHistory) ? studentProfile.gpaHistory : [],
        academicAwards: Array.isArray(studentProfile.academicAwards)
          ? studentProfile.academicAwards
          : [],
        academicDocuments: Array.isArray(studentProfile.academicDocuments)
          ? studentProfile.academicDocuments
          : [],
        testHistory: Array.isArray(studentProfile.testHistory) ? studentProfile.testHistory : [],
      };
    }

    let settings = settingsList[0];
    if (!settings) {
      settings = getDefaultSettings();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('settings', 'readwrite');
        tx.objectStore('settings').put(settings);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } else {
      // Preserve all 19 core matrix items if a migration adds any missing core item
      const existingIds = new Set(settings.matrixCategories.map((c) => c.id));
      const missingCore = DEFAULT_CORE_19_MATRIX.filter((c) => !existingIds.has(c.id));
      if (missingCore.length > 0) {
        settings = {
          ...settings,
          matrixCategories: [...settings.matrixCategories, ...missingCore].sort(
            (a, b) => a.order - b.order
          ),
        };
      }
      // Hydrate personalTheme cleanly for existing records created before Stage 1B
      if (!settings.personalTheme) {
        const fallbackPreset =
          settings.theme === 'dark'
            ? getPresetById('midnight_plum')!
            : getPresetById('ivory_rose_atelier')!;
        settings = {
          ...settings,
          personalTheme: {
            presetId: fallbackPreset.id,
            mode: fallbackPreset.mode,
            colors: { ...fallbackPreset.colors },
          },
        };
      }
      if (!Array.isArray(settings.savedUniversities)) {
        settings = {
          ...settings,
          savedUniversities: [],
        };
      }
      if (!Array.isArray(settings.savedReadinessReports)) {
        settings = {
          ...settings,
          savedReadinessReports: [],
        };
      }
    }

    return {
      activities: activities.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      essays: essays.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      journals: journals.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      universities: universities.sort((a, b) => a.name.localeCompare(b.name)),
      universityNotes: universityNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      extracurriculars: extracurriculars.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      opportunities: opportunities.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      studentProfile,
      settings,
    };
  } finally {
    db.close();
  }
}

/**
 * Exports a complete validated JSON backup snapshot of all IndexedDB records.
 */
export async function exportFullBackup(
  dbName: string = DEFAULT_DB_NAME
): Promise<FoundationBackupSnapshot> {
  const data = await loadAllFoundationData(dbName);
  return {
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    platformIdentity: 'Cosmos Legacy / UNIVERSE — My Global Scholar Journey',
    storageNote:
      'Local IndexedDB snapshot. Records are stored strictly on this browser/device and do not automatically synchronize across browsers or devices.',
    data,
  };
}

/**
 * Validates a backup snapshot object before attempting restoration.
 */
export function validateBackupSnapshot(raw: unknown): {
  valid: boolean;
  error?: string;
  snapshot?: FoundationBackupSnapshot;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) {
    return { valid: false, error: 'Missing or unsupported schemaVersion field.' };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'Backup snapshot is missing the "data" payload.' };
  }
  const data = obj.data as Record<string, unknown>;
  const requiredArrays = [
    'activities',
    'essays',
    'journals',
    'universities',
    'universityNotes',
    'extracurriculars',
    'opportunities',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      return { valid: false, error: `Backup payload is missing array "${key}".` };
    }
  }
  return { valid: true, snapshot: raw as FoundationBackupSnapshot };
}

/**
 * Imports a validated backup snapshot into IndexedDB.
 * - mode: 'merge' preserves existing records and upserts backup records by ID (non-destructive).
 * - mode: 'replace' clears user stores first and restores exact snapshot state.
 */
export async function importFullBackup(
  rawSnapshot: unknown,
  mode: 'merge' | 'replace' = 'merge',
  dbName: string = DEFAULT_DB_NAME
): Promise<{ importedCounts: Record<string, number> }> {
  const validation = validateBackupSnapshot(rawSnapshot);
  if (!validation.valid || !validation.snapshot) {
    throw new Error(validation.error ?? 'Invalid backup file.');
  }

  const snap = validation.snapshot.data;
  const db = await openFoundationDb(dbName);

  try {
    const importedCounts: Record<string, number> = {};

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([...STORE_NAMES], 'readwrite');

      if (mode === 'replace') {
        for (const storeName of STORE_NAMES) {
          tx.objectStore(storeName).clear();
        }
      }

      const writeArray = <T extends { id: string }>(storeName: StoreName, items: T[]) => {
        const store = tx.objectStore(storeName);
        let count = 0;
        for (const item of items) {
          if (item && typeof item.id === 'string' && item.id.trim()) {
            store.put(item);
            count++;
          }
        }
        importedCounts[storeName] = count;
      };

      writeArray('activities', snap.activities);
      writeArray('essays', snap.essays);
      writeArray('journals', snap.journals);
      writeArray('universities', snap.universities);
      writeArray('universityNotes', snap.universityNotes);
      writeArray('extracurriculars', snap.extracurriculars);
      writeArray('opportunities', snap.opportunities);

      if (snap.studentProfile) {
        tx.objectStore('studentProfile').put({ ...snap.studentProfile, id: 'primary' });
        importedCounts.studentProfile = 1;
      }
      if (snap.settings) {
        tx.objectStore('settings').put({ ...snap.settings, id: 'primary' });
        importedCounts.settings = 1;
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to restore backup snapshot.'));
      tx.onabort = () => reject(tx.error ?? new Error('Backup restore transaction aborted.'));
    });

    return { importedCounts };
  } finally {
    db.close();
  }
}
