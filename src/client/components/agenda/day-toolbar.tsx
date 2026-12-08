import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { cn, formatDate, toIsoDate } from "@/lib/utils";

interface Props {
  date: string;
  onChange: (date: string) => void;
  onCreate: () => void;
}

export function DayToolbar({ date, onChange, onCreate }: Props) {
  const today = toIsoDate(new Date());
  const isToday = date === today;

  const shift = (days: number) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + days);
    onChange(toIsoDate(d));
  };

  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-background px-4 py-1.5 md:py-0">
      <div className="flex min-w-0 items-baseline gap-2">
        <h2 className="truncate text-sm font-semibold">
          {formatDate(date, { month: "long", year: "numeric" })}
        </h2>
        <p className="tabular text-[0.8125rem] text-muted-foreground">
          {formatDate(date, { weekday: "long", day: "numeric" })}
        </p>
      </div>

      {/* On a phone the one action shares the title's row and the day controls
          take the second; from md up they all sit on one 40px row. */}
      <Button onClick={onCreate} aria-label="Add appointment" className="ml-auto md:order-last md:ml-0">
        <Plus /> <span className="md:hidden">Add</span><span className="hidden md:inline">Add appointment</span>
      </Button>

      <div className="flex w-full items-center gap-1.5 md:ml-auto md:w-auto">
        {/* Which day the grid shows: the view state, so ghosts and a raised field. */}
        <IconButton label="Previous day" onClick={() => shift(-1)}>
          <ChevronLeft />
        </IconButton>
        <Button
          variant="ghost"
          onClick={() => onChange(today)}
          aria-pressed={isToday}
          className={cn(isToday && "bg-secondary text-foreground")}
        >
          Today
        </Button>
        <IconButton label="Next day" onClick={() => shift(1)}>
          <ChevronRight />
        </IconButton>

        <input
          type="date"
          value={date}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Go to date"
          className="tabular h-7 rounded-sm bg-card px-2 text-sm font-medium shadow-raised outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />

        <div className="mx-0.5 hidden h-4 w-px bg-border md:block" />
      </div>
    </div>
  );
}
