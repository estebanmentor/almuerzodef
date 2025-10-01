
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useState, type ChangeEvent } from "react";
import { addContact } from "@/services/contactService";
import type { Contact } from "@/data-model/firestore-data-model";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContactAdded: (newContact: Contact) => void;
}

const formSchema = z.object({
  firstName: z.string().min(2, "El nombre es muy corto.").max(50, "El nombre es muy largo."),
  lastName: z.string().min(2, "El apellido es muy corto.").max(50, "El apellido es muy largo."),
  email: z.string().email("Por favor, ingresa un email válido.").optional().or(z.literal('')),
  whatsappPhone: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    let formattedNumber = '+56';
    let numberPart = digits;
    if (numberPart.startsWith('56')) {
      numberPart = numberPart.substring(2);
    }
    if(numberPart.length > 0) {
        if (numberPart.startsWith('9')) {
             formattedNumber += ' 9';
             numberPart = numberPart.substring(1);
        } else if (numberPart.length > 8) {
            formattedNumber += ` ${numberPart.substring(0,1)}`;
            numberPart = numberPart.substring(1);
        }
    }
    if (numberPart.length > 0) {
        let remaining = numberPart.substring(0, 8);
        if (remaining.length > 4) {
            formattedNumber += ` ${remaining.substring(0, 4)} ${remaining.substring(4)}`;
        } else {
            formattedNumber += ` ${remaining}`;
        }
    }
    return formattedNumber.trim();
};


export function AddContactModal({ isOpen, onClose, onContactAdded }: AddContactModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { userId } = useAuth();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      whatsappPhone: "",
    },
  });

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>, field: any) => {
    field.onChange(formatPhoneNumber(e.target.value));
  };
  
  const onSubmit = async (data: FormValues) => {
    if (!userId) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo identificar al propietario. Por favor, recarga la página." });
        return;
    }
    setLoading(true);
    try {
      const newContact = await addContact(userId, data);
      toast({ title: "¡Contacto añadido!", description: `${data.firstName} ${data.lastName} ha sido añadido a tu agenda.` });
      onContactAdded(newContact);
      form.reset();
      onClose();
    } catch (error) {
        toast({ variant: "destructive", title: "Error al guardar", description: "No se pudo añadir el contacto. Inténtalo de nuevo." });
        console.error(error);
    } finally {
        setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Añadir Nuevo Contacto</DialogTitle>
          <DialogDescription>
            Completa la información para agregar un nuevo contacto a tu agenda.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                        <Input placeholder="Juan" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Apellido</FormLabel>
                    <FormControl>
                        <Input placeholder="Pérez" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
             <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="juan.perez@email.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="whatsappPhone"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>WhatsApp</FormLabel>
                    <FormControl>
                        <Input 
                            placeholder="+56 9 XXXX XXXX" 
                            {...field}
                            onChange={(e) => handlePhoneChange(e, field)}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="secondary">Cancelar</Button>
                </DialogClose>
                <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Contacto
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
