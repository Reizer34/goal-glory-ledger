import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

import heroImg from "@/assets/trophy-hero.jpg";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerFormDialog } from "@/components/PlayerFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { playersQuery } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "El Palmarés — Goles, asistencias y títulos de los cracks" },
      {
        name: "description",
        content: "Messi, Cristiano, Mbappé, Haaland, Pelé, Maradona y más: goles y asistencias por temporada, Champions, Mundiales y Balones de Oro.",
      },
      { property: "og:title", content: "El Palmarés — Los cracks en números" },
      {
        property: "og:description",
        content: "Goles y asistencias por temporada, títulos y premios individuales de los mejores futbolistas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(playersQuery),
  component: Index,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted-foreground">
      No se pudieron cargar los jugadores. {(error as Error).message}
    </div>
  ),
});

type SortKey = "goals" | "assists" | "balon_oro" | "titles" | "name";

function Index() {
  const { data: players } = useSuspenseQuery(playersQuery);
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("goals");

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const filtered = players.filter(
      (p) =>
        !term ||
        p.name.toLowerCase().includes(term) ||
        (p.nationality ?? "").toLowerCase().includes(term),
    );
    const val = (p: (typeof players)[number]) =>
      sort === "goals"
        ? p.totals.goals
        : sort === "assists"
          ? p.totals.assists
          : sort === "balon_oro"
            ? (p.counts["balon_oro"] ?? 0)
            : p.teamTitles;
    return [...filtered].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : val(b) - val(a) || a.name.localeCompare(b.name),
    );
  }, [players, q, sort]);

  return (
    <main>
      <section className="relative overflow-hidden border-b border-border/60">
        <img
          src={heroImg}
          alt=""
          width={1600}
          height={912}
          className="absolute inset-0 size-full object-cover object-right opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="eyebrow animate-rise text-primary">Vitrina de leyendas</p>
          <h1 className="animate-rise mt-3 max-w-xl text-6xl leading-[0.9] md:text-8xl">
            Los cracks, <span className="text-gold">en números</span>
          </h1>
          <p className="animate-rise mt-5 max-w-md text-lg text-muted-foreground [animation-delay:120ms]">
            Goles y asistencias por temporada, Champions, Mundiales, Copas América, ligas, copas y
            Balones de Oro.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar jugador o país…"
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="goals">Más goles</SelectItem>
              <SelectItem value="assists">Más asistencias</SelectItem>
              <SelectItem value="balon_oro">Más Balones de Oro</SelectItem>
              <SelectItem value="titles">Más títulos</SelectItem>
              <SelectItem value="name">Nombre (A–Z)</SelectItem>
            </SelectContent>
          </Select>
          {isAdmin && (
            <PlayerFormDialog
              trigger={
                <Button>
                  <Plus /> Agregar jugador
                </Button>
              }
              onSaved={(id) => navigate({ to: "/jugadores/$playerId", params: { playerId: id } })}
            />
          )}
        </div>

        {list.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">No hay jugadores que coincidan.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p, i) => (
              <li key={p.id} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
                <Link
                  to="/jugadores/$playerId"
                  params={{ playerId: p.id }}
                  className="surface-card group block rounded-lg border border-border p-5 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-gold"
                >
                  <div className="flex items-center gap-4">
                    <PlayerAvatar name={p.name} photoUrl={p.photo_url} className="size-14 text-2xl" />
                    <div className="min-w-0">
                      <h2 className="truncate text-3xl leading-none group-hover:text-primary">{p.name}</h2>
                      <p className="eyebrow mt-1 text-muted-foreground">
                        {[p.nationality, p.position].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-5 grid grid-cols-4 gap-2 border-t border-border/70 pt-4 text-center">
                    <Stat label="Goles" value={p.totals.goals} />
                    <Stat label="Asist." value={p.totals.assists} />
                    <Stat label="Títulos" value={p.teamTitles} />
                    <Stat label="B. Oro" value={p.counts["balon_oro"] ?? 0} gold />
                  </dl>
                  {p.seasonCount === 0 && p.teamTitles === 0 && (
                    <p className="mt-3 text-center text-xs text-muted-foreground">Sin datos todavía</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value, gold }: { label: string; value: number; gold?: boolean }) {
  return (
    <div>
      <dd className={`stat-num text-2xl ${gold && value > 0 ? "text-gold" : ""}`}>{value}</dd>
      <dt className="eyebrow text-[0.6rem] text-muted-foreground">{label}</dt>
    </div>
  );
}
