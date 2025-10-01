
"use client";

import { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2 } from "lucide-react";
import { useRestaurants } from '@/hooks/use-restaurants';

export function LocationHandler() {
  const { userLocation, diagnosticData, loading } = useRestaurants();
  const [address, setAddress] = useState("Apoquindo 4200");

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddress(e.target.value);
  };

  const handleUpdateAddress = () => {
    // In a real implementation, this would trigger a re-fetch of restaurants
    // based on the new address, likely after geocoding it.
    console.log("New address to check:", address);
  };

  return (
    <Card className="bg-muted/50 border-dashed">
      <CardContent className="p-4 flex flex-col md:flex-row items-center gap-4 text-sm">
        <div className="flex items-center gap-3 flex-1">
            <MapPin className="h-6 w-6 text-primary shrink-0" />
            <div className="flex-grow">
                {userLocation ? (
                    <p>
                        Usando tu ubicación actual. Se encontraron <span className="font-bold">{diagnosticData?.filteredCount ?? 0}</span> de <span className="font-bold">{diagnosticData?.totalDocsInDB ?? 0}</span> restaurantes en un radio de 3 km.
                    </p>
                ) : (
                    <p>
                        No pudimos obtener tu ubicación. Ingresa la dirección que quieres que revisemos.
                    </p>
                )}
            </div>
        </div>
        {!userLocation && (
            <div className="flex w-full md:w-auto items-center gap-2">
                <Input 
                    type="text" 
                    value={address}
                    onChange={handleAddressChange}
                    className="max-w-xs bg-background"
                    placeholder="Ej: Apoquindo 4200, Santiago"
                />
                <Button onClick={handleUpdateAddress} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Revisar"}
                </Button>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
