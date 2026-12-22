import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { linkifyCitation, isUrl } from "@/lib/cite";

interface SotaResult {
  method: string;
  paper: string;
  venue: string;
  year: number;
  accuracy: number;
  params_m?: number | null;
  code_url?: string;
  notes?: string;
}

interface SotaEntry {
  id: string;
  dataset_id: string;
  metric: string;
  metric_label: string;
  results: SotaResult[];
}

interface Props {
  sotaData: SotaEntry[];
}

type SortCol = "accuracy" | "year" | "params_m" | "method";

const selectClass =
  "px-3 py-2 rounded-lg border border-[rgb(var(--card-border))] bg-[rgb(var(--card))] text-[rgb(var(--fg))] text-sm cursor-pointer";

export default function SotaTable({ sotaData }: Props) {
  const [selectedDataset, setSelectedDataset] = useState(sotaData[0]?.dataset_id || "");
  const [filterYear, setFilterYear] = useState("");
  const [filterVenue, setFilterVenue] = useState("");
  const [sortCol, setSortCol] = useState<SortCol>("accuracy");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const currentEntry = useMemo(
    () => sotaData.find((s) => s.dataset_id === selectedDataset),
    [sotaData, selectedDataset]
  );

  const allResults = useMemo(() => currentEntry?.results ?? [], [currentEntry]);

  const years = useMemo(
    () => [...new Set(allResults.map((r) => r.year))].sort((a, b) => b - a),
    [allResults]
  );

  const venues = useMemo(
    () => [...new Set(allResults.map((r) => r.venue))].sort((a, b) => a.localeCompare(b)),
    [allResults]
  );

  const filtered = useMemo(
    () =>
      allResults.filter(
        (r) =>
          (!filterYear || r.year === Number(filterYear)) &&
          (!filterVenue || r.venue === filterVenue)
      ),
    [allResults, filterYear, filterVenue]
  );

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let va: string | number;
      let vb: string | number;
      if (sortCol === "method") {
        va = a.method.toLowerCase();
        vb = b.method.toLowerCase();
      } else if (sortCol === "params_m") {
        va = a.params_m ?? 0;
        vb = b.params_m ?? 0;
      } else {
        va = a[sortCol];
        vb = b[sortCol];
      }
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortCol, sortDir]);

  function handleSort(col: SortCol) {
    if (sortCol === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortCol(col);
      setSortDir(col === "accuracy" ? "desc" : "asc");
    }
  }

  function handleDatasetChange(datasetId: string) {
    setSelectedDataset(datasetId);
    setFilterYear("");
    setFilterVenue("");
  }

  const rankMedals = ["🥇", "🥈", "🥉"];

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <label htmlFor="sota-dataset-select" className="text-sm font-medium text-[rgb(var(--muted))]">Dataset:</label>
        <select
          id="sota-dataset-select"
          value={selectedDataset}
          onChange={(e) => handleDatasetChange(e.target.value)}
          className={selectClass}
        >
          {sotaData.map((s) => (
            <option key={s.dataset_id} value={s.dataset_id}>
              {s.dataset_id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>

        <label htmlFor="sota-year-select" className="text-sm font-medium text-[rgb(var(--muted))]">Year:</label>
        <select
          id="sota-year-select"
          aria-label="Filter by year"
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          className={selectClass}
        >
          <option value="">All Years</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>{y}</option>
          ))}
        </select>

        <label htmlFor="sota-venue-select" className="text-sm font-medium text-[rgb(var(--muted))]">Venue:</label>
        <select
          id="sota-venue-select"
          aria-label="Filter by venue"
          value={filterVenue}
          onChange={(e) => setFilterVenue(e.target.value)}
          className={selectClass}
        >
          <option value="">All Venues</option>
          {venues.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>

        {currentEntry && (
          <span className="text-xs text-[rgb(var(--muted))]">
            Metric: {currentEntry.metric_label} · {filtered.length === allResults.length ? filtered.length : `${filtered.length} of ${allResults.length}`} methods
          </span>
        )}
      </div>

      {/* Table */}
      {sorted.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-[rgb(var(--card-border))]">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[rgb(var(--card))] border-b border-[rgb(var(--card-border))]">
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-[rgb(var(--muted-strong))] w-12">#</th>
                <Th col="method" label="Method" sortCol={sortCol} sortDir={sortDir} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-[rgb(var(--muted-strong))]">Paper</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-[rgb(var(--muted-strong))]">Venue</th>
                <Th col="year" label="Year" sortCol={sortCol} sortDir={sortDir} onSort={handleSort} />
                <Th col="accuracy" label="Accuracy" sortCol={sortCol} sortDir={sortDir} onSort={handleSort} align="right" />
                <Th col="params_m" label="Params (M)" sortCol={sortCol} sortDir={sortDir} onSort={handleSort} align="right" />
                <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[rgb(var(--muted-strong))]">Code</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr
                  key={r.method + r.year}
                  className={cn(
                    "border-b border-[rgb(var(--card-border))] transition-colors",
                    i < 3 ? "bg-[rgb(var(--accent))]/5" : "hover:bg-[rgb(var(--card))]/50"
                  )}
                >
                  <td className="px-4 py-3 text-center">{rankMedals[i] || i + 1}</td>
                  <td className="px-4 py-3 font-medium">{r.method}</td>
                  <td className="px-4 py-3 align-top text-[rgb(var(--muted-strong))] text-xs max-w-[320px]">
                    <div className="wrap-break-word" title={r.paper}>
                      {isUrl(r.paper) ? (
                        <a
                          href={r.paper}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[rgb(var(--accent-strong))] underline underline-offset-2 break-all"
                        >
                          {r.paper}
                        </a>
                      ) : (
                        r.paper
                      )}
                    </div>
                    {r.notes && (
                      <p className="mt-1 text-[11px] leading-snug text-[rgb(var(--muted-strong))] wrap-break-word">
                        {linkifyCitation(r.notes).map((token, i) =>
                          token.type === "link" ? (
                            <a
                              key={i}
                              href={token.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[rgb(var(--accent-strong))] underline underline-offset-2"
                            >
                              {token.value}
                            </a>
                          ) : (
                            <span key={i}>{token.value}</span>
                          )
                        )}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted-strong))]">{r.venue}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.year}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {r.accuracy.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-[rgb(var(--muted-strong))]">
                    {r.params_m ? `${r.params_m}M` : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {r.code_url ? (
                      <a
                        href={r.code_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[rgb(var(--accent-strong))] underline underline-offset-2 text-xs"
                      >
                        GitHub
                      </a>
                    ) : (
                      <span className="text-[rgb(var(--muted-strong))]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-[rgb(var(--card-border))] bg-[rgb(var(--card))]/30 px-5 py-8 text-center text-sm text-[rgb(var(--muted-strong))]">
          No results match the selected year and venue filters.
        </p>
      )}

      <p className="text-xs text-[rgb(var(--muted))] mt-4">
        Results sourced from published papers. Submit yours via{" "}
        <a href="https://github.com/Kein95/luonvuituoi-lpr-datahub" target="_blank" rel="noopener" className="text-[rgb(var(--accent-strong))] underline underline-offset-2">
          GitHub PR
        </a>.
      </p>
    </div>
  );
}

/** Sortable table header cell */
function Th({ col, label, sortCol, sortDir, onSort, align = "left" }: {
  col: SortCol; label: string; sortCol: SortCol; sortDir: string;
  onSort: (col: SortCol) => void; align?: "left" | "right";
}) {
  const isActive = sortCol === col;
  return (
    <th
      scope="col"
      aria-sort={isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-4 py-3", align === "right" ? "text-right" : "text-left")}
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        className={cn(
          "inline-flex items-center text-xs font-semibold uppercase tracking-wider cursor-pointer select-none transition-colors rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[rgb(var(--ring))]/40",
          isActive ? "text-[rgb(var(--accent-strong))]" : "text-[rgb(var(--muted-strong))] hover:text-[rgb(var(--fg))]"
        )}
      >
        {label}
        <span className="ml-1" aria-hidden="true">
          {isActive ? (sortDir === "asc" ? "↑" : "↓") : ""}
        </span>
      </button>
    </th>
  );
}
