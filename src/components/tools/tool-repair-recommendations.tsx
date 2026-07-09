"use client";

import { Button } from "@/components/ui/button";
import type { ToolRepairRecommendation } from "@/lib/tool-repair-recommendations";
import { ArrowRight, Wrench } from "lucide-react";
import Link from "next/link";

export function ToolRepairRecommendations({
  recommendations,
  text = "Open a local repair tool, export an updated file, then run this checker again.",
  title = "Need to fix this file?",
}: {
  recommendations: ToolRepairRecommendation[];
  text?: string;
  title?: string;
}) {
  if (recommendations.length === 0) return null;

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
      <div className="flex items-start gap-3">
        <div className="rounded-md bg-background/80 p-2">
          <Wrench className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm">{text}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        {recommendations.map((recommendation, index) => (
          <Button
            key={recommendation.slug}
            asChild
            variant={index === 0 ? "default" : "outline"}
            className="h-auto justify-between whitespace-normal px-3 py-2 text-left"
          >
            <Link href={recommendation.href}>
              <span className="min-w-0">
                <span className="block font-medium">
                  {recommendation.label}
                </span>
                <span className="mt-0.5 block text-xs font-normal opacity-80">
                  {recommendation.description}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
