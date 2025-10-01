
"use client";

import {
  useState,
  useEffect,
  createContext,
  useContext,
  type PropsWithChildren,
  useMemo,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { getUserProfile } from "@/services/userService";

// Define a more complete User type for our app context
export interface AppUser extends User {
    firstName?: string;
    lastName?: string;
    phone?: string;
}

interface AuthContextType {
  user: AppUser | null;
  userId: string | null;
  loading: boolean;
  isAnonymous: boolean;
  error: Error | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- List of routes that are publicly accessible ---
const PUBLIC_ROUTES = ['/', '/auth/login', '/auth/signup'];
const PUBLIC_PREFIXES = ['/take-away/order'];

function AuthRedirect({ children }: PropsWithChildren) {
    const { user, loading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const isPublicRoute = PUBLIC_ROUTES.includes(pathname) || PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix));

    useEffect(() => {
        if (loading) return; // Don't do anything while loading

        if (!user && !isPublicRoute) {
            // If user is not logged in and not on a public route, redirect to login
            router.push('/');
        } else if (user && PUBLIC_ROUTES.includes(pathname)) {
            // If user is logged in and on a root public route, redirect to the main app page
            router.push('/launch');
        }

    }, [user, loading, isPublicRoute, pathname, router]);

    // For public pages, we can show them immediately even if auth is loading.
    if (isPublicRoute) {
        return <>{children}</>;
    }

    // For protected routes, show a loader until auth state is confirmed.
    if (loading || !user) {
       return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Cargando...</p>
                </div>
            </div>
       );
    }
    
    return <>{children}</>;
}


export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setLoading(true); // Ensure loading is true while we fetch the profile
        if (currentUser) {
            // User is signed in. Fetch their profile from Firestore.
            try {
                const userProfile = await getUserProfile(currentUser.uid);
                // Combine Firebase Auth data with Firestore profile data
                setUser({
                    ...currentUser,
                    ...userProfile,
                });
            } catch (err) {
                 console.error("Failed to fetch user profile:", err);
                 // Fallback to just the auth user data if profile fetch fails
                 setUser(currentUser);
            }
        } else {
            // User is signed out.
            setUser(null);
        }
        setLoading(false);
    }, (err) => {
        console.error("Auth state change error", err);
        setError(err);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = useMemo(() => ({
    user,
    userId: user?.uid ?? null,
    loading,
    isAnonymous: user?.isAnonymous ?? false,
    error,
  }), [user, loading, error]);


  return (
    <AuthContext.Provider value={value}>
      <AuthRedirect>{children}</AuthRedirect>
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
