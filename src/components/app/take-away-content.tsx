
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Check, Clock, Loader2, Trash2, CalendarClock, Zap } from "lucide-react";
import type { Restaurant, MenuItem, TakeawayOrder } from "@/data-model/firestore-data-model";
import { useRestaurants } from "@/hooks/use-restaurants";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ShoppingCart } from "@/components/app/shopping-cart";
import { useToast } from "@/hooks/use-toast";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getTakeawayRestaurants } from "@/services/restaurantService";
import { getTakeawayOrdersForUser } from "@/services/takeawayService";
import { useAuth } from "@/hooks/use-auth";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { OrderDetailsModal } from "@/components/app/order-details-modal";


export interface CartItem extends MenuItem {
    quantity: number;
}


const getStatusChip = (status: TakeawayOrder['status']) => {
    switch (status) {
        case 'picked-up':
            return <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full">Retirado</span>;
        case 'cancelled':
            return <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-1 rounded-full">Cancelado</span>;
        default:
            return <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded-full">Pendiente</span>;
    }
};

const OrderHistoryCard = ({ order, onClick }: { order: TakeawayOrder, onClick: () => void }) => {
    return (
        <Card onClick={onClick} className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardContent className="p-4 flex justify-between items-center">
                 <div className="flex-grow truncate">
                    <p className="font-semibold truncate">{order.restaurantName}</p>
                    <p className="text-sm text-muted-foreground">ID: {order.id}</p>
                </div>
                <div className="flex items-center gap-4 ml-4 shrink-0">
                    {getStatusChip(order.status)}
                    <span className="font-bold text-lg">${order.total.toLocaleString('es-CL')}</span>
                </div>
            </CardContent>
        </Card>
    )
}

