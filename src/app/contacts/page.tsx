
"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, UserPlus } from "lucide-react";
import type { Contact } from "@/data-model/firestore-data-model";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useContacts } from "@/hooks/use-contacts";
import { Button } from "@/components/ui/button";
import { AddContactModal } from "@/components/app/add-contact-modal";
import { ContactSelectionModal } from "@/components/app/contact-selection-modal";

function ContactsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromOrganize = searchParams.get('from') === 'organize';

  const { contacts, loading, selectedContacts, setSelectedContacts, addContactToState } = useContacts();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(fromOrganize);

  // When coming from "Organize", open the selection modal immediately.
  useMemo(() => {
    setIsSelectionModalOpen(fromOrganize);
  }, [fromOrganize]);
  
  const handleFinishSelection = (finalContacts: Contact[]) => {
    setSelectedContacts(finalContacts);
    setIsSelectionModalOpen(false);
    router.push('/organize');
  };

  return (
    <>
      <div className="space-y-8 pt-8">
        <PageHeader
          title="Mis Contactos"
          description="Gestiona tus contactos para organizar almuerzos fácilmente."
        />
        
          <Card>
              <CardHeader>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="flex-grow">
                          <CardTitle>Agenda de Contactos</CardTitle>
                          <CardDescription>
                              Aquí puedes ver todos tus contactos.
                          </CardDescription>
                      </div>
                      <Button onClick={() => setIsAddModalOpen(true)}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          Añadir Contacto
                      </Button>
                  </div>
              </CardHeader>
              <CardContent>
                  <div className="space-y-4">
                      {loading ? (
                          <div className="flex items-center justify-center p-8 h-64">
                              <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          </div>
                      ) : (
                          <div className="border rounded-lg overflow-hidden">
                              <Table>
                                  <TableHeader>
                                      <TableRow>
                                          <TableHead>Nombre</TableHead>
                                          <TableHead>Email</TableHead>
                                          <TableHead>WhatsApp</TableHead>
                                      </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                      {contacts.length > 0 ? contacts.map((contact) => (
                                          <TableRow key={contact.id}>
                                              <TableCell className="font-medium flex items-center gap-3">
                                                  <Avatar>
                                                      <AvatarImage src={contact.avatarUrl} alt={`${contact.firstName} ${contact.lastName}`}/>
                                                      <AvatarFallback>{contact.firstName.substring(0,1)}{contact.lastName.substring(0,1)}</AvatarFallback>
                                                  </Avatar>
                                                  {contact.firstName} {contact.lastName}
                                              </TableCell>
                                              <TableCell className="text-sm text-muted-foreground">{contact.email || 'N/A'}</TableCell>
                                              <TableCell className="text-sm text-muted-foreground">{contact.whatsappPhone || 'N/A'}</TableCell>
                                          </TableRow>
                                      )) : (
                                          <TableRow>
                                              <TableCell colSpan={3} className="h-24 text-center">
                                                  Aún no tienes contactos.
                                              </TableCell>
                                          </TableRow>
                                      )}
                                  </TableBody>
                              </Table>
                          </div>
                      )}
                  </div>
              </CardContent>
          </Card>
      </div>
      <AddContactModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onContactAdded={(newContact) => {
            addContactToState(newContact); // Update local state instead of full refresh
        }}
      />
      
       {isSelectionModalOpen && (
          <ContactSelectionModal
            isOpen={isSelectionModalOpen}
            onClose={() => {
                setIsSelectionModalOpen(false);
                // If closed without confirming, go back to organize page
                router.push('/organize');
            }}
            contacts={contacts}
            loading={loading}
            initialSelectedContacts={selectedContacts}
            onConfirm={handleFinishSelection}
          />
       )}
    </>
  );
}

export default function ContactsPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
            <ContactsPageClient />
        </Suspense>
    )
}
