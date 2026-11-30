"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Home, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface PropertyOption {  id: string;
  reference?: string | null;
  title: string;
  city: string;
  address?: string | null;
  type?: string | null;
  transactionType?: string | null;
  status?: string | null;
  price?: number | null;
  surface?: number | null;
}

interface PropertySelectProps {
  options: PropertyOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
}

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  APARTMENT: "Appartement",
  HOUSE: "Maison",
  VILLA: "Villa",
  LAND: "Terrain",
  COMMERCIAL: "Local commercial",
  OFFICE: "Bureau",
  GARAGE: "Garage",
  STORAGE: "Local de stockage",
};

const PROPERTY_STATUS_STYLES: Record<string, string> = {
  FOR_SALE: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  FOR_RENT: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
  SOLD: "bg-emerald-900/20 text-emerald-300 border-emerald-900/30 dark:bg-emerald-900 dark:text-emerald-100 dark:border-emerald-700",
  RENTED: "bg-blue-900/20 text-blue-300 border-blue-900/30 dark:bg-blue-900 dark:text-blue-100 dark:border-blue-700",
  DRAFT: "bg-muted text-muted-foreground border-border dark:bg-muted/80 dark:text-muted-foreground",
};

function statusLabel(status?: string | null): string {
  if (!status) return "";
  const upper = status.toUpperCase();
  return PROPERTY_TYPE_LABELS[upper] ?? status;
}

function statusStyle(status?: string | null): string {
  if (!status) return "bg-muted text-muted-foreground border-border";
  const upper = status.toUpperCase();
  return PROPERTY_STATUS_STYLES[upper] ?? "bg-muted text-muted-foreground border-border";
}

function formatPrice(value: number | null | undefined): string {
  if (!value) return "Prix non renseigné";
  return new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency: "TND",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatSurface(value: number | null | undefined): string {
  if (!value) return "NC";
  return `${value} m²`;
}

function Avatar({
  property,
  active,
  className,
}: {
  property: PropertyOption;
  active?: boolean;
  className?: string;
}) {
  const initials = `${property.title?.[0] ?? ""}${property.city?.[0] ?? ""}`
    .toUpperCase() || "?";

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
      {initials}
    </span>
  );
}

export function PropertySelect({
  options,
  value,
  onChange,
  placeholder = "Sélectionner un bien…",
  searchPlaceholder = "Rechercher par référence, titre, ville, adresse…",
}: PropertySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  const selectedOption = options.find((o) => o.id === value);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const queryDigits = query.replace(/\s/g, "");

    return options.filter((o) => {
      if (status !== "ALL" && o.status !== status) return false;
      if (!query) return true;

      const text = [
        o.reference ?? "",
        o.title,
        o.city,
        o.address ?? "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        text.includes(query) ||
        `${o.city} ${o.title}`.toLowerCase().includes(query) ||
        (queryDigits.length > 0 &&
          (o.reference ?? "").replace(/\s/g, "").includes(queryDigits))
      );
    });
  }, [options, search, status]);

  const hasFilters = Boolean(search) || status !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setStatus("ALL");
  };

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  const chipBase =
    "rounded-full border px-3 py-1 text-xs font-medium transition-colors";
  const chipOn = "border-primary bg-primary text-primary-foreground";
  const chipOff =
    "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls="property-select-popover"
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
              property={selectedOption ?? { id: "", title: "", city: "" }}
              active
              className="h-8 w-8"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Home className="h-4 w-4" />
            </span>
          )}

          <span className="min-w-0 flex-1">
            {value ? (
            <>
              <span className="block truncate text-sm font-semibold">
                {selectedOption
                  ? `${selectedOption.reference ? selectedOption.reference + " — " : ""}${selectedOption.title}`
                  : "Bien sélectionné"}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {selectedOption?.city}
              </span>
              <span className="block text-xs text-muted-foreground">
                {formatPrice(selectedOption?.price ?? null)} • {formatSurface(selectedOption?.surface ?? null)}
              </span>
            </>
          ) : (
              <>
                <span className="block truncate text-sm font-medium">
                  {placeholder}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {options.length} bien{options.length > 1 ? "s" : ""} dans la base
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
        id="property-select-popover"
        align="start"
        sideOffset={8}
        className="flex max-h-[min(80vh,560px)] w-[min(94vw,520px)] flex-col overflow-hidden rounded-xl border p-0 shadow-xl"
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

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { value: "ALL", label: "Tous" },
              { value: "FOR_SALE", label: "À vendre" },
              { value: "FOR_RENT", label: "À louer" },
              { value: "SOLD", label: "Vendu" },
              { value: "RENTED", label: "Loué" },
              { value: "DRAFT", label: "Brouillon" },
            ].map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setStatus(chip.value)}
                className={cn(chipBase, status === chip.value ? chipOn : chipOff)}
              >
                {chip.label}
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto text-xs font-medium text-destructive hover:underline"
              >
                Effacer
              </button>
            )}
          </div>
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
              <Home className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Aucun bien ne correspond à la recherche.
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

                  <Avatar
                    property={option}
                    active={isSelected}
                    className="h-9 w-9"
                  />

                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">
                        {option.reference ? option.reference + " — " : ""}{option.title}
                      </span>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
                          statusStyle(option.status),
                        )}
                      >
                        {statusLabel(option.status)}
                      </span>
                    </span>

                    <span className="block truncate text-xs text-muted-foreground">
                      {option.address ?? option.city}
                    </span>

                    <span className="flex items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {option.type && (
                        <span className="inline-flex items-center gap-1">
                          <Home className="h-3 w-3 shrink-0" />
                          {statusLabel(option.type)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        {formatPrice(option.price ?? null)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {formatSurface(option.surface ?? null)}
                      </span>
                    </span>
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
