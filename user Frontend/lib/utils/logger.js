/**
 * Logger Utility
 * Centralized logging with different log levels
 */

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Logger object with different log levels
 */
export const logger = {
  /**
   * Log info messages
   * @param {...any} args - Arguments to log
   */
  info: (...args) => {
    if (isDevelopment) {
      // console.log(...args);
    }
  },

  /**
   * Log warning messages
   * @param {...any} args - Arguments to log
   */
  warn: (...args) => {
    if (isDevelopment) {
      // console.warn(...args);
    }
  },

  /**
   * Log error messages
   * @param {...any} args - Arguments to log
   */
  error: (...args) => {
    // console.error(...args);
  },

  /**
   * Log debug messages
   * @param {...any} args - Arguments to log
   */
  debug: (...args) => {
    if (isDevelopment) {
      // console.debug(...args);
    }
  },
};

