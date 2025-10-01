
'use server';

import { adminDb } from '@/lib/firebase-admin';
import type { Contact } from '@/data-model/firestore-data-model';
import { collection, query, where, getDocs, doc, setDoc, addDoc } from 'firebase/firestore';

/**
 * Retrieves the user's contacts from Firestore.
 *
 * @param ownerId - The ID of the owner of the contacts (can be 'anonymous').
 * @returns A promise that resolves to an array of the user's contacts.
 */
export async function getContacts(ownerId: string): Promise<Contact[]> {
  if (!ownerId) {
    console.warn("getContacts called without an ownerId, returning empty array.");
    return [];
  }
  
  try {
    const contactsRef = collection(adminDb, 'contacts');
    const q = query(contactsRef, where("ownerId", "==", ownerId));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return [];
    }

    const contacts: Contact[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // The document data should already contain the ID.
      const contact: Contact = {
        id: doc.id,
        firstName: data.firstName,
        lastName: data.lastName,
        avatarUrl: data.avatarUrl,
        whatsappPhone: data.whatsappPhone,
        email: data.email,
        ownerId: data.ownerId,
      };
      contacts.push(contact);
    });

    return contacts;
  } catch (error) {
    console.error("Error fetching contacts from Firestore:", error);
    throw new Error("Failed to retrieve contacts.");
  }
}

/**
 * Adds a new contact to Firestore for a specific user.
 * @param ownerId - The UID of the user who owns the contact.
 * @param contactData - The contact data to add, without the id and ownerId.
 * @returns The newly created contact object including its new ID.
 */
export async function addContact(ownerId: string, contactData: Omit<Contact, 'id' | 'ownerId'>): Promise<Contact> {
  if (!ownerId) {
    throw new Error('Owner ID is required to add a contact.');
  }

  try {
    const contactsCollection = collection(adminDb, 'contacts');
    const newContactRef = doc(contactsCollection); // Auto-generate ID
    const newContactData = {
      id: newContactRef.id, // Store the generated ID inside the document
      ownerId: ownerId,
      ...contactData,
    };
    
    await setDoc(newContactRef, newContactData);

    // The returned object is now the complete Contact
    return newContactData as Contact;
  } catch (error) {
    console.error('Error adding contact to Firestore:', error);
    throw new Error('Failed to add contact.');
  }
}
