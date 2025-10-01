
"use client";

import * as React from "react";
import type { TakeawayOrder } from "@/data-model/firestore-data-model";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Separator } from "../ui/separator";
import {
    Calendar,
    Utensils,
    DollarSign,
    Store,
    User,
    CreditCard,
    Phone,
    StickyNote,
    Ticket,
    Clock,
    CheckCircle,
    CookingPot,
    ShoppingBag,
    XCircle,
    CalendarClock,
} from "lucide-react";

// --- Sub-components for visual structure ---

const DetailCard: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode; className?: string }> = ({ icon, title, children, className }) => (
    <div className={cn("p-4 rounded-lg border bg-card", className)}>
        <h3 className="font-semibold flex items-center gap-2 mb-2 text-foreground">
            {icon}
            {title}
        </h3>
        <div className="text-sm text-muted-foreground">
         {children}
        </div>
    </div>
);

const statusSteps = [
    { status: 'placed', label: 'Realizado', icon: CheckCircle },
    { status: 'confirmed', label: 'Confirmado', icon: CookingPot },
    { status: 'ready', label: 'Listo para Retiro', icon: ShoppingBag },
    { status: 'picked-up', label: 'Retirado', icon: CheckCircle },
] as const;

type OrderStatus = typeof statusSteps[number]['status'];

const OrderStatusTimeline = ({ currentStatus }: { currentStatus: OrderStatus }) => {
    const currentIndex = statusSteps.findIndex(step => step.status === currentStatus);

    return (
        <div className="flex items-center justify-between w-full">
            {statusSteps.map((step, index) => {
                const isActive = index <= currentIndex;
                const isLastStep = index === statusSteps.length - 1;
                const StepIcon = step.icon;

                return (
                    <React.Fragment key={step.status}>
                        <div className="flex flex-col items-center gap-1 text-center">
                             <div className={cn(
                                "h-10 w-10 rounded-full flex items-center justify-center border-2",
                                isActive ? "bg-primary border-primary text-primary-foreground" : "bg-muted border-border text-muted-foreground"
                            )}>
                                <StepIcon className="h-5 w-5" />
                            </div>
                            <p className={cn(
                                "text-xs font-semibold",
                                isActive ? "text-primary" : "text-muted-foreground"
                            )}>{step.label}</p>
                        </div>
                        {!isLastStep && (
                            <div className={cn(
                                "flex-1 h-1 mx-2",
                                isActive ? "bg-primary" : "bg-border"
                            )}></div>
                        )}
                    </React.Fragment>
                )
            })}
        </div>
    )
};


// --- Main Content Component ---

interface OrderDetailsContentProps {
  order: TakeawayOrder;
}

export function OrderDetailsContent({ order }: OrderDetailsContentProps) {
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="my-4 space-y-6">

        {isCancelled ? (
            <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertTitle>Pedido Cancelado</AlertTitle>
                <AlertDescription>
                    Este pedido fue cancelado y no será preparado.
                </AlertDescription>
            </Alert>
        ) : (
            <div className="p-4 rounded-lg border">
                <OrderStatusTimeline currentStatus={order.status as OrderStatus} />
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DetailCard icon={<Store className="h-5 w-5 text-primary"/>} title="Restaurante">
                <p>{order.restaurantName || 'Sin datos'}</p>
            </DetailCard>
            <DetailCard icon={<User className="h-5 w-5 text-primary"/>} title="Cliente">
                 <p><strong>Nombre:</strong> {order.userName || 'No especificado'}</p>
                 <p><strong>Teléfono:</strong> {order.userPhone || 'No especificado'}</p>
            </DetailCard>
        </div>

        <DetailCard icon={<Utensils className="h-5 w-5 text-primary"/>} title="Ítems del Pedido">
            <div className="space-y-2">
                {order.items.map(item => (
                    <div key={item.itemId} className="flex justify-between items-center">
                        <span>{item.quantity} x {item.name}</span>
                        <span className="font-medium">${(item.price * item.quantity).toLocaleString('es-CL')}</span>
                    </div>
                ))}
            </div>
        </DetailCard>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Columna Izquierda */}
            <div className="space-y-4">
                <DetailCard icon={<CalendarClock className="h-5 w-5 text-primary"/>} title="Hora de Retiro">
                    <p>
                        {new Date(order.pickupTime).toLocaleDateString('es-CL')} a las {new Date(order.pickupTime).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs.
                    </p>
                </DetailCard>
                <DetailCard icon={<StickyNote className="h-5 w-5 text-primary"/>} title="Notas del Pedido">
                    <p className="italic">{order.notes || 'Sin notas'}</p>
                </DetailCard>
            </div>
            {/* Columna Derecha */}
            <div className="space-y-4">
                <DetailCard icon={<Ticket className="h-5 w-5 text-primary"/>} title="Descuento Seleccionado">
                    <p>{order.appliedDiscountDescription || 'Ninguno'}</p>
                    {order.appliedDiscountDescription && (
                        <Alert variant="default" className="text-xs p-2 mt-2 bg-transparent">
                            <AlertDescription>
                                El descuento aplicará en el punto de venta. <strong className="text-destructive">El precio mostrado es SIN descuento.</strong>
                            </AlertDescription>
                        </Alert>
                    )}
                </DetailCard>
                <DetailCard icon={<CreditCard className="h-5 w-5 text-primary"/>} title="Método de Pago">
                    <p>{order.paymentMethod?.replace('pay-', '').replace('-', ' ') || 'No especificado'}</p>
                </DetailCard>
            </div>
        </div>
       
        <Separator />
        
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start">
            <div className="w-full sm:w-auto flex-grow text-right space-y-2">
                <div className="flex justify-between items-baseline font-bold text-2xl">
                    <span>Total:</span>
                    <span>${order.total.toLocaleString('es-CL')}</span>
                </div>
            </div>
        </div>
    </div>
  );
}
