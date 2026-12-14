import { Link } from "@tanstack/react-router";
import { LogOut, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const navLink =
  "eyebrow text-[0.68rem] text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-primary";

export function SiteHeader() {
  const { session, isAdmin, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-sm bg-gold text-primary-foreground">
              <Trophy className="size-4" />
            </span>
            <span className="hidden font-display text-2xl tracking-wide sm:inline">
              El <span className="text-gold">Palmarés</span>
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link to="/" activeOptions={{ exact: true }} className={navLink}>
              Jugadores
            </Link>
            <Link to="/carreras" className={navLink}>
              Carreras
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {session ? (
            <>
              <span className="hidden eyebrow text-muted-foreground md:inline">
                {isAdmin ? "Editor" : "Solo lectura"}
              </span>
              <Button variant="ghost" size="sm" onClick={signOut}>
                <LogOut /> Salir
              </Button>
            </>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/login">Entrar para editar</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
