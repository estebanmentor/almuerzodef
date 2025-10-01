
"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Search, UserPlus, Loader2 } from "lucide-react";
import type { Contact } from "@/data-model/firestore-data-model";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ContactSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selectedContacts: Contact[]) => void;
  contacts: Contact[];
  loading: boolean;
  initialSelectedContacts?: Contact[];
}

export function ContactSelectionModal({
  isOpen,
  onClose,
  onConfirm,
  contacts,
  loading,
  initialSelectedContacts = [],
}: ContactSelectionModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContacts, setSelectedContacts] = useState<Contact[]>(initialSelectedContacts);

  useEffect(() => {
    // Sync state if the initial selection changes from outside
    setSelectedContacts(initialSelectedContacts);
  }, [initialSelectedContacts]);

  const filteredContacts = useMemo(() => {
    if (!searchQuery) {
      return contacts;
    }
    const lowercasedQuery = searchQuery.toLowerCase();
    return contacts.filter(contact =>
      `${contact.firstName} ${contact.lastName}`.toLowerCase().includes(lowercasedQuery) ||
      (contact.email || '').toLowerCase().includes(lowercasedQuery)
    );
  }, [searchQuery, contacts]);

  const handleSelectContact = (contact: Contact, checked: boolean) => {
    if (checked) {
      setSelectedContacts(prev => [...prev, contact]);
    } else {
      setSelectedContacts(prev => prev.filter(c => c.id !== contact.id));
    }
  };

  const isContactSelected = (contactId: string) => {
    return selectedContacts.some(c => c.id === contactId);
  }

  const handleConfirm = () => {
    onConfirm(selectedContacts);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md h-[70vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle>Seleccionar Invitados</DialogTitle>
          <DialogDescription>
            Elige a quiénes quieres invitar a tu almuerzo.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-4">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o email..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <ScrollArea className="flex-grow min-h-0 px-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2 pr-2">
              {filteredContacts.map(contact => (
                <label
                  key={contact.id}
                  htmlFor={`contact-${contact.id}`}
                  className="flex items-center gap-4 p-3 border rounded-lg cursor-pointer transition-colors hover:bg-muted/50 has-[:checked]:bg-primary/10 has-[:checked]:border-primary"
                >
                  <Checkbox
                    id={`contact-${contact.id}`}
                    checked={isContactSelected(contact.id)}
                    onCheckedChange={(checked) => handleSelectContact(contact, Boolean(checked))}
                  />
                  <Avatar>
                    <AvatarImage src={contact.avatarUrl} alt={`${contact.firstName} ${contact.lastName}`} />
                    <AvatarFallback>{contact.firstName.substring(0, 1)}{contact.lastName.substring(0,1)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-grow">
                    <p className="font-semibold">{contact.firstName} {contact.lastName}</p>
                    <p className="text-sm text-muted-foreground">{contact.email || contact.whatsappPhone}</p>
                  </div>
                </label>
              ))}
              {filteredContacts.length === 0 && (
                <div className="text-center py-16 text-muted-foreground">
                  <p>No se encontraron contactos.</p>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="p-6 border-t mt-4">
           <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleConfirm}>
              <Check className="mr-2 h-4 w-4" />
              Confirmar ({selectedContacts.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
