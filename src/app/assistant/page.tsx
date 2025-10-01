
"use client";

import { PageHeader } from "@/components/app/page-header";
import type { Restaurant, MenuItem } from "@/data-model/firestore-data-model";
import { RestaurantCard } from "@/components/app/restaurant-card";
import { RestaurantModal } from "@/components/app/restaurant-modal";
import { DiscoverFilters, type FiltersState, type SortState } from "@/components/app/discover-filters";
import { useState, useMemo } from "react";
import { Loader2, Sparkles, Filter, Wallet, Ticket, Footprints, DollarSign, Utensils, MessageSquareQuote } from "lucide-react";
import { getOpenStatus } from "@/lib/restaurant-utils";
import { RestaurantProvider, useRestaurants } from "@/hooks/use-restaurants";
import { RestaurantCardSkeleton } from "@/components/app/restaurant-card-skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { suggestLunchMenu, Suggestion } from "@/ai/flows/suggest-lunch-menu";
import Image from "next/image";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useSearchParams, useRouter } from "next/navigation";

// Componente para mostrar cada sugerencia de la IA
function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
    const { restaurant, dish, reasoning } = suggestion;
    const router = useRouter();
    const searchParams = useSearchParams();
    const fromOrganize = searchParams.get('from') === 'organize';

    if (!restaurant || !dish) {
        return (
             <Card className="bg-destructive/10 border-destructive text-destructive-foreground">
                <CardHeader>
                    <CardTitle>Sugerencia Inválida</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>La IA devolvió una sugerencia para un restaurante o plato que no existe.</p>
                </CardContent>
            </Card>
        );
    }
    
    const handleAction = () => {
        if (fromOrganize) {
             router.push(`/organize?restaurant=${encodeURIComponent(restaurant.name)}`);
        } else {
            router.push(`/take-away?restaurant=${encodeURIComponent(restaurant.name)}&itemId=${dish.id}`);
        }
    };

    return (
        <Card className="overflow-hidden flex flex-col h-full transition-shadow hover:shadow-lg">
            <div className="relative h-40 w-full">
                <Image src={dish.imageUrl || restaurant.imageUrl} alt={dish.name} fill style={{ objectFit: 'cover' }} data-ai-hint={dish.imageHint || restaurant.imageHint} />
            </div>
            <CardHeader>
                <CardTitle className="text-xl font-headline">{dish.name}</CardTitle>
                <p className="text-sm text-muted-foreground font-semibold">{restaurant.name}</p>
            </CardHeader>
            <CardContent className="flex-grow space-y-4">
                 <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                    <MessageSquareQuote className="h-5 w-5 text-primary shrink-0 mt-1" />
                    <p className="text-sm italic text-muted-foreground">"{reasoning}"</p>
                </div>
            </CardContent>
            <CardContent>
                 <Button className="w-full" onClick={handleAction}>
                    <Utensils className="mr-2 h-4 w-4"/>
                    {fromOrganize ? 'Organizar aquí' : 'Ir al Menú'}
                </Button>
            </CardContent>
        </Card>
    )
}