export function TakeAwayContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { userLocation } = useRestaurants();
  const { userId } = useAuth();
  
  const [restaurantsWithTakeaway, setRestaurantsWithTakeaway] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userOrders, setUserOrders] = useState<TakeawayOrder[]>([]);
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartRestaurant, setCartRestaurant] = useState<Restaurant | null>(null);
  
  const [isClearCartAlertOpen, setIsClearCartAlertOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<{item: MenuItem, restaurant: Restaurant} | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string[]>([]);
  const [openHistoryAccordion, setOpenHistoryAccordion] = useState<string | undefined>();
  const [selectedOrder, setSelectedOrder] = useState<TakeawayOrder | null>(null);
  
  const handleAddToCart = (item: MenuItem, restaurant: Restaurant) => {
    if (cartRestaurant && cartRestaurant.id !== restaurant.id) {
        setPendingItem({ item, restaurant });
        setIsClearCartAlertOpen(true);
        return;
    }

    setCartRestaurant(restaurant);
    setCart(prevCart => {
        const existingItem = prevCart.find(cartItem => cartItem.id === item.id);
        if (existingItem) {
            return prevCart.map(cartItem => 
                cartItem.id === item.id 
                ? { ...cartItem, quantity: cartItem.quantity + 1 }
                : cartItem
            );
        } else {
            return [...prevCart, { ...item, quantity: 1 }];
        }
    });
    toast({
        title: "¡Añadido al carro!",
        description: `Se ha añadido "${item.name}" a tu pedido.`,
    })
  };

  const getAndSetInitialItem = useCallback((restaurants: Restaurant[]) => {
      const itemId = searchParams.get('itemId');
      const restaurantName = searchParams.get('restaurant');

      if (itemId && restaurantName && restaurants.length > 0) {
         const restaurant = restaurants.find(r => r.name === restaurantName);
         if (!restaurant || !restaurant.menu) return;

         const item = restaurant.menu.find(m => m.id === itemId);

         if (restaurant && item) {
           handleAddToCart(item, restaurant);
         }
      }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!userLocation) {
        setIsLoading(true);
        return;
    };

    const fetchRestaurants = async () => {
        setIsLoading(true);
        try {
            const fetchedRestaurants = await getTakeawayRestaurants(userLocation);
            setRestaurantsWithTakeaway(fetchedRestaurants);
            getAndSetInitialItem(fetchedRestaurants);

            const restaurantName = searchParams.get('restaurant');
            if (restaurantName) {
                const restaurantToOpen = fetchedRestaurants.find(r => r.name === restaurantName);
                if (restaurantToOpen) {
                    setOpenAccordion([`item-${restaurantToOpen.id}`]);
                }
            } else if (fetchedRestaurants.length > 0) {
                setOpenAccordion([`item-${fetchedRestaurants[0].id}`]);
            }

        } catch (error) {
             toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudieron cargar los restaurantes.",
            });
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };
    
    fetchRestaurants();
  }, [userLocation, getAndSetInitialItem, searchParams, toast]);

    useEffect(() => {
        const fetchUserOrders = async () => {
            if (!userId) {
                setUserOrders([]); // Clear orders if user logs out
                return;
            };

            try {
                const fetchedOrders = await getTakeawayOrdersForUser(userId);
                setUserOrders(fetchedOrders);
            } catch (error) {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "No se pudieron cargar tus pedidos anteriores.",
                });
                console.error(error);
            }
        }
        fetchUserOrders();
    }, [userId, toast]);


  const confirmAddToCart = () => {
    if (pendingItem) {
        const { item, restaurant } = pendingItem;
        setCart([]); // Clear the cart
        setCartRestaurant(restaurant); // Set the new restaurant
        setCart([{ ...item, quantity: 1 }]); // Add the new item
        setOpenAccordion([`item-${restaurant.id}`]);
        toast({
            title: "¡Nuevo Pedido Iniciado!",
            description: `Se ha añadido "${item.name}" a tu pedido de ${restaurant.name}.`,
        });
    }
    setPendingItem(null);
    setIsClearCartAlertOpen(false);
  };

  const handleRemoveFromCart = (itemId: string) => {
    setCart(prevCart => {
        const newCart = prevCart.filter(item => item.id !== itemId);
        if (newCart.length === 0) {
            setCartRestaurant(null); // Clear restaurant if cart is empty
        }
        return newCart;
    });
  };
  
  const handleUpdateQuantity = (itemId: string, quantity: number) => {
     if (quantity <= 0) {
        handleRemoveFromCart(itemId);
    } else {
        setCart(prevCart => prevCart.map(item => 
            item.id === itemId ? { ...item, quantity } : item
        ));
    }
  };
  
  const handleClearCart = () => {
      setCart([]);
      setCartRestaurant(null);
      setIsClearCartAlertOpen(false);
      toast({
          title: "Carro Vacío",
          description: "Se han eliminado todos los productos de tu carro.",
      });
  };

  const isItemInCart = (itemId: string) => cart.some(item => item.id === itemId);


  const { userReputation, totalRelevantOrders, ordersToday } = useMemo(() => {
    if (!userOrders || userOrders.length === 0) {
        return { userReputation: 100, totalRelevantOrders: 0, ordersToday: 0 };
    }

    const today = new Date().toISOString().split('T')[0];
    const ordersTodayCount = userOrders.filter(o => o.date === today).length;

    // Exclude today's orders from reputation calculation
    const pastOrders = userOrders.filter(o => o.date !== today);
    const relevantOrders = pastOrders.filter(o => o.status !== 'cancelled');
    const total = relevantOrders.length;
    
    if (total === 0) {
        return { userReputation: 100, totalRelevantOrders: 0, ordersToday: ordersTodayCount };
    }

    const pickedUpOrders = relevantOrders.filter(o => o.status === 'picked-up').length;
    
    const reputation = Math.round((pickedUpOrders / total) * 100);
    return { userReputation: reputation, totalRelevantOrders: total, ordersToday: ordersTodayCount };
  }, [userOrders]);

  
  const { activeOrders, recentOrders, oldOrders } = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    
    const active: TakeawayOrder[] = [];
    const recent: TakeawayOrder[] = [];
    const old: TakeawayOrder[] = [];

    for (const order of userOrders) {
        const orderDate = new Date(order.timestamps.placedAt);
        if (orderDate >= today) {
            active.push(order);
        } else if (orderDate >= thirtyDaysAgo) {
            recent.push(order);
        } else {
            old.push(order);
        }
    }
    return { activeOrders: active, recentOrders: recent, oldOrders: old };
  }, [userOrders]);

  useEffect(() => {
    // Check if there are active orders that are not yet picked up or cancelled
    const hasPendingActiveOrder = activeOrders.some(order => 
        order.status === 'placed' || order.status === 'confirmed' || order.status === 'ready'
    );

    if (hasPendingActiveOrder) {
        setOpenHistoryAccordion('history-accordion');
    } else {
        setOpenHistoryAccordion(undefined);
    }
  }, [activeOrders]);


  const getReputationColor = (reputation: number): string => {
    if (reputation < 80) return "text-destructive";
    if (reputation < 90) return "text-yellow-500";
    return "text-green-500";
  };
  
  const getReputationIndicatorColor = (reputation: number): string => {
    if (reputation < 80) return "bg-destructive";
    if (reputation < 90) return "bg-yellow-500";
    return "bg-green-500";
  }



  return (
    <>
        <div className="relative">
            <div className="flex flex-col lg:flex-row gap-8 pt-8">
                <div className="lg:order-2 lg:w-1/3 lg:sticky lg:top-20 self-start">
                    <ShoppingCart
                        items={cart}
                        restaurant={cartRestaurant}
                        onUpdateQuantity={handleUpdateQuantity}
                        onRemoveItem={handleRemoveFromCart}
                        onClearCart={handleClearCart}
                    />
                </div>
                <div className="lg:order-1 lg:w-2/3 space-y-8">
                    <PageHeader
                        title="Pedir para Llevar"
                        description="Elige tus platos y agrégalos a tu pedido."
                    />
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-muted-foreground text-lg">Tu reputación de Almuerzo.cl para pedidos</span>
                            <div className="text-right">
                                <span className={cn("font-bold text-6xl", getReputationColor(userReputation))}>{userReputation}%</span>
                                <p className="text-xs text-muted-foreground -mt-1">
                                    basado en {totalRelevantOrders} pedido{totalRelevantOrders !== 1 ? 's' : ''} ({ordersToday} hoy)
                                </p>
                            </div>
                        </div>
                        <Progress value={userReputation} className="h-3" indicatorClassName={getReputationIndicatorColor(userReputation)} />
                        
                        <div className="pt-4">
                             <Accordion 
                                type="single" 
                                collapsible 
                                className="w-full" 
                                value={openHistoryAccordion} 
                                onValueChange={setOpenHistoryAccordion}
                            >
                                <AccordionItem value="history-accordion">
                                    <AccordionTrigger className="text-lg font-semibold">Tus pedidos realizados</AccordionTrigger>
                                    <AccordionContent className="space-y-6 pt-4">
                                        <div>
                                            <h3 className="text-base font-semibold tracking-tight mb-2">Pedidos Activos (hoy)</h3>
                                            {activeOrders.length > 0 ? (
                                                <div className="space-y-2">
                                                    {activeOrders.map(order => <OrderHistoryCard key={order.id} order={order} onClick={() => setSelectedOrder(order)} />)}
                                                </div>
                                            ) : (
                                                <Card className="border-dashed"><CardContent className="p-6 text-center text-muted-foreground">No hay pedidos en esta categoría.</CardContent></Card>
                                            )}
                                        </div>

                                        <Accordion type="single" collapsible className="w-full space-y-2">
                                            <AccordionItem value="recent-orders">
                                                 <AccordionTrigger className="text-base font-semibold tracking-tight data-[state=closed]:border data-[state=closed]:p-4 data-[state=closed]:rounded-lg">Pedidos Recientes (últimos 30 días)</AccordionTrigger>
                                                 <AccordionContent className="pt-4">
                                                    {recentOrders.length > 0 ? (
                                                        <div className="space-y-2">
                                                            {recentOrders.map(order => <OrderHistoryCard key={order.id} order={order} onClick={() => setSelectedOrder(order)} />)}
                                                        </div>
                                                    ) : (
                                                        <Card className="border-dashed"><CardContent className="p-6 text-center text-muted-foreground">No hay pedidos en esta categoría.</CardContent></Card>
                                                    )}
                                                 </AccordionContent>
                                            </AccordionItem>
                                             <AccordionItem value="old-orders">
                                                 <AccordionTrigger className="text-base font-semibold tracking-tight data-[state=closed]:border data-[state=closed]:p-4 data-[state=closed]:rounded-lg">Pedidos Antiguos</AccordionTrigger>
                                                 <AccordionContent className="pt-4">
                                                     {oldOrders.length > 0 ? (
                                                        <div className="space-y-2">
                                                            {oldOrders.map(order => <OrderHistoryCard key={order.id} order={order} onClick={() => setSelectedOrder(order)} />)}
                                                        </div>
                                                    ) : (
                                                        <Card className="border-dashed"><CardContent className="p-6 text-center text-muted-foreground">No hay pedidos en esta categoría.</CardContent></Card>
                                                    )}
                                                 </AccordionContent>
                                            </AccordionItem>
                                        </Accordion>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </div>
                    </div>
                    <Separator className="my-8" />
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold tracking-tight">Restaurantes Disponibles para Llevar</h3>
                        {isLoading ? (
                            <div className="space-y-4">
                                <Skeleton className="h-24 w-full" />
                                <Skeleton className="h-24 w-full" />
                                <Skeleton className="h-24 w-full" />
                            </div>
                        ) : restaurantsWithTakeaway.length > 0 ? (
                        <Accordion 
                            type="multiple" 
                            value={openAccordion}
                            onValueChange={setOpenAccordion}
                            className="w-full space-y-4"
                        >
                            {restaurantsWithTakeaway.map((restaurant) => (
                            <AccordionItem key={restaurant.id} value={`item-${restaurant.id}`} className="border rounded-lg bg-card overflow-hidden">
                                <AccordionTrigger className="p-4 hover:no-underline text-2xl font-bold tracking-tight font-headline flex-1 text-left data-[state=closed]:rounded-lg data-[state=open]:bg-muted/50">
                                    <div className="flex justify-between items-center w-full">
                                        <span className="truncate">{restaurant.name}</span>
                                        {restaurant.policies.noShowPolicyMinutes > 0 && (
                                            <div className="flex items-center gap-2 text-sm font-normal text-muted-foreground ml-4">
                                                <Clock className="h-4 w-4" />
                                                <span>{restaurant.policies.noShowPolicyMinutes} min</span>
                                            </div>
                                        )}
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-0">
                                <div className="divide-y border-t">
                                    {restaurant.menu && restaurant.menu.filter(item => item.stock === undefined || item.stock > 0).map(item => {
                                      const inCart = isItemInCart(item.id);
                                      return (
                                        <div key={`${restaurant.id}-${item.id}`} className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                                            {item.imageUrl && (
                                            <Image
                                                src={item.imageUrl}
                                                alt={item.name}
                                                width={100}
                                                height={100}
                                                className="w-24 h-24 object-cover rounded-md shrink-0"
                                                data-ai-hint={item.imageHint || ''}
                                            />
                                            )}
                                            <div className="flex-grow">
                                            <h3 className="text-lg font-semibold">{item.name}</h3>
                                            <p className="text-sm text-muted-foreground">{item.description}</p>
                                            {typeof item.stock === 'number' && item.stock > 0 && item.stock <= 5 && <p className="text-xs font-bold text-amber-600 mt-1">¡Quedan solo {item.stock}!</p>}
                                            </div>
                                            <div className="flex items-center gap-4 shrink-0 w-full sm:w-auto">
                                            <p className="font-bold text-lg">
                                                ${(item.takeawayPrice || item.salePrice || item.regularPrice).toLocaleString('es-CL')}
                                            </p>
                                            <Button variant="outline" className="w-full sm:w-auto max-w-[750px]" onClick={() => handleAddToCart(item, restaurant)} disabled={inCart}>
                                                {inCart ? (
                                                    <Check className="mr-2 h-5 w-5" />
                                                ) : (
                                                    <PlusCircle className="mr-2 h-5 w-5" />
                                                )}
                                                {inCart ? "Añadido" : "Agregar"}
                                            </Button>
                                            </div>
                                        </div>
                                      );
                                    })}
                                </div>
                                </AccordionContent>
                            </AccordionItem>
                            ))}
                        </Accordion>
                        ) : (
                        <Card>
                            <CardContent className="p-8 text-center text-muted-foreground">
                            <p>¡Uch! Parece que por ahora no hay restaurantes con menú para llevar cerca de ti.</p>
                            </CardContent>
                        </Card>
                        )}
                    </div>
                </div>
            </div>
        </div>
        <OrderDetailsModal order={selectedOrder} isOpen={!!selectedOrder} onClose={() => setSelectedOrder(null)} />
         <AlertDialog open={isClearCartAlertOpen} onOpenChange={setIsClearCartAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Iniciar un nuevo pedido?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Ya tienes un pedido en curso con {cartRestaurant?.name}. Solo puedes pedir de un restaurante a la vez. ¿Quieres vaciar tu carro actual y empezar uno nuevo con {pendingItem?.restaurant.name}?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setPendingItem(null)}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmAddToCart} className="bg-destructive hover:bg-destructive/90 max-w-[750px]">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Sí, vaciar carro y añadir
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
