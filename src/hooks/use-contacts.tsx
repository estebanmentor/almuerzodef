
"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    type PropsWithChildren,
    useCallback,
    useMemo,
    type Dispatch,
    type SetStateAction,
} from "react";
import type { Contact } from "@/data-model/firestore-data-model";
import { getContacts as fetchContactsFromServer } from "@/services/contactService";
import { useAuth } from "./use-auth";

interface ContactContextType {
    contacts: Contact[];
    loading: boolean;
    error: Error | null;
    refreshContacts: () => Promise<void>;
    addContactToState: (newContact: Contact) => void;
    selectedContacts: Contact[];
    setSelectedContacts: Dispatch<SetStateAction<Contact[]>>;
}

const ContactContext = createContext<ContactContextType | undefined>(undefined);

export function ContactProvider({ children }: PropsWithChildren) {
    const { userId } = useAuth();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);

    const refreshContacts = useCallback(async () => {
        if (!userId) {
            setContacts([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const serverContacts = await fetchContactsFromServer(userId);
            setContacts(serverContacts);
        } catch (e: any) {
            console.error("Error fetching contacts from client:", e);
            setError(e);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        refreshContacts();
    }, [refreshContacts]);
    
    const addContactToState = (newContact: Contact) => {
        setContacts(prevContacts => [...prevContacts, newContact].sort((a, b) => a.firstName.localeCompare(b.firstName)));
    };

    const value = useMemo(() => ({
        contacts,
        loading,
        error,
        refreshContacts,
        addContactToState,
        selectedContacts,
        setSelectedContacts,
    }), [contacts, loading, error, refreshContacts, selectedContacts]);

    return (
        <ContactContext.Provider value={value}>
            {children}
        </ContactContext.Provider>
    );
}

export const useContacts = () => {
    const context = useContext(ContactContext);
    if (context === undefined) {
        throw new Error("useContacts must be used within a ContactProvider");
    }
    return context;
};
