
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function RestaurantCardSkeleton() {
  return (
    <Card className="overflow-hidden flex flex-col h-full">
      <CardHeader className="p-0">
        <Skeleton className="h-40 w-full" />
      </CardHeader>
      <CardContent className="p-4 flex-grow flex flex-col">
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton className="h-4 w-1/2 mb-4" />
        
        <div className="mt-auto pt-2 flex justify-between items-center">
            <Skeleton className="h-6 w-16" />
            <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-12" />
                <Skeleton className="h-5 w-16" />
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
