
'use server';

import { adminDb } from '@/lib/firebase-admin';
import type { Restaurant, MenuItem, Promotion, PaymentMethod, RestaurantStaticData, RestaurantDynamicData } from '@/data-model/firestore-data-model';
import { RESTAURANTS_COLLECTION } from '@/lib/constants';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, arrayRemove, documentId } from "firebase/firestore";
import { getStaticRestaurantsFromCache, getTotalDocsInDb } from '@/lib/restaurant-cache';

export interface RestaurantServiceResponse {
    restaurants: Restaurant[];
    totalDocsInDB: number;
    filteredCount?: number;
}

// --- Helper Functions ---

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export async function getRestaurantsFromCache(
    location: { latitude: number; longitude: number; } | null,
    fetchMode: 'all' | 'nearby'
): Promise<RestaurantServiceResponse> {
    await getTotalDocsInDb(); // Ensures cache is populated
    const allStaticRestaurants = await getStaticRestaurantsFromCache();
    const totalDocsInDB = allStaticRestaurants.length;

    // Strategy 1: For pages like Favorites or the AI Assistant that need a full list WITH dynamic data.
    if (fetchMode === 'all') {
        const activeRestaurants = allStaticRestaurants.filter(r => r.isActive);
        const restaurantIds = activeRestaurants.map(r => r.id);

        const dynamicDataMap = new Map<string, RestaurantDynamicData>();
        const batches = [];
        for (let i = 0; i < restaurantIds.length; i += 30) {
            const batchIds = restaurantIds.slice(i, i + 30);
            const q = query(collection(adminDb, RESTAURANTS_COLLECTION), where(documentId(), 'in', batchIds));
            batches.push(getDocs(q));
        }

        const snapshots = await Promise.all(batches);
        snapshots.forEach(snapshot => {
            snapshot.forEach(doc => {
                const data = doc.data();
                dynamicDataMap.set(doc.id, {
                    isActive: data.isActive ?? true,
                    maxUsers: data.maxUsers || 1,
                    operatingHours: data.operatingHours || [],
                    rating: data.rating || { google: 0, userCount: 0 },
                    paymentMethods: data.paymentMethods || [],
                    isSponsored: data.isSponsored ?? false,
                    isFeatured: data.isFeatured ?? false,
                    isNew: data.isNew ?? false,
                    priceLevel: data.priceLevel || 1,
                    availableServices: data.availableServices || [],
                    favoriteOfUserIds: data.favoriteOfUserIds || [],
                    dailyMenuSubscriberIds: data.dailyMenuSubscriberIds || [],
                    // Menu and promotions will be fetched on demand
                });
            });
        });
        
        const mergedRestaurants = activeRestaurants.map(staticData => {
            const dynamicData = dynamicDataMap.get(staticData.id);
            return { ...staticData, ...(dynamicData || {}) };
        }).filter(r => r.isActive);

        // Fetch menus and promotions for all these restaurants
        const hydratedRestaurants = await Promise.all(mergedRestaurants.map(async (restaurant) => {
            const { menu, promotions } = await getRestaurantDetails(restaurant.id);
            return {
                ...restaurant,
                menu,
                promotions,
            };
        }));
        
        return { restaurants: hydratedRestaurants as Restaurant[], totalDocsInDB, filteredCount: hydratedRestaurants.length };
    }

    // If nearby mode is requested but no location is provided, return empty.
    if (!location) {
        return { restaurants: [], totalDocsInDB, filteredCount: 0 };
    }

    // Strategy 2: For location-based pages like Discover.
    const nearbyStaticRestaurants = allStaticRestaurants
        .filter(r => r.isActive)
        .map(restaurant => ({
            ...restaurant,
            distance: getDistanceFromLatLonInKm(
                location.latitude,
                location.longitude,
                restaurant.location.lat,
                restaurant.location.lon
            ),
        }))
        .filter(r => r.distance <= 2.5);

    if (nearbyStaticRestaurants.length === 0) {
        return { restaurants: [], totalDocsInDB, filteredCount: 0 };
    }
    
    const nearbyRestaurantIds = nearbyStaticRestaurants.map(r => r.id);
    const dynamicDataMap = new Map<string, RestaurantDynamicData>();
    
    const batches = [];
    for (let i = 0; i < nearbyRestaurantIds.length; i += 30) {
        const batchIds = nearbyRestaurantIds.slice(i, i + 30);
        const q = query(collection(adminDb, RESTAURANTS_COLLECTION), where(documentId(), 'in', batchIds));
        batches.push(getDocs(q));
    }
    
    const snapshots = await Promise.all(batches);
    snapshots.forEach(snapshot => {
        snapshot.forEach(doc => {
            const data = doc.data();
            dynamicDataMap.set(doc.id, {
                isActive: data.isActive ?? true,
                maxUsers: data.maxUsers || 1,
                operatingHours: data.operatingHours || [],
                rating: data.rating || { google: 0, userCount: 0 },
                paymentMethods: data.paymentMethods || [],
                isSponsored: data.isSponsored ?? false,
                isFeatured: data.isFeatured ?? false,
                isNew: data.isNew ?? false,
                priceLevel: data.priceLevel || 1,
                availableServices: data.availableServices || [],
                favoriteOfUserIds: data.favoriteOfUserIds || [],
                dailyMenuSubscriberIds: data.dailyMenuSubscriberIds || [],
            });
        });
    });

    const mergedRestaurants = nearbyStaticRestaurants.map(staticData => {
        const dynamicData = dynamicDataMap.get(staticData.id);
        const fallbackDynamic: Partial<RestaurantDynamicData> = { isActive: false, priceLevel: 1 };
        return { ...staticData, ...(dynamicData || fallbackDynamic) };
    }).filter(r => r.isActive);

    mergedRestaurants.sort((a, b) => {
        if (a.isSponsored && !b.isSponsored) return -1;
        if (!a.isSponsored && b.isSponsored) return 1;
        return a.distance - b.distance;
    });

    return {
        restaurants: mergedRestaurants as Restaurant[],
        totalDocsInDB,
        filteredCount: mergedRestaurants.length
    };
}


