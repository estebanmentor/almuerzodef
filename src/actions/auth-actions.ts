
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { doc, setDoc } from 'firebase/firestore';


// Get the client-side auth instance
// const clientAuth = getAuth(app);


/**
 * Handles the user signup process.
 * It creates a user with the Firebase Client SDK, then creates a corresponding
 * user profile document in Firestore using the Admin SDK.
 * @param prevState - The previous state of the form.
 * @param formData - The form data for the new user.
 */
export async function signup(prevState: any, formData: FormData) {
  const firstName = formData.get('firstName') as string;
  const lastName = formData.get('lastName') as string;
  const email = formData.get('email') as string;

  // We need to get the user's UID. Since the user was just created on the client,
  // we look them up by email using the Admin SDK.
  try {
    const userRecord = await adminAuth.getUserByEmail(email);
    const uid = userRecord.uid;
    
    // Create user document in Firestore using the Admin SDK for security
    await setDoc(doc(adminDb, 'users', uid), {
        id: uid,
        email: email,
        firstName: firstName,
        lastName: lastName,
        displayName: `${firstName} ${lastName}`,
        photoURL: userRecord.photoURL || `https://i.pravatar.cc/150?u=${email}`,
        createdAt: new Date(),
    });

  } catch (error: any) {
    console.error("Error creating user profile in Firestore:", error);
    // This error will be caught by the client-side logic
    return { message: 'Error al guardar el perfil de usuario.' };
  }

  // No redirect here, client handles it.
  return { message: null }; // Return null or no message on success
}

/**
 * Handles the user logout process.
 * This will be called from a form action in the UI.
 */
export async function logout() {
  // Client-side SDK handles sign out to clear session state correctly
  // This will trigger the onAuthStateChanged listener in useAuth
  // No need to call signOut here as it will be handled on the client,
  // but we perform the server-side redirect.
  revalidatePath('/');
  redirect('/');
}
