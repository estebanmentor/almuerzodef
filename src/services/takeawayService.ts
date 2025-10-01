
'use server';

import { adminDb } from '@/lib/firebase-admin';
import type { TakeawayOrder } from '@/data-model/firestore-data-model';
import { collection, query, where, getDocs, doc, getDoc, Timestamp } from 'firebase/firestore';

/**
 * Fetches all takeaway orders for a given user.
 * @param userId - The ID of the user.
 * @returns A promise that resolves to an array of TakeawayOrder objects.
 */
export async function getTakeawayOrdersForUser(userId: string): Promise<TakeawayOrder[]> {
    if (!userId) {
        return [];
    }

    try {
        const ordersRef = collection(adminDb, 'takeawayOrders');
        
        const q = query(ordersRef, where('userId', '==', userId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return [];
        }

        const orders: TakeawayOrder[] = querySnapshot.docs.map(doc => {
            const data = doc.data();
            // Convert Firestore Timestamps to JS Dates
            const timestamps: TakeawayOrder['timestamps'] = {
                placedAt: (data.timestamps.placedAt as Timestamp).toDate(),
            };
            if (data.timestamps.confirmedAt) timestamps.confirmedAt = (data.timestamps.confirmedAt as Timestamp).toDate();
            if (data.timestamps.readyAt) timestamps.readyAt = (data.timestamps.readyAt as Timestamp).toDate();
            if (data.timestamps.pickedUpAt) timestamps.pickedUpAt = (data.timestamps.pickedUpAt as Timestamp).toDate();
            if (data.timestamps.cancelledAt) timestamps.cancelledAt = (data.timestamps.cancelledAt as Timestamp).toDate();

            return {
                ...data,
                id: doc.id,
                pickupTime: (data.pickupTime as Timestamp).toDate(),
                timestamps,
            } as TakeawayOrder;
        });

        // Sort by placement date, newest first
        return orders.sort((a, b) => b.timestamps.placedAt.getTime() - a.timestamps.placedAt.getTime());

    } catch (error) {
        console.error("Error fetching takeaway orders for user:", error);
        throw new Error("Failed to retrieve user's takeaway orders.");
    }
}


/**
 * Fetches a single takeaway order by its ID.
 * This is used for the public order view page.
 * @param orderId - The ID of the order.
 * @returns A promise that resolves to the TakeawayOrder object or null if not found.
 */
export async function getTakeawayOrderById(orderId: string): Promise<TakeawayOrder | null> {
    if (!orderId) {
        return null;
    }
    try {
        const docRef = doc(adminDb, 'takeawayOrders', orderId);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            return null;
        }

        const data = docSnap.data();
        if (!data) return null;

        // Convert Firestore Timestamps to JS Dates
        const timestamps: TakeawayOrder['timestamps'] = {
            placedAt: (data.timestamps.placedAt as Timestamp).toDate(),
        };
        if (data.timestamps.confirmedAt) timestamps.confirmedAt = (data.timestamps.confirmedAt as Timestamp).toDate();
        if (data.timestamps.readyAt) timestamps.readyAt = (data.timestamps.readyAt as Timestamp).toDate();
        if (data.timestamps.pickedUpAt) timestamps.pickedUpAt = (data.timestamps.pickedUpAt as Timestamp).toDate();
        if (data.timestamps.cancelledAt) timestamps.cancelledAt = (data.timestamps.cancelledAt as Timestamp).toDate();

        return {
            ...data,
            id: docSnap.id,
            pickupTime: (data.pickupTime as Timestamp).toDate(),
            timestamps,
        } as TakeawayOrder;

    } catch (error) {
        console.error(`Error fetching takeaway order ${orderId}:`, error);
        throw new Error("Failed to retrieve takeaway order.");
    }
}
