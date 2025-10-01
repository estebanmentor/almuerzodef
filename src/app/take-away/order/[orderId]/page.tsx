
import { notFound } from "next/navigation";
import { getTakeawayOrderById } from "@/services/takeawayService";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logo } from "@/components/app/logo";
import { OrderDetailsContent } from "@/components/app/order-details-content";

// Public Page Component
export default async function PublicOrderPage({ params }: { params: { orderId: string } }) {
  const order = await getTakeawayOrderById(params.orderId);

  if (!order) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-muted/40 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
                <div className="mx-auto flex flex-col items-center gap-2">
                    <Logo className="h-10 w-10 text-primary" />
                    <CardTitle>Detalle del Pedido #{order.id.substring(0, 6).toUpperCase()}</CardTitle>
                </div>
                <CardDescription>
                    Realizado el {new Date(order.timestamps.placedAt).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' })} hrs.
                </CardDescription>
            </CardHeader>
            <CardContent>
              <OrderDetailsContent order={order} />
            </CardContent>
        </Card>
    </div>
  );
}
