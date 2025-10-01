
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Users, Send, Loader2, Sparkles, Search, ArrowLeft, ArrowRight, Settings2, MapPin, Lock } from "lucide-react";
import { format } from 'date-fns';
import { useRestaurants } from "@/hooks/use-restaurants";
import type { Contact } from "@/data-model/firestore-data-model";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { createLunchEventAction } from "@/actions/event-actions";
import type { Restaurant } from "@/data-model/firestore-data-model";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useContacts } from "@/hooks/use-contacts";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ContactSelectionModal } from "@/components/app/contact-selection-modal";
import { RestaurantSelectionModal } from "@/components/app/restaurant-selection-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "../ui/card";
import { useAuth } from "@/hooks/use-auth";
import Link from "next/link";
import { PageHeader } from "./page-header";

const formSchema = z.object({
  title: z.string().min(3, "El título debe tener al menos 3 caracteres."),
  date: z.string().min(1, "La fecha es obligatoria."),
  time: z.string().min(1, "La hora es obligatoria."),
  restaurantName: z.string().min(1, "Debes seleccionar un restaurante."),
  notes: z.string().optional(),
  isRecurring: z.boolean().default(false),
  recurrenceRule: z.object({
    frequency: z.enum(['weekly', 'monthly', 'annually']).optional(),
    interval: z.number().min(1).default(1),
    days: z.array(z.string()).optional(),
  }).optional(),
  sharePhoneNumber: z.boolean().default(false),
  paymentMethod: z.string().min(1, "Debes seleccionar cómo se pagará la cuenta."),
  status: z.enum(['confirmado', 'lista-de-espera', 'pendiente-confirmacion']),
  isPrivate: z.boolean().default(true),
});

const WIZARD_STEPS = [
    { id: 'guests', name: 'Invitados', icon: Users },
    { id: 'location', name: 'Lugar y Fecha', icon: MapPin },
    { id: 'details', name: 'Detalles', icon: Settings2 },
];

interface OrganizeLunchClientProps {
    initialRestaurantName?: string;
}

