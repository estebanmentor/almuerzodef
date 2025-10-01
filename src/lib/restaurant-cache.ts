
'use server';

import type { Restaurant, RestaurantStaticData, RestaurantDynamicData } from '@/data-model/firestore-data-model';
import { adminDb } from '@/lib/firebase-admin';
import { RESTAURANTS_COLLECTION } from './constants';
import { collection, getDocs } from 'firebase/firestore';

// --- Two-Layer Cache Implementation ---

// Cache for data that rarely changes (name, location, etc.)
let staticRestaurantCache: Map<string, RestaurantStaticData> = new Map();
let staticCacheLastPopulated: number = 0;
const STATIC_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours


/**
 * Populates the static data cache from Firestore.
 * This should run infrequently as this data rarely changes.
 */
export async function populateStaticDataCache(force: boolean = false): Promise<void> {
  const now = Date.now();
  if (!force && staticCacheLastPopulated > 0 && now - staticCacheLastPopulated < STATIC_CACHE_TTL_MS) {
    console.log('Static restaurant cache is still fresh. Skipping population.');
    return;
  }

  console.log('Populating STATIC restaurant cache from Firestore...');
  try {
    const snapshot = await getDocs(collection(adminDb, RESTAURANTS_COLLECTION));
    const newCache: Map<string, RestaurantStaticData> = new Map();

    snapshot.forEach(doc => {
      const data = doc.data();
      const staticData: RestaurantStaticData = {
        id: doc.id,
        name: data.name || 'Sin nombre',
        description: data.description || '',
        phone: data.phone,
        address: data.address || {},
        location: data.location || { lat: 0, lon: 0 },
        imageUrl: data.imageUrl || '',
        imageHint: data.imageHint,
        cuisine: data.cuisine || 'Variada',
        capacity: data.capacity || [],
        policies: data.policies || { noShowPolicyMinutes: 0, acceptsOnlineReservations: false },
        // We include a few key dynamic fields that might be useful even in 'all' mode.
        isActive: data.isActive ?? true,
        availableServices: data.availableServices || [],
      };
      newCache.set(doc.id, staticData);
    });

    staticRestaurantCache = newCache;
    staticCacheLastPopulated = now;
    console.log(`Static cache populated with ${staticRestaurantCache.size} restaurants.`);
  } catch (error) {
    console.error("Failed to populate static restaurant cache:", error);
    throw error;
  }
}


/**
 * Returns a copy of the restaurants from the static cache.
 * @returns A promise that resolves to an array of RestaurantStaticData objects.
 */
export async function getStaticRestaurantsFromCache(): Promise<RestaurantStaticData[]> {
    await populateStaticDataCache();
    return Array.from(staticRestaurantCache.values());
}

export async function getTotalDocsInDb(): Promise<number> {
    if (staticRestaurantCache.size === 0) {
        await populateStaticDataCache();
    }
    return staticRestaurantCache.size;
}
