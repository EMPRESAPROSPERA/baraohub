import { debug } from '@/core/modules/debug-control';

const DB_NAME = "wa-live";
const STORE = "messages";
const MEDIA_STORE = "decrypted-media";
const DB_VERSION = 3; // 👈 bump para adicionar store de mídia

export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      
      // Store de mensagens
      const exists = db.objectStoreNames.contains(STORE);
      const os = exists ? req.transaction!.objectStore(STORE)
                        : db.createObjectStore(STORE, { keyPath: "msgId" });

      if (!os.indexNames.contains("byTs")) os.createIndex("byTs", "waTs");
      if (!os.indexNames.contains("byJid")) os.createIndex("byJid", "remoteJid");
      if (!os.indexNames.contains("byJidTs")) os.createIndex("byJidTs", ["remoteJid", "waTs"]);
      
      // Store de mídia decriptada
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        const mediaStore = db.createObjectStore(MEDIA_STORE, { keyPath: "mediaUrl" });
        mediaStore.createIndex("byTimestamp", "timestamp");
        mediaStore.createIndex("byLastAccessed", "lastAccessed");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putMany(items: unknown[]) {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));

      for (const it of items) {
        const r = store.put(it); // upsert por msgId
        r.onerror = (e) => {
          // não rejeita a transação por item isolado, só loga
          console.warn("IDB put error:", (e as unknown).target?.error?.message, it?.msgId);
        };
      }
    });
  } finally {
    db.close();
  }
}

export async function getLatest(limit = 200) {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE, "readonly");
    const idx = tx.objectStore(STORE).index("byTs");
    const res: unknown[] = [];
    
    await new Promise<void>((resolve, reject) => {
      const cursor = idx.openCursor(null, "prev");
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (!c || res.length >= limit) {
          resolve();
          return;
        }
        res.push(c.value);
        c.continue();
      };
      cursor.onerror = () => reject(cursor.error);
    });
    
    return res;
  } finally {
    db.close();
  }
}

export async function getByJidDesc(jid: string, limit = 500) {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const useByJidTs = Array.from(store.indexNames).includes("byJidTs");
    const res: unknown[] = [];

    if (useByJidTs) {
      const idx = store.index("byJidTs");
      const range = IDBKeyRange.bound([jid, ""], [jid, "\uffff"]);
      await new Promise<void>((resolve, reject) => {
        const cur = idx.openCursor(range, "prev");
        cur.onerror = () => reject(cur.error);
        cur.onsuccess = () => {
          const c = cur.result;
          if (!c || res.length >= limit) return resolve();
          res.push(c.value);
          c.continue();
        };
      });
    } else {
      // fallback menos eficiente, mas funcional
      const idx = store.index("byTs");
      await new Promise<void>((resolve, reject) => {
        const cur = idx.openCursor(null, "prev");
        cur.onerror = () => reject(cur.error);
        cur.onsuccess = () => {
          const c = cur.result;
          if (!c || res.length >= limit) return resolve();
          if (c.value?.remoteJid === jid) res.push(c.value);
          c.continue();
        };
      });
    }

    return res;
  } finally {
    db.close();
  }
}

export async function clearAll() {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));
    });
  } finally {
    db.close();
  }
}

export async function clearByJid(jid: string) {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const index = store.index("byJid");
      
      const deleteRequest = index.openCursor(IDBKeyRange.only(jid));
      let deletedCount = 0;
      
      deleteRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          cursor.delete();
          deletedCount++;
          cursor.continue();
        }
      };
      
      tx.oncomplete = () => {
        debug.cache(`🗑️ Removidas ${deletedCount} mensagens para ${jid}`);
        resolve();
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));
    });
  } finally {
    db.close();
  }
}

export async function clearOldMessages(daysToKeep = 7) {
  const db = await openDB();
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const cutoffTimestamp = cutoffDate.toISOString();

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const index = store.index("byTs");
      
      const range = IDBKeyRange.upperBound(cutoffTimestamp);
      const request = index.openCursor(range);
      
      let deletedCount = 0;
      
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          cursor.delete();
          deletedCount++;
          cursor.continue();
        } else {
          debug.cache(`🗑️ Removidas ${deletedCount} mensagens antigas (mais de ${daysToKeep} dias)`);
          resolve();
        }
      };
      
      request.onerror = () => reject(request.error);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));
    });
  } finally {
    db.close();
  }
}

