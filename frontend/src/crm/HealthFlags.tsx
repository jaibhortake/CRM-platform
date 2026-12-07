import type { HealthFlag } from "../core/api";

/** Chips explaining why a deal needs attention (spec R17). */
export function HealthFlags({ flags }: { flags?: HealthFlag[] }) {
  if (!flags?.length) return null;
  return (
    <div aria-label="Health flags">
      {flags.map((f) => (
        <span key={f.kind} className={`flag ${f.kind}`}>
          {f.kind} {f.days} days
        </span>
      ))}
    </div>
  );
}
