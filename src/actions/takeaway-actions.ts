
'use server';

import { z } from 'zod';
import { adminDb } from '@/lib/firebase-admin';
import type { TakeawayOrder, CreateTakeawayOrderOutput } from '../data-model/firestore-data-model';
import { getUserProfile } from '@/services/userService';
import { collection, doc, setDoc } from 'firebase/firestore';

// Zod schema for input validation, placed back here to avoid client-side bundling issues.
export const CreateTakeawayOrderInputSchema = z.object({
    userId: z.string().min(1, 'User ID is required.'),
    restaurantId: z.string().min(1, 'Restaurant ID is required.'),
    restaurantName: z.string().min(1, 'Restaurant name is required.'),
    userPhone: z.string().optional(),
    items: z.array(z.object({
        itemId: z.string(),
        name: z.string(),
        quantity: z.number().min(1),
        price: z.number(),
    })).min(1, 'Order must contain at least one item.'),
    total: z.number().min(0),
    pickupTime: z.string().datetime('Invalid pickup time format.'),
    notes: z.string().optional(),
    paymentMethod: z.string().optional(),
    appliedDiscountId: z.string().optional(),
    appliedDiscountDescription: z.string().optional(),
});

export type CreateTakeawayOrderInput = z.infer<typeof CreateTakeawayOrderInputSchema>;


/**
 * Server Action to create a takeaway order.
 * This saves the order to the 'takeawayOrders' collection in Firestore.
 *
 * @param input - The data for creating the takeaway order.
 * @returns The result of the order creation.
 */
export async function createTakeawayOrderAction(input: CreateTakeawayOrderInput): Promise<CreateTakeawayOrderOutput> {
    try {
        const validatedInput = CreateTakeawayOrderInputSchema.safeParse(input);
        if (!validatedInput.success) {
          console.error("Invalid input for createTakeawayOrderAction:", validatedInput.error.format());
          throw new Error("Los datos proporcionados son inválidos.");
        }
        const { data } = validatedInput;

        // Fetch user profile to get the name securely on the server
        const userProfile = await getUserProfile(data.userId);
        if (!userProfile || !userProfile.displayName) {
            throw new Error('No se pudo encontrar el perfil del usuario o el nombre no está disponible.');
        }

        const pickupDate = new Date(data.pickupTime);

        const ordersCollection = collection(adminDb, 'takeawayOrders');
        const orderRef = doc(ordersCollection); // Use Firestore's auto-generated ID.
        const orderId = orderRef.id;
        
        const orderData: TakeawayOrder = {
            id: orderId, // Store the ID inside the document
            userId: data.userId,
            userName: userProfile.displayName, // Use the fetched name
            userPhone: data.userPhone,
            restaurantId: data.restaurantId,
            restaurantName: data.restaurantName,
            status: 'placed',
            items: data.items,
            total: data.total,
            pickupTime: pickupDate,
            timestamps: {
                placedAt: new Date(),
            },
            notes: data.notes,
            paymentMethod: data.paymentMethod,
            date: pickupDate.toISOString().split('T')[0], // YYYY-MM-DD format
            appliedDiscountId: data.appliedDiscountId,
            appliedDiscountDescription: data.appliedDiscountDescription,
        };

        await setDoc(orderRef, orderData);
        
        // Here you would typically trigger a notification to the restaurant.
        console.log(`Simulando notificación al restaurante "${data.restaurantName}" sobre el nuevo pedido ${orderId}.`);

        return {
            success: true,
            orderId: orderId,
            message: '¡Pedido realizado con éxito!',
        };

    } catch (error) {
        console.error("Error executing createTakeawayOrderAction:", error);
        const errorMessage = error instanceof Error ? error.message : 'Se produjo un error desconocido.';
        return {
            success: false,
            message: `Error al realizar el pedido: ${errorMessage}`,
        };
    }
}
