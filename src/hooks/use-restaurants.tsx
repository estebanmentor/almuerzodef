
"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useMemo,
    type PropsWithChildren,
} from 'react';
import { useAuth } from './use-auth';
import type { Restaurant } from '@/data-model/firestore-data-model';
import { getRestaurantsFromCache, updateRestaurantFavorites, getRestaurantDetails, updateDailyMenuSubscription } from '@/services/restaurantService';


// --- TYPES ---

interface RestaurantContextType {
    allRestaurants: Restaurant[];
    loading: boolean;
    error: Error | null;
    userLocation: GeolocationCoordinates | null;
    diagnosticData: { totalDocsInDB: number; filteredCount: number; } | null,
    getRestaurantById: (id: string) => Restaurant | undefined;
    isFavorite: (restaurantId: string) => boolean;
    updateFavoriteStatus: (restaurantId: string, isFavorite: boolean) => Promise<void>;
    isSubscribedToDailyMenu: (restaurantId: string) => boolean;
    updateDailyMenuSubscriptionStatus: (restaurantId: string, isSubscribed: boolean) => Promise<void>;
    getHydratedRestaurant: (restaurant: Restaurant) => Promise<Restaurant>;
}

type RestaurantFetchMode = 'all' | 'nearby';

interface RestaurantProviderProps extends PropsWithChildren {
    fetchMode?: RestaurantFetchMode;
}


// --- CONTEXT ---

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

// --- PROVIDER ---

