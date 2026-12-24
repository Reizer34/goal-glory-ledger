import { Hash, Sparkles, Swords, Trophy } from "lucide-react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { displayTrophyCount, seasonTitle, seasonTrophyCounts, TROPHIES } from "@/lib/careers";
import { seasonStartYear, type CareerTimelineSeason } from "@/lib/career-history";

export function CareerTimelineAccordion({ timeline }: { timeline: CareerTimelineSeason[] }) {
  const ordered = [...timeline].sort((a, b) =>
    (seasonStartYear(b.label) ?? 0) - (seasonStartYear(a.label) ?? 0) || b.season_number - a.season_number,
  );
  if (ordered.length === 0) {
    return (
      <p className="mt-5 rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">
        Agrega temporadas desde 2019 para comenzar la nueva historia.
      </p>
    );
  }

  return (
    <Accordion
      key={ordered[0]?.id ?? "timeline"}
      type="multiple"
      defaultValue={ordered[0] ? [ordered[0].id] : []}
      className="mt-6 grid gap-3"
    >
      {ordered.map((row) => {
        const trophies = TROPHIES.filter((trophy) => !trophy.hidden && displayTrophyCount(row.trophyCounts, trophy.key) > 0);
        return (
          <AccordionItem key={row.id} value={row.id} className="rounded-lg border border-border bg-card px-5">
            <AccordionTrigger className="gap-4 py-4 hover:no-underline">
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="eyebrow text-muted-foreground">Temporada {row.season_number}</p>
                  <h3 className="mt-1 font-display text-3xl text-gold">{seasonTitle(row)}</h3>
                  <p className="mt-1 truncate text-sm font-normal text-muted-foreground">
                    {[row.club, row.age != null ? `${row.age} años` : null].filter(Boolean).join(" · ") || "Sin club cargado"}
                  </p>
                </div>
                <dl className="grid grid-cols-3 gap-4 text-center">
                  <div><dd className="stat-num text-xl">{row.goals + row.nt_goals}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Goles</dt></div>
                  <div><dd className="stat-num text-xl">{row.assists + row.nt_assists}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Asist.</dt></div>
                  <div><dd className="stat-num text-xl text-gold">{seasonTrophyCounts(row.trophyCounts).total}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Trofeos</dt></div>
                </dl>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              {trophies.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-4">
                  {trophies.map((trophy) => (
                    <Badge key={trophy.key} variant={trophy.group === "individual" ? "default" : "secondary"}>
                      {trophy.label}{displayTrophyCount(row.trophyCounts, trophy.key) > 1 ? ` ×${displayTrophyCount(row.trophyCounts, trophy.key)}` : ""}
                    </Badge>
                  ))}
                </div>
              )}

              {row.numberedTitles.length > 0 && (
                <div className="mt-4 grid gap-2 border-t border-border/70 pt-4">
                  {row.numberedTitles.map((title) => (
                    <p key={`${title.team}-${title.trophyKey}`} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Hash className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <strong className="font-medium text-foreground">{title.label}</strong>: {title.numbers.length === 1 ? "título" : "títulos"} {title.numbers.map((number) => `${number}.º`).join(" y ")} de {title.team}.
                      </span>
                    </p>
                  ))}
                </div>
              )}

              {(row.milestones.length > 0 || row.recordMilestones.length > 0) && (
                <div className="mt-4 grid gap-2 border-t border-border/70 pt-4">
                  {row.milestones.map((milestone) => (
                    <p key={milestone.trophyKey} className={`flex items-start gap-2 text-sm ${milestone.nationalFirst ? "font-medium text-gold" : "text-muted-foreground"}`}>
                      {milestone.nationalFirst ? <Sparkles className="mt-0.5 size-4 shrink-0" /> : <Trophy className="mt-0.5 size-4 shrink-0 text-primary" />}
                      {milestone.text}
                    </p>
                  ))}
                  {row.recordMilestones.map((record) => (
                    <p key={record} className="flex items-start gap-2 text-sm font-medium text-gold">
                      <Sparkles className="mt-0.5 size-4 shrink-0" /> {record}
                    </p>
                  ))}
                </div>
              )}

              {row.rivalEvents.length > 0 && (
                <div className="mt-4 rounded-md border border-border/70 bg-secondary/20 p-3">
                  <p className="eyebrow flex items-center gap-2 text-[0.58rem] text-primary">
                    <Swords className="size-3.5" /> Mientras tanto, con los rivales
                  </p>
                  <div className="mt-2 grid gap-2">
                    {row.rivalEvents.map((event) => <p key={event.id} className="text-sm leading-6 text-muted-foreground">{event.text}</p>)}
                  </div>
                </div>
              )}
              {row.newsEvents.length > 0 && (
                <details className="mt-4 border-t border-border pt-4">
                  <summary className="cursor-pointer font-display text-xl text-primary">Noticias de {seasonTitle(row)} · Simulación</summary>
                  <div className="mt-3 grid gap-4">
                    {([['competition', 'Campeones de clubes y selecciones'], ['award', 'Premios individuales'], ['scorer', 'Goleadores por liga'], ['player', 'Trayectoria del jugador'], ['retirement', 'Retiros y leyendas']] as const).map(([kind, title]) => (
                      <section key={kind}>
                        <h4 className="text-sm font-medium text-gold">{title}</h4>
                        <ul className="mt-2 grid gap-2">
                          {row.newsEvents.filter((event) => event.kind === kind).map((event) => <li key={event.id} className="text-sm leading-6 text-muted-foreground">{event.text}</li>)}
                        </ul>
                      </section>
                    ))}
                  </div>
                </details>
              )}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
