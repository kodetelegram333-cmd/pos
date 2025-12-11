import { Product, Sale, ImportBatch, Expense } from '../types';

const DB_NAME = 'AbrPosDB';
const DB_VERSION = 2; // Incremented version to add expenses store
const STORES = {
  PRODUCTS: 'products',
  SALES: 'sales',
  IMPORTS: 'importBatches',
  EXPENSES: 'expenses'
};

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.PRODUCTS)) {
        db.createObjectStore(STORES.PRODUCTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SALES)) {
        db.createObjectStore(STORES.SALES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.IMPORTS)) {
        db.createObjectStore(STORES.IMPORTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.EXPENSES)) {
        db.createObjectStore(STORES.EXPENSES, { keyPath: 'id' });
      }
    };
  });
};

export const dbService = {
  getAll: async <T>(storeName: 'products' | 'sales' | 'importBatches' | 'expenses'): Promise<T[]> => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        });
    } catch (e) {
        console.error("DB Error", e);
        return [];
    }
  },

  add: async <T>(storeName: 'products' | 'sales' | 'importBatches' | 'expenses', item: T): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(item); // put updates if exists
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  bulkAdd: async <T>(storeName: 'products' | 'sales' | 'importBatches' | 'expenses', items: T[]): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      
      items.forEach(item => {
        store.put(item);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  },

  delete: async (storeName: 'products' | 'sales' | 'importBatches' | 'expenses', id: string): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  bulkDelete: async (storeName: 'products' | 'sales' | 'importBatches' | 'expenses', ids: string[]): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      
      ids.forEach(id => {
        store.delete(id);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
};