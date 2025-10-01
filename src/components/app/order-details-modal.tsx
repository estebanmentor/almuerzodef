
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { TakeawayOrder } from "@/data-model/firestore-data-model";
import { ScrollArea } from "../ui/scroll-area";
import Link from "next/link";
import { Button } from "../ui/button";
import { useToast } from "@/hooks/use-toast";
import { ClipboardCopy } from "lucide-react";
import { OrderDetailsContent } from "./order-details-content";

interface OrderDetailsModalProps {
  order: TakeawayOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export function OrderDetailsModal({ order, isOpen, onClose }: OrderDetailsModalProps) {
  const { toast } = useToast();
  if (!order) return null;

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/take-away/order/${order.id}` : '';
  
  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    toast({
        title: "¡Enlace copiado!",
        description: "Ya puedes compartir el enlace de tu pedido.",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle del Pedido #{order.id}</DialogTitle>
            <DialogDescription>
                Realizado el {new Date(order.timestamps.placedAt).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' })}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh] pr-4">
            <OrderDetailsContent order={order} />
          </ScrollArea>
           <DialogFooter className="pt-4 border-t">
               <div className="w-full bg-muted/50 p-3 rounded-lg text-center space-y-2">
                   <p className="text-sm text-muted-foreground">
                       Si quieres rescatar o compartir la información de tu pedido, pincha en el siguiente link.
                   </p>
                   <div className="flex items-center justify-center gap-2">
                     <Link href={shareUrl} target="_blank" className="text-sm font-semibold text-primary underline truncate max-w-xs sm:max-w-sm md:max-w-md">
                        {shareUrl}
                     </Link>
                     <Button variant="ghost" size="icon" onClick={copyToClipboard}>
                        <ClipboardCopy className="h-4 w-4" />
                     </Button>
                   </div>
               </div>
           </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