export function RestaurantProvider({ children, fetchMode = 'nearby' }: RestaurantProviderProps) {
    const { userId } = useAuth();
    const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const [userLocation, setUserLocation] = useState<GeolocationCoordinates | null>(null);
    const [diagnosticData, setDiagnosticData] = useState<{ totalDocsInDB: number, filteredCount: number } | null>(null);
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
    const [dailyMenuSubs, setDailyMenuSubs] = useState<Set<string>>(new Set());


     // Load favorites from localStorage on initial render
    useEffect(() => {
        if (userId) {
            const storedFavorites = localStorage.getItem(`favorites_${userId}`);
            if (storedFavorites) {
                setFavoriteIds(new Set(JSON.parse(storedFavorites)));
            }
            const storedSubscriptions = localStorage.getItem(`dailyMenuSubs_${userId}`);
            if (storedSubscriptions) {
                setDailyMenuSubs(new Set(JSON.parse(storedSubscriptions)));
            }
        }
    }, [userId]);

    // Fetch user location
    useEffect(() => {
        const mockLocation: GeolocationCoordinates = {
            latitude: -33.4178,
            longitude: -70.6065,
            accuracy: 100,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
        };
        setUserLocation(mockLocation);
    }, []);

    // Main data fetching effect
    useEffect(() => {
        const fetchRestaurants = async () => {
            if (fetchMode === 'nearby' && !userLocation) {
                return; // Wait for location if in nearby mode.
            }
    
            setLoading(true);
            setError(null);
    
            try {
                const locationArg = fetchMode === 'nearby' ? userLocation : null;
                const { restaurants: fetchedRestaurants, totalDocsInDB, filteredCount } = await getRestaurantsFromCache(locationArg, fetchMode);
                
                setAllRestaurants(fetchedRestaurants);
                
                setDiagnosticData({
                    totalDocsInDB: totalDocsInDB,
                    filteredCount: filteredCount || 0,
                });
                
                if (userId) {
                    const initialFavorites = new Set<string>();
                    const initialSubscriptions = new Set<string>();
                    fetchedRestaurants.forEach(r => {
                        if (r.favoriteOfUserIds?.includes(userId)) {
                            initialFavorites.add(r.id);
                        }
                        if (r.dailyMenuSubscriberIds?.includes(userId)) {
                            initialSubscriptions.add(r.id);
                        }
                    });
                    setFavoriteIds(prev => new Set([...Array.from(prev), ...Array.from(initialFavorites)]));
                    setDailyMenuSubs(prev => new Set([...Array.from(prev), ...Array.from(initialSubscriptions)]));
                }
    
            } catch (e: any) {
                console.error("Error in restaurant provider:", e);
                setError(e);
            } finally {
                setLoading(false);
            }
        };
    
        fetchRestaurants();
    }, [userId, userLocation, fetchMode]);
    

    const getRestaurantById = useCallback((id: string) => {
        return allRestaurants.find(r => r.id === id);
    }, [allRestaurants]);

    const updateFavoriteStatus = useCallback(async (restaurantId: string, isFavorite: boolean) => {
        if (!userId) {
            throw new Error("User must be logged in to manage favorites.");
        }
        
        const newFavoriteIds = new Set(favoriteIds);
        if (isFavorite) {
            newFavoriteIds.add(restaurantId);
        } else {
            newFavoriteIds.delete(restaurantId);
        }
        setFavoriteIds(newFavoriteIds);
        localStorage.setItem(`favorites_${userId}`, JSON.stringify(Array.from(newFavoriteIds)));
        
        try {
            await updateRestaurantFavorites(restaurantId, userId, isFavorite);
        } catch (error) {
            const revertedIds = new Set(favoriteIds);
            if (isFavorite) {
                revertedIds.delete(restaurantId);
            } else {
                revertedIds.add(restaurantId);
            }
            setFavoriteIds(revertedIds);
            localStorage.setItem(`favorites_${userId}`, JSON.stringify(Array.from(revertedIds)));
            throw error;
        }

    }, [userId, favoriteIds]);

    const isFavorite = useCallback((restaurantId: string) => {
        return favoriteIds.has(restaurantId);
    }, [favoriteIds]);

    const isSubscribedToDailyMenu = useCallback((restaurantId: string) => {
        return dailyMenuSubs.has(restaurantId);
    }, [dailyMenuSubs]);

    const updateDailyMenuSubscriptionStatus = useCallback(async (restaurantId: string, isSubscribed: boolean) => {
        if (!userId) {
            throw new Error("User must be logged in to manage subscriptions.");
        }

        const newSubIds = new Set(dailyMenuSubs);
        if (isSubscribed) {
            newSubIds.add(restaurantId);
        } else {
            newSubIds.delete(restaurantId);
        }
        setDailyMenuSubs(newSubIds);
        localStorage.setItem(`dailyMenuSubs_${userId}`, JSON.stringify(Array.from(newSubIds)));

        try {
            await updateDailyMenuSubscription(restaurantId, userId, isSubscribed);
        } catch (error) {
            const revertedIds = new Set(dailyMenuSubs);
            if (isSubscribed) {
                revertedIds.delete(restaurantId);
            } else {
                revertedIds.add(restaurantId);
            }
            setDailyMenuSubs(revertedIds);
            localStorage.setItem(`dailyMenuSubs_${userId}`, JSON.stringify(Array.from(revertedIds)));
            throw error;
        }
    }, [userId, dailyMenuSubs]);
    
     const getHydratedRestaurant = useCallback(async (restaurant: Restaurant): Promise<Restaurant> => {
        // If the restaurant already has a menu, it's likely hydrated.
        if (restaurant.menu && restaurant.promotions) {
            return restaurant;
        }
        
        const cachedRestaurant = allRestaurants.find(r => r.id === restaurant.id);
        if (cachedRestaurant && cachedRestaurant.menu) {
            return cachedRestaurant;
        }

        // Fetch details and merge them.
        const { menu, promotions } = await getRestaurantDetails(restaurant.id);
        const hydrated: Restaurant = { ...restaurant, menu, promotions };

        // Also update the main list with this hydrated data to avoid re-fetching
        setAllRestaurants(prev => 
            prev.map(r => r.id === restaurant.id ? hydrated : r)
        );
        return hydrated;
    }, [allRestaurants]);

    const value = useMemo(() => ({
        allRestaurants,
        loading,
        error,
        userLocation,
        diagnosticData,
        getRestaurantById,
        isFavorite,
        updateFavoriteStatus,
        isSubscribedToDailyMenu,
        updateDailyMenuSubscriptionStatus,
        getHydratedRestaurant,
    }), [allRestaurants, loading, error, userLocation, diagnosticData, getRestaurantById, isFavorite, updateFavoriteStatus, isSubscribedToDailyMenu, updateDailyMenuSubscriptionStatus, getHydratedRestaurant]);

    return (
        <RestaurantContext.Provider value={value}>
            {children}
        </RestaurantContext.Provider>
    );
}

// --- HOOK ---

export const useRestaurants = () => {
    const context = useContext(RestaurantContext);
    if (context === undefined) {
        throw new Error("useRestaurants must be used within a RestaurantProvider");
    }
    return context;
};
