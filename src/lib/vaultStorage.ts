import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BankAccount,
  BudgetEnvelope,
  EncryptedEnvelope,
  RecurringBill,
  SavingsGoal,
  TransactionRecord,
  VaultMeta,
  VaultSnapshotExport,
} from '../types/finance';
import {
  buildRecordAad,
  createKeyVerifier,
  decryptPayload,
  encryptPayload,
  generateSaltBase64,
  PBKDF2_DEFAULT_ITERATIONS,
  verifyVaultKey,
} from '../utils/crypto';

const LOCAL_VAULT_STORAGE_KEY = 'finflow_za_e2ee_v2';
const LEGACY_VAULT_STORAGE_KEY = 'randvault_za_e2ee_v1';
export const LOCAL_OWNER_ID = 'local_za_vault';

export type VaultCollectionName = 'accounts' | 'transactions' | 'budgets' | 'goals' | 'bills';

export interface LocalEncryptedStore {
  ownerUid?: string;
  meta: VaultMeta;
  accounts: EncryptedEnvelope[];
  transactions: EncryptedEnvelope[];
  budgets: EncryptedEnvelope[];
  goals: EncryptedEnvelope[];
  bills?: EncryptedEnvelope[];
}

export interface DecryptedVaultData {
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  budgets: BudgetEnvelope[];
  goals: SavingsGoal[];
  bills: RecurringBill[];
  envelopes: {
    accounts: EncryptedEnvelope[];
    transactions: EncryptedEnvelope[];
    budgets: EncryptedEnvelope[];
    goals: EncryptedEnvelope[];
    bills: EncryptedEnvelope[];
  };
}