export function OrganizeLunchClient({ initialRestaurantName = "" }: OrganizeLunchClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const { allRestaurants: restaurants } = useRestaurants();
  const { contacts, loading: contactsLoading, selectedContacts, setSelectedContacts } = useContacts();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isRestaurantModalOpen, setIsRestaurantModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const dineInRestaurants = useMemo(() => {
    return restaurants.filter(r => r.availableServices.includes('Para servir'));
  }, [restaurants]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        title: "",
        date: format(new Date(), 'yyyy-MM-dd'),
        time: "13:00",
        restaurantName: initialRestaurantName || "",
        notes: "",
        isRecurring: false,
        recurrenceRule: {
            frequency: undefined,
            interval: 1,
            days: [],
        },
        sharePhoneNumber: false,
        paymentMethod: 'pay-own',
        status: 'confirmado',
        isPrivate: true,
    },
  });

  useEffect(() => {
    if (initialRestaurantName) {
        const restaurant = dineInRestaurants.find(r => r.name === decodeURIComponent(initialRestaurantName));
        if (restaurant) {
            form.setValue('restaurantName', restaurant.name, { shouldValidate: true });
            if (!form.getValues('title')) {
                form.setValue('title', `Almuerzo en ${restaurant.name}`);
            }
        }
    }
  }, [initialRestaurantName, dineInRestaurants, form]);

  const selectedRestaurantName = form.watch('restaurantName');
  const selectedRestaurant = useMemo(() => {
    return restaurants.find(r => r.name === selectedRestaurantName) || null;
  }, [selectedRestaurantName, restaurants]);

  const handleRestaurantSelection = (restaurant: Restaurant) => {
    form.setValue('restaurantName', restaurant.name, { shouldValidate: true });
    if (!form.getValues('title')) {
        form.setValue('title', `Almuerzo en ${restaurant.name}`);
    }
    setIsRestaurantModalOpen(false);
  }
  
  const onSubmit: SubmitHandler<z.infer<typeof formSchema>> = async (data) => {
    setLoading(true);
    if (!selectedRestaurant) {
        toast({ variant: "destructive", title: "Restaurante no válido" });
        setLoading(false);
        return;
    }
    
    if (!user || !user.uid || !user.displayName) {
        toast({ variant: "destructive", title: "Error de autenticación" });
        setLoading(false);
        return;
    }

    try {
      const dateTime = new Date(`${data.date}T${data.time}`);
      
      const response = await createLunchEventAction({
        ...data,
        restaurantId: selectedRestaurant.id,
        restaurantName: selectedRestaurant.name,
        organizerId: user.uid,
        organizerName: user.displayName,
        dateTime: dateTime.toISOString(),
        guests: selectedContacts.map(c => ({ id: c.id, name: `${c.firstName} ${c.lastName}` })),
      });

      if (response.success) {
        toast({
          title: "¡Almuerzo Creado!",
          description: response.message,
        });
        form.reset();
        setSelectedContacts([]);
        router.push('/my-lunches');
      } else {
         throw new Error(response.message || "Ocurrió un error desconocido.");
      }
    } catch (err: unknown) {
      console.error("Error creating lunch event:", err);
      const errorMessage = err instanceof Error ? err.message : "¡Oh no! Algo salió mal.";
      toast({ variant: "destructive", title: "Error al crear el evento", description: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = async () => {
    let fieldsToValidate: (keyof z.infer<typeof formSchema> | `recurrenceRule.${string}`)[] = [];
    if (currentStep === 0) {
        if (selectedContacts.length === 0) {
            toast({ variant: 'destructive', title: 'Sin Invitados', description: 'Debes añadir al menos un invitado.' });
            return;
        }
    } else if (currentStep === 1) {
        fieldsToValidate = ['restaurantName', 'date', 'time', 'isRecurring'];
        if (form.getValues('isRecurring')) {
             fieldsToValidate.push('recurrenceRule.frequency', 'recurrenceRule.interval', 'recurrenceRule.days');
        }
    }
    
    const isValid = fieldsToValidate.length > 0 ? await form.trigger(fieldsToValidate as any) : true;

    if (isValid) {
      setCurrentStep(prev => prev + 1);
    }
  };
  const handlePrevStep = () => setCurrentStep(prev => prev - 1);
  
  const handleContactConfirm = (newlySelectedContacts: Contact[]) => {
      setSelectedContacts(newlySelectedContacts);
      setIsContactModalOpen(false);
  };

  return (
    <>
      <div className="space-y-6 pt-8">
        <PageHeader
            title="Organizar Almuerzo"
            description="Sigue los pasos para planificar tu próximo encuentro."
        />
        
        <div className="space-y-2">
            <Progress value={((currentStep + 1) / WIZARD_STEPS.length) * 100} className="w-full h-2" />
            <div className="flex justify-between">
                {WIZARD_STEPS.map((step, index) => (
                    <div key={step.id} className="flex flex-col items-center gap-1">
                        <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs ${index <= currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                            <step.icon className="h-4 w-4" />
                        </div>
                        <p className={`text-xs mt-1 ${index <= currentStep ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{step.name}</p>
                    </div>
                ))}
            </div>
        </div>

        <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="min-h-[250px]">
            {currentStep === 0 && (
                <div className="space-y-4 animate-in fade-in">
                    <Card className="text-center p-6 sm:p-8">
                        <h3 className="text-lg font-semibold">¿Con quiénes te gustaría almorzar?</h3>
                        <p className="text-muted-foreground text-sm mb-4">Selecciona uno o más contactos de tu agenda.</p>
                        <div className="flex justify-center gap-2">
                            <Button type="button" size="lg" onClick={() => setIsContactModalOpen(true)}>
                                <Users className="mr-2 h-4 w-4" />
                                {selectedContacts.length > 0 ? `(${selectedContacts.length}) Editar Invitados` : "Seleccionar Invitados"}
                            </Button>
                            <Button asChild type="button" variant="outline" size="lg">
                                <Link href="/contacts?from=organize">
                                    Ir a Contactos
                                </Link>
                            </Button>
                        </div>
                    </Card>
                    {selectedContacts.length > 0 && (
                        <div className="space-y-2 pt-2">
                            <Label>Invitados Seleccionados</Label>
                            <div className="flex flex-wrap gap-2">
                            {selectedContacts.map((contact) => (
                                <div key={contact.id} className="flex items-center gap-2 bg-muted p-1.5 rounded-md text-sm">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={contact.avatarUrl} alt={`${contact.firstName} ${contact.lastName}`} />
                                    <AvatarFallback>{contact.firstName.substring(0, 1)}{contact.lastName?.substring(0,1)}</AvatarFallback>
                                </Avatar>
                                <span>{contact.firstName} {contact.lastName}</span>
                                </div>
                            ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
            {currentStep === 1 && (
                 <div className="space-y-4 animate-in fade-in">
                    <FormField
                        control={form.control}
                        name="restaurantName"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Restaurante</FormLabel>
                            <div className="flex items-center gap-2">
                                <FormControl>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal flex-grow"
                                        onClick={() => setIsRestaurantModalOpen(true)}
                                    >
                                        {field.value ? field.value : "Selecciona un restaurante"}
                                    </Button>
                                </FormControl>
                                <TooltipProvider>
                                     <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Link href="/assistant?from=organize" passHref>
                                                <Button asChild type="button" variant="outline" size="icon" aria-label="Sugerir con IA">
                                                    <a><Sparkles className="h-4 w-4 text-primary" /></a>
                                                </Button>
                                            </Link>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Sugerir con OlivIA</p></TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Link href="/discover?from=organize" passHref>
                                                <Button asChild type="button" variant="outline" size="icon" aria-label="Explorar restaurantes">
                                                    <a><Search className="h-4 w-4" /></a>
                                                </Button>
                                            </Link>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Explorar Restaurantes</p></TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                       <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => ( <FormItem><FormLabel>Fecha</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>)}
                        />
                        <FormField
                            control={form.control}
                            name="time"
                            render={({ field }) => (<FormItem><FormLabel>Hora</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>)}
                        />
                    </div>
                 </div>
            )}
            {currentStep === 2 && (
                <div className="space-y-4 animate-in fade-in">
                    <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabel>Título del Almuerzo</FormLabel><FormControl><Input placeholder="Ej: Almuerzo de equipo" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                        <FormItem>
                            <FormLabel>¿Cómo se paga la cuenta?</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona cómo se pagará" /></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="pay-own">Cada uno paga lo suyo</SelectItem><SelectItem value="split-equally">Dividir en partes iguales</SelectItem><SelectItem value="host-pays">Invita la casa (yo pago)</SelectItem></SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="notes" render={({ field }) => (<FormItem><FormLabel>Notas o Comentarios (Opcional)</FormLabel><FormControl><Textarea placeholder="Añade detalles importantes..." {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="status" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Estado inicial de la reserva</FormLabel>
                             <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un estado" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="confirmado">Confirmado (Reserva inmediata)</SelectItem>
                                    <SelectItem value="pendiente-confirmacion">Pendiente (Requiere aprobación del local)</SelectItem>
                                    <SelectItem value="lista-de-espera">Lista de Espera</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="sharePhoneNumber" render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5"><FormLabel>Compartir mi teléfono</FormLabel><p className="text-xs text-muted-foreground">Permite que el restaurante te contacte.</p></div>
                                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="isPrivate" render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <FormLabel className="flex items-center gap-2"><Lock className="h-4 w-4" /> Almuerzo Privado</FormLabel>
                                    <p className="text-xs text-muted-foreground">Solo invitados pueden ver y unirse.</p>
                                </div>
                                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                            </FormItem>
                        )} />
                    </div>
                </div>
            )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-4">
                {currentStep > 0 && <Button type="button" variant="outline" onClick={handlePrevStep}><ArrowLeft className="mr-2 h-4 w-4"/> Atrás</Button>}
                {currentStep < WIZARD_STEPS.length - 1 && <Button type="button" onClick={handleNextStep}>Siguiente <ArrowRight className="ml-2 h-4 w-4"/></Button>}
                {currentStep === WIZARD_STEPS.length - 1 && <Button type="submit" className="bg-primary hover:bg-primary/90" disabled={loading}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Crear Almuerzo</Button>}
            </div>
        </form>
        </Form>
    </div>
    <ContactSelectionModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} contacts={contacts} loading={contactsLoading} initialSelectedContacts={selectedContacts} onConfirm={handleContactConfirm} />
    <RestaurantSelectionModal isOpen={isRestaurantModalOpen} onClose={() => setIsRestaurantModalOpen(false)} restaurants={dineInRestaurants} onConfirm={handleRestaurantSelection} />
    </>
  );
}
