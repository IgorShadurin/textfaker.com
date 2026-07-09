import type { ToolComparisonRow } from "@/lib/tools";
import {
  ArrowRight,
  Code2,
  Database,
  DollarSign,
  FileSearch,
  GitBranch,
  Layers,
  MapPin,
  Monitor,
  Pencil,
  Shield,
  Tags,
  Workflow,
  type LucideIcon,
} from "lucide-react";

type ToolDecisionTableProps = {
  comparedName: string;
  comparedTypeLabel?: string;
  rows: ToolComparisonRow[];
  toolName: string;
};

function getAspectIcon(aspect: string): LucideIcon {
  const value = aspect.toLowerCase();
  if (value.includes("workflow") || value.includes("fit")) return Workflow;
  if (value.includes("gps") || value.includes("coordinate")) return MapPin;
  if (value.includes("edit") || value.includes("export")) return Pencil;
  if (value.includes("metadata") || value.includes("source")) return Tags;
  if (value.includes("access") || value.includes("setup")) return Monitor;
  if (value.includes("privacy") || value.includes("control")) return Shield;
  if (value.includes("batch") || value.includes("collection")) return Layers;
  if (value.includes("migration")) return GitBranch;
  if (value.includes("pricing")) return DollarSign;
  if (value.includes("deployment")) return Code2;
  if (value.includes("data")) return Database;
  return FileSearch;
}

export function ToolDecisionTable({
  comparedName,
  comparedTypeLabel = "Compared tool",
  rows,
  toolName,
}: ToolDecisionTableProps) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border bg-background">
      <table className="min-w-[920px] divide-y text-left text-sm">
        <thead className="bg-muted/40">
          <tr>
            <th className="w-[20%] px-4 py-3 font-semibold">Decision point</th>
            <th className="w-[25%] px-4 py-3 font-semibold">
              <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
                {toolName}
              </span>
            </th>
            <th className="w-[25%] px-4 py-3 font-semibold">
              <span className="inline-flex rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-xs text-sky-800">
                {comparedName}
              </span>
            </th>
            <th className="w-[30%] px-4 py-3 font-semibold">
              <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs">
                <ArrowRight className="h-3.5 w-3.5" />
                Takeaway
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => {
            const Icon = getAspectIcon(row.aspect);

            return (
              <tr key={row.aspect} className="align-top">
                <th className="px-4 py-4 font-medium">
                  <span className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-muted/50">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{row.aspect}</span>
                  </span>
                </th>
                <td className="px-4 py-4 leading-6 text-muted-foreground">
                  <span className="mb-2 block text-xs font-medium text-emerald-700">
                    Our workflow
                  </span>
                  {row.ourValue}
                </td>
                <td className="px-4 py-4 leading-6 text-muted-foreground">
                  <span className="mb-2 block text-xs font-medium text-sky-700">
                    {comparedTypeLabel}
                  </span>
                  {row.competitorValue}
                </td>
                <td className="px-4 py-4 leading-6">
                  <strong className="font-semibold text-foreground">
                    {row.takeaway}
                  </strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
