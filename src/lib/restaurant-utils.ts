
import type { Restaurant } from '@/data-model/firestore-data-model';

export const getOpenStatus = (operatingHours: Restaurant['operatingHours']) => {
    if (!operatingHours || operatingHours.length === 0) {
        return { status: 'desconocido', message: 'Horario no disponible' };
    }

    const now = new Date();
    const dayOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][now.getDay()];

    const todaysHours = operatingHours.find(h => h.day === dayOfWeek);

    if (!todaysHours) {
        return { status: 'cerrado', message: 'Cerrado hoy' };
    }

    const [openHour, openMinute] = todaysHours.open.split(':').map(Number);
    const [closeHour, closeMinute] = todaysHours.close.split(':').map(Number);
    
    const openTime = new Date();
    openTime.setHours(openHour, openMinute, 0, 0);

    const closeTime = new Date();
    if (closeHour < openHour) { // Handles overnight closing times
        closeTime.setDate(closeTime.getDate() + 1);
    }
    closeTime.setHours(closeHour, closeMinute, 0, 0);


    if (now >= openTime && now < closeTime) {
         const diffMinutes = Math.round((closeTime.getTime() - now.getTime()) / 60000);
         if (diffMinutes <= 60) {
            return { status: 'cierra-pronto', message: `Cierra en ${diffMinutes} min` };
         }
        return { status: 'abierto', message: `Abierto hasta las ${todaysHours.close}` };
    }

    return { status: 'cerrado', message: `Abre a las ${todaysHours.open}` };
}
