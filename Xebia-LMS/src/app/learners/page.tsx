"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useApp } from "../../lib/context";
import { apiService } from "../../lib/apiService";
import { Search, Mail, Award, BookOpen, Filter } from "lucide-react";

export default function LearnersPage() {
  const { currentUser, assessments, submissions } = useApp();
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("All");
  const [learners, setLearners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadLearners() {
      setLoading(true);
      setError(null);
      try {
        const list = await apiService.getUsers("learner");
        if (active) setLearners(Array.isArray(list) ? list : []);
      } catch (err: any) {
        if (active) setError(err?.message || "Failed to load learners");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (currentUser?.role === "teacher" || currentUser?.role === "admin") {
      loadLearners();
    } else {
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [currentUser]);

  const learnerMetrics = useMemo(() => {
    const publishedCount = assessments.filter((a) => a.status === "published").length;

    return learners.map((l) => {
      const lSubs = submissions.filter(
        (s) =>
          (s.learnerId === l.id || (l.email && s.learnerEmail?.toLowerCase() === l.email.toLowerCase())) &&
          s.status !== "pending" &&
          s.status !== "missing"
      );
      const graded = lSubs.filter(
        (s) => s.marksObtained !== undefined && s.marksObtained !== null && (s.totalMarks || 0) > 0
      );
      const avgScore =
        graded.length > 0
          ? Math.round(
              graded.reduce((acc, s) => acc + ((s.marksObtained || 0) / (s.totalMarks || 100)) * 100, 0) /
                graded.length
            )
          : 0;

      return {
        ...l,
        displayName: l.learnerName || l.name || l.email,
        batchName: l.batch || "Batch A",
        completed: lSubs.length,
        totalAssessments: Math.max(publishedCount, lSubs.length),
        avgScore,
      };
    });
  }, [learners, assessments, submissions]);

  const batches = useMemo(() => {
    const set = new Set<string>(["Batch A", "Batch B", "Batch C"]);
    learnerMetrics.forEach((l) => {
      if (l.batchName) set.add(l.batchName);
    });
    return ["All", ...Array.from(set)];
  }, [learnerMetrics]);

  const filteredLearners = learnerMetrics.filter((l) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (l.displayName || "").toLowerCase().includes(q) ||
      (l.email || "").toLowerCase().includes(q) ||
      (l.rollNumber || "").toLowerCase().includes(q);
    const matchesBatch = batchFilter === "All" || l.batchName === batchFilter;
    return matchesSearch && matchesBatch;
  });

  if (currentUser?.role !== "teacher" && currentUser?.role !== "admin") {
    return (
      <div className="p-8 text-center bg-white border border-border rounded-xl max-w-lg mx-auto mt-10">
        <p className="text-sm font-bold text-foreground">Access restricted to Teachers and Administrators.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Enrolled Learners</h1>
          <p className="text-xs text-text-muted font-semibold mt-1">
            Live learner directory, assessment submissions, and score telemetry from the database.
          </p>
        </div>
      </div>

      <div className="bg-white border border-border p-4 rounded-xl shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex items-center gap-2 bg-[#F7F8FC] border border-border rounded-lg px-3 py-2 w-full md:w-80">
          <Search size={16} className="text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or ID..."
            className="bg-transparent border-none outline-none text-xs w-full text-foreground placeholder:text-text-muted"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={16} className="text-text-muted" />
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="bg-[#F7F8FC] border border-border text-xs font-bold text-foreground px-3 py-2 rounded-lg outline-none focus:border-primary flex-1 md:flex-none"
          >
            {batches.map((b) => (
              <option key={b} value={b}>
                {b === "All" ? "All Batches" : b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs font-semibold text-text-muted bg-white border border-border rounded-xl">
          Loading learner telemetry...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLearners.map((learner) => (
            <div key={learner.id} className="bg-white border border-border rounded-xl p-6 shadow-xs hover:shadow-md transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-base uppercase border border-primary/20">
                  {(learner.displayName || "L").substring(0, 2)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-foreground truncate">{learner.displayName}</h3>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-text-muted mt-0.5 truncate">
                    <Mail size={12} />
                    <span className="truncate">{learner.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-border/50 grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="text-[10px] font-bold text-text-muted uppercase block">Batch</span>
                  <span className="text-xs font-black text-primary mt-0.5 block">{learner.batchName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-text-muted uppercase flex items-center justify-center gap-1">
                    <BookOpen size={11} /> Submissions
                  </span>
                  <span className="text-xs font-black text-foreground mt-0.5 block">
                    {learner.completed}/{learner.totalAssessments}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-text-muted uppercase flex items-center justify-center gap-1">
                    <Award size={11} /> Avg Score
                  </span>
                  <span className="text-xs font-black text-emerald-700 mt-0.5 block">{learner.avgScore}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
