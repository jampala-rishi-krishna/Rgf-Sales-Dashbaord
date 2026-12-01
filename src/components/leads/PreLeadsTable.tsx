import { useMemo, useRef, useState } from "react";
import { Download, ExternalLink, Search } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Button } from "@/components/ui/button";
import { leadContactName, type PreLead, zohoRecordUrl } from "@/lib/crm";
import { downloadCsv, toCsv } from "@/lib/leads-filters";
import { When } from "./format";

function filterPreLeads(leads: PreLead[], query: string): PreLead[] {
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, "").replace(/^(63|0)/, "");
  const createdTime = (lead: PreLead) => {
    const time = Date.parse(lead.createdTime);
    return Number.isFinite(time) ? time : 0;
  };
  return leads
    .filter((lead) => {
      if (!q) return true;
      const text = [
        lead.id,
        leadContactName(lead),
        lead.company,
        lead.phone,
        lead.email,
        lead.products.join(" "),
        lead.channel,
        lead.source,
        lead.owner,
        lead.city,
        lead.province,
      ]
        .join(" ")
        .toLowerCase();
      return (
        text.includes(q) || (digits.length >= 4 && lead.phone.replace(/\D/g, "").includes(digits))
      );
    })
    .sort((a, b) => createdTime(b) - createdTime(a));
}

function exportPreLeads(leads: PreLead[]) {
  const csv = toCsv(
    [
      "Pre-Lead ID",
      "Contact",
      "Company",
      "Phone",
      "Email",
      "Products",
      "Channel",
      "Source",
      "Owner",
      "City",
      "Province",
      "Created",
      "Modified",
    ],
    leads.map((lead) => [
      lead.id,
      leadContactName(lead),
      lead.company,
      lead.phone,
      lead.email ?? "",
      lead.products.join(", "),
      lead.channel ?? "",
      lead.source ?? "",
      lead.owner ?? "",
      lead.city ?? "",
      lead.province ?? "",
      lead.createdTime,
      lead.modifiedTime,
    ]),
  );
  downloadCsv(`rgf-pre-leads-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}

export function PreLeadsTable({ leads }: { leads: PreLead[] }) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => filterPreLeads(leads, query), [leads, query]);
  const parentRef = useRef<HTMLDivElement>(null);
  const rowHeight = 44;
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Pre-Leads…"
            aria-label="Search Pre-Leads"
            className="h-8 w-full rounded-md border bg-[var(--surface,#fff)] px-2 pl-7 text-sm focus-visible:outline-2 focus-visible:outline-[var(--rgf-red)]"
          />
        </label>
        <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {rows.length.toLocaleString()} of {leads.length.toLocaleString()} Pre-Leads
        </span>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto h-8 gap-1"
          onClick={() => exportPreLeads(rows)}
          disabled={!rows.length}
        >
          <Download className="size-3.5" aria-hidden /> CSV
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border bg-[var(--surface,#fff)] text-sm text-muted-foreground">
          {leads.length ? "No Pre-Leads match your search." : "No Pre-Leads found."}
        </div>
      ) : (
        <div
          ref={parentRef}
          className="relative min-h-0 flex-1 overflow-auto rounded-[var(--radius,14px)] border bg-[var(--surface,#fff)]"
          role="grid"
          aria-label="All Pre-Leads"
          aria-rowcount={rows.length}
        >
          <div className="min-w-[1450px]">
            <div
              className="sticky top-0 z-10 flex h-9 border-b bg-[var(--surface,#fff)] text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              role="row"
            >
              {[
                ["Contact", "w-44"],
                ["Company", "w-48"],
                ["Phone", "w-36"],
                ["Email", "w-56"],
                ["Products", "w-52"],
                ["Channel", "w-32"],
                ["Source", "w-32"],
                ["Owner", "w-40"],
                ["Created", "w-36"],
                ["Modified", "w-36"],
                ["", "w-10"],
              ].map(([label, width]) => (
                <div
                  key={label || "open"}
                  className={`${width} shrink-0 truncate px-2`}
                  role="columnheader"
                >
                  {label}
                </div>
              ))}
            </div>
            <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
              {virtualizer.getVirtualItems().map((item) => {
                const lead = rows[item.index];
                return (
                  <div
                    key={lead.id}
                    className="absolute left-0 flex h-11 w-full items-center border-b text-[13px]"
                    role="row"
                    aria-rowindex={item.index + 2}
                    style={{ top: 0, transform: `translateY(${item.start}px)` }}
                  >
                    <div className="w-44 shrink-0 truncate px-2 font-medium" role="gridcell">
                      {leadContactName(lead) || "—"}
                    </div>
                    <div className="w-48 shrink-0 truncate px-2" role="gridcell">
                      {lead.company || "—"}
                    </div>
                    <div className="w-36 shrink-0 truncate px-2 font-mono text-xs" role="gridcell">
                      {lead.phone || "—"}
                    </div>
                    <div className="w-56 shrink-0 truncate px-2" role="gridcell">
                      {lead.email || "—"}
                    </div>
                    <div className="w-52 shrink-0 truncate px-2" role="gridcell">
                      {lead.products.join(", ") || "—"}
                    </div>
                    <div className="w-32 shrink-0 truncate px-2" role="gridcell">
                      {lead.channel || "—"}
                    </div>
                    <div className="w-32 shrink-0 truncate px-2" role="gridcell">
                      {lead.source || "—"}
                    </div>
                    <div className="w-40 shrink-0 truncate px-2" role="gridcell">
                      {lead.owner || "—"}
                    </div>
                    <div className="w-36 shrink-0 truncate px-2" role="gridcell">
                      <When ts={lead.createdTime} />
                    </div>
                    <div className="w-36 shrink-0 truncate px-2" role="gridcell">
                      <When ts={lead.modifiedTime} />
                    </div>
                    <div className="w-10 shrink-0 px-2" role="gridcell">
                      <a
                        href={zohoRecordUrl(lead.id)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${leadContactName(lead) || lead.company || "Pre-Lead"} in Zoho`}
                        title="Open in Zoho CRM"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
