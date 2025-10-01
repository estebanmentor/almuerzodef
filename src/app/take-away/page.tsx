

"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { RestaurantProvider } from "@/hooks/use-restaurants";
import { TakeAwayContent } from "@/components/app/take-away-content";


export default function TakeAwayPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
            <RestaurantProvider>
                <TakeAwayContent />
            </RestaurantProvider>
        </Suspense>
    )
}
