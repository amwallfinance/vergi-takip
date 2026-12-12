import React, { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

// Searchable company selector: "Tüm şirketler" plus every company.
export default function CompanyPicker({ companies = [], value, onChange, allLabel, searchLabel, emptyLabel }) {
  const [open, setOpen] = useState(false);
  const current = value === "all" ? null : companies.find((item) => item.id === value);

  const pick = (next) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 w-[210px] items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors duration-150 hover:border-primary/50"
        >
          <span className="truncate">{current ? current.name : allLabel}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[260px] p-0">
        <Command>
          <CommandInput placeholder={searchLabel} />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandItem value="all" onSelect={() => pick("all")}>
              <Check
                className={cn("h-4 w-4", value === "all" ? "opacity-100" : "opacity-0")}
                strokeWidth={1.5}
              />
              {allLabel}
            </CommandItem>
            {companies.map((item) => (
              <CommandItem key={item.id} value={item.name} onSelect={() => pick(item.id)}>
                <Check
                  className={cn("h-4 w-4", value === item.id ? "opacity-100" : "opacity-0")}
                  strokeWidth={1.5}
                />
                <span className="truncate">{item.name}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}