"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";
import { FieldShell, inputClasses } from "./field";

interface ComboboxFieldProps {
  label: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  /** Suggestions; any other text is accepted as typed. */
  options: readonly string[];
  placeholder?: string;
  maxLength?: number;
  className?: string;
}

const normalize = (text: string) => text.trim().toLocaleLowerCase("id-ID");

/**
 * Text input with a styled suggestion list, replacing <datalist>, whose popup the browser draws
 * itself and cannot be themed. Follows the ARIA combobox pattern: arrow keys move through the
 * list, Enter picks, Escape closes, and focus never leaves the input.
 */
export function ComboboxField({
  label,
  value,
  onValueChange,
  options,
  placeholder,
  maxLength,
  className,
}: ComboboxFieldProps) {
  const id = useId();
  const listId = `${id}-list`;
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // A value already matching an option shows the whole list, so it is easy to switch.
  const query = normalize(value);
  const matches =
    query === "" || options.some((option) => normalize(option) === query)
      ? options
      : options.filter((option) => normalize(option).includes(query));
  const shown = open && matches.length > 0;
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (!shown || active < 0) return;
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [shown, active]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const choose = (option: string) => {
    onValueChange(option);
    close();
  };

  return (
    <FieldShell id={id} label={label} className={className}>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={listId}
          aria-activedescendant={shown && active >= 0 ? optionId(active) : undefined}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={close}
          onChange={(event) => {
            onValueChange(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((current) => Math.min(current + 1, matches.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((current) => Math.max(current - 1, 0));
            } else if (event.key === "Enter" && shown && active >= 0) {
              event.preventDefault();
              choose(matches[active]);
            } else if (event.key === "Escape" && shown) {
              event.preventDefault();
              close();
            }
          }}
          className={inputClasses}
        />
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label={typeof label === "string" ? label : undefined}
          hidden={!shown}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-lg border-2 border-ink bg-surface p-1 shadow-hard-sm"
        >
          {matches.map((option, index) => {
            const selected = normalize(option) === query;
            return (
              <li
                key={option}
                id={optionId(index)}
                role="option"
                aria-selected={selected}
                // Keeps focus in the input, so the click lands before blur closes the list.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-3 text-sm font-bold text-ink",
                  index === active ? "bg-active" : "hover:bg-muted"
                )}
              >
                {option}
                {selected && <Check aria-hidden="true" className="size-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      </div>
    </FieldShell>
  );
}
