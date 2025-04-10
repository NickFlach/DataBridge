/**
 * Persistent Storage Module
 * 
 * This module provides utility functions for storing and retrieving data
 * from various persistent storage options (localStorage, IndexedDB)
 * to ensure data availability during network outages or service disruptions.
 */

// Storage keys
const STORAGE_KEYS = {
  MAP_MARKERS: 'situational_map_markers',
  SECURED_MESSAGES: 'secured_messages',
  ENCRYPTION_KEYS: 'encryption_keys',
  USER_PREFERENCES: 'user_preferences',
  LAST_AUTH_STATE: 'last_auth_state',
  CACHED_OPERATIONAL_DATA: 'cached_operational_data',
  INDUSTRIAL_ZONES: 'industrial_zones',
};

// Type definitions for stored data
export interface StoredData<T> {
  data: T;
  timestamp: number;
  version: string;
  source: 'local' | 'server';
}

export interface PersistenceOptions {
  expiration?: number; // Time in milliseconds before data is considered stale
  version?: string; // Version of the data format
  encrypt?: boolean; // Whether to encrypt the data before storing
}

const DEFAULT_OPTIONS: PersistenceOptions = {
  expiration: 24 * 60 * 60 * 1000, // 24 hours
  version: '1.0',
  encrypt: false
};

/**
 * Basic encryption/decryption for sensitive data
 * Note: This is a simple implementation. For production use, consider a proper encryption library.
 */
const encryptData = (data: string): string => {
  // Simple XOR encryption with a fixed key for demo purposes
  const key = "industrial-automation-secure-key-123";
  let result = '';
  for (let i = 0; i < data.length; i++) {
    result += String.fromCharCode(data.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
};

const decryptData = (encryptedData: string): string => {
  try {
    const key = "industrial-automation-secure-key-123";
    const decoded = atob(encryptedData);
    let result = '';
    for (let i = 0; i < decoded.length; i++) {
      result += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  } catch (e) {
    console.error('Decryption error:', e);
    return '';
  }
};

/**
 * Store data in localStorage with metadata
 */
export const storeData = <T>(key: string, data: T, options: PersistenceOptions = DEFAULT_OPTIONS): boolean => {
  try {
    const storedData: StoredData<T> = {
      data,
      timestamp: Date.now(),
      version: options.version || DEFAULT_OPTIONS.version!,
      source: 'local'
    };
    
    let serializedData = JSON.stringify(storedData);
    
    // Encrypt if needed
    if (options.encrypt) {
      serializedData = encryptData(serializedData);
    }
    
    localStorage.setItem(key, serializedData);
    return true;
  } catch (error) {
    console.error(`Failed to store data for key "${key}":`, error);
    return false;
  }
};

/**
 * Retrieve data from localStorage with validation
 */
export const retrieveData = <T>(key: string, options: PersistenceOptions = DEFAULT_OPTIONS): T | null => {
  try {
    const serializedData = localStorage.getItem(key);
    
    if (!serializedData) {
      return null;
    }
    
    // Decrypt if needed
    const dataToProcess = options.encrypt ? decryptData(serializedData) : serializedData;
    
    if (!dataToProcess) {
      return null;
    }
    
    const storedData: StoredData<T> = JSON.parse(dataToProcess);
    
    // Check version compatibility
    if (storedData.version !== options.version && options.version) {
      console.warn(`Data version mismatch for key "${key}". Expected ${options.version}, got ${storedData.version}`);
      // Still return the data, but log a warning
    }
    
    // Check if data is stale
    if (options.expiration) {
      const currentTime = Date.now();
      const dataAge = currentTime - storedData.timestamp;
      
      if (dataAge > options.expiration) {
        console.warn(`Data for key "${key}" is stale. Age: ${dataAge}ms, Max: ${options.expiration}ms`);
        return null;
      }
    }
    
    return storedData.data;
  } catch (error) {
    console.error(`Failed to retrieve data for key "${key}":`, error);
    return null;
  }
};

/**
 * Update existing stored data with partial new data
 */
export const updateData = <T>(key: string, partialData: Partial<T>, options: PersistenceOptions = DEFAULT_OPTIONS): boolean => {
  try {
    const existingData = retrieveData<T>(key, options);
    if (!existingData) {
      return false;
    }
    
    const updatedData = { ...existingData, ...partialData };
    return storeData<T>(key, updatedData, options);
  } catch (error) {
    console.error(`Failed to update data for key "${key}":`, error);
    return false;
  }
};

/**
 * Clear data for a specific key
 */
export const clearData = (key: string): boolean => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Failed to clear data for key "${key}":`, error);
    return false;
  }
};

/**
 * Clear all stored data
 */
export const clearAllData = (): boolean => {
  try {
    localStorage.clear();
    return true;
  } catch (error) {
    console.error('Failed to clear all data:', error);
    return false;
  }
};

/**
 * Check if data exists and is valid for a key
 */
export const hasValidData = (key: string, options: PersistenceOptions = DEFAULT_OPTIONS): boolean => {
  return retrieveData(key, options) !== null;
};

// Export storage keys for consistent usage
export { STORAGE_KEYS };