

// This file defines the TypeScript interfaces for the documents stored in Firestore.
import { z } from 'zod';

export type ReservationStatus = 'confirmado' | 'pendiente-confirmacion' | 'lista-de-espera' | 'realizado' | 'cancelado';
export type GuestStatus = 'confirmado' | 'rechazado' | 'pendiente';

export interface Location {
    lat: number;
    lon: number;
}

export interface Address {
    street: string;
    number: string;
    complementary: string;
    commune: string;
    region: string;
}

export interface CapacitySpace {
    space: 'Salón' | 'Terraza' | 'Barra';
    chairs: number;
}

export interface OperatingHours {
    day: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo';
    open: string;
    close: string;
}

export interface Rating {
    google: number;
    userCount: number;
}

export interface Policies {
    noShowPolicyMinutes: number;
    acceptsOnlineReservations: boolean;
}


// --- Restaurant Data Model Split for Caching ---

// Represents core data that rarely changes.
export interface RestaurantStaticData {
    id: string;
    name: string;
    description: string;
    phone?: string;
    address: Address;
    location: Location;
    imageUrl: string;
    imageHint?: string;
    cuisine: string;
    capacity: CapacitySpace[];
    policies: Policies;
    // Add a few 'dynamic' properties needed even in static contexts
    isActive: boolean;
    availableServices: ('Para servir' | 'Para llevar')[];
}

// Represents operational data that changes frequently.
export interface RestaurantDynamicData {
    isActive: boolean;
    maxUsers: number;
    operatingHours: OperatingHours[];
    rating: Rating;
    paymentMethods: string[];
    isSponsored: boolean;
    isFeatured: boolean;
    isNew: boolean;
    priceLevel: number;
    availableServices: ('Para servir' | 'Para llevar')[];
    favoriteOfUserIds: string[];
    dailyMenuSubscriberIds?: string[];
    menu?: MenuItem[];
    promotions?: Promotion[];
}

// The complete Restaurant object, combining static and dynamic data.
export type Restaurant = RestaurantStaticData & Partial<RestaurantDynamicData> & {
    // This is calculated on the client/server at runtime, not stored in DB
    distance?: number;
};


export interface MenuItem {
    id: string;
    name: string;
    description: string;
    regularPrice: number;
    salePrice?: number;
    takeawayPrice?: number;
    category: 'Entrada' | 'Plato de Fondo' | 'Postre' | 'Bebida';
    imageUrl?: string;
    imageHint?: string;
    isFeatured?: boolean;
    isVegan?: boolean;
    allergens?: string[];
    availableForTakeaway?: boolean;
    stock?: number;
    rating?: number;
}

export interface Promotion {
    id: string;
    sponsor: string;
    description: string;
    amount: number;
    type: 'percentage' | 'fixed' | 'vendor';
    appliesTo: string;
    daysOfWeek: ('Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo')[];
    validFrom: string;
    validTo: string;
}


export interface Contact {
    id: string;
    ownerId: string;
    firstName: string;
    lastName: string;
    email?: string;
    whatsappPhone?: string;
    avatarUrl?: string;
}

export interface User {
    id: string; // The UID for the user
    email: string;
    firstName: string;
    lastName: string;
    displayName: string;
    photoURL?: string;
    favoriteRestaurantIds?: string[];
    createdAt: Date;
    phone?: string;
}

export interface Guest {
    contactId: string;
    name: string;
    status: GuestStatus;
    guestPin: string; // PIN for guests to manage their own attendance
}

export interface Reservation {
    id: string;
    organizerId: string;
    organizerName: string;
    restaurantId: string;
    title: string;
    dateTime: Date;
    status: ReservationStatus;
    isPrivate: boolean;
    numberOfGuests: number;
    guests: Guest[];
    notes?: string;

    paymentMethod?: string;
    sharePhoneNumber?: boolean;
    recurrenceRule?: string;
    createdAt: Date;
}

export interface TakeawayOrder {
    id: string;
    userId: string;
    userName: string;
    userPhone?: string;
    restaurantId: string;
    restaurantName: string;
    status: 'placed' | 'confirmed' | 'ready' | 'picked-up' | 'cancelled';
    items: {
        itemId: string;
        name: string;
        quantity: number;
        price: number;
    }[];
    total: number;
    pickupTime: Date;
    date: string; // YYYY-MM-DD
    timestamps: {
        placedAt: Date;
        confirmedAt?: Date;
        readyAt?: Date;
        pickedUpAt?: Date;
        cancelledAt?: Date;
    };
    notes?: string;
    paymentMethod?: string;
    appliedDiscountId?: string;
    appliedDiscountDescription?: string;
}

export interface CreateLunchEventOutput {
    success: boolean;
    eventId: string;
    message: string;
}

export type CreateLunchEventInput = z.infer<typeof import('../actions/event-actions').CreateLunchEventInputSchema>;


// We only export the TYPES from the server action schema, not the schema itself
// to avoid bundling server-only code (like Zod) on the client.
export type CreateTakeawayOrderInput = z.infer<typeof import('../actions/takeaway-actions').CreateTakeawayOrderInputSchema>;

export interface CreateTakeawayOrderOutput {
    success: boolean;
    orderId?: string;
    message: string;
};


export interface PaymentMethod {
    id: string;
    label: string;
    type: 'cash' | 'card' | 'bank' | 'app' | 'voucher';
    details: string;
}

export interface DashboardStats {
  reservations: {
    total: number;
    confirmed: number;
    pending: number;
    waitlist: number;
  };
  takeawayOrders: {
    total: number;
  };
  restaurants: {
    total: number;
    averageRating: number;
  };
}
