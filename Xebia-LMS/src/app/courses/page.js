"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Card, { CardBody } from "../../components/common/Card";
import Button from "../../components/common/Button";
import SearchFilterBar from "../../components/common/SearchFilterBar";
import PageHeader from "../../components/common/PageHeader";
import { useGetCourses } from "../../hooks/useCourses";
import { useGetCategories } from "../../hooks/useCategories";
import { CourseCardSkeleton } from "../../components/common/Skeleton";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { useApp } from "../../lib/context";
import { courseService } from "../../services/api";
import { ArrowRight, CheckCircle2, User } from "lucide-react";

function CoursesCatalogContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const { currentUser } = useApp();

  const [search, setSearch] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState("All");
  const [level, setLevel] = useState("All");

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  const { data: courses, isLoading, isError, refetch } = useGetCourses({
    search,
    categoryId: categoryId === "All" ? "" : categoryId,
    level: level === "All" ? "" : level,
  });

  const { data: categories } = useGetCategories();

  const { data: enrollments = [] } = useQuery({
    queryKey: ["my-enrollments", currentUser?.id],
    queryFn: () => courseService.getLearnerEnrollments(currentUser.id),
    enabled: Boolean(currentUser?.id && currentUser?.role === "learner"),
  });

  const handleClearFilters = () => {
    setSearch("");
    setCategoryId("All");
    setLevel("All");
  };

  const role = (currentUser?.role || "learner").toLowerCase();
  const visibleCourses = (courses || []).filter((c) => {
    if (c.status && c.status !== "PUBLISHED" && role === "learner") return false;
    return true;
  });

  const enrollmentByCourse = Object.fromEntries(
    enrollments.map((enr) => [enr.courseId, enr])
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Catalog"
        description={
          role === "teacher"
            ? "Browse courses, review assigned teaching tracks, and manage curriculum syllabus."
            : "Explore curated technology pathways, enrolled courses, and track your completion progress."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Courses", href: "/courses" },
        ]}
      />

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search courses by title or technology..."
        filters={[
          {
            value: categoryId,
            onChange: setCategoryId,
            placeholder: "All Categories",
            options: (categories || []).map((cat) => ({ value: cat.id, label: cat.name })),
          },
          {
            value: level,
            onChange: setLevel,
            placeholder: "All Difficulties",
            options: [
              { value: "Beginner", label: "Beginner" },
              { value: "Intermediate", label: "Intermediate" },
              { value: "Advanced", label: "Advanced" },
            ],
          },
        ]}
        onClear={handleClearFilters}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CourseCardSkeleton />
          <CourseCardSkeleton />
          <CourseCardSkeleton />
        </div>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : visibleCourses.length === 0 ? (
        <EmptyState
          title="No courses match your search"
          description="Try clearing filters or searching with different keywords."
          actionLabel="Clear Filters"
          onAction={handleClearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCourses.map((course) => {
            const enrollment = enrollmentByCourse[course.id];
            const isAssignedTeacher = role === "teacher" && course.teacherId === currentUser?.id;

            return (
              <Card key={course.id} className="h-full flex flex-col" hoverable>
                <div className="h-44 overflow-hidden relative border-b border-border bg-gray-100">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-white/95 border border-border rounded-lg text-[10px] font-black text-foreground uppercase tracking-wider shadow-xs">
                    {course.level}
                  </span>
                  {enrollment && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Enrolled · {enrollment.progressPercentage ?? 0}%</span>
                    </span>
                  )}
                  {isAssignedTeacher && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 bg-primary text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs">
                      Assigned to You
                    </span>
                  )}
                </div>

                <CardBody className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                      {categories?.find((cat) => cat.id === course.categoryId)?.name || "Enterprise Track"}
                    </span>
                    <h3 className="text-base font-black text-foreground leading-snug line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                    {course.teacherName && (
                      <p className="text-[11px] font-semibold text-foreground/75 flex items-center gap-1.5 pt-1">
                        <User className="w-3.5 h-3.5 text-primary" />
                        <span>Instructor: {course.teacherName}</span>
                      </p>
                    )}
                  </div>

                  {enrollment && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                          style={{ width: `${enrollment.progressPercentage ?? 0}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs font-semibold text-text-muted">
                      {course.duration} · {course.enrolledCount ?? 0} enrolled
                    </span>
                    <Link href={`/courses/${course.slug}`}>
                      <Button variant={enrollment ? "primary" : "outline"} size="sm" className="group">
                        <span>{enrollment ? "Continue" : "View Syllabus"}</span>
                        <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                      </Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-text-muted font-semibold">Loading courses...</div>}>
      <CoursesCatalogContent />
    </Suspense>
  );
}
