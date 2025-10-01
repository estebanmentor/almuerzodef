
"use client";

import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ProfilePage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await signOut(auth);
        router.push('/');
    };

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!user) {
        return (
             <div className="space-y-8 pt-8 text-center">
                <PageHeader title="Perfil" />
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle>Acceso Denegado</CardTitle>
                        <CardDescription>Necesitas iniciar sesión para ver tu perfil.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild>
                            <Link href="/">Iniciar Sesión</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    const getInitials = () => {
        if (user.firstName && user.lastName) {
            return `${user.firstName[0]}${user.lastName[0]}`;
        }
        if (user.displayName) {
            const names = user.displayName.split(' ');
            if (names.length > 1) {
                return `${names[0][0]}${names[names.length - 1][0]}`;
            }
            return names[0].slice(0, 2).toUpperCase();
        }
        const emailName = user.email?.split('@')[0] ?? 'U';
        return emailName.slice(0, 2).toUpperCase();
    }

    return (
        <div className="space-y-8 pt-8">
            <PageHeader title="Mi Perfil" description="Gestiona la información de tu cuenta."/>
            <Card>
                <CardHeader>
                    <CardTitle>Información de Usuario</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user.photoURL ?? ''} />
                            <AvatarFallback className="text-xl">{getInitials()}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="text-xl font-semibold">{user.displayName || 'Usuario'}</p>
                            <p className="text-muted-foreground">{user.email}</p>
                        </div>
                    </div>
                    
                    <Button variant="destructive" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Cerrar Sesión
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
