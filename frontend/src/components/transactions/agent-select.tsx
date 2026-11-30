"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Phone, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface AgentOption {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
}

interface AgentSelectProps {
  options: AgentOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
}

function initials(a: { firstName: string; lastName: string }): string {
  return `${a.firstName?.[0] ?? ""}${a.lastName?.[0] ?? ""}`.toUpperCase() || "?";
}

function Avatar({
  agent,
  active,
  className,
}: {
  agent: AgentOption;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-primary/10 text-primary",
        className,
      )}
    >
      {initials(agent)}
    </span>
  );
}

export function AgentSelect({
  options,
  value,
  onChange,
  placeholder = "Sélectionner un agent…",
  searchPlaceholder = "Rechercher par nom, téléphone, email…",
}: AgentSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedOption = options.find((o) => o.id === value);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const queryDigits = query.replace(/\s/g, "");

    return options.filter((o) => {
      if (!query) return true;

      const text = [o.firstName, o.lastName, o.email ?? ""]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const phone = (o.phone ?? "").replace(/\s/g, "");

      return (
        text.includes(query) ||
        `${o.lastName} ${o.firstName}`.toLowerCase().includes(query) ||
        (queryDigits.length > 0 && phone.includes(queryDigits))
      );
    });
  }, [options, search]);

  const hasFilters = Boolean(search);

  const resetFilters = () => {
    setSearch("");
  };

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls="agent-select-popover"
          className={cn(
            "flex min-h-12 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
            value
              ? "border-primary/40 bg-primary/5 hover:border-primary"
              : "border-dashed border-border bg-muted/30 hover:border-primary/50 hover:bg-primary/5",
            open && "border-primary ring-2 ring-primary/20",
          )}
        >
          {value ? (
            <Avatar
              agent={selectedOption ?? { id: "", firstName: "", lastName: "" }}
              active
              className="h-8 w-8"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserRound className="h-4 w-4" />
            </span>
          )}

          <span className="min-w-0 flex-1">
            {value ? (
              <>
                <span className="block truncate text-sm font-semibold">
                  {selectedOption
                    ? `${selectedOption.firstName} ${selectedOption.lastName}`
                    : "Agent sélectionné"}
                </span>
                {selectedOption?.phone && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {selectedOption.phone}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="block truncate text-sm font-medium">
                  {placeholder}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {options.length} agent{options.length > 1 ? "s" : ""} dans la base
                </span>
              </>
            )}
          </span>

          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        id="agent-select-popover"
        align="start"
        sideOffset={8}
        className="flex max-h-[min(80vh,560px)] w-[min(94vw,460px)] flex-col overflow-hidden rounded-xl border p-0 shadow-xl"
      >
        <div className="space-y-3 border-b bg-muted/30 p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 rounded-lg bg-background pl-9"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-destructive hover:underline"
            >
              Effacer
            </button>
          )}
        </div>

        <div className="border-b px-3 py-2">
          <span className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {filtered.length}
            </span>{" "}
            résultat{filtered.length > 1 ? "s" : ""} sur {options.length}
          </span>
        </div>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <UserRound className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Aucun agent ne correspond à la recherche.
              </p>
              {hasFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                >
                  Effacer les filtres
                </Button>
              )}
            </div>
          ) : (
            filtered.map((option) => {
              const isSelected = option.id === value;

              return (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => pick(option.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "relative flex w-full items-center gap-3 overflow-hidden rounded-lg border p-2.5 text-left transition-all",
                    isSelected
                      ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30"
                      : "border-transparent bg-card hover:border-border hover:bg-accent/60",
                  )}
                >
                  {isSelected && (
                    <span className="absolute inset-y-0 left-0 w-1 bg-primary" />
                  )}

                  <Avatar agent={option} active={isSelected} className="h-9 w-9" />

                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="block truncate text-sm font-semibold">
                      {option.firstName} {option.lastName}
                    </span>
                    {option.phone && (
                      <span className="block truncate text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 shrink-0" />
                          {option.phone}
                        </span>
                      </span>
                    )}
                  </span>

                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <span className="h-3 w-3">✓</span>
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
