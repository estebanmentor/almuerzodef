
"use client";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Users, ShoppingBag, Search, Sparkles, Calendar, Heart } from "lucide-react";
import Link from "next/link";
import { RestaurantCarousel } from "@/components/app/restaurant-carousel";
import { RestaurantProvider, useRestaurants } from "@/hooks/use-restaurants";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Suspense } from "react";

const mainOptions = [
    {
        title: "Organizar Almuerzo",
        description: "Porque almorzar solo es 0 de 10",
        href: "/organize",
        icon: <Users className="w-10 h-10 text-primary" />,
        color: "bg-black text-white"
    },
    {
        title: "Pedir para Llevar",
        description: "Caminar un poco y almorzar en la of",
        href: "/take-away",
        icon: <ShoppingBag className="w-10 h-10 text-accent"/>,
        color: "bg-primary text-primary-foreground"
    }
]

const secondaryOptions = [
    {
        title: "OlivIA, tu Asistente",
        description: "Obtén sugerencias de almuerzo personalizadas.",
        href: "/assistant",
        icon: <Sparkles className="w-8 h-8 text-purple-500" />,
        color: "bg-purple-500/10"
    },
    {
        title: "¿Qué hay cerca para almorzar?",
        description: "Encuentra tu nueva picada.",
        href: "/discover",
        icon: <Search className="w-8 h-8 text-green-500" />,
        color: "bg-green-500/10"
    },
    {
        title: "Mis Almuerzos",
        description: "A los que te invitan, los que organizas y a los que fuiste",
        href: "/my-lunches",
        icon: <Calendar className="w-8 h-8 text-red-500" />,
        color: "bg-red-500/10"
    },
    {
        title: "Mis Favoritos",
        description: "Y a los que quieren saber que hay de almuerzo hoy",
        href: "/favorites",
        icon: <Heart className="w-8 h-8 text-pink-500" />,
        color: "bg-pink-500/10"
    },
];

function LaunchPageContent() {
    const { allRestaurants, loading } = useRestaurants();

    return (
        <div className="space-y-12 pt-8">
            <PageHeader
                title="¿Dónde almorzamos?"
                description="Organiza, pide o descubre tu próximo almuerzo desde aquí."
            />

            {/* Main Action Grid */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {mainOptions.map((option) => (
                     <Link key={option.href} href={option.href} passHref>
                        <div className={`w-full h-32 flex flex-col justify-center items-center gap-1 rounded-lg ${option.color} hover:brightness-90 transition-all cursor-pointer`}>
                            {option.icon}
                            <span className="text-xl font-semibold">{option.title}</span>
                            <p className="text-sm opacity-80 font-normal">{option.description}</p>
                        </div>
                    </Link>
                ))}
            </div>


            {/* Secondary Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                {secondaryOptions.map((option) => (
                    <Card key={option.href} className="flex flex-col hover:shadow-lg transition-shadow">
                        <Link href={option.href} className="flex flex-col flex-grow p-4 items-center text-center">
                            <div className={`p-3 rounded-full ${option.color} mb-3`}>
                                {option.icon}
                            </div>
                            <CardTitle className="text-base font-semibold">{option.title}</CardTitle>
                            <CardDescription className="text-xs mt-1">{option.description}</CardDescription>
                        </Link>
                    </Card>
                ))}
            </div>
            
            {/* Restaurant Carousels */}
            <div className="space-y-12">
                <RestaurantCarousel 
                    title="Restaurantes Cercanos"
                    restaurants={allRestaurants}
                    loading={loading}
                    filterType="all"
                />
                 <RestaurantCarousel 
                    title="Patrocinados"
                    restaurants={allRestaurants}
                    loading={loading}
                    filterType="sponsored"
                />
                 <RestaurantCarousel 
                    title="Gemas Ocultas"
                    restaurants={allRestaurants}
                    loading={loading}
                    filterType="gems"
                />
            </div>
        </div>
    );
}

// This is the correct structure. The page component provides the context,
// and the content component consumes it.
export default function LaunchPage() {
    return (
        <RestaurantProvider fetchMode="nearby">
            <LaunchPageContent />
        </RestaurantProvider>
    );
}
