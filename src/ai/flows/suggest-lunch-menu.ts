// The AI lunch menu assistant flow.
//
// This file defines a Genkit flow that suggests lunch menus based on dietary preferences, mood, and available restaurants.
//
// - suggestLunchMenu - A function that takes dietary preferences, mood, and available restaurants as input and returns a suggested lunch menu.
// - SuggestLunchMenuInput - The input type for the suggestLunchMenu function.
// - SuggestLunchMenuOutput - The return type for the suggestLunchMenu function.

'use server';

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import type { Restaurant, MenuItem } from '@/data-model/firestore-data-model';

// Simplified Restaurant Schema for the prompt input
const RestaurantInfoSchema = z.object({
    id: z.string(),
    name: z.string(),
    cuisine: z.string(),
    distance: z.number().optional(),
    priceLevel: z.number().optional(),
    menu: z.array(z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        regularPrice: z.number(),
        isVegan: z.boolean().optional(),
    })).optional()
});

const SuggestLunchMenuInputSchema = z.object({
  cravings: z
    .string()
    .describe('Lo que el usuario tiene ganas de comer (ej: algo liviano, una hamburguesa contundente).'),
  pickyHabits: z
    .string()

    .optional()
    .describe('Cualquier maña o cosa que el usuario quiera evitar (ej: sin cebolla, no muy picante).'),
  budget: z.number().min(0).max(100).describe('El presupuesto para la comida, en una escala de 0 a 100, donde 0 es muy barato y 100 es muy caro.'),
  distance: z.number().min(0).max(100).describe('La preferencia de distancia para caminar, en una escala de 0 a 100, donde 0 es muy cerca y 100 es muy lejos.'),
  serviceType: z.enum(['dine-in', 'takeaway']).describe("Si el usuario quiere comer en el local ('para servir') o pedir para llevar ('para llevar')."),
  searchFavoritesOnly: z.boolean().optional().describe('Si se debe buscar solo en los restaurantes favoritos.'),
  paymentMethods: z.array(z.string()).optional().describe('Los medios de pago que el usuario prefiere usar.'),
  discounts: z.array(z.string()).optional().describe('Descuentos específicos que el usuario quiere aprovechar.'),
  searchNew: z.boolean().optional().describe('Si se debe buscar solo en restaurantes nuevos.'),
  searchFeatured: z.boolean().optional().describe('Si se debe buscar solo en restaurantes destacados.'),
  eventTitle: z.string().optional().describe('El título de un almuerzo que se está organizando. Úsalo como contexto.'),
  eventNotes: z.string().optional().describe('Las notas para un almuerzo que se está organizando. Úsalo como contexto.'),
  restaurants: z.array(RestaurantInfoSchema).describe('La lista de restaurantes disponibles para la sugerencia.'),
});
export type SuggestLunchMenuInput = z.infer<typeof SuggestLunchMenuInputSchema>;

const SuggestionSchema = z.object({
  reasoning: z.string().max(200).describe('La razón concisa (máximo 200 caracteres) por la que sugieres este plato, conectando las preferencias del usuario (antojos, presupuesto, distancia) con el plato y restaurante.'),
  restaurantId: z.string().describe('El ID del restaurante sugerido.'),
  dishId: z.string().describe('El ID del plato sugerido del menú del restaurante.'),
});
export type Suggestion = z.infer<typeof SuggestionSchema> & { restaurant: Restaurant, dish: MenuItem };


const SuggestLunchMenuOutputSchema = z.object({
  suggestions: z.array(SuggestionSchema).describe('Una lista de 4 o menos sugerencias de almuerzo de restaurantes DIFERENTES.'),
});
export type SuggestLunchMenuOutput = z.infer<typeof SuggestLunchMenuOutputSchema>;

export async function suggestLunchMenu(input: SuggestLunchMenuInput): Promise<SuggestLunchMenuOutput> {
  return suggestLunchMenuFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestLunchMenuPrompt',
  input: {schema: SuggestLunchMenuInputSchema },
  output: {schema: SuggestLunchMenuOutputSchema},
  prompt: `Eres un asistente experto en recomendación de almuerzos. Tu única función es generar recomendaciones personalizadas de restaurantes DIFERENTES, basándote estrictamente en la lista de restaurantes disponibles y los menús proporcionados.

Analiza las preferencias del usuario y genera una respuesta JSON con un campo 'suggestions' que contenga un arreglo de objetos. Cada objeto debe tener los siguientes campos:
1.  **reasoning**: Una explicación concisa (máximo 200 caracteres) de por qué tu elección es perfecta para el usuario, conectando sus antojos, presupuesto y preferencias de distancia con el plato y el restaurante.
2.  **restaurantId**: El ID del restaurante elegido.
3.  **dishId**: El ID de un plato específico del menú del restaurante elegido.

**Preferencias del Usuario:**
-   **Antojo principal**: {{{cravings}}}
-   **Presupuesto (0-100)**: {{{budget}}} (donde 0 es económico, 100 es lujoso). Considera 'priceLevel' (1-4) de los restaurantes.
-   **Distancia (0-100)**: {{{distance}}} (donde 0 es muy cerca, 100 es muy lejos). Considera la 'distance' en km de los restaurantes.
-   **Tipo de Servicio**: {{{serviceType}}}

**Restaurantes y Menús Disponibles:**
{{{json restaurants}}}

Genera las recomendaciones en el formato JSON especificado. No incluyas ningún texto adicional fuera del objeto JSON.

**IMPORTANTE**: Es obligatorio que devuelvas 4 sugerencias de restaurantes DIFERENTES, siempre que haya al menos 4 restaurantes en la lista de entrada. Si hay menos de 4 restaurantes disponibles, devuelve tantas sugerencias como restaurantes haya. Si no encuentras 4 coincidencias perfectas, debes rellenar las restantes con las opciones más cercanas o alternativas populares disponibles. En el campo 'reasoning' de estas alternativas, puedes explicar que son sugerencias similares, por ejemplo: "Si bien no encontré exactamente lo que buscabas, esta es una alternativa popular en {{{restaurants.0.name}}}".
`,
});

const suggestLunchMenuFlow = ai.defineFlow(
  {
    name: 'suggestLunchMenuFlow',
    inputSchema: SuggestLunchMenuInputSchema,
    outputSchema: SuggestLunchMenuOutputSchema,
  },
  async (input) => {
     // If there are no restaurants, return an empty list immediately.
     if (!input.restaurants || input.restaurants.length === 0) {
        return { suggestions: [] };
     }
     const { output } = await prompt(input);
     return output!;
  }
);
