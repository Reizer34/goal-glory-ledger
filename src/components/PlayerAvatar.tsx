import { initials } from "@/lib/palmares";
import { cn } from "@/lib/utils";

export function PlayerAvatar({
  name,
  photoUrl,
  className,
}: {
  name: string;
  photoUrl?: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-sm border border-primary/30 bg-secondary font-display text-primary",
        className,
      )}
    >
      {photoUrl ? (
        <img src={photoUrl} alt={name} className="size-full object-cover" loading="lazy" />
      ) : (
        <span className="text-gold">{initials(name)}</span>
      )}
    </div>
  );
}
