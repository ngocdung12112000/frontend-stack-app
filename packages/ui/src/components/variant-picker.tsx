"use client";

import * as React from "react";

import { cn } from "../lib/utils";
import {
  isValueAvailable,
  type OptionLike,
  type Selection,
  type VariantLike,
} from "../lib/variants";

/** Option -> value chooser. Values no active variant offers (given the other choices) are disabled. */
function VariantPicker({
  options,
  variants,
  selection,
  onChange,
  className,
}: {
  options: readonly OptionLike[];
  variants: readonly VariantLike[];
  selection: Selection;
  onChange: (optionName: string, value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)} data-slot="variant-picker">
      {options.map((option) => {
        const name = option.name ?? "";
        return (
          <fieldset key={name} className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              {name}
              {selection[name] && (
                <span className="ml-2 font-normal text-muted-foreground">{selection[name]}</span>
              )}
            </legend>
            <div className="flex flex-wrap gap-2">
              {(option.values ?? []).map((value) => {
                const selected = selection[name] === value;
                const available = isValueAvailable(variants, selection, name, value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    disabled={!available}
                    onClick={() => onChange(name, value)}
                    className={cn(
                      "min-w-10 rounded-md border px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:line-through disabled:opacity-40",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background hover:bg-accent",
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

export { VariantPicker };