export async function getStorageStats() {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    
    const count = await new Promise<number>((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    
    // Estimar tamanho aproximado
    const estimatedSize = count * 1024; // ~1KB por mensagem (estimativa)
    
    return {
      messageCount: count,
      estimatedSizeMB: Math.round(estimatedSize / 1024 / 1024 * 100) / 100
    };
  } finally {
    db.close();
  }
}

// === Funções para mídia decriptada ===

interface DecryptedMediaRecord {
  mediaUrl: string; // URL original cifrada (chave primária)
  decryptedUrl: string; // Blob URL ou data URL descriptografada
  mimetype: string;
  size: number;
  timestamp: number; // quando foi descriptografada
  lastAccessed: number; // para LRU cleanup
}

export async function putDecryptedMedia(record: DecryptedMediaRecord) {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readwrite");
      const store = tx.objectStore(MEDIA_STORE);
      
      const updatedRecord = {
        ...record,
        lastAccessed: Date.now()
      };
      
      store.put(updatedRecord);
      
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));
    });
  } finally {
    db.close();
  }
}

export async function getDecryptedMedia(mediaUrl: string): Promise<DecryptedMediaRecord | null> {
  const db = await openDB();
  try {
    const record = await new Promise<DecryptedMediaRecord | null>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readwrite");
      const store = tx.objectStore(MEDIA_STORE);
      
      const request = store.get(mediaUrl);
      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          // Atualizar lastAccessed
          result.lastAccessed = Date.now();
          store.put(result);
        }
        resolve(result || null);
      };
      request.onerror = () => reject(request.error);
    });
    
    return record;
  } finally {
    db.close();
  }
}

export async function clearOldDecryptedMedia(maxAgeDays = 7, maxCount = 100) {
  const db = await openDB();
  try {
    const cutoffTime = Date.now() - (maxAgeDays * 24 * 60 * 60 * 1000);
    
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readwrite");
      const store = tx.objectStore(MEDIA_STORE);
      const index = store.index("byLastAccessed");
      
      let deletedCount = 0;
      let totalCount = 0;
      
      // Primeiro, contar total de registros
      const countRequest = store.count();
      countRequest.onsuccess = () => {
        totalCount = countRequest.result;
        
        // Se tem poucos registros, não limpar por idade, só por quantidade
        if (totalCount <= maxCount) {
          resolve();
          return;
        }
        
        // Deletar registros antigos ou excedentes
        const range = IDBKeyRange.upperBound(cutoffTime);
        const request = index.openCursor(range);
        
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor && (deletedCount < (totalCount - maxCount) || cursor.value.lastAccessed < cutoffTime)) {
            // Revogar blob URL se existir
            if (cursor.value.decryptedUrl?.startsWith('blob:')) {
              try {
                URL.revokeObjectURL(cursor.value.decryptedUrl);
              } catch {}
            }
            cursor.delete();
            deletedCount++;
            cursor.continue();
          } else {
            if (deletedCount > 0) {
              debug.cache(`🗑️ Limpeza de mídia: removidos ${deletedCount} registros antigos`);
            }
            resolve();
          }
        };
        
        request.onerror = () => reject(request.error);
      };
      countRequest.onerror = () => reject(countRequest.error);
      
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("tx aborted"));
    });
  } finally {
    db.close();
  }
}

export async function getMediaStorageStats() {
  const db = await openDB();
  try {
    const tx = db.transaction(MEDIA_STORE, "readonly");
    const store = tx.objectStore(MEDIA_STORE);
    
    const count = await new Promise<number>((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    
    // Estimar tamanho total
    let totalSize = 0;
    await new Promise<void>((resolve, reject) => {
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          totalSize += cursor.value.size || 0;
          cursor.continue();
        } else {
          resolve();
        }
      };
      request.onerror = () => reject(request.error);
    });
    
    return {
      mediaCount: count,
      totalSizeMB: Math.round(totalSize / 1024 / 1024 * 100) / 100
    };
  } finally {
    db.close();
  }
}

// Funções auxiliares removidas - usando API direta do IndexedDB

