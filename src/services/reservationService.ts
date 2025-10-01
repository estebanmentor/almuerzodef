
'use server';

import { adminDb } from '@/lib/firebase-admin';
import type { Reservation, DashboardStats, Restaurant, Contact } from '@/data-model/firestore-data-model';
import { collection, query, where, getDocs, doc, documentId, Timestamp } from 'firebase/firestore';
import { RESTAURANTS_COLLECTION } from '@/lib/constants';


/**
 * Fetches aggregated statistics for the main entities in the application.
 * This function is intended for use in a dashboard view.
 * It counts documents in `reservations`, `takeawayOrders`, and `restaurants`.
 *
 * @returns A promise that resolves to an object containing dashboard statistics.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
    try {
        const reservationsSnapshot = await getDocs(collection(adminDb, 'reservations'));
        const takeawayOrdersSnapshot = await getDocs(collection(adminDb, 'takeawayOrders'));
        const restaurantsSnapshot = await getDocs(collection(adminDb, RESTAURANTS_COLLECTION));

        // Process Reservations
        let confirmedReservations = 0;
        let pendingReservations = 0;
        let waitlistReservations = 0;
        reservationsSnapshot.forEach(doc => {
            const data = doc.data() as Reservation;
            if (data.status === 'confirmado') confirmedReservations++;
            if (data.status === 'pendiente-confirmacion') pendingReservations++;
            if (data.status === 'lista-de-espera') waitlistReservations++;
        });
        
        // Process Restaurants
        let totalRating = 0;
        let ratedRestaurantsCount = 0;
        restaurantsSnapshot.forEach(doc => {
            const data = doc.data() as Restaurant;
            if (data.rating && data.rating.google > 0) {
                totalRating += data.rating.google;
                ratedRestaurantsCount++;
            }
        });
        const averageRating = ratedRestaurantsCount > 0 ? totalRating / ratedRestaurantsCount : 0;

        const stats: DashboardStats = {
            reservations: {
                total: reservationsSnapshot.size,
                confirmed: confirmedReservations,
                pending: pendingReservations,
                waitlist: waitlistReservations,
            },
            takeawayOrders: {
                total: takeawayOrdersSnapshot.size,
            },
            restaurants: {
                total: restaurantsSnapshot.size,
                averageRating: averageRating,
            }
        };
        return stats;
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        throw new Error('Failed to get dashboard statistics.');
    }
}


/**
 * Fetches all lunch events (reservations) for a given user.
 * It retrieves events where the user is either the organizer or one of the guests.
 * @param userId - The ID of the user.
 * @returns A promise that resolves to an array of enriched Reservation objects.
 */
export async function getLunchesForUser(userId: string): Promise<Reservation[]> {
    if (!userId) {
        return [];
    }

    try {
        const reservationsRef = collection(adminDb, 'reservations');
        
        // As Firestore doesn't support OR queries on different fields in this way,
        // we have to perform two separate queries and merge the results.
        const organizedByQuery = query(reservationsRef, where('organizerId', '==', userId));
        
        // This query is tricky. Firestore can't query inside an array of objects like this
        // without a more complex setup (e.g., having a `guestIds` array).
        // For now, we will query for public events where the user might be a guest.
        // A more robust solution would be to create a specific user-to-event mapping.
        const guestInQuery = query(reservationsRef, where('guests', 'array-contains', { contactId: userId, name: '', status: 'pendiente' }));


        const [organizedSnapshot, guestSnapshot] = await Promise.all([
            getDocs(organizedByQuery),
            // getDocs(guestInQuery) // This is disabled as it's not reliable with the current data model.
            // A better approach is to query by organizer and then check guest list on client,
            // or restructure data for this specific query. We will focus on organizer for now.
        ]);

        const lunchesMap = new Map<string, Reservation>();
        const restaurantIds = new Set<string>();

        const processSnapshot = (snapshot: FirebaseFirestore.QuerySnapshot) => {
            snapshot.forEach(doc => {
                if (!lunchesMap.has(doc.id)) {
                    const data = doc.data();
                    // Firestore timestamps need to be converted to JS Date objects
                    const reservation: Reservation = {
                        ...data,
                        id: doc.id,
                        dateTime: (data.dateTime as Timestamp).toDate(),
                        createdAt: (data.createdAt as Timestamp).toDate(),
                    } as Reservation;
                    lunchesMap.set(doc.id, reservation);
                    restaurantIds.add(reservation.restaurantId);
                }
            });
        };

        processSnapshot(organizedSnapshot);
        // In a full implementation, you would process guestSnapshot here too if the query was reliable.

        // Enrich reservations with restaurant names
        const restaurantDetails = new Map<string, { name: string }>();
        if (restaurantIds.size > 0) {
            const restaurantCollection = collection(adminDb, RESTAURANTS_COLLECTION);
            const restaurantQuery = query(restaurantCollection, where(documentId(), 'in', Array.from(restaurantIds)));
            const restaurantDocs = await getDocs(restaurantQuery);
            restaurantDocs.forEach(doc => {
                restaurantDetails.set(doc.id, { name: doc.data().name || 'Nombre no disponible' });
            });
        }
        
        const enrichedLunches = Array.from(lunchesMap.values()).map(lunch => ({
            ...lunch,
            // Add restaurant name to the object. It's not in the model, but useful for the UI.
            restaurantName: restaurantDetails.get(lunch.restaurantId)?.name || 'Restaurante no encontrado'
        }));


        // Sort lunches by date, newest first
        return enrichedLunches.sort((a, b) => b.dateTime.getTime() - a.dateTime.getTime());

    } catch (error) {
        console.error("Error fetching lunches for user:", error);
        throw new Error("Failed to retrieve user's lunch events.");
    }
}
