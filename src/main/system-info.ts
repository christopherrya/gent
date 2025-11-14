/**
 * Secure System Information Service
 * 
 * Security principles (similar to hyperlink.ai):
 * 1. Minimal surface area - only expose what's needed
 * 2. Read-only access - no system modifications
 * 3. Sanitized data - return only safe, necessary information
 * 4. Type-safe - explicit interfaces prevent injection
 * 5. No raw OS access from renderer - all via IPC
 */

export interface SystemDateTime {
  date: string; // ISO 8601 format: "2025-11-13"
  time: string; // 24-hour format: "17:52:30"
  timezone: string; // e.g., "America/Los_Angeles"
  timestamp: number; // Unix timestamp (milliseconds)
  dayOfWeek: string; // e.g., "Thursday"
}

export interface SystemInfo {
  platform: 'darwin' | 'win32' | 'linux';
  arch: string;
  version: string;
}

export class SystemInfoService {
  /**
   * Get current date and time
   * Returns sanitized, formatted data only
   */
  getDateTime(): SystemDateTime {
    const now = new Date();
    const timestamp = now.getTime();
    
    // Format date as ISO 8601 (YYYY-MM-DD)
    const date = now.toISOString().split('T')[0];
    
    // Format time as 24-hour (HH:MM:SS)
    const time = now.toTimeString().split(' ')[0];
    
    // Get timezone (e.g., "America/Los_Angeles")
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    // Get day of week
    const dayOfWeek = now.toLocaleDateString('en-US', { weekday: 'long' });
    
    return {
      date,
      time,
      timezone,
      timestamp,
      dayOfWeek,
    };
  }

  /**
   * Get basic system information
   * Returns minimal, safe platform info only
   */
  getSystemInfo(): SystemInfo {
    return {
      platform: process.platform as 'darwin' | 'win32' | 'linux',
      arch: process.arch,
      version: process.getSystemVersion(),
    };
  }
}

