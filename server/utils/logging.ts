/**
 * Enhanced Logging Configuration
 * 
 * This module provides secure, configurable logging for the application.
 * It helps prevent sensitive data leakage while providing useful diagnostic information.
 */

import { isProduction } from './environment';

// Log levels
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4
}

// Current log level based on environment
const CURRENT_LOG_LEVEL = isProduction ? LogLevel.INFO : LogLevel.DEBUG;

/**
 * Secure logger that sanitizes sensitive data
 * @param level Log level
 * @param message Message to log
 * @param data Optional data to include
 */
export function secureLog(level: LogLevel, message: string, data?: any) {
  // Skip if log level is below current threshold
  if (level < CURRENT_LOG_LEVEL) return;
  
  // Sanitize any data before logging
  const sanitizedData = data ? sanitizeData(data) : undefined;
  
  switch (level) {
    case LogLevel.DEBUG:
      if (!isProduction) console.debug(`[DEBUG] ${message}`, sanitizedData);
      break;
    case LogLevel.INFO:
      console.log(`[INFO] ${message}`, sanitizedData);
      break;
    case LogLevel.WARN:
      console.warn(`[WARN] ${message}`, sanitizedData);
      break;
    case LogLevel.ERROR:
      console.error(`[ERROR] ${message}`, sanitizedData);
      break;
  }
}

/**
 * Sanitize data to remove sensitive information
 * @param data Data to sanitize
 * @returns Sanitized data
 */
function sanitizeData(data: any): any {
  if (!data) return data;
  
  // For strings, mask sensitive patterns
  if (typeof data === 'string') {
    // Mask access codes, passwords, etc.
    return data
      .replace(/(password["':]\s*)[^"'\s,;}{]+/gi, '$1********')
      .replace(/(access[_-]?code["':]\s*)[^"'\s,;}{]+/gi, '$1****')
      .replace(/(api[_-]?key["':]\s*)[^"'\s,;}{]+/gi, '$1********');
  }
  
  // For arrays, sanitize each element
  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item));
  }
  
  // For objects, sanitize each property
  if (typeof data === 'object') {
    const sanitized: any = {};
    
    for (const [key, value] of Object.entries(data)) {
      // Skip sensitive fields entirely
      if (['password', 'apiKey', 'secret', 'token', 'key'].includes(key.toLowerCase())) {
        sanitized[key] = '********';
      } 
      // Mask access code but keep format for debugging
      else if (key.toLowerCase() === 'accesscode') {
        const strValue = String(value);
        sanitized[key] = strValue.length > 2 ? 
          `${strValue.substring(0, 2)}${'*'.repeat(strValue.length - 2)}` : 
          '****';
      }
      // Recursively sanitize other fields
      else {
        sanitized[key] = sanitizeData(value);
      }
    }
    
    return sanitized;
  }
  
  // Return primitive values as is
  return data;
}

// Convenience methods
export const debug = (message: string, data?: any) => secureLog(LogLevel.DEBUG, message, data);
export const info = (message: string, data?: any) => secureLog(LogLevel.INFO, message, data);
export const warn = (message: string, data?: any) => secureLog(LogLevel.WARN, message, data);
export const error = (message: string, data?: any) => secureLog(LogLevel.ERROR, message, data);
