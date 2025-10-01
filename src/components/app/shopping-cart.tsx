

"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { ShoppingBag, Trash2, CalendarClock, Zap, Loader2, Utensils, DollarSign, Store, Phone, CreditCard, Send, StickyNote, Ticket } from "lucide-react";
import type { CartItem } from "@/app/take-away/page";
import type { Restaurant, PaymentMethod } from "@/data-model/firestore-data-model";
import { Label } from "@/components/ui/label";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from "@/hooks/use-toast";
import { createTakeawayOrderAction } from "@/actions/takeaway-actions";
import { useAuth } from "@/hooks/use-auth";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { Switch } from "../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "../ui/textarea";
import { getPaymentMethods } from "@/services/restaurantService";
import { Alert, AlertDescription } from "../ui/alert";

interface ShoppingCartProps {
    items: CartItem[];
    restaurant: Restaurant | null;
    onUpdateQuantity: (itemId: string, quantity: number) => void;
    onRemoveItem: (itemId: string) => void;
    onClearCart: () => void;
}

export function ShoppingCart({ items, restaurant, onUpdateQuantity, onRemoveItem, onClearCart }: ShoppingCartProps) {
    const { toast } = useToast();
    const { userId, user } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deliveryOption, setDeliveryOption] = useState<"now" | "schedule">("now");
    const [scheduledTime, setScheduledTime] = useState("");
    const [estimatedPickupTime, setEstimatedPickupTime] = useState("");
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [sharePhone, setSharePhone] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<string | undefined>();
    const [allPaymentMethods, setAllPaymentMethods] = useState<PaymentMethod[]>([]);
    const [notes, setNotes] = useState("");
    const [selectedDiscount, setSelectedDiscount] = useState<string | undefined>();
    
    const total = items.reduce((acc, item) => acc + (item.takeawayPrice || item.salePrice || item.regularPrice) * item.quantity, 0);

    useEffect(() => {
        const fetchPaymentMethods = async () => {
            try {
                const methods = await getPaymentMethods();
                setAllPaymentMethods(methods);
            } catch (error) {
                toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los métodos de pago." });
            }
        };
        fetchPaymentMethods();
    }, [toast]);
    

    useEffect(() => {
        if (!restaurant) return;
        
        const preparationMinutes = restaurant.policies?.noShowPolicyMinutes || 20;
        const now = new Date();

        if (deliveryOption === "now") {
            const estimatedTime = new Date(now.getTime() + preparationMinutes * 60000);
            setEstimatedPickupTime(format(estimatedTime, 'HH:mm'));
        } else {
             const minScheduledTime = new Date(now.getTime() + (preparationMinutes + 5) * 60000);
            if (!scheduledTime) {
                setScheduledTime(format(minScheduledTime, 'HH:mm'));
            }
        }
    }, [deliveryOption, restaurant, scheduledTime]);

    const handleCheckout = () => {
        if (!restaurant || items.length === 0) {
            toast({
                variant: "destructive",
                title: "Carro vacío",
                description: "Añade productos a tu carro para poder realizar un pedido.",
            });
            return;
        }
        if (!paymentMethod) {
            toast({
                variant: "destructive",
                title: "Falta método de pago",
                description: "Por favor, selecciona cómo quieres pagar.",
            });
            return;
        }
        setIsConfirmModalOpen(true);
    };

    const handleConfirmOrder = async () => {
        if (!restaurant || items.length === 0 || !userId || !user) {
            toast({ variant: "destructive", title: "Error", description: "Faltan datos para realizar el pedido. Recarga la página e intenta de nuevo." });
            return;
        }

        setIsSubmitting(true);
        setIsConfirmModalOpen(false);
        
        let pickupDate: Date;
        if (deliveryOption === 'now') {
            pickupDate = new Date();
            const [hours, minutes] = estimatedPickupTime.split(':').map(Number);
            pickupDate.setHours(hours, minutes, 0, 0);
        } else {
            if (!scheduledTime) {
                toast({ variant: "destructive", title: "Error", description: "Debes seleccionar una hora para programar el pedido." });
                setIsSubmitting(false);
                return;
            }
            
            const todayString = format(new Date(), 'yyyy-MM-dd');
            pickupDate = new Date(`${todayString}T${scheduledTime}:00`);

            const dayOfWeek = format(pickupDate, 'EEEE', { locale: es });
            const capitalizedDay = dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1);
            const todaysHours = restaurant.operatingHours?.find(h => h.day === capitalizedDay);

            if (!todaysHours) {
                toast({ variant: "destructive", title: "Restaurante Cerrado", description: `El restaurante no abre los días ${capitalizedDay}.` });
                setIsSubmitting(false);
                return;
            }

            const [openHour, openMinute] = todaysHours.open.split(':').map(Number);
            const [closeHour, closeMinute] = todaysHours.close.split(':').map(Number);
            const [scheduledHour, scheduledMinute] = scheduledTime.split(':').map(Number);
            const openTimeInMinutes = openHour * 60 + openMinute;
            const closeTimeInMinutes = closeHour * 60 + closeMinute;
            const scheduledTimeInMinutes = scheduledHour * 60 + scheduledMinute;

            if (scheduledTimeInMinutes < openTimeInMinutes || scheduledTimeInMinutes > closeTimeInMinutes) {
                 toast({ variant: "destructive", title: "Hora Inválida", description: `El horario de retiro es de ${todaysHours.open} a ${todaysHours.close} hrs.` });
                 setIsSubmitting(false);
                 return;
            }
        }
        
        const selectedDiscountDetails = restaurant.promotions?.find(p => p.id === selectedDiscount);

        try {
            const response = await createTakeawayOrderAction({
                userId: userId,
                restaurantId: restaurant.id,
                restaurantName: restaurant.name,
                items: items.map(item => ({
                    itemId: item.id,
                    name: item.name,
                    quantity: item.quantity,
                    price: item.takeawayPrice ?? item.salePrice ?? item.regularPrice,
                })),
                total: total,
                pickupTime: pickupDate.toISOString(),
                paymentMethod,
                notes: notes,
                userPhone: sharePhone ? user.phone : undefined,
                appliedDiscountId: selectedDiscountDetails?.id,
                appliedDiscountDescription: selectedDiscountDetails ? `${selectedDiscountDetails.sponsor} - ${selectedDiscountDetails.description}` : undefined,
            });

            if (response.success) {
                toast({ title: "¡Pedido Realizado!", description: response.message });
                onClearCart();
                setNotes("");
                setSharePhone(false);
                setPaymentMethod(undefined);
                setSelectedDiscount(undefined);
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error al realizar el pedido",
                description: error instanceof Error ? error.message : "No se pudo completar la operación.",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const restaurantPaymentMethods = useMemo(() => {
        if (!restaurant || !allPaymentMethods.length) return [];
        return allPaymentMethods.filter(pm => restaurant.paymentMethods?.includes(pm.id));
    }, [restaurant, allPaymentMethods]);
    
    const selectedDiscountDetails = restaurant?.promotions?.find(p => p.id === selectedDiscount);


    return (
        <>
            <Card className="flex flex-col h-full">
                <CardHeader>
                     <CardTitle className="flex items-center gap-2">
                        <ShoppingBag className="h-6 w-6"/>
                        Tu Pedido
                    </CardTitle>
                    {restaurant && <p className="text-sm font-medium text-muted-foreground pt-1">en {restaurant.name}</p>}
                    <CardDescription>
                        Revisa tu pedido antes de enviarlo.
                    </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="p-0 flex-1">
                    <ScrollArea className="h-[250px]">
                        <div className="p-4 space-y-4">
                            {items.length === 0 ? (
                                <div className="text-center text-muted-foreground py-16">
                                    <p>Tu carro de compras está vacío.</p>
                                </div>
                            ) : (
                                items.map(item => (
                                    <div key={item.id} className="flex items-center gap-4">
                                        <div className="flex-grow">
                                            <p className="font-semibold">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                ${(item.takeawayPrice || item.salePrice || item.regularPrice).toLocaleString('es-CL')}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="number"
                                                min="1"
                                                value={item.quantity}
                                                onChange={(e) => onUpdateQuantity(item.id, parseInt(e.target.value, 10) || 1)}
                                                className="w-16 h-8 text-center"
                                            />
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground max-w-[750px]" onClick={() => onRemoveItem(item.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
                {items.length > 0 && (
                    <>
                        <Separator />
                        <CardContent className="p-4 space-y-4">
                            {restaurant?.promotions && restaurant.promotions.length > 0 && (
                                 <div className="space-y-2">
                                    <Label htmlFor="discount-method">Descuento del Día (Opcional)</Label>
                                    <Select value={selectedDiscount} onValueChange={setSelectedDiscount}>
                                        <SelectTrigger id="discount-method">
                                            <SelectValue placeholder="Selecciona un descuento a usar" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">Ninguno</SelectItem>
                                            {restaurant.promotions.map(promo => (
                                                <SelectItem key={promo.id} value={promo.id}>
                                                    {promo.sponsor} - {promo.description}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {selectedDiscount && selectedDiscount !== 'none' && (
                                         <Alert variant="default" className="text-xs p-3">
                                            <AlertDescription>
                                                El descuento aplicará en el punto de venta cuando recojas tu almuerzo, y en la medida que se cumplan las condiciones del dicho descuento otorgado exclusivamente.
                                                <br/>
                                                <strong className="text-destructive">El precio mostrado corresponde al valor SIN descuento.</strong>
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            )}

                             <div className="space-y-2">
                                <Label htmlFor="payment-method">Método de Pago</Label>
                                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                    <SelectTrigger id="payment-method">
                                        <SelectValue placeholder="Selecciona un método de pago" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {restaurantPaymentMethods.map(method => (
                                            <SelectItem key={method.id} value={method.id}>
                                                {method.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div className="space-y-0.5">
                                    <Label htmlFor="share-phone-switch" className="text-sm">Compartir mi teléfono</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Autorizo a compartir mi teléfono con el restaurante.
                                    </p>
                                </div>
                                <Switch id="share-phone-switch" checked={sharePhone} onCheckedChange={setSharePhone} disabled={!user?.phone}/>
                            </div>
                            <RadioGroup value={deliveryOption} onValueChange={(val) => setDeliveryOption(val as "now" | "schedule")}>
                                <div className="space-y-4">
                                    <Label htmlFor="delivery-now" className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer has-[:checked]:bg-muted/50 has-[:checked]:border-primary">
                                        <RadioGroupItem value="now" id="delivery-now" />
                                        <Zap className="h-5 w-5 text-primary" />
                                        <div>
                                            <p className="font-semibold">Pedir Ahora</p>
                                            <span className="text-xs text-muted-foreground">
                                                Retiro estimado: {estimatedPickupTime} hrs
                                            </span>
                                        </div>
                                    </Label>
                                    
                                    <Label htmlFor="delivery-schedule" className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer has-[:checked]:bg-muted/50 has-[:checked]:border-primary">
                                        <RadioGroupItem value="schedule" id="delivery-schedule" className="mt-1" />
                                        <CalendarClock className="h-5 w-5 text-primary mt-1" />
                                        <div>
                                            <p className="font-semibold">Programar mi retiro (sólo para hoy)</p>
                                            {deliveryOption === "schedule" && (
                                                 <div className="grid grid-cols-2 gap-2 mt-2 animate-in fade-in">
                                                    <div className="space-y-1">
                                                        <Label htmlFor="schedule-time" className="text-xs">Hora de retiro</Label>
                                                        <Input
                                                            id="schedule-time"
                                                            type="time"
                                                            value={scheduledTime}
                                                            onChange={(e) => setScheduledTime(e.target.value)}
                                                            className="h-9"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </Label>
                                </div>
                            </RadioGroup>
                        </CardContent>
                        <Separator />
                        <CardContent className="p-4 space-y-2">
                             <div className="flex justify-between font-bold text-lg">
                                <p>Total</p>
                                <p>${total.toLocaleString('es-CL')}</p>
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col gap-2">
                             <Button className="w-full max-w-[750px]" onClick={handleCheckout} disabled={isSubmitting || !userId}>
                                {deliveryOption === 'now' ? <Zap className="mr-2 h-4 w-4"/> : <CalendarClock className="mr-2 h-4 w-4" />}
                                {deliveryOption === 'now' ? 'Revisar y Pedir ahora' : 'Revisar y Programar'}
                            </Button>
                            <Button variant="ghost" className="w-full text-destructive max-w-[750px]" onClick={onClearCart} disabled={isSubmitting}>
                                Vaciar Carro
                            </Button>
                        </CardFooter>
                    </>
                )}
            </Card>

            <AlertDialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Pedido</AlertDialogTitle>
                        <AlertDialogDescription>
                            Estás a punto de enviar el siguiente pedido. Por favor, revisa que todo esté correcto.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="my-4 space-y-4">
                        <div className="p-4 rounded-lg border bg-muted/50">
                            <div className="font-semibold flex items-center gap-2 mb-2"><Store className="h-4 w-4 text-primary"/> Restaurante</div>
                            <p className="text-muted-foreground">{restaurant?.name}</p>
                        </div>
                        <div className="p-4 rounded-lg border bg-muted/50">
                            <div className="font-semibold flex items-center gap-2 mb-2"><Utensils className="h-4 w-4 text-primary"/> Ítems del Pedido</div>
                            <div className="space-y-2">
                                {items.map(item => (
                                    <div key={item.id} className="flex justify-between items-center text-sm">
                                        <p className="text-muted-foreground">{item.quantity} x {item.name}</p>
                                        <p>${(item.quantity * (item.takeawayPrice || item.salePrice || item.regularPrice)).toLocaleString('es-CL')}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="order-notes" className="font-semibold flex items-center gap-2">
                                <StickyNote className="h-4 w-4 text-primary"/>
                                Notas para el restaurante (opcional)
                            </Label>
                            <Textarea id="order-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej: sin cebolla, muy picante, etc."/>
                        </div>
                        {selectedDiscountDetails && (
                            <div className="p-4 rounded-lg border bg-muted/50">
                                <div className="font-semibold flex items-center gap-2 mb-2"><Ticket className="h-4 w-4 text-primary"/> Descuento Seleccionado</div>
                                <p className="text-muted-foreground">{selectedDiscountDetails.sponsor} - {selectedDiscountDetails.description}</p>
                                <Alert variant="default" className="text-xs p-2 mt-2">
                                    <AlertDescription>
                                        El descuento aplicará en el punto de venta. <strong className="text-destructive">El precio mostrado es SIN descuento.</strong>
                                    </AlertDescription>
                                </Alert>
                            </div>
                        )}
                        <div className="p-4 rounded-lg border bg-muted/50">
                            <div className="font-semibold flex items-center gap-2 mb-2"><CreditCard className="h-4 w-4 text-primary"/> Método de Pago</div>
                            <p className="text-muted-foreground">{allPaymentMethods.find(pm => pm.id === paymentMethod)?.label}</p>
                        </div>
                         <div className="p-4 rounded-lg border bg-muted/50">
                            <div className="font-semibold flex items-center gap-2 mb-2"><DollarSign className="h-4 w-4 text-primary"/> Resumen de Pago</div>
                            <div className="flex justify-between items-center font-bold text-lg">
                                <span>Total</span>
                                <span>${total.toLocaleString('es-CL')}</span>
                            </div>
                        </div>
                        <div className="p-4 rounded-lg border bg-muted/50">
                            <div className="font-semibold flex items-center gap-2 mb-2"><CalendarClock className="h-4 w-4 text-primary"/> Horario de Retiro</div>
                            <p className="text-muted-foreground">
                                {deliveryOption === 'now' 
                                    ? `Lo antes posible (estimado a las ${estimatedPickupTime} hrs)` 
                                    : `Programado para hoy a las ${scheduledTime} hrs`}
                            </p>
                        </div>
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmOrder} disabled={isSubmitting} className="bg-primary hover:bg-black text-primary-foreground">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4"/>}
                            {isSubmitting ? "Enviando..." : "Confirmar y Enviar Pedido"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
