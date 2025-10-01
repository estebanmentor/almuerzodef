
"use client";

import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Clock, Heart, Mail, Loader2 } from "lucide-react";
import type { Restaurant } from "@/data-model/firestore-data-model";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getOpenStatus } from "@/lib/restaurant-utils";
import { Button } from "../ui/button";
import { useRestaurants } from "@/hooks/use-restaurants";
import { useToast } from "@/hooks/use-toast";


type RestaurantCardProps = {
  restaurant: Restaurant;
  onClick: () => void;
  hideOrganizeButton?: boolean; // New optional prop
};

const formatAddress = (address: Restaurant['address']) => {
    if (!address) return "Dirección no disponible";
    const { street, number, commune } = address;
    return `${street} ${number}, ${commune}`;
}

const renderPriceLevel = (level: number) => {
    return (
      <div className="flex text-primary">
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className={cn(i < level ? 'opacity-100' : 'opacity-30')}>$</span>
        ))}
      </div>
    );
};

export function RestaurantCard({ restaurant, onClick, hideOrganizeButton = false }: RestaurantCardProps) {
  const [isImageLoading, setIsImageLoading] = useState(true);
  const { isFavorite, updateFavoriteStatus, isSubscribedToDailyMenu, updateDailyMenuSubscriptionStatus } = useRestaurants();
  const { toast } = useToast();
  const [isFavoriting, setIsFavoriting] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  
  const { name, cuisine, imageUrl, imageHint, address, priceLevel, rating, operatingHours } = restaurant;
  
  const openStatus = getOpenStatus(operatingHours);
  const favorite = isFavorite(restaurant.id);
  const subscribed = isSubscribedToDailyMenu(restaurant.id);

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent the card's onClick from firing
    if (isFavoriting) return;

    setIsFavoriting(true);
    const newFavoriteStatus = !favorite;
    
    try {
        await updateFavoriteStatus(restaurant.id, newFavoriteStatus);
        toast({
            title: newFavoriteStatus ? "Añadido a Favoritos" : "Eliminado de Favoritos",
            description: `${restaurant.name} ha sido ${newFavoriteStatus ? 'añadido a' : 'eliminado de'} tus favoritos.`
        });
    } catch (error) {
        console.error("Failed to update favorite status:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar el estado de favorito." });
    } finally {
        setIsFavoriting(false);
    }
  };

  const toggleSubscription = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSubscribing) return;

    setIsSubscribing(true);
    const newSubscribedStatus = !subscribed;

    try {
        await updateDailyMenuSubscriptionStatus(restaurant.id, newSubscribedStatus);
        toast({
            title: newSubscribedStatus ? "¡Suscripción Activada!" : "Suscripción Cancelada",
            description: `Recibirás (o no) el menú diario de ${restaurant.name} por email.`,
        });
    } catch (error) {
        console.error("Failed to update subscription status:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar la suscripción." });
    } finally {
        setIsSubscribing(false);
    }
  };


  return (
    <Card className="overflow-hidden flex flex-col h-full hover:shadow-xl transition-shadow duration-300 cursor-pointer" onClick={onClick}>
      <CardHeader className="p-0">
        <div className="relative h-40 w-full">
            {isImageLoading && <Skeleton className="absolute inset-0 h-full w-full" />}
            <Image
              src={imageUrl}
              alt={`Photo of ${name}`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              style={{ objectFit: 'cover' }}
              className={cn("w-full h-full transition-opacity duration-300", isImageLoading ? "opacity-0" : "opacity-100")}
              data-ai-hint={imageHint}
              onLoad={() => setIsImageLoading(false)}
            />
            <div className="absolute top-2 right-2 flex gap-2">
              <Button 
                  variant="secondary" 
                  size="icon" 
                  className="rounded-full h-9 w-9 bg-white/80 backdrop-blur-sm hover:bg-white"
                  onClick={toggleSubscription}
                  disabled={isSubscribing}
                >
                    {isSubscribing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className={cn("h-4 w-4", subscribed ? "text-blue-500 fill-blue-500" : "text-gray-500")} />
                    )}
                    <span className="sr-only">Suscribirse al menú diario</span>
                </Button>
              <Button 
                variant="secondary" 
                size="icon" 
                className="rounded-full h-9 w-9 bg-white/80 backdrop-blur-sm hover:bg-white"
                onClick={toggleFavorite}
                disabled={isFavoriting}
              >
                  {isFavoriting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Heart className={cn("h-4 w-4", favorite ? "text-red-500 fill-red-500" : "text-gray-500")} />
                  )}
                  <span className="sr-only">Añadir a favoritos</span>
              </Button>
            </div>
            {openStatus.status !== 'desconocido' && (
                <Badge 
                    variant={openStatus.status === 'abierto' ? 'default' : 'destructive'} 
                    className={cn(
                        "absolute bottom-2 left-2",
                        openStatus.status === 'abierto' && 'bg-green-600 text-white',
                        openStatus.status === 'cierra-pronto' && 'bg-yellow-500 text-black',
                        openStatus.status === 'cerrado' && 'bg-destructive/80'
                    )}
                >
                    <Clock className="h-3 w-3 mr-1.5" />
                    {openStatus.message}
                </Badge>
            )}
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow flex flex-col">
        <CardTitle className="text-xl font-headline mb-1">{name}</CardTitle>
        <CardDescription className="text-sm mb-2">{formatAddress(address)}</CardDescription>
        
        <div className="mt-auto pt-2 flex justify-between items-center text-sm">
            <Badge variant="outline">{cuisine}</Badge>
            <div className="flex items-center gap-3">
                <div className="font-semibold">{renderPriceLevel(priceLevel)}</div>
                <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span className="font-bold">{rating?.google.toFixed(1) || 'N/A'}</span>
                    <span className="text-muted-foreground">({rating?.userCount || 0})</span>
                </div>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
