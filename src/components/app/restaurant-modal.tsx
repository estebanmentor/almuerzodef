
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Restaurant, MenuItem, Promotion } from "@/data-model/firestore-data-model";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Star, MapPin, Tag, Utensils, CreditCard, Gift, Heart, Users, ShoppingBag, Loader2, Armchair, Phone } from 'lucide-react';
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useRouter } from 'next/navigation';
import { useRestaurants } from "@/hooks/use-restaurants";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface RestaurantModalProps {
  restaurant: Restaurant | null;
  isOpen: boolean;
  onClose: () => void;
}

const formatAddress = (address: Restaurant['address']) => {
    if (!address) return "Dirección no disponible";
    const { street, number, complementary, commune, region } = address;
    return `${street} ${number}${complementary ? `, ${complementary}` : ''}, ${commune}, ${region}`;
}

export function RestaurantModal({ restaurant, isOpen, onClose }: RestaurantModalProps) {
  const { updateFavoriteStatus, isFavorite } = useRestaurants();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isFavoriting, setIsFavoriting] = useState(false);
  
  // Details are now passed directly via the restaurant prop
  const menu = restaurant?.menu || [];
  const promotions = restaurant?.promotions || [];
  // We determine loading state based on whether menu/promotions are present
  const isLoadingDetails = !restaurant || (!restaurant.menu && !restaurant.promotions);


  useEffect(() => {
    // This effect can be used for logging or other side-effects when the modal opens,
    // but data fetching is no longer needed here.
    if (isOpen && restaurant) {
      console.log("Restaurant modal opened for:", restaurant.name);
    }
  }, [isOpen, restaurant]);


  if (!restaurant) return null;

  const favorite = isFavorite(restaurant.id);

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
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
  
  const handleSelectForTakeaway = () => {
      if (!restaurant || !menu.some(item => item.availableForTakeaway)) return;
      
      const featuredItem = menu.find(item => item.isFeatured && item.availableForTakeaway);
      const params = new URLSearchParams({
          restaurant: restaurant.name
      });
      if(featuredItem) {
        params.set('itemId', featuredItem.id);
      }

      router.push(`/take-away?${params.toString()}`);
  };

  const handleSelectForOrganize = () => {
    router.push(`/organize?restaurant=${encodeURIComponent(restaurant.name)}`);
    onClose();
  }

  const renderPriceLevel = (level: number) => {
    return (
      <div className="flex">
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className={cn('text-lg', i < level ? 'text-primary' : 'text-muted-foreground/50')}>$</span>
        ))}
      </div>
    );
  };
  
  const totalCapacity = restaurant.capacity.reduce((total, space) => total + space.chairs, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0">
        <ScrollArea className="max-h-[90vh]">
          <div className="relative h-64 w-full">
              <Image
                src={restaurant.imageUrl}
                alt={`Imagen de ${restaurant.name}`}
                fill
                style={{ objectFit: 'cover' }}
                className="rounded-t-lg"
                data-ai-hint={`${restaurant.cuisine} food`}
              />
              <Button 
                variant="secondary" 
                size="icon" 
                className="absolute top-4 right-4 rounded-full h-10 w-10 bg-white/80 backdrop-blur-sm hover:bg-white"
                onClick={toggleFavorite}
                disabled={isFavoriting}
              >
                  {isFavoriting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Heart className={cn("h-5 w-5", favorite ? "text-red-500 fill-red-500" : "text-gray-500")} />
                  )}
                  <span className="sr-only">Añadir a favoritos</span>
              </Button>
          </div>
          <div className="p-6">
            <DialogHeader className="text-left mb-4">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex-grow">
                      <DialogTitle className="text-3xl font-headline text-primary">{restaurant.name}</DialogTitle>
                      <DialogDescription className="text-lg">{restaurant.cuisine}</DialogDescription>
                  </div>
                   <div className="flex gap-2 shrink-0 w-full sm:w-auto">
                    {restaurant.availableServices.includes('Para servir') && (
                        <Button size="lg" className="flex-1 sm:flex-initial" onClick={handleSelectForOrganize}>
                            <Users className="mr-2 h-5 w-5" />
                            Organizar
                        </Button>
                    )}
                     {restaurant.availableServices.includes('Para llevar') && (
                        <Button size="lg" variant="outline" onClick={handleSelectForTakeaway} className="flex-1 sm:flex-initial">
                            <ShoppingBag className="mr-2 h-5 w-5" />
                            Pedir
                        </Button>
                    )}
                  </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                  {restaurant.isSponsored && <Badge variant="secondary" className="bg-primary/20 text-primary">Patrocinado</Badge>}
                  {restaurant.isFeatured && <Badge variant="secondary" className="bg-purple-200 text-purple-800">Destacado</Badge>}
              </div>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
              {/* Columna Izquierda - Info Principal */}
              <div className="lg:col-span-1 space-y-4">
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 mr-3 mt-1 text-primary shrink-0" />
                  <div>
                    <h3 className="font-semibold">Dirección</h3>
                    <p className="text-muted-foreground">{formatAddress(restaurant.address)} ({restaurant.distance?.toFixed(1)} km)</p>
                  </div>
                </div>
                {restaurant.phone && (
                    <div className="flex items-start">
                        <Phone className="h-5 w-5 mr-3 mt-1 text-primary shrink-0"/>
                        <div>
                            <h3 className="font-semibold">Teléfono</h3>
                            <p className="text-muted-foreground">{restaurant.phone}</p>
                        </div>
                    </div>
                )}
                 <div className="flex items-start">
                  <Armchair className="h-5 w-5 mr-3 mt-1 text-primary shrink-0" />
                  <div>
                    <h3 className="font-semibold">Capacidad ({totalCapacity} asientos)</h3>
                    <div className="text-muted-foreground">
                        {restaurant.capacity.map(c => `${c.space}: ${c.chairs}`).join(' / ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-start">
                  <Star className="h-5 w-5 mr-3 mt-1 text-primary shrink-0" />
                  <div>
                    <h3 className="font-semibold">Calificaciones</h3>
                    <p className="text-muted-foreground">
                        {restaurant.rating ? `Google: ${restaurant.rating.google} (${restaurant.rating.userCount} opiniones)` : 'No disponible'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <Tag className="h-5 w-5 mr-3 mt-1 text-primary shrink-0" />
                  <div>
                    <h3 className="font-semibold">Nivel de Precio</h3>
                    {renderPriceLevel(restaurant.priceLevel)}
                  </div>
                </div>
                {restaurant.paymentMethods && restaurant.paymentMethods.length > 0 && (
                  <div className="flex items-start">
                    <CreditCard className="h-5 w-5 mr-3 mt-1 text-primary shrink-0" />
                    <div>
                      <h3 className="font-semibold">Métodos de Pago</h3>
                      <p className="text-muted-foreground">{restaurant.paymentMethods.join(', ')}</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Columna Central - Promociones */}
              <div className="lg:col-span-1 space-y-4">
                <h3 className="text-lg font-headline font-semibold flex items-center"><Gift className="h-5 w-5 mr-2 text-primary"/> Promociones</h3>
                 {isLoadingDetails ? <Skeleton className="h-20 w-full" /> : promotions.length > 0 ? promotions.map((promo) => (
                   <div className="flex items-start" key={promo.id}>
                      <div className="pl-7">
                          <h3 className="font-semibold">{promo.sponsor}</h3>
                          <p className="text-muted-foreground">
                              {promo.amount}{promo.type === 'percentage' ? '%' : '$'} de descuento en {promo.appliesTo}.
                              {promo.description && ` ${promo.description}`}
                          </p>
                      </div>
                  </div>
                 )) : <div className="text-muted-foreground text-center pt-4 lg:pt-0">No hay promociones especiales por el momento.</div>}
              </div>

              {/* Columna Derecha - Menu */}
              <div className="lg:col-span-1">
                 <h3 className="text-lg font-headline font-semibold mb-2 flex items-center"><Utensils className="h-5 w-5 mr-2 text-primary"/> Menú</h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {isLoadingDetails ? (
                      <div className="space-y-3">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ) : menu.length > 0 ? menu.map((item) => (
                      <div key={item.id} className="p-3 bg-muted/50 rounded-lg flex gap-4">
                        {item.imageUrl && (
                          <div className="w-16 h-16 relative shrink-0">
                            <Image src={item.imageUrl} alt={item.name} fill style={{ objectFit: 'cover' }} className="rounded-md" data-ai-hint={item.imageHint || ''}/>
                          </div>
                        )}
                        <div className="flex-grow">
                          <div className="flex justify-between">
                            <h4 className="font-semibold">{item.name}</h4>
                            <div className="text-right">
                               <p className={`font-bold ${item.salePrice ? 'text-destructive' : 'text-foreground'}`}>
                                {item.salePrice ? `$${item.salePrice.toLocaleString('es-CL')}` : `$${item.regularPrice.toLocaleString('es-CL')}`}
                               </p>
                               {item.salePrice && <p className="text-xs line-through text-muted-foreground">${item.regularPrice.toLocaleString('es-CL')}</p>}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                           {item.rating && <div className="flex items-center text-xs mt-1 text-yellow-600"><Star className="h-3 w-3 mr-1 fill-current" /> {item.rating} de 5</div>}
                           {item.availableForTakeaway && typeof item.stock === 'number' && item.stock <= 5 && <p className="text-xs font-bold text-amber-600 mt-1">¡Quedan solo {item.stock}!</p>}
                        </div>
                      </div>
                    )) : <p className="text-muted-foreground">El menú no está disponible por el momento.</p>}
                  </div>
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
