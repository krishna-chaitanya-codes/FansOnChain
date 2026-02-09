import { Injectable } from '@nestjs/common';

/**
 * Temporary storage for KYC references and pre-signup user data
 * Maps reference → { email, status, userData, createdAt }
 * In production, consider using Redis for persistence
 */
export interface PreSignupUserData {
  firstName?: string;
  lastName?: string;
  username?: string;
  walletAddress?: string;
  networkType?: string;
  role?: string;
  password?: string; // Hashed password
  referredBy?: string;
  termsAccepted?: boolean;
  country?: string;
}

interface KycReferenceData {
  email: string;
  status?: string;
  userData?: PreSignupUserData;
  createdAt: Date;
}

@Injectable()
export class KycReferenceStorageService {
  // In-memory storage: reference → { email, status, userData, createdAt }
  // In production, use Redis or database
  private readonly storage = new Map<string, KycReferenceData>();

  /**
   * Store reference → email mapping
   */
  storeReference(reference: string, email: string): void {
                this.storage.set(reference, {
      email,
      createdAt: new Date(),
    });
      }

  /**
   * Store pre-signup user data linked to reference
   */
  storeUserData(reference: string, userData: PreSignupUserData): void {
    const entry = this.storage.get(reference);
    if (entry) {
      entry.userData = userData;
    } else {
      // If reference doesn't exist, this shouldn't happen
      // Reference should be created first via storeReference()
      // But handle gracefully - create entry without email (will be set later)
      this.storage.set(reference, {
        email: '', // Will be set when reference is properly stored
        userData,
        createdAt: new Date(),
      });
    }
  }

  /**
   * Store user data by email (for cases where reference not yet available)
   * Links user data to the most recent reference for that email
   */
  storeUserDataByEmail(email: string, userData: PreSignupUserData): void {
    // Find most recent reference by email
    let mostRecentEntry: { reference: string; entry: KycReferenceData } | null = null;
    
    for (const [reference, entry] of this.storage.entries()) {
      if (entry.email === email) {
        if (!mostRecentEntry || entry.createdAt > mostRecentEntry.entry.createdAt) {
          mostRecentEntry = { reference, entry };
        }
      }
    }
    
    if (mostRecentEntry && !mostRecentEntry.entry.userData) {
      mostRecentEntry.entry.userData = userData;
    }
    // If no reference found, data will be linked when reference is created via storeUserData
  }

  /**
   * Get email by reference
   */
  getEmailByReference(reference: string): string | null {
    const entry = this.storage.get(reference);
    return entry?.email || null;
  }

  /**
   * Get user data by reference
   */
  getUserDataByReference(reference: string): PreSignupUserData | null {
    const entry = this.storage.get(reference);
    return entry?.userData || null;
  }

  /**
   * Update reference status
   */
  updateStatus(reference: string, status: string): void {
    const entry = this.storage.get(reference);
    if (entry) {
      entry.status = status;
    }
  }

  /**
   * Get reference details (email, status, userData)
   */
  getReference(reference: string): KycReferenceData | null {
    return this.storage.get(reference) || null;
  }

  /**
   * Clean up old references (older than 24 hours)
   * Call this periodically in production
   */
  cleanupOldReferences(): void {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    for (const [reference, entry] of this.storage.entries()) {
      if (entry.createdAt < oneDayAgo) {
        this.storage.delete(reference);
      }
    }
  }
}

