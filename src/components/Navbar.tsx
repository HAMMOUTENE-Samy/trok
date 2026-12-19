"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Heart, MessageCircle, PlusCircle, Search } from "lucide-react";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-40 border-b border-ink-900/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-2xl font-extrabold tracking-tight text-trok-700">
          Trok
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-900/80 md:flex">
          <Link href="/listings" className="flex items-center gap-1.5 hover:text-trok-700">
            <Search size={16} /> Explorer
          </Link>
          <Link href="/favorites" className="flex items-center gap-1.5 hover:text-trok-700">
            <Heart size={16} /> Favoris
          </Link>
          <Link href="/trades" className="flex items-center gap-1.5 hover:text-trok-700">
            <MessageCircle size={16} /> Mes échanges
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/listings/new"
            className="hidden items-center gap-1.5 rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white hover:bg-trok-700 sm:flex"
          >
            <PlusCircle size={16} /> Publier
          </Link>

          {session?.user ? (
            <button
              onClick={() => signOut()}
              className="rounded-full border border-ink-900/10 px-4 py-2 text-sm font-medium hover:bg-ink-900/5"
            >
              Déconnexion
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-ink-900/10 px-4 py-2 text-sm font-medium hover:bg-ink-900/5"
            >
              Connexion
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
