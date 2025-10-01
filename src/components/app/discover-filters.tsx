
"use client";

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ArrowUpDown, Filter, X } from 'lucide-react';
import type { Restaurant } from '@/data-model/firestore-data-model';

export interface FiltersState {
    search: string;
    price: number[];
    openNow: boolean;
    cuisine: string[];
    payment: string[];
    features: string[];
    services: string[];
}

export interface SortState {
    by: 'distance' | 'rating' | 'price';
    order: 'asc' | 'desc';
}

interface DiscoverFiltersProps {
    allRestaurants: Restaurant[];
    currentFilters: FiltersState;
    onFiltersChange: (filters: FiltersState) => void;
    currentSort: SortState;
    onSortChange: (sort: SortState) => void;
}

export function DiscoverFilters({ allRestaurants, currentFilters, onFiltersChange, currentSort, onSortChange }: DiscoverFiltersProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [localFilters, setLocalFilters] = useState<FiltersState>(currentFilters);
    const [localSort, setLocalSort] = useState<SortState>(currentSort);

    const availableCuisines = useMemo(() => {
        const cuisines = new Set(allRestaurants.map(r => r.cuisine));
        return Array.from(cuisines).sort();
    }, [allRestaurants]);

    const availablePayments = useMemo(() => {
        const payments = new Set(allRestaurants.flatMap(r => r.paymentMethods || []));
        return Array.from(payments).sort();
    }, [allRestaurants]);
    
    const handleCheckboxChange = (field: keyof FiltersState, value: any, checked: boolean) => {
        setLocalFilters(prev => {
            const list = (prev[field] as any[]) || [];
            if (checked) {
                return { ...prev, [field]: [...list, value] };
            } else {
                return { ...prev, [field]: list.filter(item => item !== value) };
            }
        });
    };

    const handlePriceChange = (value: string) => {
        const price = parseInt(value, 10);
        setLocalFilters(prev => ({
            ...prev,
            price: prev.price.includes(price) ? [] : [price],
        }));
    };
    
    const handleApply = () => {
        onFiltersChange(localFilters);
        onSortChange(localSort);
        setIsOpen(false);
    };

    const handleReset = () => {
        const initialFilters: FiltersState = {
            search: '',
            price: [],
            openNow: false,
            cuisine: [],
            payment: [],
            features: [],
            services: [],
        };
        const initialSort: SortState = { by: 'distance', order: 'asc' };
        setLocalFilters(initialFilters);
        setLocalSort(initialSort);
        onFiltersChange(initialFilters);
        onSortChange(initialSort);
        setIsOpen(false);
    }
    
    const activeFilterCount =
        (localFilters.search ? 1 : 0) +
        localFilters.price.length +
        (localFilters.openNow ? 1 : 0) +
        localFilters.cuisine.length +
        localFilters.payment.length +
        localFilters.features.length +
        localFilters.services.length;

    return (
        <>
            <div className="fixed bottom-4 right-4 z-50">
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                    <SheetTrigger asChild>
                         <Button size="lg" className="rounded-full shadow-lg h-14 relative flex items-center gap-2 px-5">
                            <ArrowUpDown className="h-6 w-6" />
                            <span>Filtra y Ordena</span>
                            {activeFilterCount > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-destructive-foreground">
                                    {activeFilterCount}
                                </span>
                            )}
                        </Button>
                    </SheetTrigger>
                    <SheetContent className="flex flex-col p-0">
                        <SheetHeader className="p-6 pb-4">
                            <SheetTitle>Filtros y Orden</SheetTitle>
                            <SheetDescription>
                                Refina tu búsqueda para encontrar el restaurante perfecto.
                            </SheetDescription>
                        </SheetHeader>
                        <Separator />
                        <ScrollArea className="flex-grow">
                            <div className="p-6 space-y-6">
                                {/* Search */}
                                <div>
                                    <Label htmlFor="search-filter">Buscar por nombre o cocina</Label>
                                    <Input 
                                        id="search-filter"
                                        placeholder="Ej: Sushi, El Sabor de Mamá..."
                                        value={localFilters.search}
                                        onChange={e => setLocalFilters(f => ({ ...f, search: e.target.value }))}
                                    />
                                </div>
                                
                                {/* Sort */}
                                <div className="space-y-2">
                                    <Label>Ordenar Por</Label>
                                    <RadioGroup
                                        value={localSort.by}
                                        onValueChange={(value) => setLocalSort(s => ({ ...s, by: value as SortState['by'] }))}
                                        className="flex flex-col gap-2"
                                    >
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="distance" id="sort-distance" /><Label htmlFor="sort-distance">Distancia</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="rating" id="sort-rating" /><Label htmlFor="sort-rating">Mejor Calificados</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="price" id="sort-price" /><Label htmlFor="sort-price">Nivel de Precio</Label></div>
                                    </RadioGroup>
                                </div>

                                {/* Open Now */}
                                <div className="flex items-center justify-between rounded-lg border p-4">
                                     <Label htmlFor="open-now-filter">Abierto Ahora</Label>
                                     <Switch id="open-now-filter" checked={localFilters.openNow} onCheckedChange={checked => setLocalFilters(f => ({...f, openNow: checked }))} />
                                </div>

                                {/* Price Level */}
                                <div className="space-y-2">
                                    <Label>Nivel de Precio</Label>
                                    <RadioGroup
                                        value={localFilters.price[0]?.toString() || ""}
                                        onValueChange={handlePriceChange}
                                        className="flex flex-wrap gap-4"
                                    >
                                        {[1,2,3,4].map(price => (
                                            <div key={price} className="flex items-center space-x-2">
                                                <RadioGroupItem value={price.toString()} id={`price-${price}`} />
                                                <Label htmlFor={`price-${price}`} className="font-normal">{"$".repeat(price)}</Label>
                                            </div>
                                        ))}
                                    </RadioGroup>
                                </div>
                                
                                {/* Cuisine */}
                                <div className="space-y-2">
                                    <Label>Tipo de Cocina</Label>
                                    {availableCuisines.map(cuisine => (
                                        <div key={cuisine} className="flex items-center space-x-2">
                                            <Checkbox id={`cuisine-${cuisine}`} checked={localFilters.cuisine.includes(cuisine)} onCheckedChange={checked => handleCheckboxChange('cuisine', cuisine, !!checked)} />
                                            <Label htmlFor={`cuisine-${cuisine}`} className="font-normal">{cuisine}</Label>
                                        </div>
                                    ))}
                                </div>

                                {/* Payment Methods */}
                                <div className="space-y-2">
                                    <Label>Medios de Pago</Label>
                                    {availablePayments.map(payment => (
                                        <div key={payment} className="flex items-center space-x-2">
                                            <Checkbox id={`payment-${payment}`} checked={localFilters.payment.includes(payment)} onCheckedChange={checked => handleCheckboxChange('payment', payment, !!checked)} />
                                            <Label htmlFor={`payment-${payment}`} className="font-normal">{payment ? payment.replace('pay-', '').replace('-', ' ') : ''}</Label>
                                        </div>
                                    ))}
                                </div>
                                
                                {/* Features */}
                                 <div className="space-y-2">
                                    <Label>Características</Label>
                                    <div className="flex items-center space-x-2"><Checkbox id="feature-sponsored" checked={localFilters.features.includes('sponsored')} onCheckedChange={c => handleCheckboxChange('features', 'sponsored', !!c)} /><Label htmlFor="feature-sponsored" className="font-normal">Patrocinado</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="feature-featured" checked={localFilters.features.includes('featured')} onCheckedChange={c => handleCheckboxChange('features', 'featured', !!c)} /><Label htmlFor="feature-featured" className="font-normal">Destacado</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="feature-new" checked={localFilters.features.includes('new')} onCheckedChange={c => handleCheckboxChange('features', 'new', !!c)} /><Label htmlFor="feature-new" className="font-normal">Nuevo</Label></div>
                                </div>

                                 {/* Services */}
                                <div className="space-y-2">
                                    <Label>Servicios</Label>
                                    <div className="flex items-center space-x-2"><Checkbox id="service-dinein" checked={localFilters.services.includes('Para servir')} onCheckedChange={c => handleCheckboxChange('services', 'Para servir', !!c)} /><Label htmlFor="service-dinein" className="font-normal">Para Servir</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="service-takeaway" checked={localFilters.services.includes('Para llevar')} onCheckedChange={c => handleCheckboxChange('services', 'Para llevar', !!c)} /><Label htmlFor="service-takeaway" className="font-normal">Para Llevar</Label></div>
                                </div>

                            </div>
                        </ScrollArea>
                        <Separator />
                        <SheetFooter className="p-4 flex-row gap-2 justify-end">
                            <Button variant="ghost" onClick={handleReset}>Resetear</Button>
                            <Button onClick={handleApply}>Aplicar</Button>
                        </SheetFooter>
                    </SheetContent>
                </Sheet>
            </div>
        </>
    );
}
