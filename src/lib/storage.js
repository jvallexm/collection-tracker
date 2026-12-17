import { openDatabase } from './db.js';

/**
 * Reads the saved collection for a set from IndexedDB.
 * Returns an empty object if nothing has been saved yet or if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @returns {Promise<Object>} Collection map of cardId → quantity.
 */
export async function loadCollection(setCode) {
  try {
    const db = await openDatabase();
    return (await db.get('collections', setCode)) ?? {};
  } catch {
    return {};
  }
}

/**
 * Writes the current collection for a set to IndexedDB so it persists across page reloads.
 * Silently does nothing if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @param {Object} collection - Collection map of cardId → quantity to persist.
 * @returns {Promise<void>}
 */
export async function saveCollection(setCode, collection) {
  try {
    const db = await openDatabase();
    await db.put('collections', collection, setCode);
  } catch {
    // Database unavailable; tracking keeps working in memory.
  }
}

/**
 * Reads the cached card list for a set from IndexedDB.
 * Returns null if nothing has been cached yet or if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @returns {Promise<Object[]|null>} Array of normalized card objects, or null on a cache miss.
 */
export async function loadCards(setCode) {
  try {
    const db = await openDatabase();
    return (await db.get('cards', setCode)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Removes the cached card list for a set from IndexedDB so the next fetch hits the network.
 * Silently does nothing if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @returns {Promise<void>}
 */
export async function deleteCards(setCode) {
  try {
    const db = await openDatabase();
    await db.delete('cards', setCode);
  } catch {
    // Database unavailable; cache entry may persist but will be overwritten on next save.
  }
}

/**
 * Writes the card list for a set to IndexedDB so future loads skip the network.
 * Silently does nothing if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @param {Object[]} cards - Array of normalized card objects to cache.
 * @returns {Promise<void>}
 */
export async function saveCards(setCode, cards) {
  try {
    const db = await openDatabase();
    await db.put('cards', cards, setCode);
  } catch {
    // Database unavailable; app still works with in-memory data.
  }
}

/**
 * Reads a user config value from IndexedDB.
 * Returns null if the key has no saved value or if the database errors.
 * @param {string} key - Config key, e.g. "theme".
 * @returns {Promise<*>} The saved value, or null on a miss.
 */
export async function loadConfig(key) {
  try {
    const db = await openDatabase();
    return (await db.get('config', key)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Writes a user config value to IndexedDB so it persists across sessions.
 * Silently does nothing if the database errors.
 * @param {string} key - Config key, e.g. "theme".
 * @param {*} value - Value to persist.
 * @returns {Promise<void>}
 */
export async function saveConfig(key, value) {
  try {
    const db = await openDatabase();
    await db.put('config', value, key);
  } catch {
    // Database unavailable; preference is not persisted.
  }
}

/**
 * Reads a partially-fetched card list for a set from IndexedDB.
 * Used by SellModal to avoid re-fetching individual cards that were batch-loaded earlier
 * but don't have a full set cache yet.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @returns {Promise<Object[]|null>} Partial card array, or null on a cache miss.
 */
export async function loadPartialCards(setCode) {
  try {
    const db = await openDatabase();
    return (await db.get('cards', `partial:${setCode}`)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Writes a partial card list for a set to IndexedDB so future SellModal opens skip re-fetching.
 * Stored under a "partial:" key prefix to distinguish from full set caches.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @param {Object[]} cards - Normalized card objects to cache.
 * @returns {Promise<void>}
 */
export async function savePartialCards(setCode, cards) {
  try {
    const db = await openDatabase();
    await db.put('cards', cards, `partial:${setCode}`);
  } catch {
    // Database unavailable; partial cache will be re-fetched next time.
  }
}

/**
 * Removes every entry from the collections store, effectively wiping the entire collection.
 * @returns {Promise<void>}
 */
export async function clearAllCollections() {
  try {
    const db = await openDatabase();
    await db.clear('collections');
  } catch {
    // Database unavailable; silently swallow so callers can continue.
  }
}

/**
 * Returns all set codes that have a saved collection in IndexedDB.
 * Used to enumerate every set the user has ever tracked cards for.
 * @returns {Promise<string[]>} Array of set codes, e.g. ["ktk", "eld"].
 */
export async function loadAllCollectionKeys() {
  try {
    const db = await openDatabase();
    return await db.getAllKeys('collections');
  } catch {
    return [];
  }
}

/**
 * Reads cached MTGJSON token cards for a set from IndexedDB.
 * Returns null on a cache miss or database error.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @returns {Promise<{ id: string, name: string, number: string }[]|null>}
 */
export async function loadTokenCards(setCode) {
  try {
    const db = await openDatabase();
    return (await db.get('tokens', setCode)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Writes processed MTGJSON token cards for a set to IndexedDB.
 * Silently does nothing if the database errors.
 * @param {string} setCode - Three-letter set code, e.g. "ktk".
 * @param {{ id: string, name: string, number: string }[]} tokens
 * @returns {Promise<void>}
 */
export async function saveTokenCards(setCode, tokens) {
  try {
    const db = await openDatabase();
    await db.put('tokens', tokens, setCode);
  } catch {}
}
