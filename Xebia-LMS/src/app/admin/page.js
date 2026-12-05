"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import Card, { CardBody } from "../../components/common/Card";
import MetricCard from "../../components/common/MetricCard";
import StatusBadge from "../../components/common/StatusBadge";
import ErrorState from "../../components/common/ErrorState";
import { adminService } from "../../services/api";
import {
  Tag,
  BookOpen,
  FolderKanban,
  Sliders,
  Users,
  Award,
  ArrowRight,
  FileCode2,
  UserPlus,
  ShieldCheck,
  Clock,
  ClipboardList,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { data: overview, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: adminService.getOverview,
  });

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-black text-primary">Admin Control Center</h1>
        <ErrorState
          message={error?.message || "Unable to fetch admin metrics from the backend database."}
          onRetry={refetch}
        />
      </div>
    );
  }

  const auditLogs = overview?.recentAuditLogs || [];

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-primary">Admin Control Center</h1>
        <p className="text-sm text-text-muted">
          Live enterprise telemetry across learners, teachers, courses, assessments, and security audit trails.
        </p>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Learners"
          value={isLoading ? "..." : overview?.totalLearners ?? 0}
          icon={Users}
          trend={`${overview?.enrollments ?? 0} enrollments`}
          description="Active learner accounts"
          gradientScheme="primary"
        />
        <MetricCard
          title="Total Teachers"
          value={isLoading ? "..." : overview?.totalTeachers ?? 0}
          icon={UserPlus}
          trend={`${overview?.batches ?? 0} active batches`}
          description="Assigned course instructors"
          gradientScheme="primary"
        />
        <MetricCard
          title="Total Courses"
          value={isLoading ? "..." : overview?.courses ?? 0}
          icon={BookOpen}
          trend={`${overview?.modules ?? 0} modules · ${overview?.submodules ?? 0} lessons`}
          description="Curriculum pathways active"
          gradientScheme="primary"
        />
        <MetricCard
          title="Total Assessments"
          value={isLoading ? "..." : overview?.assessments ?? 0}
          icon={Award}
          trend={`${overview?.submissions ?? 0} submissions (${overview?.pendingSubmissions ?? 0} pending)`}
          description={`${overview?.publishedAssessments ?? 0} published tests`}
          gradientScheme="primary"
        />
      </div>

      {/* Secondary Taxonomy & Content Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-text-muted uppercase">Categories</span>
              <p className="text-xl font-black text-foreground mt-0.5">{overview?.categories ?? 0}</p>
            </div>
            <Tag className="w-5 h-5 text-primary/70" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-text-muted uppercase">Content Blocks</span>
              <p className="text-xl font-black text-foreground mt-0.5">{overview?.contents ?? 0}</p>
            </div>
            <Sliders className="w-5 h-5 text-primary/70" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-text-muted uppercase">Graded Reviews</span>
              <p className="text-xl font-black text-foreground mt-0.5">{overview?.gradedSubmissions ?? 0}</p>
            </div>
            <ClipboardList className="w-5 h-5 text-emerald-600" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-text-muted uppercase">Portal Events</span>
              <p className="text-xl font-black text-foreground mt-0.5">{overview?.events ?? 0}</p>
            </div>
            <FolderKanban className="w-5 h-5 text-accent" />
          </CardBody>
        </Card>
      </div>

      {/* Core Grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Security & Audit Logs */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-extrabold text-primary flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" />
            <span>Live Security & Audit Trails ({auditLogs.length})</span>
          </h2>

          <Card>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="min-w-full divide-y divide-border text-left text-xs font-semibold">
                <thead className="bg-gray-50/50 text-[10px] text-text-muted font-black uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Action</th>
                    <th className="px-6 py-4">Details</th>
                    <th className="px-6 py-4">Actor</th>
                    <th className="px-6 py-4 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-text-muted">
                        No audit events recorded yet. Actions taken across courses, users, and assessments appear here.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge status={log.action} />
                        </td>
                        <td className="px-6 py-4 text-foreground/80 max-w-xs truncate">
                          {log.details}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-text-muted text-[10px]">
                          {log.actorEmail || "system"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-text-muted text-[10px]">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : ""}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Column: Management Shortcuts */}
        <div className="space-y-4">
          <h2 className="text-base font-extrabold text-primary">Management Shortcuts</h2>

          <Card>
            <CardBody className="p-5 flex flex-col gap-3">
              <Link href="/admin/courses" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Courses, Teachers & Enrollments</span>
                    <span className="text-[10px] text-text-muted block">Manage courses & assign teachers/learners</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>

              <Link href="/admin/learners" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <UserPlus className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Users & Credentials (IAM)</span>
                    <span className="text-[10px] text-text-muted block">Manage learner & teacher accounts</span>
                  </div>
                </div>
                <ShieldCheck className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>

              <Link href="/admin/assessments" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <Award className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Assessment Manager</span>
                    <span className="text-[10px] text-text-muted block">Create, publish & monitor exams</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>

              <Link href="/admin/events" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <FolderKanban className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Event Management</span>
                    <span className="text-[10px] text-text-muted block">Publish workshops & track seats</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>

              <Link href="/admin/categories" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Category Manager</span>
                    <span className="text-[10px] text-text-muted block">Configure capability silos</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>

              <Link href="/admin/content" className="flex items-center justify-between p-3 border border-border hover:border-primary hover:bg-primary/5 rounded-xl transition-all group">
                <div className="flex items-center gap-3">
                  <FileCode2 className="w-5 h-5 text-primary group-hover:scale-105 transition-transform" />
                  <div>
                    <span className="text-xs font-bold text-foreground block">Content Builder</span>
                    <span className="text-[10px] text-text-muted block">Edit videos, code & quizzes</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
