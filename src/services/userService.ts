
'use server';

import { adminDb } from '@/lib/firebase-admin';
import type { User } from '@/data-model/firestore-data-model';
import { doc, getDoc } from 'firebase/firestore';

/**
 * Fetches a user's profile from the 'users' collection in Firestore.
 * @param userId - The UID of the user to fetch.
 * @returns A promise that resolves to the user's profile data, or null if not found.
 */
export async function getUserProfile(userId: string): Promise<Partial<User> | null> {
    if (!userId) {
        console.warn("getUserProfile called without a userId.");
        return null;
    }
    try {
        const userRef = doc(adminDb, 'users', userId);
        const docSnap = await getDoc(userRef);

        if (!docSnap.exists()) {
            console.warn(`User profile not found in Firestore for UID: ${userId}`);
            return null;
        }
        
        const data = docSnap.data() as User;

        return {
            ...data,
            displayName: data.displayName || `${data.firstName} ${data.lastName}`.trim(),
        };
    } catch (error) {
        console.error(`Error fetching user profile for UID ${userId}:`, error);
        throw new Error("Failed to retrieve user profile from database.");
    }
}
