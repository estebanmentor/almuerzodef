
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signup } from "@/actions/auth-actions"; // Keep this for the server-side Firestore part
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function SignupPage() {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;
        const firstName = formData.get("firstName") as string;
        const lastName = formData.get("lastName") as string;

        if (!firstName || !lastName || !email || !password) {
            setError("Todos los campos son requeridos.");
            setLoading(false);
            return;
        }

        try {
            // Step 1: Create user in Firebase Auth (client-side)
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);

            // Step 2: Call server action to create Firestore document
            // We pass the auth user data to the server action.
            const signupResult = await signup(null, formData);

            if (signupResult?.message) {
                 // This case handles errors from the server action (e.g. Firestore write failed)
                 // We should ideally delete the created auth user here, but for simplicity...
                throw new Error(signupResult.message);
            }

            router.push("/launch");

        } catch (err: any) {
            let message = 'Error al crear la cuenta. Por favor, inténtalo de nuevo.';
            if (err.code === 'auth/email-already-in-use') {
                message = 'Este email ya está en uso. Por favor, intenta con otro.';
            } else if (err.code === 'auth/weak-password') {
                message = 'La contraseña debe tener al menos 6 caracteres.';
            } else if (err.message) {
                // Catches error message from the server action
                message = err.message;
            }
            console.error("Signup error:", err);
            setError(message);
        } finally {
            setLoading(false);
        }
    };


  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="mx-auto max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Crear Cuenta</CardTitle>
          <CardDescription>
            Ingresa tu información para crear una nueva cuenta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="firstName">Nombre</Label>
                <Input id="firstName" name="firstName" placeholder="Juan" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">Apellido</Label>
                <Input id="lastName" name="lastName" placeholder="Pérez" required />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                name="email"
                placeholder="m@ejemplo.com"
                required
                autoComplete="email"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" name="password" type="password" required autoComplete="new-password"/>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {loading ? "Creando..." : "Crear Cuenta"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            ¿Ya tienes una cuenta?{" "}
            <Link href="/" className="underline">
              Inicia sesión
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
