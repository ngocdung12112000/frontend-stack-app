"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@stackshop/ui";
import { searchHref, type AutocompleteResult } from "@/lib/search-state";

type Option = { href: string; label: string; kind: string };

/** The API's answer, with the category names the BFF adds. */
type Suggestions = Omit<AutocompleteResult, "categories"> & {
  categories?: { slug?: string | null; name?: string | null }[] | null;
};

function optionsFrom(result: Suggestions): Option[] {
  return [
    ...(result.products ?? []).map((p) => ({
      href: `/p/${p.slug}`,
      label: p.name ?? "",
      kind: "Product",
    })),
    ...(result.categories ?? []).map((c) => ({
      href: `/c/${c.slug}`,
      label: c.name ?? c.slug ?? "",
      kind: "Category",
    })),
    ...(result.brands ?? []).map((b) => ({
      href: searchHref({ q: "", brands: [b.name ?? ""], sort: "relevance", page: 1 }),
      label: b.name ?? "",
      kind: "Brand",
    })),
  ];
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea, select") !== null)
  );
}

/** Header search (US-04.2): opens with Ctrl/⌘K or "/", suggests while typing, Enter goes to /search. */
export function SearchCommand() {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [fetched, setFetched] = useState<{ for: string; options: Option[] }>({
    for: "",
    options: [],
  });
  // 0 is "search for the typed text"; suggestions start at 1.
  const [active, setActive] = useState(0);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const combo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      if (combo || (e.key === "/" && !isTyping(e.target))) {
        e.preventDefault();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const q = text.trim();
  useEffect(() => {
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/autocomplete?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) setFetched({ for: q, options: optionsFrom(await res.json()) });
      } catch {
        // Aborted or offline: Enter still searches for the typed text.
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, q]);

  const suggestions = q.length >= 2 && fetched.for === q ? fetched.options : [];
  const options: Option[] = q
    ? [
        {
          href: searchHref({ q, brands: [], sort: "relevance", page: 1 }),
          label: `Search for “${q}”`,
          kind: "",
        },
        ...suggestions,
      ]
    : [];

  function go(href: string) {
    setOpen(false);
    setText("");
    setActive(0);
    router.push(href);
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (options.length === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + options.length) % options.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = options[active];
      if (option) go(option.href);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative ml-auto hidden h-9 w-full max-w-sm items-center gap-2 rounded-md border bg-background px-3 text-sm text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:flex"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="truncate">Search products</span>
        <kbd className="ml-auto rounded border bg-muted px-1.5 text-[10px]" aria-hidden="true">
          Ctrl K
        </kbd>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto sm:hidden"
        aria-label="Search"
        onClick={() => setOpen(true)}
      >
        <Search className="size-5" aria-hidden="true" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent hideClose className="top-[15%] translate-y-0 gap-0 p-0">
          <DialogTitle className="sr-only">Search products</DialogTitle>
          <DialogDescription className="sr-only">
            Type to see suggestions. Use the arrow keys to choose one and Enter to open it.
          </DialogDescription>
          <div className="flex items-center gap-2 px-4">
            <Search className="size-4 text-muted-foreground" aria-hidden="true" />
            <input
              autoFocus
              role="combobox"
              aria-expanded={options.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
              aria-label="Search products"
              placeholder="Search products…"
              value={text}
              maxLength={100}
              onChange={(e) => {
                setText(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
            />
          </div>
          {options.length > 0 && (
            <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto border-t p-2">
              {options.map((o, i) => (
                <li
                  key={`${o.kind}:${o.href}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => go(o.href)}
                  onMouseMove={() => setActive(i)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm",
                    i === active && "bg-accent",
                  )}
                >
                  <span className="truncate">{o.label}</span>
                  {o.kind && <span className="text-xs text-muted-foreground">{o.kind}</span>}
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