export function loadLocalStore(expectedOwnerUid?: string): LocalEncryptedStore | null {
  try {
    const raw = localStorage.getItem(LOCAL_VAULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalEncryptedStore;
    if (!parsed?.meta?.kdfSalt || !parsed?.meta?.keyVerifier?.ciphertext) {
      return null;
    }
    if (expectedOwnerUid && parsed.ownerUid !== expectedOwnerUid) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalStore(store: LocalEncryptedStore): boolean {
  try {
    localStorage.setItem(LOCAL_VAULT_STORAGE_KEY, JSON.stringify(store));
    try {
      localStorage.removeItem(LEGACY_VAULT_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    return true;
  } catch (err) {
    console.warn('Unable to persist encrypted vault to localStorage (quota limit reached):', err);
    return false;
  }
}

export function clearLocalStore(): void {
  try {
    localStorage.removeItem(LOCAL_VAULT_STORAGE_KEY);
    localStorage.removeItem(LEGACY_VAULT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function encryptCollectionItems<T extends { id: string }>(
  key: CryptoKey,
  ownerId: string,
  collectionName: string,
  items: T[],
  keyVersion: number
): Promise<EncryptedEnvelope[]> {
  const now = new Date().toISOString();
  return Promise.all(
    items.map(async (item) => {
      const aad = buildRecordAad(ownerId, collectionName, item.id);
      const { iv, ciphertext } = await encryptPayload(key, item, aad);
      return {
        id: item.id,
        iv,
        ciphertext,
        keyVersion,
        aad,
        updatedAtIso: now,
      };
    })
  );
}

export async function decryptCollectionItems<T>(
  key: CryptoKey,
  ownerId: string,
  collectionName: string,
  envelopes: EncryptedEnvelope[]
): Promise<T[]> {
  return Promise.all(
    envelopes.map((env) => {
      const aad = buildRecordAad(ownerId, collectionName, env.id);
      return decryptPayload<T>(key, env.iv, env.ciphertext, aad);
    })
  );
}

export async function buildEncryptedLocalStore(
  key: CryptoKey,
  meta: VaultMeta,
  data: {
    accounts: BankAccount[];
    transactions: TransactionRecord[];
    budgets: BudgetEnvelope[];
    goals: SavingsGoal[];
    bills?: RecurringBill[];
  },
  ownerUid?: string
): Promise<LocalEncryptedStore> {
  const [accounts, transactions, budgets, goals, bills] = await Promise.all([
    encryptCollectionItems(key, LOCAL_OWNER_ID, 'accounts', data.accounts, meta.keyVersion),
    encryptCollectionItems(key, LOCAL_OWNER_ID, 'transactions', data.transactions, meta.keyVersion),
    encryptCollectionItems(key, LOCAL_OWNER_ID, 'budgets', data.budgets, meta.keyVersion),
    encryptCollectionItems(key, LOCAL_OWNER_ID, 'goals', data.goals, meta.keyVersion),
    encryptCollectionItems(key, LOCAL_OWNER_ID, 'bills', data.bills ?? [], meta.keyVersion),
  ]);
  const store: LocalEncryptedStore = {
    ownerUid,
    meta,
    accounts,
    transactions,
    budgets,
    goals,
    bills,
  };
  saveLocalStore(store);
  return store;
}

/**
 * Fast O(1) single-record local encryption update — avoids re-encrypting the entire vault on every click.
 */
export async function upsertLocalEncryptedRecords<T extends { id: string }>(
  key: CryptoKey,
  meta: VaultMeta,
  colName: VaultCollectionName,
  items: T[]
): Promise<EncryptedEnvelope[]> {
  const existing = loadLocalStore() ?? {
    meta,
    accounts: [],
    transactions: [],
    budgets: [],
    goals: [],
    bills: [],
  };
  const freshEnvelopes = await encryptCollectionItems(
    key,
    LOCAL_OWNER_ID,
    colName,
    items,
    meta.keyVersion
  );
  const freshById = new Map(freshEnvelopes.map((e) => [e.id, e]));
  const currentList = existing[colName] ?? [];
  const existingIdSet = new Set(currentList.map((c) => c.id));
  const updatedList: EncryptedEnvelope[] = [];
  const seen = new Set<string>();

  for (const env of freshEnvelopes) {
    if (!existingIdSet.has(env.id) && !seen.has(env.id)) {
      updatedList.push(env);
      seen.add(env.id);
    }
  }
  for (const env of currentList) {
    if (freshById.has(env.id)) {
      if (!seen.has(env.id)) {
        updatedList.push(freshById.get(env.id)!);
        seen.add(env.id);
      }
    } else {
      updatedList.push(env);
    }
  }

  const nextStore: LocalEncryptedStore = {
    ...existing,
    meta,
    [colName]: updatedList,
  };
  saveLocalStore(nextStore);
  return updatedList;
}

export function removeLocalEncryptedRecord(
  colName: VaultCollectionName,
  recordId: string
): EncryptedEnvelope[] {
  const existing = loadLocalStore();
  if (!existing) return [];
  const nextList = (existing[colName] ?? []).filter((e) => e.id !== recordId);
  saveLocalStore({
    ...existing,
    [colName]: nextList,
  });
  return nextList;
}

export async function decryptLocalStore(
  key: CryptoKey,
  store: LocalEncryptedStore
): Promise<DecryptedVaultData> {
  const valid = await verifyVaultKey(key, store.meta.keyVerifier, LOCAL_OWNER_ID);
  if (!valid) {
    throw new Error('Incorrect vault passphrase. Unable to unlock AES-256-GCM records.');
  }
  const storeBills = store.bills ?? [];
  const [accounts, transactions, budgets, goals, bills] = await Promise.all([
    decryptCollectionItems<BankAccount>(key, LOCAL_OWNER_ID, 'accounts', store.accounts),
    decryptCollectionItems<TransactionRecord>(key, LOCAL_OWNER_ID, 'transactions', store.transactions),
    decryptCollectionItems<BudgetEnvelope>(key, LOCAL_OWNER_ID, 'budgets', store.budgets),
    decryptCollectionItems<SavingsGoal>(key, LOCAL_OWNER_ID, 'goals', store.goals),
    decryptCollectionItems<RecurringBill>(key, LOCAL_OWNER_ID, 'bills', storeBills),
  ]);

  return {
    accounts,
    transactions,
    budgets,
    goals,
    bills,
    envelopes: {
      accounts: store.accounts,
      transactions: store.transactions,
      budgets: store.budgets,
      goals: store.goals,
      bills: storeBills,
    },
  };
}

export function buildVaultExportJson(store: LocalEncryptedStore): VaultSnapshotExport {
  return {
    format: 'randvault-e2ee-v1',
    exportedAt: new Date().toISOString(),
    meta: store.meta,
    accounts: store.accounts,
    transactions: store.transactions,
    budgets: store.budgets,
    goals: store.goals,
  };
}

// --- Firestore Cloud Sync (Client-Side Encrypted Ciphertext Only) ---

export async function fetchCloudVaultProfile(uid: string): Promise<VaultMeta | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      kdfSalt: String(data.kdfSalt),
      kdfIterations: Number(data.kdfIterations),
      keyVerifier: {
        iv: String(data.keyVerifierIv),
        ciphertext: String(data.keyVerifierCiphertext),
      },
      keyVersion: Number(data.keyVersion),
      isCustomPassphrase: Boolean(data.isCustomPassphrase),
      currency: 'ZAR',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function initializeCloudVault(
  uid: string,
  key: CryptoKey,
  salt: string,
  data: {
    accounts: BankAccount[];
    transactions: TransactionRecord[];
    budgets: BudgetEnvelope[];
    goals: SavingsGoal[];
    bills?: RecurringBill[];
  },
  extraProfile?: {
    isCustomPassphrase?: boolean;
    avatarId?: string;
    theme?: 'light' | 'dark';
    displayName?: string;
    email?: string;
  }
): Promise<{ meta: VaultMeta; envelopes: DecryptedVaultData['envelopes'] }> {
  const verifier = await createKeyVerifier(key, uid);
  const isCustom = extraProfile?.isCustomPassphrase ?? true;
  const meta: VaultMeta = {
    kdfSalt: salt || generateSaltBase64(),
    kdfIterations: PBKDF2_DEFAULT_ITERATIONS,
    keyVerifier: verifier,
    keyVersion: 1,
    isCustomPassphrase: isCustom,
    currency: 'ZAR',
  };

  const [accEnv, txEnv, budEnv, goalEnv, billEnv] = await Promise.all([
    encryptCollectionItems(key, uid, 'accounts', data.accounts, 1),
    encryptCollectionItems(key, uid, 'transactions', data.transactions, 1),
    encryptCollectionItems(key, uid, 'budgets', data.budgets, 1),
    encryptCollectionItems(key, uid, 'goals', data.goals, 1),
    encryptCollectionItems(key, uid, 'bills', data.bills ?? [], 1),
  ]);

  const batch = writeBatch(db);
  const profileDoc: Record<string, unknown> = {
    ownerId: uid,
    kdfSalt: meta.kdfSalt,
    kdfIterations: meta.kdfIterations,
    keyVerifierIv: verifier.iv,
    keyVerifierCiphertext: verifier.ciphertext,
    keyVersion: meta.keyVersion,
    isCustomPassphrase: isCustom,
    currency: 'ZAR',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (extraProfile?.avatarId) profileDoc.avatarId = extraProfile.avatarId;
  if (extraProfile?.theme) profileDoc.theme = extraProfile.theme;
  if (extraProfile?.displayName) profileDoc.displayName = extraProfile.displayName;
  if (extraProfile?.email) profileDoc.email = extraProfile.email;

  batch.set(doc(db, 'users', uid), profileDoc);

  const writeCollection = (col: string, items: EncryptedEnvelope[]) => {
    for (const env of items) {
      batch.set(doc(db, 'users', uid, col, env.id), {
        id: env.id,
        ownerId: uid,
        iv: env.iv,
        ciphertext: env.ciphertext,
        keyVersion: env.keyVersion,
        aad: env.aad,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  };

  writeCollection('accounts', accEnv);
  writeCollection('transactions', txEnv);
  writeCollection('budgets', budEnv);
  writeCollection('goals', goalEnv);
  writeCollection('bills', billEnv);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/batch`);
  }

  return {
    meta,
    envelopes: {
      accounts: accEnv,
      transactions: txEnv,
      budgets: budEnv,
      goals: goalEnv,
      bills: billEnv,
    },
  };
}

async function fetchEncryptedSubcollection(
  uid: string,
  colName: string,
  maxDocs = 150
): Promise<EncryptedEnvelope[]> {
  const path = `users/${uid}/${colName}`;
  try {
    const q = query(
      collection(db, 'users', uid, colName),
      where('ownerId', '==', uid),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        iv: String(data.iv),
        ciphertext: String(data.ciphertext),
        keyVersion: Number(data.keyVersion),
        aad: buildRecordAad(uid, colName, String(data.id)),
        updatedAtIso: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCloudVaultData(
  uid: string,
  key: CryptoKey,
  meta: VaultMeta
): Promise<DecryptedVaultData> {
  const valid = await verifyVaultKey(key, meta.keyVerifier, uid);
  if (!valid) {
    throw new Error('Incorrect cloud vault passphrase.');
  }

  const [accEnv, txEnv, budEnv, goalEnv, billEnv] = await Promise.all([
    fetchEncryptedSubcollection(uid, 'accounts', 100),
    fetchEncryptedSubcollection(uid, 'transactions', 3000),
    fetchEncryptedSubcollection(uid, 'budgets', 100),
    fetchEncryptedSubcollection(uid, 'goals', 100),
    fetchEncryptedSubcollection(uid, 'bills', 100),
  ]);

  const [accounts, transactions, budgets, goals, bills] = await Promise.all([
    decryptCollectionItems<BankAccount>(key, uid, 'accounts', accEnv),
    decryptCollectionItems<TransactionRecord>(key, uid, 'transactions', txEnv),
    decryptCollectionItems<BudgetEnvelope>(key, uid, 'budgets', budEnv),
    decryptCollectionItems<SavingsGoal>(key, uid, 'goals', goalEnv),
    decryptCollectionItems<RecurringBill>(key, uid, 'bills', billEnv),
  ]);

  return {
    accounts,
    transactions,
    budgets,
    goals,
    bills,
    envelopes: {
      accounts: accEnv,
      transactions: txEnv,
      budgets: budEnv,
      goals: goalEnv,
      bills: billEnv,
    },
  };
}

export async function saveCloudEncryptedRecord<T extends { id: string }>(
  uid: string,
  colName: VaultCollectionName,
  item: T,
  key: CryptoKey,
  keyVersion: number,
  isUpdate = false
): Promise<EncryptedEnvelope> {
  const aad = buildRecordAad(uid, colName, item.id);
  const { iv, ciphertext } = await encryptPayload(key, item, aad);
  const ref = doc(db, 'users', uid, colName, item.id);
  const path = `users/${uid}/${colName}/${item.id}`;

  try {
    if (isUpdate) {
      try {
        await updateDoc(ref, {
          iv,
          ciphertext,
          keyVersion,
          updatedAt: serverTimestamp(),
        });
      } catch (updateErr) {
        const code =
          typeof updateErr === 'object' && updateErr !== null && 'code' in updateErr
            ? String((updateErr as { code?: unknown }).code)
            : '';
        const msg = updateErr instanceof Error ? updateErr.message : String(updateErr);
        if (code === 'not-found' || msg.includes('No document to update')) {
          await setDoc(ref, {
            id: item.id,
            ownerId: uid,
            iv,
            ciphertext,
            keyVersion,
            aad,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          throw updateErr;
        }
      }
    } else {
      await setDoc(ref, {
        id: item.id,
        ownerId: uid,
        iv,
        ciphertext,
        keyVersion,
        aad,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  return {
    id: item.id,
    iv,
    ciphertext,
    keyVersion,
    aad,
    updatedAtIso: new Date().toISOString(),
  };
}

const FIRESTORE_BATCH_CHUNK_SIZE = 400;

export async function saveCloudEncryptedBatch<T extends { id: string }>(
  uid: string,
  colName: VaultCollectionName,
  items: T[],
  key: CryptoKey,
  keyVersion: number
): Promise<EncryptedEnvelope[]> {
  if (items.length === 0) return [];
  const envelopes = await encryptCollectionItems(key, uid, colName, items, keyVersion);
  try {
    for (let i = 0; i < envelopes.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = envelopes.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const env of chunk) {
        batch.set(doc(db, 'users', uid, colName, env.id), {
          id: env.id,
          ownerId: uid,
          iv: env.iv,
          ciphertext: env.ciphertext,
          keyVersion: env.keyVersion,
          aad: env.aad,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/${colName}/batch`);
  }
  return envelopes;
}

export async function deleteCloudEncryptedBatch(
  uid: string,
  colName: VaultCollectionName,
  recordIds: string[]
): Promise<void> {
  if (recordIds.length === 0) return;
  try {
    for (let i = 0; i < recordIds.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = recordIds.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'users', uid, colName, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/${colName}/batch`);
  }
}

export async function deleteCloudEncryptedRecord(
  uid: string,
  colName: VaultCollectionName,
  recordId: string
): Promise<void> {
  const path = `users/${uid}/${colName}/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, colName, recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function rotateCloudVaultKey(
  uid: string,
  newKey: CryptoKey,
  newSalt: string,
  newVersion: number,
  data: {
    accounts: BankAccount[];
    transactions: TransactionRecord[];
    budgets: BudgetEnvelope[];
    goals: SavingsGoal[];
    bills?: RecurringBill[];
  }
): Promise<{ meta: VaultMeta; envelopes: DecryptedVaultData['envelopes'] }> {
  const verifier = await createKeyVerifier(newKey, uid);
  const meta: VaultMeta = {
    kdfSalt: newSalt,
    kdfIterations: PBKDF2_DEFAULT_ITERATIONS,
    keyVerifier: verifier,
    keyVersion: newVersion,
    isCustomPassphrase: true,
    currency: 'ZAR',
  };

  try {
    await updateDoc(doc(db, 'users', uid), {
      kdfSalt: meta.kdfSalt,
      kdfIterations: meta.kdfIterations,
      keyVerifierIv: verifier.iv,
      keyVerifierCiphertext: verifier.ciphertext,
      keyVersion: newVersion,
      isCustomPassphrase: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  const [accEnv, txEnv, budEnv, goalEnv, billEnv] = await Promise.all([
    encryptCollectionItems(newKey, uid, 'accounts', data.accounts, newVersion),
    encryptCollectionItems(newKey, uid, 'transactions', data.transactions, newVersion),
    encryptCollectionItems(newKey, uid, 'budgets', data.budgets, newVersion),
    encryptCollectionItems(newKey, uid, 'goals', data.goals, newVersion),
    encryptCollectionItems(newKey, uid, 'bills', data.bills ?? [], newVersion),
  ]);

  const batch = writeBatch(db);
  const updateCol = (col: string, items: EncryptedEnvelope[]) => {
    for (const env of items) {
      batch.update(doc(db, 'users', uid, col, env.id), {
        iv: env.iv,
        ciphertext: env.ciphertext,
        keyVersion: newVersion,
        updatedAt: serverTimestamp(),
      });
    }
  };
  updateCol('accounts', accEnv);
  updateCol('transactions', txEnv);
  updateCol('budgets', budEnv);
  updateCol('goals', goalEnv);
  updateCol('bills', billEnv);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/rotate`);
  }

  return {
    meta,
    envelopes: {
      accounts: accEnv,
      transactions: txEnv,
      budgets: budEnv,
      goals: goalEnv,
      bills: billEnv,
    },
  };
}
