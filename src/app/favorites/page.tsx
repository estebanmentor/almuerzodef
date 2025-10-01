
"use client";

import { useState, useMemo } from "react";
import { PageHeader } from "@/components/app/page-header";
import type { Restaurant } from "@/data-model/firestore-data-model";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, Loader2, Mail, Heart } from "lucide-react";
import { RestaurantProvider, useRestaurants } from "@/hooks/use-restaurants";
import { RestaurantCard } from "@/components/app/restaurant-card";
import { RestaurantModal } from "@/components/app/restaurant-modal";
import { RestaurantCardSkeleton } from "@/components/app/restaurant-card-skeleton";

function FavoritesPageContent() {
  const { allRestaurants, loading, isFavorite, isSubscribedToDailyMenu, getHydratedRestaurant } = useRestaurants({ fetchMode: "all" });
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  const favoriteRestaurants = useMemo(() => {
    return allRestaurants.filter(r => isFavorite(r.id));
  }, [allRestaurants, isFavorite]);

  const subscribedRestaurants = useMemo(() => {
    return allRestaurants.filter(r => isSubscribedToDailyMenu(r.id));
  }, [allRestaurants, isSubscribedToDailyMenu]);

  const handleCardClick = async (restaurant: Restaurant) => {
    const hydratedRestaurant = await getHydratedRestaurant(restaurant);
    setSelectedRestaurant(hydratedRestaurant);
  };
  
  const isLoading = loading;

  const renderRestaurantGrid = (restaurants: Restaurant[], emptyTitle: string, emptyDescription: string) => {
    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, index) => <RestaurantCardSkeleton key={index} />)}
            </div>
        );
    }
    if (restaurants.length === 0) {
        return (
            <div className="text-center py-12 col-span-full space-y-4 border-2 border-dashed rounded-lg">
                <p className="text-lg font-semibold">{emptyTitle}</p>
                <p className="text-sm text-muted-foreground">{emptyDescription}</p>
                <Button asChild>
                    <Link href="/discover">
                        <Search className="mr-2 h-4 w-4" />
                        Descubrir Restaurantes
                    </Link>
                </Button>
            </div>
        );
    }
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {restaurants.map((restaurant) => (
                <RestaurantCard 
                    key={restaurant.id} 
                    restaurant={restaurant}
                    onClick={() => handleCardClick(restaurant)}
                />
            ))}
        </div>
    );
  };

  return (
    <>
      <div className="space-y-8 pt-8">
        <PageHeader
          title="Mis Lugares"
          description="Gestiona tus restaurantes preferidos y suscripciones."
        />
        
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold tracking-tight font-headline mb-4 flex items-center gap-2"><Heart className="h-6 w-6 text-red-500"/> Mis Restaurantes Favoritos</h2>
                {renderRestaurantGrid(
                    favoriteRestaurants,
                    "Aún no tienes ningún restaurante favorito.",
                    "¡Explora y encuentra tus próximos lugares preferidos!"
                )}
            </div>
            
            <div>
                 <h2 className="text-2xl font-bold tracking-tight font-headline mb-4 flex items-center gap-2"><Mail className="h-6 w-6 text-blue-500"/> Mis Suscripciones al Menú Diario</h2>
                 {renderRestaurantGrid(
                    subscribedRestaurants,
                    "No estás suscrito a ningún menú diario.",
                    "Ve a la sección 'Pedir para Llevar' para suscribirte."
                 )}
            </div>
        </div>
      </div>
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


export default function FavoritesPage() {
    return (
        <RestaurantProvider fetchMode="all">
            <FavoritesPageContent />
        </RestaurantProvider>
    )
}
