import { cn } from "@/lib/utils";

/** Loading is the shape of the answer (DESIGN.md → Interaction): a bar in the
 *  sunken tone where content is coming, never a spinner. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-full bg-secondary", className)} />;
}

/** A page still loading: its 40px toolbar, then rows. */
export function PageSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="flex flex-1 flex-col" aria-busy="true" aria-label="Loading">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b px-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="ml-auto h-3 w-20" />
      </div>
      <div className="space-y-0 px-4 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex h-10 items-center gap-4 border-b border-rule">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
