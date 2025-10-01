
"use client";

import { useState, useEffect } from 'react';
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Users, Clock, CheckCircle, HelpCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { getLunchesForUser } from '@/services/reservationService';
import type { Reservation } from '@/data-model/firestore-data-model';
import { useAuth } from '@/hooks/use-auth';

type EnrichedReservation = Reservation & { restaurantName?: string };

const getStatusInfo = (status: string) => {
    switch (status) {
        case 'confirmado':
            return { icon: CheckCircle, color: 'text-green-500', label: 'Confirmado' };
        case 'pendiente-confirmacion':
            return { icon: HelpCircle, color: 'text-yellow-500', label: 'Pendiente' };
        case 'realizado':
            return { icon: CheckCircle, color: 'text-blue-500', label: 'Realizado' };
        case 'cancelado':
            return { icon: XCircle, color: 'text-red-500', label: 'Cancelado' };
        default:
            return { icon: AlertCircle, color: 'text-gray-500', label: 'Desconocido' };
    }
}

const LunchEventCard = ({ event }: { event: EnrichedReservation }) => {
    const eventDate = new Date(event.dateTime);
    const statusInfo = getStatusInfo(event.status);

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{event.title}</CardTitle>
                        <CardDescription>{event.restaurantName || event.restaurantId}</CardDescription>
                    </div>
                    <div className={`flex items-center gap-2 text-sm font-semibold ${statusInfo.color}`}>
                        <statusInfo.icon className="h-5 w-5" />
                        <span>{statusInfo.label}</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{eventDate.toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{eventDate.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs.</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{event.guests.length} invitado(s)</span>
                </div>
            </CardContent>
        </Card>
    )
}

export default function MyLunchesPage() {
    const { userId } = useAuth();
    const [lunches, setLunches] = useState<EnrichedReservation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) {
            setIsLoading(false);
            return;
        }
        const fetchLunches = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const userLunches = await getLunchesForUser(userId);
                setLunches(userLunches);
            } catch (err) {
                setError("No se pudieron cargar tus almuerzos. Inténtalo de nuevo más tarde.");
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchLunches();
    }, [userId]);

    const now = new Date();
    const upcomingLunches = lunches.filter(lunch => new Date(lunch.dateTime) >= now);
    const pastLunches = lunches.filter(lunch => new Date(lunch.dateTime) < now);

    const renderContent = (lunchList: EnrichedReservation[], emptyMessage: string) => {
        if (isLoading) {
            return (
                <div className="flex justify-center items-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            );
        }
        if (!userId) {
            return (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        Inicia sesión para ver tus almuerzos.
                    </CardContent>
                </Card>
            )
        }
        if (error) {
            return (
                 <Card>
                    <CardContent className="p-6 text-center text-destructive">
                        {error}
                    </CardContent>
                </Card>
            )
        }
        if (lunchList.length === 0) {
             return (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        {emptyMessage}
                    </CardContent>
                </Card>
            );
        }
        return (
            <div className="space-y-4">
                {lunchList.map(event => <LunchEventCard key={event.id} event={event} />)}
            </div>
        );
    };

    return (
        <div className="space-y-8 pt-8">
            <PageHeader
                title="Mis Almuerzos"
                description="Revisa tus próximos y pasados almuerzos."
            />
            <Tabs defaultValue="upcoming" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="upcoming">Próximos</TabsTrigger>
                    <TabsTrigger value="past">Pasados</TabsTrigger>
                </TabsList>
                <TabsContent value="upcoming" className="pt-4">
                    {renderContent(upcomingLunches, "No tienes almuerzos programados.")}
                </TabsContent>
                <TabsContent value="past" className="pt-4">
                    {renderContent(pastLunches, "No tienes almuerzos en tu historial.")}
                </TabsContent>
            </Tabs>
        </div>
    );
}
