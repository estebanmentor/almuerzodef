
"use client";

import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Activity,
    Armchair,
    CheckCircle,
    Clock,
    CreditCard,
    Gift,
    Phone,
    MapPin,
    Newspaper,
    Star,
    Tag,
    Ticket,
    Truck,
    Users,
    Utensils,
    Wifi,
    XCircle,
    Zap
} from "lucide-react";
import type { Restaurant } from "@/data-model/firestore-data-model";
import { cn } from "@/lib/utils";
import { Separator } from "../ui/separator";

type RestaurantCardProps = {
  restaurant: Restaurant;
};

const formatAddress = (address: Restaurant['address']) => {
    if (!address) return "Dirección no disponible";
    const { street, number, complementary, commune, region } = address;
    return `${street} ${number}${complementary ? `, ${complementary}` : ''}, ${commune}, ${region}`;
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

export function RestaurantCardFull({ restaurant }: RestaurantCardProps) {

  return (
    <Card className="overflow-hidden w-full">
      <CardHeader>
        <div className="flex flex-col md:flex-row gap-6">
            <div className="relative h-48 w-full md:w-1/3 flex-shrink-0">
                <Image
                src={restaurant.imageUrl}
                alt={`Photo of ${restaurant.name}`}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                style={{ objectFit: 'cover' }}
                className="rounded-lg"
                data-ai-hint={restaurant.imageHint}
                />
            </div>
            <div className="flex-grow">
                <CardTitle className="text-2xl font-headline mb-1">{restaurant.name}</CardTitle>
                <CardDescription className="text-base mb-2">{restaurant.description}</CardDescription>
                <div className="flex gap-2 flex-wrap mb-4">
                    <Badge variant="secondary">{restaurant.cuisine}</Badge>
                    {restaurant.isSponsored && <Badge className="bg-green-100 text-green-800">Patrocinado</Badge>}
                    {restaurant.isFeatured && <Badge className="bg-purple-100 text-purple-800">Destacado</Badge>}
                    {restaurant.isNew && <Badge className="bg-blue-100 text-blue-800">Nuevo</Badge>}
                </div>
                 <div className="text-sm text-muted-foreground">
                    <p><strong>ID:</strong> {restaurant.id}</p>
                 </div>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
        
            {/* Columna 1: Ubicación y Contacto */}
            <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-1">Ubicación y Capacidad</h3>
                <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Dirección</p>
                        <p className="text-muted-foreground">{formatAddress(restaurant.address)}</p>
                    </div>
                </div>
                {restaurant.phone && (
                    <div className="flex items-start gap-3">
                        <Phone className="h-5 w-5 mt-1 text-primary"/>
                        <div>
                            <p className="font-medium">Teléfono</p>
                            <p className="text-muted-foreground">{restaurant.phone}</p>
                        </div>
                    </div>
                )}
                <div className="flex items-start gap-3">
                    <Armchair className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Capacidad</p>
                        <p className="text-muted-foreground">{restaurant.capacity.map(c => `${c.space}: ${c.chairs}`).join(' / ')} (Total: {restaurant.capacity.reduce((acc, c) => acc + c.chairs, 0)})</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <Users className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Max. Usuarios App</p>
                        <p className="text-muted-foreground">{restaurant.maxUsers}</p>
                    </div>
                </div>
            </div>

            {/* Columna 2: Info Comercial y Operación */}
            <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-1">Info Comercial</h3>
                <div className="flex items-start gap-3">
                    <Star className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Rating</p>
                        <p className="text-muted-foreground">Google: {restaurant.rating.google} ({restaurant.rating.userCount} opiniones)</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <Tag className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Nivel de Precio</p>
                        {renderPriceLevel(restaurant.priceLevel)}
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <CreditCard className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Medios de Pago</p>
                        <p className="text-muted-foreground">{restaurant.paymentMethods.join(', ')}</p>
                    </div>
                </div>
            </div>

            {/* Columna 3: Políticas y Servicios */}
            <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-1">Políticas y Servicios</h3>
                <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Horario</p>
                        <ul className="text-muted-foreground list-disc pl-5">
                        {restaurant.operatingHours.map(h => <li key={h.day}>{h.day}: {h.open} - {h.close}</li>)}
                        </ul>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <Newspaper className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Políticas</p>
                        <p className="text-muted-foreground flex items-center gap-2">
                            {restaurant.policies.acceptsOnlineReservations ? <CheckCircle className="h-4 w-4 text-green-500"/> : <XCircle className="h-4 w-4 text-red-500" />}
                            Acepta Reservas Online
                        </p>
                        <p className="text-muted-foreground">Tolerancia No-Show: {restaurant.policies.noShowPolicyMinutes} min.</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <Activity className="h-5 w-5 mt-1 text-primary"/>
                    <div>
                        <p className="font-medium">Servicios Disponibles</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {restaurant.availableServices.map(service => (
                                <Badge key={service} variant="outline" className="flex items-center gap-1">
                                    {service === 'Para servir' && <Utensils className="h-3 w-3" />}
                                    {service === 'Para llevar' && <Truck className="h-3 w-3" />}
                                    {service}
                                </Badge>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <Separator />
        
        {/* Menu and Promotions Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            {/* Promotions */}
            <div>
                <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><Gift className="h-5 w-5 text-primary"/> Promociones</h3>
                <div className="space-y-3">
                    {restaurant.promotions && restaurant.promotions.length > 0 ? restaurant.promotions.map(promo => (
                        <div key={promo.id} className="p-3 bg-muted/50 rounded-lg">
                            <p className="font-semibold text-primary">{promo.sponsor}</p>
                            <p className="text-sm text-muted-foreground">{promo.description}</p>
                        </div>
                    )) : <p className="text-sm text-muted-foreground">No hay promociones disponibles.</p>}
                </div>
            </div>

            {/* Menu */}
            <div>
                <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><Utensils className="h-5 w-5 text-primary"/> Menú Destacado</h3>
                 <div className="space-y-3">
                    {restaurant.menu && restaurant.menu.length > 0 ? restaurant.menu.filter(item => item.isFeatured).map(item => (
                        <div key={item.id} className="p-3 bg-muted/50 rounded-lg">
                            <div className="flex justify-between items-start">
                                <p className="font-semibold">{item.name}</p>
                                <p className="font-bold">${item.regularPrice.toLocaleString('es-CL')}</p>
                            </div>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                    )) : <p className="text-sm text-muted-foreground">No hay items en el menú.</p>}
                     {restaurant.menu && restaurant.menu.filter(item => item.isFeatured).length === 0 && (
                        <p className="text-sm text-muted-foreground">No hay platos destacados en el menú.</p>
                     )}
                </div>
            </div>
        </div>

      </CardContent>
    </Card>
  );
}

    