"use client";

import React, { useEffect, useState } from "react";
import { apiService } from "../../lib/apiService";

interface FiltersProps {
  selectedTime: string;
  onTimeChange: (time: string) => void;
  selectedBatch: string;
  onBatchChange: (batch: string) => void;
  hideBatch?: boolean;
}

export default function Filters({
  selectedTime,
  onTimeChange,
  selectedBatch,
  onBatchChange,
  hideBatch = false,
}: FiltersProps) {
  const timeOptions = ["All", "Today", "This Week", "This Month"];
  const [batches, setBatches] = useState<string[]>(["Batch A", "Batch B", "Batch C"]);

  useEffect(() => {
    let active = true;
    async function loadBatches() {
      try {
        const list = await apiService.getBatches();
        if (active && Array.isArray(list) && list.length > 0) {
          const names = list
            .map((b: any) => b.batchName || b.name)
            .filter(Boolean);
          if (names.length > 0) setBatches(Array.from(new Set(names)));
        }
      } catch (_) {}
    }
    if (!hideBatch) loadBatches();
    return () => {
      active = false;
    };
  }, [hideBatch]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-border p-4 rounded-2xl shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-text-muted uppercase tracking-wider mr-2">Timeframe:</span>
        {timeOptions.map((time) => (
          <button
            key={time}
            onClick={() => onTimeChange(time)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedTime === time
                ? "bg-primary text-white"
                : "text-foreground hover:bg-[#F7F8FC] hover:text-primary border border-border"
            }`}
          >
            {time}
          </button>
        ))}
      </div>

      {!hideBatch && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Batch:</span>
          <select
            value={selectedBatch}
            onChange={(e) => onBatchChange(e.target.value)}
            className="bg-white border border-border text-xs font-semibold text-foreground px-3 py-2 rounded-xl outline-none focus:border-primary transition-all cursor-pointer"
          >
            <option value="All Batches">All Batches</option>
            {batches.map((batch) => (
              <option key={batch} value={batch}>
                {batch}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