/**
 * Fetches details for a single restaurant, including menu and promotions.
 * This is used to "hydrate" a restaurant object on demand.
 * @param restaurantId - The ID of the restaurant to fetch details for.
 * @returns A promise that resolves to the menu and promotions.
 */
export async function getRestaurantDetails(restaurantId: string): Promise<{ menu: MenuItem[], promotions: Promotion[] }> {
    try {
        const menuRef = collection(adminDb, RESTAURANTS_COLLECTION, restaurantId, 'menu');
        const promotionsRef = collection(adminDb, RESTAURANTS_COLLECTION, restaurantId, 'promotions');
        
        const menuSnapshot = await getDocs(menuRef);
        const promotionsSnapshot = await getDocs(promotionsRef);

        const menu: MenuItem[] = menuSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuItem));
        const promotions: Promotion[] = promotionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Promotion));

        return { menu, promotions };
    } catch (error) {
        console.error(`Error fetching details for restaurant ${restaurantId}:`, error);
        throw new Error('Failed to fetch restaurant details.');
    }
}


export async function getPaymentMethods(): Promise<PaymentMethod[]> {
    const snapshot = await getDocs(collection(adminDb, 'paymentMethods'));
    if (snapshot.empty) return [];
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentMethod));
}

export async function getAvailableDiscounts(): Promise<Promotion[]> {
    // This is not efficient, but for the seed data it's fine.
    // In a real app, discounts would be their own top-level collection.
    const q = query(collection(adminDb, RESTAURANTS_COLLECTION), where('isActive', '==', true));
    const restaurantsSnapshot = await getDocs(q);
    if (restaurantsSnapshot.empty) return [];

    const allPromotions: Promotion[] = [];
    for (const doc of restaurantsSnapshot.docs) {
        const promotionsSnapshot = await getDocs(collection(doc.ref, 'promotions'));
        promotionsSnapshot.forEach(promoDoc => {
            allPromotions.push({ id: promoDoc.id, ...promoDoc.data() } as Promotion);
        });
    }

    // Return unique promotions by sponsor
    const uniquePromos = new Map<string, Promotion>();
    allPromotions.forEach(promo => {
        if (!uniquePromos.has(promo.sponsor)) {
            uniquePromos.set(promo.sponsor, promo);
        }
    });

    return Array.from(uniquePromos.values());
}