// Este componente simulará la futura interfaz de chat con OlivIA.
// Recibe los restaurantes cargados para usarlos como "espacio de búsqueda".
function AssistantUI({ restaurants, filters, sort }: { restaurants: Restaurant[], filters: FiltersState, sort: SortState }) {
    const [query, setQuery] = useState("");
    const [distance, setDistance] = useState([50]);
    const [budget, setBudget] = useState([50]);
    const [serviceType, setServiceType] = useState<'dine-in' | 'takeaway'>('dine-in');
    const [selectedDiscount, setSelectedDiscount] = useState<string>("any");
    const [selectedPayment, setSelectedPayment] = useState<string>("any");
    
    // Estados para la respuesta de la IA
    const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
    const [isThinking, setIsThinking] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const { availableDiscounts, availablePaymentMethods } = useMemo(() => {
        const discounts = new Set<string>();
        const payments = new Set<string>();
        restaurants.forEach(r => {
            r.promotions?.forEach(p => discounts.add(p.sponsor));
            r.paymentMethods?.forEach(p => payments.add(p));
        });
        return { 
            availableDiscounts: Array.from(discounts).sort(), 
            availablePaymentMethods: Array.from(payments).sort() 
        };
    }, [restaurants]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) {
            setError("Por favor, cuéntale a OlivIA qué se te antoja.");
            return;
        }

        setIsThinking(true);
        setError(null);
        setSuggestions(null);

        try {
            const response = await suggestLunchMenu({
                cravings: query,
                budget: budget[0],
                distance: distance[0],
                serviceType: serviceType,
                paymentMethods: selectedPayment !== 'any' ? [selectedPayment] : undefined,
                discounts: selectedDiscount !== 'any' ? [selectedDiscount] : undefined,
                restaurants: restaurants.map(r => ({
                    id: r.id,
                    name: r.name,
                    cuisine: r.cuisine,
                    priceLevel: r.priceLevel,
                    distance: r.distance,
                    menu: r.menu?.map(m => ({
                        id: m.id,
                        name: m.name,
                        description: m.description,
                        regularPrice: m.regularPrice,
                        isVegan: m.isVegan
                    }))
                }))
            });

            const hydratedSuggestions = response.suggestions.map(suggestion => {
                const restaurant = restaurants.find(r => r.id === suggestion.restaurantId);
                const dish = restaurant?.menu?.find(d => d.id === suggestion.dishId);
                return { ...suggestion, restaurant, dish } as Suggestion;
            }).filter(s => s.restaurant && s.dish);

            setSuggestions(hydratedSuggestions);

        } catch (err) {
            console.error("Error calling suggestLunchMenu:", err);
            setError(err instanceof Error ? err.message : "Ocurrió un error inesperado al consultar a la IA.");
        } finally {
            setIsThinking(false);
        }
    }
    
    return (
        <div className="col-span-full space-y-8">
             <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Columna Izquierda: Input del usuario */}
                <div className="space-y-4">
                     <h2 className="text-xl font-semibold">¿Qué se te antoja hoy?</h2>
                     <Textarea
                        placeholder="Ej: 'Algo rico y barato para llevar, que no sea muy lejos' o 'una hamburguesa contundente para comer en el local'..."
                        rows={6}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="text-base"
                    />
                    <Button type="submit" size="lg" className="w-full" disabled={isThinking}>
                        {isThinking ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
                        {isThinking ? "Pensando..." : "Preguntar a OlivIA"}
                    </Button>
                </div>
                {/* Columna Derecha: Filtros adicionales */}
                 <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Preferencias Adicionales</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="service-type" className="flex items-center gap-2 font-semibold">
                                    <Utensils className="h-5 w-5 text-primary" />
                                    Tipo de Servicio
                                </Label>
                                <Select value={serviceType} onValueChange={(v) => setServiceType(v as any)}>
                                    <SelectTrigger id="service-type">
                                        <SelectValue placeholder="Tipo de servicio" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="dine-in">Para Servir</SelectItem>
                                        <SelectItem value="takeaway">Para Llevar</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-4">
                                <Label htmlFor="distance-slider" className="flex items-center gap-2 font-semibold">
                                    <Footprints className="h-5 w-5 text-primary" />
                                    Distancia a caminar
                                </Label>
                                <div className="flex items-center gap-4">
                                    <Slider
                                        id="distance-slider"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={distance}
                                        onValueChange={setDistance}
                                    />
                                    <span className="text-sm font-medium w-12 text-right">{distance[0]}%</span>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <Label htmlFor="budget-slider" className="flex items-center gap-2 font-semibold">
                                    <DollarSign className="h-5 w-5 text-primary" />
                                    Presupuesto
                                </Label>
                                <div className="flex items-center gap-4">
                                    <Slider
                                        id="budget-slider"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={budget}
                                        onValueChange={setBudget}
                                    />
                                    <span className="text-sm font-medium w-12 text-right">{budget[0]}%</span>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="discount-select" className="flex items-center gap-2 font-semibold">
                                    <Ticket className="h-5 w-5 text-primary" />
                                    Descuentos disponibles
                                </Label>
                                <Select value={selectedDiscount} onValueChange={setSelectedDiscount}>
                                    <SelectTrigger id="discount-select">
                                        <SelectValue placeholder="Cualquiera" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="any">Cualquiera</SelectItem>
                                        {availableDiscounts.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="payment-select" className="flex items-center gap-2 font-semibold">
                                    <Wallet className="h-5 w-5 text-primary" />
                                    Medios de pago
                                </Label>
                                <Select value={selectedPayment} onValueChange={setSelectedPayment}>
                                    <SelectTrigger id="payment-select">
                                        <SelectValue placeholder="Cualquiera" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="any">Cualquiera</SelectItem>
                                        {availablePaymentMethods.map(p => <SelectItem key={p} value={p}>{p.replace('pay-','')}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </form>
            
            <Separator />

            {/* Area de Resultados */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight font-headline">Sugerencias de OlivIA</h2>
                {isThinking && (
                    <div className="flex flex-col items-center gap-4 py-16">
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        <p className="text-muted-foreground">OlivIA está pensando en las mejores opciones para ti...</p>
                    </div>
                )}
                {error && (
                    <Alert variant="destructive">
                        <AlertTitle>Error al Consultar a OlivIA</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {suggestions && suggestions.length > 0 && (
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in">
                        {suggestions.map((suggestion, index) => (
                           <SuggestionCard key={`${suggestion.restaurantId}-${suggestion.dishId}-${index}`} suggestion={suggestion} />
                        ))}
                    </div>
                )}
                 {suggestions && suggestions.length === 0 && !isThinking && (
                    <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                            <p>¡Uhm! No encontré ninguna sugerencia que coincida perfectamente con tus filtros.</p>
                            <p className="text-sm">Intenta ser un poco más flexible con tus preferencias.</p>
                        </CardContent>
                    </Card>
                )}
                {!suggestions && !isThinking && !error && (
                    <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                            <p>Las sugerencias de OlivIA aparecerán aquí.</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    )
}


function AssistantPageContent() {
    const { allRestaurants: initialRestaurants, loading: loadingHook, error: hookError } = useRestaurants();
    const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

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

    const filteredAndSortedRestaurants = useMemo(() => {
        let processedRestaurants = [...initialRestaurants];

        // Se mantiene toda la lógica de filtrado y ordenamiento de Discover.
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
                    title="OlivIA, tu Asistente de Almuerzos"
                    description={!loadingHook ? `Usa los filtros para refinar el espacio de búsqueda de OlivIA.` : 'Buscando restaurantes...'}
                />
                
                {loadingHook ? (
                     <div className="flex justify-center items-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                     </div>
                ) : (
                    // En lugar de renderizar las tarjetas, pasamos los datos al componente de la UI del asistente.
                    <AssistantUI restaurants={filteredAndSortedRestaurants} filters={filters} sort={sort} />
                )}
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

export default function AssistantPage() {
    return (
        <RestaurantProvider fetchMode="all">
            <AssistantPageContent />
        </RestaurantProvider>
    )
}
