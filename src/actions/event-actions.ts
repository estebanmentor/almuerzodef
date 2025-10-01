
'use server';

import { z } from 'zod';
import { adminDb } from '@/lib/firebase-admin';
import type { Reservation, CreateLunchEventOutput } from '../data-model/firestore-data-model';
import { collection, doc, setDoc } from 'firebase/firestore';


// Updated and more detailed Zod schema for input validation
export const CreateLunchEventInputSchema = z.object({
    restaurantId: z.string().min(1, 'Restaurant ID is required'),
    restaurantName: z.string().min(1, 'Restaurant name is required'),
    organizerId: z.string().min(1, 'Organizer ID is required'),
    organizerName: z.string().min(1, 'Organizer name is required'),
    title: z.string().min(3, 'Title must be at least 3 characters'),
    dateTime: z.string().datetime('Invalid date-time format'),
    guests: z.array(z.object({
        id: z.string(),
        name: z.string(),
    })).default([]),
    notes: z.string().optional(),
    status: z.enum(['confirmado', 'lista-de-espera', 'pendiente-confirmacion']),
    isPrivate: z.boolean().default(true),
    paymentMethod: z.string().optional(),
    sharePhoneNumber: z.boolean().optional(),
    isRecurring: z.boolean().optional(),
    recurrenceRule: z.string().optional(),
});

export type CreateLunchEventInput = z.infer<typeof CreateLunchEventInputSchema>;

/**
 * Server Action to create a lunch event.
 * This now saves the event to the 'reservations' collection in Firestore.
 *
 * @param input - The data for creating the lunch event.
 * @returns The result of the lunch event creation.
 */
export async function createLunchEventAction(input: CreateLunchEventInput): Promise<CreateLunchEventOutput> {
  try {
    const validatedInput = CreateLunchEventInputSchema.safeParse(input);
    if (!validatedInput.success) {
      console.error("Invalid input for createLunchEventAction:", validatedInput.error.format());
      throw new Error("Los datos proporcionados son inválidos. Revisa la información e intenta de nuevo.");
    }
    const { data } = validatedInput;


    const reservationsCollection = collection(adminDb, 'reservations');
    const reservationRef = doc(reservationsCollection); // Auto-generate ID
    const eventId = reservationRef.id;
    const eventUrl = `https://almuerzo.cl/event/${eventId}`;

    // 1. Create the reservation document in Firestore
    
    // Base reservation data object
    const reservationData: Reservation = {
        id: eventId, // Store the ID inside the document
        organizerId: data.organizerId,
        restaurantId: data.restaurantId,
        organizerName: data.organizerName,
        title: data.title,
        dateTime: new Date(data.dateTime), // Convert string to Date object for Firestore
        status: data.status as Reservation['status'],
        isPrivate: data.isPrivate ?? true,
        numberOfGuests: data.guests.length,
        guests: data.guests.map(g => ({
            contactId: g.id,
            name: `${g.name || 'Invitado'}`,
            status: 'pendiente', // Initial status for all guests
            guestPin: Math.floor(100000 + Math.random() * 900000).toString(), // Generate 6-digit PIN
        })),
        notes: data.notes,
        paymentMethod: data.paymentMethod,
        sharePhoneNumber: data.sharePhoneNumber,
        createdAt: new Date(), // Use a server timestamp for creation
    };
    
    // Conditionally add recurrenceRule only if it's a recurring event and the rule is defined
    if (data.isRecurring && data.recurrenceRule) {
        (reservationData as any).recurrenceRule = data.recurrenceRule;
    }


    await setDoc(reservationRef, reservationData);
    console.log(`Reserva creada con éxito en Firestore con ID: ${eventId}`);

    // 2. Simulate sending invitations to guests
    for (const guest of reservationData.guests) {
        let invitationMessage = '';
        const guestName = guest.name;
        // A simple way to determine contact method. In a real app, this would be more robust.
        const contactMethod = 'Email'; // Simplified for now
        
        const guestPin = guest.guestPin;


        switch(data.status) {
            case 'lista-de-espera':
                invitationMessage = `¡Hola ${guestName}! ${data.organizerName} te ha puesto en la lista de espera para un almuerzo: "${data.title}" en ${data.restaurantName}. Te notificaremos si se libera un espacio. Detalles: ${eventUrl}`;
                break;
            case 'pendiente-confirmacion':
                invitationMessage = `¡Hola ${guestName}! ${data.organizerName} ha solicitado una reserva para "${data.title}" en ${data.restaurantName}. Te notificaremos tan pronto como el restaurante confirme. Detalles: ${eventUrl}`;
                break;
            case 'confirmado':
            default:
                 invitationMessage = `¡Hola ${guestName}! ${data.organizerName} te ha invitado a un almuerzo: "${data.title}" en ${data.restaurantName}. Revisa los detalles y confirma tu asistencia aquí (tu PIN es ${guestPin}): ${eventUrl}`;
                 break;
        }
      console.log(`Simulando envío de invitación a ${guestName} vía ${contactMethod}: ${invitationMessage}`);
      // In a real app, you would integrate with services like Twilio for SMS/WhatsApp, SendGrid for email, etc.
    }

    // 3. Simulate notifying the restaurant
     let restaurantNotification = '';
     let successMessage = '';
     switch(data.status) {
        case 'lista-de-espera':
            restaurantNotification = `Nuevo registro en lista de espera para ${reservationData.guests.length + 1} personas para el ${new Date(data.dateTime).toLocaleString('es-CL')}. Almuerzo: ${data.title}. ID: ${eventId}.`;
            successMessage = `¡Estás en la lista de espera! Se notificó al restaurante y a tus invitados.`;
            break;
        case 'pendiente-confirmacion':
            restaurantNotification = `Nueva solicitud de reserva para ${reservationData.guests.length + 1} personas para el ${new Date(data.dateTime).toLocaleString('es-CL')}. Almuerzo: ${data.title}. ID: ${eventId}. Por favor, confirma o rechaza esta solicitud en tu panel de administrador.`;
            successMessage = `¡Solicitud de reserva enviada! El restaurante ha sido notificado y te avisaremos cuando la confirmen.`;
            break;
        case 'confirmado':
        default:
            restaurantNotification = `Nueva reserva confirmada para ${reservationData.guests.length + 1} personas el ${new Date(data.dateTime).toLocaleString('es-CL')}. Almuerzo: ${data.title}. ID: ${eventId}.`;
            successMessage = `¡Almuerzo creado y ${reservationData.guests.length} invitaciones enviadas! El restaurante ha sido notificado.`;
            break;
     }

    console.log(`Simulando notificación al restaurante "${data.restaurantName}": ${restaurantNotification}`);
      
    return {
      success: true,
      eventId: eventId,
      message: successMessage,
    };
  } catch (error) {
    console.error("Error executing createLunchEventAction:", error);
    const errorMessage = error instanceof Error ? error.message : 'Se produjo un error desconocido.';
    return {
      success: false,
      eventId: '',
      message: `Error al crear el almuerzo: ${errorMessage}`,
    };
  }
}
