import { useState, useMemo } from "react";
import type { CollectionEntry } from "astro:content";
import { cn } from "@/lib/utils";
import { recordOutboundClick } from "@/lib/tracking";

// Single source of truth: derived from the zod schema in src/content.config.ts
// so this stays in sync automatically when the schema changes.
export type Dataset = CollectionEntry<"datasets">["data"] & { id: string };

interface Props {
  datasets: Dataset[];
}

type SortCol = "name" | "country" | "size" | "year" | "chars";
type SortDir = "asc" | "desc";

/** Parse human-readable dataset sizes (e.g. "300K+", "~11.8K", "2,049") into a comparable number. */
function parseSize(raw: string | undefined): number {
  const match = (raw ?? "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*([kKmMbB])?/);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const suffix = (match[2] ?? "").toLowerCase();
  const multiplier = suffix === "k" ? 1e3 : suffix === "m" ? 1e6 : suffix === "b" ? 1e9 : 1;
  return value * multiplier;
}

const accessStyles: Record<string, { label: string; cls: string }> = {
  public: { label: "Public", cls: "bg-[rgb(var(--public))]/10 text-[rgb(var(--public-strong))] border border-[rgb(var(--public-strong))]/20" },
  license: { label: "License", cls: "bg-[rgb(var(--license))]/10 text-[rgb(var(--license-strong))] border border-[rgb(var(--license-strong))]/20" },
  "license-edu": { label: ".edu", cls: "bg-[rgb(var(--license))]/10 text-[rgb(var(--license-strong))] border border-[rgb(var(--license-strong))]/20" },
  "license-staff": { label: "Staff", cls: "bg-[rgb(var(--staff))]/10 text-[rgb(var(--staff-strong))] border border-[rgb(var(--staff-strong))]/20" },
};

export default function DatasetCatalog({ datasets }: Props) {
  const [search, setSearch] = useState("");
  const [filterCountry, setFilterCountry] = useState("");
  const [filterAccess, setFilterAccess] = useState("");
  const [filterFrames, setFilterFrames] = useState("");
  const [sortCol, setSortCol] = useState<SortCol>("country");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const countries = useMemo(() => [...new Set(datasets.map((d) => d.country))].sort(), [datasets]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return datasets
      .filter((d) => {
        if (q && !d.name.toLowerCase().includes(q) && !d.country.toLowerCase().includes(q) && !(d.notes || "").toLowerCase().includes(q)) return false;
        if (filterCountry && d.country !== filterCountry) return false;
        if (filterAccess && d.access !== filterAccess) return false;
        if (filterFrames && !d.frames.toLowerCase().includes(filterFrames)) return false;
        return true;
      })
      .sort((a, b) => {
        let va: string | number;
        let vb: string | number;
        if (sortCol === "size") { va = parseSize(a.size); vb = parseSize(b.size); }
        else if (sortCol === "year" || sortCol === "chars") { va = Number(a[sortCol]) || 0; vb = Number(b[sortCol]) || 0; }
        else { va = String(a[sortCol] ?? "").toLowerCase(); vb = String(b[sortCol] ?? "").toLowerCase(); }
        if (va < vb) return sortDir === "asc" ? -1 : 1;
        if (va > vb) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [datasets, search, filterCountry, filterAccess, filterFrames, sortCol, sortDir]);

  function handleSort(col: SortCol) {
    if (sortCol === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortCol(col); setSortDir("asc"); }
  }

  function SortArrow({ col }: { col: SortCol }) {
    if (sortCol !== col) return <span className="ml-1" aria-hidden="true">↕</span>;
    return <span className="ml-1 text-[rgb(var(--accent-strong))]" aria-hidden="true">{sortDir === "asc" ? "↑" : "↓"}</span>;
  }

  function handleOutboundClick(dataset: Dataset) {
    recordOutboundClick(dataset.name, "source", dataset.source_url);
  }

  const selectClass = "px-3 py-2 rounded-lg border border-[rgb(var(--card-border))] bg-[rgb(var(--bg))] text-[rgb(var(--fg))] text-sm focus:outline-hidden focus:ring-2 focus:ring-[rgb(var(--ring))]/40 transition-all cursor-pointer";

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 p-4 rounded-xl border border-[rgb(var(--card-border))] bg-[rgb(var(--card))]/50 backdrop-blur-xs">
        <div className="relative flex-1 min-w-[200px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--muted))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search datasets..."
            aria-label="Search datasets by name, country, or notes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 rounded-lg border border-[rgb(var(--card-border))] bg-[rgb(var(--bg))] text-[rgb(var(--fg))] text-sm placeholder:text-[rgb(var(--muted))] focus:outline-hidden focus:ring-2 focus:ring-[rgb(var(--ring))]/40 focus:border-[rgb(var(--accent))]/50 transition-all"
          />
        </div>
        <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} className={selectClass} aria-label="Filter by country">
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterAccess} onChange={(e) => setFilterAccess(e.target.value)} className={selectClass} aria-label="Filter by access level">
          <option value="">All Access</option>
          <option value="public">Public</option>
          <option value="license">License</option>
          <option value="license-edu">License (.edu)</option>
          <option value="license-staff">License (Staff)</option>
        </select>
        <select value={filterFrames} onChange={(e) => setFilterFrames(e.target.value)} className={selectClass} aria-label="Filter by frame type">
          <option value="">All Frames</option>
          <option value="single">Single</option>
          <option value="multi">Multi</option>
        </select>
      </div>

      {/* Stats */}
      <p className="text-sm text-[rgb(var(--muted))] mb-4">
        Showing <span className="font-semibold text-[rgb(var(--fg))]">{filtered.length}</span> of {datasets.length} datasets
      </p>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[rgb(var(--card-border))] bg-[rgb(var(--card))]/30">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[rgb(var(--bg-subtle))] border-b border-[rgb(var(--card-border))]">
              {(["name", "country", "size", "chars", "year"] as SortCol[]).map((col) => (
                <th
                  key={col}
                  scope="col"
                  aria-sort={sortCol === col ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                  className="px-4 py-1 sm:px-5 sm:py-3.5 text-justify text-[11px] font-semibold uppercase tracking-widest text-[rgb(var(--muted-strong))]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort(col)}
                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:justify-start uppercase tracking-widest hover:text-[rgb(var(--fg))] select-none transition-colors cursor-pointer rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[rgb(var(--ring))]/40"
                  >
                    {col === "chars" ? "Chars" : col}<SortArrow col={col} />
                  </button>
                </th>
              ))}
              <th scope="col" className="px-4 py-1 sm:px-5 sm:py-3.5 text-justify text-[11px] font-semibold uppercase tracking-widest text-[rgb(var(--muted-strong))]">Frames</th>
              <th scope="col" className="px-4 py-1 sm:px-5 sm:py-3.5 text-justify text-[11px] font-semibold uppercase tracking-widest text-[rgb(var(--muted-strong))]">Access</th>
              <th scope="col" className="px-4 py-1 sm:px-5 sm:py-3.5 text-justify text-[11px] font-semibold uppercase tracking-widest text-[rgb(var(--muted-strong))]">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgb(var(--card-border))]/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-[rgb(var(--muted))]">
                  No datasets match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((d) => {
                const badge = accessStyles[d.access] || accessStyles.license;
                return (
                  <tr key={d.id} className="table-row group">
                    <td className="px-5 py-4 font-medium">
                      <a
                        href={`/datasets/${d.id}`}
                        className="text-[rgb(var(--fg))] hover:text-[rgb(var(--accent-strong))] transition-colors font-semibold"
                        data-astro-prefetch
                      >
                        {d.name}
                      </a>
                      <span className="inline-flex gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-all">
                        {d.source_url && (
                          <a
                            href={d.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleOutboundClick(d)}
                            className="inline-flex items-center justify-center w-5 h-5 rounded-sm text-[rgb(var(--muted))] hover:text-[rgb(var(--accent-strong))] hover:bg-[rgb(var(--accent))]/10 transition-all"
                            title="Source Repository"
                          >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                            </svg>
                          </a>
                        )}
                        {d.paper_url && (
                          <a
                            href={d.paper_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center w-5 h-5 rounded-sm text-[rgb(var(--muted))] hover:text-[rgb(var(--accent-strong))] hover:bg-[rgb(var(--accent))]/10 transition-all"
                            title="Paper"
                          >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                          </a>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm">{d.country}</td>
                    <td className="px-5 py-4 font-mono text-xs tabular-nums">{d.size || "—"}</td>
                    <td className="px-5 py-4 font-mono text-xs tabular-nums">{d.chars ?? "—"}</td>
                    <td className="px-5 py-4 font-mono text-xs tabular-nums">{d.year || "—"}</td>
                    <td className="px-5 py-4">
                      <span className={cn(
                        "badge",
                        d.frames.toLowerCase() === "multi"
                          ? "bg-[rgb(var(--accent))]/10 text-[rgb(var(--accent-strong))] border border-[rgb(var(--accent-strong))]/20"
                          : "bg-[rgb(var(--public))]/10 text-[rgb(var(--public-strong))] border border-[rgb(var(--public-strong))]/20"
                      )}>
                        {d.frames}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={cn("badge", badge.cls)}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[rgb(var(--muted-strong))] text-xs max-w-[220px]" title={d.notes}>
                      {d.notes || "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