export async function updateRestaurantFavorites(restaurantId: string, userId: string, isFavorite: boolean): Promise<void> {
    if (!userId) {
        throw new Error("User ID is required to update favorites.");
    }
    const restaurantRef = doc(adminDb, RESTAURANTS_COLLECTION, restaurantId);
    try {
        if (isFavorite) {
            await updateDoc(restaurantRef, {
                favoriteOfUserIds: arrayUnion(userId)
            });
        } else {
            await updateDoc(restaurantRef, {
                favoriteOfUserIds: arrayRemove(userId)
            });
        }
    } catch (error) {
        console.error(`Failed to update favorite status for restaurant ${restaurantId}:`, error);
        throw new Error("Could not update favorite status in database.");
    }
}

/**
 * Updates the daily menu subscription status for a user on a specific restaurant.
 * @param restaurantId - The ID of the restaurant.
 * @param userId - The ID of the user.
 * @param isSubscribed - Whether the user is subscribing or unsubscribing.
 */
export async function updateDailyMenuSubscription(restaurantId: string, userId: string, isSubscribed: boolean): Promise<void> {
    if (!userId) {
        throw new Error("User ID is required to update subscriptions.");
    }
    const restaurantRef = doc(adminDb, RESTAURANTS_COLLECTION, restaurantId);
    try {
        if (isSubscribed) {
            await updateDoc(restaurantRef, {
                dailyMenuSubscriberIds: arrayUnion(userId)
            });
        } else {
            await updateDoc(restaurantRef, {
                dailyMenuSubscriberIds: arrayRemove(userId)
            });
        }
    } catch (error) {
        console.error(`Failed to update daily menu subscription for restaurant ${restaurantId}:`, error);
        throw new Error("Could not update subscription status in database.");
    }
}

/**
 * Fetches restaurants that offer takeaway service, including their full menu.
 * @param location - The user's location to find nearby restaurants.
 * @returns A promise that resolves to an array of fully hydrated Restaurant objects.
 */
export async function getTakeawayRestaurants(location: { latitude: number, longitude: number }): Promise<Restaurant[]> {
    try {
        // Step 1: Get all active restaurants with 'Para llevar' service
        const q = query(collection(adminDb, RESTAURANTS_COLLECTION),
            where('availableServices', 'array-contains', 'Para llevar'),
            where('isActive', '==', true)
        );
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            return [];
        }

        // Step 2: Filter by location (within 2.5km)
        const nearbyRestaurants = querySnapshot.docs.map(doc => {
            const data = doc.data() as Restaurant;
            const distance = getDistanceFromLatLonInKm(
                location.latitude,
                location.longitude,
                data.location.lat,
                data.location.lon
            );
            return { ...data, id: doc.id, distance };
        }).filter(r => r.distance <= 2.5);

        if (nearbyRestaurants.length === 0) {
            return [];
        }

        // Step 3: Fetch menu details for each nearby restaurant
        const hydratedRestaurants = await Promise.all(nearbyRestaurants.map(async (restaurant) => {
            const { menu, promotions } = await getRestaurantDetails(restaurant.id);
            // Filter menu for takeaway availability
            const takeawayMenu = menu.filter(item => item.availableForTakeaway);
            return {
                ...restaurant,
                menu: takeawayMenu,
                promotions,
                // also include subscriber list
                dailyMenuSubscriberIds: restaurant.dailyMenuSubscriberIds || []
            };
        }));
        
        // Step 4: Filter out restaurants that have no takeaway items after fetching
        const finalRestaurants = hydratedRestaurants.filter(r => r.menu && r.menu.length > 0);

        // Step 5: Sort by distance
        finalRestaurants.sort((a, b) => a.distance - b.distance);

        return finalRestaurants;
    } catch (error) {
        console.error("Error fetching takeaway restaurants:", error);
        // In case of error, return an empty array to avoid crashing the client.
        return [];
    }
}
