
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from './logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from '@/actions/auth-actions';
import { LifeBuoy, LogOut, Settings, User as UserIcon } from 'lucide-react';
import { NotificationsDropdown } from './notifications-dropdown';

const navLinks = [
  { href: '/launch', label: 'Inicio' },
  { href: '/discover', label: 'Descubrir' },
  { href: '/organize', label: 'Organizar' },
  { href: '/my-lunches', label: 'Mis Almuerzos' },
];

export function AppHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  
  const getInitials = () => {
    if (!user) return 'U';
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
    <header className="fixed top-0 left-0 right-0 z-50 bg-card/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <Link href="/launch" className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <span className="font-bold text-lg hidden sm:block">almuerzo.cl</span>
        </Link>
        <nav className="hidden md:flex items-center gap-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-sm font-medium transition-colors hover:text-primary',
                pathname === link.href ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
            {user ? (
                <>
                    <NotificationsDropdown notifications={[]} />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                                <Avatar className="h-10 w-10">
                                    <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'Usuario'} />
                                    <AvatarFallback>{getInitials()}</AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                         <DropdownMenuContent className="w-56" align="end" forceMount>
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">{user.displayName}</p>
                                    <p className="text-xs leading-none text-muted-foreground">
                                    {user.email}
                                    </p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                 <Link href="/profile"><UserIcon className="mr-2 h-4 w-4" /><span>Mi Perfil</span></Link>
                            </DropdownMenuItem>
                             <DropdownMenuItem asChild>
                                <Link href="/suggest-restaurant"><Settings className="mr-2 h-4 w-4" /><span>Sugerir</span></Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                             <DropdownMenuItem asChild>
                                 <form action={logout} className="w-full">
                                    <button type="submit" className="w-full text-left flex items-center">
                                        <LogOut className="mr-2 h-4 w-4" />
                                        <span>Cerrar Sesión</span>
                                    </button>
                                </form>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </>
            ) : (
                <Button asChild>
                    <Link href="/auth/login">Iniciar Sesión</Link>
                </Button>
            )}
        </div>
      </div>
    </header>
  );
}
