
"use client";

import { PageHeader } from "@/components/app/page-header";
import type { Restaurant } from "@/data-model/firestore-data-model";
import { RestaurantCard } from "@/components/app/restaurant-card";
import { RestaurantModal } from "@/components/app/restaurant-modal";
import { DiscoverFilters, type FiltersState, type SortState } from "@/components/app/discover-filters";
import { useState, useMemo, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { getOpenStatus } from "@/lib/restaurant-utils";
import { RestaurantProvider, useRestaurants } from "@/hooks/use-restaurants";
import { RestaurantCardSkeleton } from "@/components/app/restaurant-card-skeleton";
import { useSearchParams, useRouter } from "next/navigation";


function DiscoverPageContent() {
    const { allRestaurants: initialRestaurants, loading: loadingHook, error: hookError, diagnosticData, getHydratedRestaurant } = useRestaurants();
    const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

    const router = useRouter();
    const searchParams = useSearchParams();
    const fromOrganize = searchParams.get('from') === 'organize';

    const handleCardClick = async (restaurant: Restaurant) => {
        // Always open the modal, regardless of where the user came from.
        const hydratedRestaurant = await getHydratedRestaurant(restaurant);
        setSelectedRestaurant(hydratedRestaurant);
    };

    const filteredAndSortedRestaurants = useMemo(() => {
        let processedRestaurants = [...initialRestaurants];

        // Apply filters
        processedRestaurants = processedRestaurants.filter(r => {
            // Search filter
            if (filters.search) {
                const searchTerm = filters.search.toLowerCase();
                if (!r.name.toLowerCase().includes(searchTerm) && !r.cuisine.toLowerCase().includes(searchTerm)) {
                    return false;
                }
            }
            // Price level filter
            if (filters.price.length > 0 && r.priceLevel && !filters.price.includes(r.priceLevel)) {
                return false;
            }
            // Open Now filter
            if (filters.openNow) {
                const status = getOpenStatus(r.operatingHours);
                if (status.status === 'cerrado') return false;
            }
            // Cuisine filter
            if (filters.cuisine.length > 0 && !filters.cuisine.includes(r.cuisine)) {
                return false;
            }
            // Payment filter
            if (filters.payment.length > 0 && r.paymentMethods && !filters.payment.some(p => r.paymentMethods!.includes(p))) {
                 return false;
            }
            // Features filter
            if (filters.features.length > 0) {
                const hasFeature = filters.features.some(feature => {
                    if (feature === 'sponsored' && r.isSponsored) return true;
                    if (feature === 'featured' && r.isFeatured) return true;
                    if (feature === 'new' && r.isNew) return true;
                    return false;
                });
                if (!hasFeature) return false;
            }
            // Services filter
            if (filters.services.length > 0 && !filters.services.some(s => r.availableServices.includes(s as any))) {
                return false;
            }
            return true;
        });

        // Apply sorting
        processedRestaurants.sort((a, b) => {
            let compare = 0;
            switch (sort.by) {
                case 'rating':
                    compare = (b.rating?.google ?? 0) - (a.rating?.google ?? 0);
                    break;
                case 'price':
                    compare = (a.priceLevel ?? 99) - (b.priceLevel ?? 99);
                    break;
                case 'distance':
                default:
                    compare = (a.distance ?? 99) - (b.distance ?? 99);
                    break;
            }
            return sort.order === 'asc' ? compare : -compare;
        });

        return processedRestaurants;
    }, [initialRestaurants, filters, sort]);
    
    const [filters, setFilters] = useState<FiltersState>({
        search: '',
        price: [],
        openNow: false,
        cuisine: [],
        payment: [],
        features: [],
        services: [],
    });
    const [sort, setSort] = useState<SortState>({ by: 'distance', order: 'asc' });

    if (hookError) {
        return (
            <div className="space-y-8 pt-8 text-center">
                <PageHeader title="Error al Cargar Restaurantes" />
                <p className="text-destructive">{hookError.message}</p>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-8 pt-8">
                <PageHeader
                    title="Descubrir Restaurantes"
                    description={!loadingHook ? `Mostrando ${filteredAndSortedRestaurants.length} de ${diagnosticData?.totalDocsInDB ?? 0} restaurantes. Usa los filtros para refinar tu búsqueda.` : 'Buscando restaurantes cerca de ti...'}
                />
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {loadingHook ? (
                        Array.from({ length: 8 }).map((_, index) => <RestaurantCardSkeleton key={index} />)
                    ) : filteredAndSortedRestaurants.length > 0 ? (
                         filteredAndSortedRestaurants.map((restaurant) => (
                            <RestaurantCard 
                                key={restaurant.id} 
                                restaurant={restaurant}
                                onClick={() => handleCardClick(restaurant)}
                            />
                        ))
                    ) : (
                         <div className="text-center py-16 col-span-full">
                            <p className="text-lg text-muted-foreground">No se encontraron restaurantes que coincidan con tu búsqueda.</p>
                        </div>
                    )}
                </div>
            </div>
            
            <DiscoverFilters 
                allRestaurants={initialRestaurants}
                currentFilters={filters}
                onFiltersChange={setFilters}
                currentSort={sort}
                onSortChange={setSort}
            />

            {selectedRestaurant && (
                <RestaurantModal
                    restaurant={selectedRestaurant}
                    isOpen={!!selectedRestaurant}
                    onClose={() => setSelectedRestaurant(null)}
                />
            )}
        </>
    );
}

function DiscoverPageWrapper() {
    return (
        <Suspense fallback={<div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
            <DiscoverPageContent />
        </Suspense>
    )
}

export default function DiscoverPage() {
    return (
        <RestaurantProvider fetchMode="nearby">
            <DiscoverPageWrapper />
        </RestaurantProvider>
    )
}
