/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Budget, Employee, WorkEvent, Transaction } from '../types';

const DB_NAME = 'gesso_manager_folder_db';
const STORE_NAME = 'handles';
const KEY_NAME = 'working_directory';

// Check if File System Access API is supported
export function isFileSystemSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

// Persist the DirectoryHandle in IndexedDB
export function saveHandleToIndexedDB(handle: any): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve();
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const putReq = store.put(handle, KEY_NAME);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      } catch (e) {
        reject(e);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

// Retrieve the DirectoryHandle from IndexedDB
export function getHandleFromIndexedDB(): Promise<any | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(KEY_NAME);
        getReq.onsuccess = () => resolve(getReq.result || null);
        getReq.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
}

// Clear the DirectoryHandle from IndexedDB
export function clearHandleFromIndexedDB(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve();
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const deleteReq = store.delete(KEY_NAME);
        deleteReq.onsuccess = () => resolve();
        deleteReq.onerror = () => reject(deleteReq.error);
      } catch (e) {
        reject(e);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

// Verify and request permissions for the DirectoryHandle
export async function verifyPermission(handle: any, readWrite: boolean): Promise<boolean> {
  try {
    const options: any = {};
    if (readWrite) {
      options.mode = 'readwrite';
    }
    if ((await handle.queryPermission(options)) === 'granted') {
      return true;
    }
    if ((await handle.requestPermission(options)) === 'granted') {
      return true;
    }
    return false;
  } catch (e) {
    console.error('Error verifying folder permission:', e);
    return false;
  }
}

// Write a file in the local folder
async function writeLocalFile(dirHandle: any, filename: string, content: string): Promise<void> {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

// Read a file from the local folder
async function readLocalFile(dirHandle: any, filename: string): Promise<string | null> {
  try {
    const fileHandle = await dirHandle.getFileHandle(filename);
    const file = await fileHandle.getFile();
    return await file.text();
  } catch (e) {
    return null;
  }
}

export interface FolderData {
  budgets?: Budget[];
  employees?: Employee[];
  events?: WorkEvent[];
  transactions?: Transaction[];
  companyName?: string;
  companyLogo?: string;
}

// Save all database tables directly into the selected folder as JSON files
export async function saveAllToFolder(
  dirHandle: any,
  data: FolderData
): Promise<void> {
  try {
    if (data.budgets) {
      await writeLocalFile(dirHandle, 'budgets.json', JSON.stringify(data.budgets, null, 2));
    }
    if (data.employees) {
      await writeLocalFile(dirHandle, 'employees.json', JSON.stringify(data.employees, null, 2));
    }
    if (data.events) {
      await writeLocalFile(dirHandle, 'events.json', JSON.stringify(data.events, null, 2));
    }
    if (data.transactions) {
      await writeLocalFile(dirHandle, 'transactions.json', JSON.stringify(data.transactions, null, 2));
    }
    
    // Save company info
    const companyInfo = {
      name: data.companyName || 'DrywallPro',
      logo: data.companyLogo || ''
    };
    await writeLocalFile(dirHandle, 'company.json', JSON.stringify(companyInfo, null, 2));
  } catch (e) {
    console.error('Failed to save data to local directory:', e);
    throw e;
  }
}

// Read all database tables from the selected folder
export async function readAllFromFolder(dirHandle: any): Promise<FolderData> {
  const result: FolderData = {};
  
  try {
    const budgetsRaw = await readLocalFile(dirHandle, 'budgets.json');
    if (budgetsRaw) {
      result.budgets = JSON.parse(budgetsRaw);
    }
    
    const employeesRaw = await readLocalFile(dirHandle, 'employees.json');
    if (employeesRaw) {
      result.employees = JSON.parse(employeesRaw);
    }

    const eventsRaw = await readLocalFile(dirHandle, 'events.json');
    if (eventsRaw) {
      result.events = JSON.parse(eventsRaw);
    }

    const transactionsRaw = await readLocalFile(dirHandle, 'transactions.json');
    if (transactionsRaw) {
      result.transactions = JSON.parse(transactionsRaw);
    }

    const companyRaw = await readLocalFile(dirHandle, 'company.json');
    if (companyRaw) {
      const company = JSON.parse(companyRaw);
      result.companyName = company.name;
      result.companyLogo = company.logo;
    }
  } catch (e) {
    console.error('Failed to read data from local directory:', e);
    throw e;
  }

  return result;
}
