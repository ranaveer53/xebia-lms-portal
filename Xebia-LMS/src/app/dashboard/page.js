"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import Card, { CardBody } from "../../components/common/Card";
import MetricCard from "../../components/common/MetricCard";
import Button from "../../components/common/Button";
import ErrorState from "../../components/common/ErrorState";
import { useGetCourses } from "../../hooks/useCourses";
import { useGetCategories } from "../../hooks/useCategories";
import { SkeletonPulse, CourseCardSkeleton } from "../../components/common/Skeleton";
import {
  assessmentService,
  courseService,
  adminService,
} from "../../services/api";
import { apiService } from "../../lib/apiService";
import { useApp } from "../../lib/context";
import {
  BookOpen,
  Award,
  Clock,
  ArrowRight,
  Activity,
  Tag,
  ShieldCheck,
  Compass,
  ClipboardList,
  Users,
  Calendar,
  CheckCircle2,
} from "lucide-react";

export default function DashboardPage() {
  const { currentUser, assessments: contextAssessments, submissions: contextSubmissions, classes } = useApp();
  const userId = currentUser?.id || "";
  const userEmail = currentUser?.email || "";
  const userName = currentUser?.name || "Consultant";
  const userRole = (currentUser?.role || "learner").toLowerCase();

  const { data: courses = [], isLoading: coursesLoading, isError: coursesError, refetch: refetchCourses } = useGetCourses();
  const { data: categories = [], isLoading: categoriesLoading } = useGetCategories();

  const { data: adminOverview } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: adminService.getOverview,
    enabled: userRole === "admin",
  });

  const { data: roleStats } = useQuery({
    queryKey: ["dashboard-stats", userRole, userId],
    queryFn: () => apiService.getDashboardStats(userRole, userId, "All", ""),
    enabled: Boolean(userId),
  });

  const { data: learnerEnrollments = [] } = useQuery({
    queryKey: ["my-enrollments", userId],
    queryFn: () => courseService.getLearnerEnrollments(userId),
    enabled: Boolean(userId && userRole === "learner"),
  });

  const { data: assignedAssessments = [] } = useQuery({
    queryKey: ["assigned-assessments", userEmail],
    queryFn: () => assessmentService.getAssessmentsForLearner(userEmail),
    enabled: Boolean(userEmail && userRole === "learner"),
  });

  const { data: events = [] } = useQuery({
    queryKey: ["dashboard-events", userRole, currentUser?.batch],
    queryFn: () =>
      apiService.getEvents({
        role: userRole,
        batch: userRole === "learner" ? currentUser?.batch || "" : undefined,
      }),
    enabled: Boolean(userId),
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ["my-certificates", userId],
    queryFn: () => apiService.getStudentCertificates(userId),
    enabled: Boolean(userId && userRole === "learner"),
  });

  if (coursesError) {
    return (
      <div className="space-y-6">
        <ErrorState
          message="Unable to load live LMS dashboard data from the backend database."
          onRetry={refetchCourses}
        />
      </div>
    );
  }

  // TEACHER & ADMIN WORKSPACE VIEW
  if (userRole === "teacher" || userRole === "admin") {
    const teacherCourses =
      userRole === "teacher"
        ? courses.filter((c) => c.teacherId === userId)
        : courses;
    const displayCourses = teacherCourses.length > 0 ? teacherCourses : courses;
    const pendingSubmissions = contextSubmissions.filter((s) => s.status === "submitted");
    const markedSubmissions = contextSubmissions.filter(
      (s) => s.status === "marked" || s.status === "Auto Graded"
    );
    const publishedAssessments = contextAssessments.filter((a) => a.status === "published");

    const cards = roleStats?.cards || [];
    const totalStudentsCard = cards.find((c) => c.title === "Total Students")?.value;
    const learnerCount =
      userRole === "admin"
        ? adminOverview?.totalLearners ?? totalStudentsCard ?? 0
        : totalStudentsCard ?? 0;

    return (
      <div className="space-y-8 pb-12">
        <div className="bg-gradient-to-r from-primary-dark via-primary to-secondary rounded-2xl p-6 md:p-8 text-white relative overflow-hidden shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial from-accent/20 to-transparent blur-3xl" />
          <div className="relative z-10 space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-white/10">
              {userRole === "admin" ? "Enterprise Admin Workspace" : "Instructor Command Center"}
            </span>
            <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-tight">Welcome back, {userName}</h1>
            <p className="text-xs md:text-sm text-white/80 leading-relaxed">
              Monitor live course cohorts, manage assessments, evaluate learner submissions, and publish events in real time.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3">
            <Link href={userRole === "admin" ? "/admin/courses" : "/assessments/create"}>
              <Button variant="outline" className="bg-white !text-primary border-white hover:bg-white/90 font-black">
                {userRole === "admin" ? "Manage Courses" : "Create Assessment"}
              </Button>
            </Link>
            <Link href="/submissions">
              <Button variant="outline" className="border-white/40 !text-white hover:bg-white/10">
                Evaluate Submissions ({pendingSubmissions.length})
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title={userRole === "admin" ? "Total Courses" : "Assigned Courses"}
            value={userRole === "admin" ? adminOverview?.courses ?? courses.length : teacherCourses.length}
            icon={BookOpen}
            description={`${classes.length} scheduled sessions`}
            gradientScheme="primary"
          />
          <MetricCard
            title="Learners"
            value={learnerCount}
            icon={Users}
            description={userRole === "admin" ? `${adminOverview?.totalTeachers ?? 0} teachers active` : "Enrolled across your tracks"}
            gradientScheme="primary"
          />
          <MetricCard
            title="Published Assessments"
            value={publishedAssessments.length}
            icon={ClipboardList}
            description={`${contextAssessments.length} total created`}
            gradientScheme="primary"
          />
          <MetricCard
            title="Submissions Graded"
            value={`${markedSubmissions.length}/${markedSubmissions.length + pendingSubmissions.length}`}
            icon={Award}
            description={`${pendingSubmissions.length} awaiting review`}
            gradientScheme="primary"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-primary flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-accent" />
                  <span>{userRole === "teacher" ? "My Assigned Courses" : "Active Courses"}</span>
                </h2>
                <Link href="/courses" className="text-xs font-bold text-primary hover:underline">
                  View Catalog
                </Link>
              </div>

              {coursesLoading ? (
                <CourseCardSkeleton />
              ) : displayCourses.length === 0 ? (
                <Card>
                  <CardBody className="p-6 text-xs text-text-muted">
                    No courses found yet. Admins can assign courses from the Course Manager.
                  </CardBody>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayCourses.slice(0, 4).map((course) => (
                    <Card key={course.id} className="hover:shadow-md transition-shadow">
                      <CardBody className="p-5 flex flex-col gap-3 justify-between h-full">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-black uppercase">
                              {course.level}
                            </span>
                            <span className="text-[11px] font-bold text-text-muted">
                              {course.enrolledCount ?? 0} learners
                            </span>
                          </div>
                          <h3 className="font-black text-foreground text-sm line-clamp-1">{course.title}</h3>
                          <p className="text-xs text-text-muted line-clamp-2">{course.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-border">
                          <span className="text-[11px] font-semibold text-text-muted">
                            {course.teacherName ? `Teacher: ${course.teacherName}` : course.duration}
                          </span>
                          <Link href={`/courses/${course.slug}`}>
                            <Button variant="outline" size="sm">
                              <span>Open Course</span>
                              <ArrowRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </Link>
                        </div>
                      </CardBody>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-black text-primary flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-accent" />
                <span>Submissions Pending Evaluation ({pendingSubmissions.length})</span>
              </h2>
              <Card>
                <CardBody className="p-0 divide-y divide-border">
                  {pendingSubmissions.length === 0 ? (
                    <div className="p-6 text-xs text-text-muted text-center">
                      All learner submissions have been evaluated.
                    </div>
                  ) : (
                    pendingSubmissions.slice(0, 5).map((sub) => (
                      <div key={sub.id} className="p-4 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-foreground truncate">
                            {sub.learnerName} &middot; {sub.assessmentTitle}
                          </p>
                          <p className="text-[11px] text-text-muted">
                            {sub.batch || "Batch A"} &middot; Submitted{" "}
                            {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : "Recently"}
                          </p>
                        </div>
                        <Link href="/submissions">
                          <Button variant="primary" size="sm">
                            Evaluate
                          </Button>
                        </Link>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-lg font-black text-primary flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent" />
              <span>Upcoming Events</span>
            </h2>
            <Card>
              <CardBody className="p-5 flex flex-col gap-3">
                {events.length === 0 ? (
                  <p className="text-xs text-text-muted">No upcoming events scheduled.</p>
                ) : (
                  events.slice(0, 4).map((ev) => (
                    <Link key={ev.id} href={`/events/${ev.id}`} className="p-3 border border-border rounded-xl hover:border-primary transition-colors">
                      <p className="text-xs font-extrabold text-foreground line-clamp-1">{ev.title}</p>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        {ev.startDate ? new Date(ev.startDate).toLocaleDateString() : ""} · {ev.mode}
                      </p>
                    </Link>
                  ))
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // LEARNER DASHBOARD VIEW (100% Real H2 DB)
  const mySubmissions = contextSubmissions.filter(
    (s) => s.learnerId === userId && s.status !== "pending" && s.status !== "missing"
  );
  const completedCoursesCount = learnerEnrollments.filter((e) => (e.progressPercentage || 0) >= 100).length;
  const enrolledCourseMap = Object.fromEntries(learnerEnrollments.map((e) => [e.courseId, e]));
  const enrolledCoursesList = courses.filter((c) => enrolledCourseMap[c.id]);
  const unEnrolledCourses = courses.filter((c) => !enrolledCourseMap[c.id] && c.status !== "DRAFT");

  const pendingAssessmentsCount = assignedAssessments.filter(
    (a) => !mySubmissions.some((s) => s.assessmentId === a.id)
  ).length;

  const recentActivities = [
    ...mySubmissions.map((sub) => ({
      id: sub.id,
      text:
        sub.status === "marked" || sub.status === "Auto Graded"
          ? `Evaluated '${sub.assessmentTitle}': ${sub.marksObtained ?? 0}/${sub.totalMarks ?? 100} (${Math.round(sub.percentage || 0)}%)`
          : `Submitted '${sub.assessmentTitle}' (awaiting evaluation)`,
      time: sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : "Recent",
    })),
    ...learnerEnrollments.map((enr) => ({
      id: `enr-${enr.id}`,
      text: `Enrolled in '${enr.courseTitle || enr.courseId}' (${enr.progressPercentage ?? 0}% complete)`,
      time: enr.enrolledAt ? new Date(enr.enrolledAt).toLocaleDateString() : "Active",
    })),
  ];

  return (
    <div className="space-y-8 pb-12">
      <div className="bg-gradient-to-r from-primary-dark via-primary to-secondary rounded-2xl p-6 md:p-8 text-white relative overflow-hidden shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial from-accent/20 to-transparent blur-3xl" />
        <div className="relative z-10 space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-white/10">
            Learner Portal · {currentUser?.batch || "Batch A"}
          </span>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-tight">Welcome back, {userName}</h1>
          <p className="text-xs md:text-sm text-white/80 leading-relaxed">
            Continue your enrolled learning tracks, complete assigned assessments, and view your evaluation feedback.
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap gap-3">
          <Link href="/courses">
            <Button variant="outline" className="bg-white !text-primary border-white hover:bg-white/90 font-black">
              Browse Courses
            </Button>
          </Link>
          <Link href="/assessments">
            <Button variant="outline" className="border-white/40 !text-white hover:bg-white/10">
              My Assessments ({pendingAssessmentsCount} Pending)
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Enrolled Courses"
          value={learnerEnrollments.length}
          icon={BookOpen}
          description={`${completedCoursesCount} completed`}
          gradientScheme="primary"
        />
        <MetricCard
          title="Pending Assessments"
          value={pendingAssessmentsCount}
          icon={Clock}
          description={`${assignedAssessments.length} total assigned`}
          gradientScheme="primary"
        />
        <MetricCard
          title="Submitted Exams"
          value={mySubmissions.length}
          icon={CheckCircle2}
          description={`${mySubmissions.filter((s) => s.status === "marked" || s.status === "Auto Graded").length} evaluated`}
          gradientScheme="primary"
        />
        <MetricCard
          title="Certificates Earned"
          value={certificates.length}
          icon={Award}
          description="Unlocked >= 90% score"
          gradientScheme="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Enrolled / Continue Learning */}
          <div className="space-y-4">
            <h2 className="text-lg font-black text-primary flex items-center gap-2">
              <span>My Enrolled Courses</span>
              <span className="px-2.5 py-0.5 text-[10px] bg-primary/10 rounded-full font-bold text-primary">
                {enrolledCoursesList.length} Active
              </span>
            </h2>

            {coursesLoading ? (
              <CourseCardSkeleton />
            ) : enrolledCoursesList.length === 0 ? (
              <Card>
                <CardBody className="p-6 text-xs text-text-muted flex items-center justify-between gap-4">
                  <span>You have not been enrolled in a course track yet. Browse the catalog to explore available tracks.</span>
                  <Link href="/courses">
                    <Button variant="outline" size="sm">Explore Catalog</Button>
                  </Link>
                </CardBody>
              </Card>
            ) : (
              <div className="flex flex-col gap-4">
                {enrolledCoursesList.map((course) => {
                  const enr = enrolledCourseMap[course.id];
                  const pct = enr?.progressPercentage ?? 0;
                  return (
                    <Card key={course.id} className="hover:shadow-md transition-shadow">
                      <CardBody className="p-5 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                        <div className="space-y-2 flex-1 w-full min-w-0">
                          <div className="flex items-center gap-3">
                            <span className="px-2 py-0.5 bg-accent/10 border border-accent/25 rounded-md text-[9px] font-black text-accent uppercase tracking-wider">
                              {course.level}
                            </span>
                            <span className="text-xs text-text-muted font-medium">{course.duration}</span>
                            {course.teacherName && (
                              <span className="text-xs text-primary font-semibold">· {course.teacherName}</span>
                            )}
                          </div>
                          <h3 className="text-base font-black text-foreground truncate leading-snug">{course.title}</h3>
                          <p className="text-xs text-text-muted flex items-center gap-1.5 truncate font-medium">
                            <ShieldCheck className="w-4 h-4 text-accent flex-shrink-0" />
                            <span>
                              {enr?.completedSubmoduleIds?.length || 0} lessons completed
                            </span>
                          </p>
                          <div className="pt-2 flex items-center gap-3">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-accent transition-all duration-300 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-extrabold text-foreground">{pct}%</span>
                          </div>
                        </div>

                        <div className="flex-shrink-0 w-full sm:w-auto">
                          <Link href={`/courses/${course.slug}`}>
                            <Button variant="primary" size="sm" className="w-full justify-center">
                              <span>{pct > 0 ? "Continue Learning" : "Start Course"}</span>
                              <ArrowRight className="w-4 h-4 ml-1.5" />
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

          {/* Assigned Assessments */}
          {assignedAssessments.length > 0 && (
            <div className="space-y-4 pt-2">
              <h2 className="text-lg font-black text-primary flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-accent" />
                <span>My Assigned Assessments</span>
                <span className="px-2.5 py-0.5 text-[10px] bg-accent/10 rounded-full font-bold text-accent">
                  {assignedAssessments.length} Assigned
                </span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedAssessments.map((assessment) => {
                  const sub = mySubmissions.find((s) => s.assessmentId === assessment.id);
                  const isEvaluated = sub && (sub.status === "marked" || sub.status === "Auto Graded");
                  const pct = sub?.percentage !== undefined ? Math.round(sub.percentage) : 0;
                  return (
                    <Card
                      key={assessment.id}
                      className={`hover:shadow-md transition-shadow border-l-4 ${
                        sub ? "border-l-emerald-500" : "border-l-accent"
                      }`}
                    >
                      <CardBody className="p-5 flex flex-col gap-3 justify-between h-full">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-black text-foreground text-sm line-clamp-1">{assessment.title}</h3>
                            {sub && (
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  isEvaluated
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                    : "bg-primary/10 text-primary"
                                }`}
                              >
                                {isEvaluated ? `${pct}% (${sub.marksObtained}/${sub.totalMarks})` : "Submitted"}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-muted mt-1 line-clamp-2 leading-relaxed">
                            {assessment.instructions || assessment.description || assessment.subject}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] text-text-muted font-semibold">
                          <span>{assessment.questions?.length || 0} Questions</span>
                          <span>{assessment.totalMarks || 100} Marks</span>
                        </div>
                        <Link href={sub ? "/marks" : `/assessment/${assessment.id}`}>
                          <Button variant={sub ? "outline" : "primary"} size="sm" className="w-full justify-center mt-1">
                            <span>{sub ? "View Result / Feedback" : "Start Assessment"}</span>
                            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </Link>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Recent Activity & Events */}
        <div className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-lg font-black text-primary flex items-center gap-2">
              <Activity className="w-5 h-5 text-accent" />
              <span>Learning History</span>
            </h2>
            <Card>
              <CardBody className="p-5 flex flex-col gap-4">
                {recentActivities.length === 0 ? (
                  <p className="text-xs text-text-muted">No recent learning activity recorded yet.</p>
                ) : (
                  recentActivities.slice(0, 6).map((act) => (
                    <div key={act.id} className="flex gap-3 items-start text-xs border-b border-border/50 pb-3 last:border-0 last:pb-0">
                      <div className="w-2 h-2 rounded-full bg-accent mt-1.5 flex-shrink-0" />
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground">{act.text}</p>
                        <span className="text-[10px] text-text-muted block font-medium">{act.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-black text-primary flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent" />
              <span>Upcoming Events</span>
            </h2>
            <Card>
              <CardBody className="p-5 flex flex-col gap-3">
                {events.length === 0 ? (
                  <p className="text-xs text-text-muted">No published upcoming events.</p>
                ) : (
                  events.slice(0, 4).map((ev) => (
                    <Link key={ev.id} href={`/events/${ev.id}`} className="p-3 border border-border rounded-xl hover:border-primary transition-colors">
                      <p className="text-xs font-extrabold text-foreground line-clamp-1">{ev.title}</p>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        {ev.startDate ? new Date(ev.startDate).toLocaleDateString() : ""} · {ev.mode}
                      </p>
                    </Link>
                  ))
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>

      {/* Course Catalog Discovery */}
      {unEnrolledCourses.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-lg font-black text-primary flex items-center gap-2">
            <Compass className="w-5 h-5 text-accent" />
            <span>Explore Courses</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {unEnrolledCourses.slice(0, 6).map((course) => (
              <Card key={course.id} className="h-full flex flex-col hoverable" hoverable>
                <div className="h-40 bg-gray-100 relative overflow-hidden flex-shrink-0 border-b border-border">
                  <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 px-2 py-0.5 bg-white/90 border border-border rounded-md text-[9px] font-black text-foreground uppercase tracking-wider shadow-xs">
                    {course.level}
                  </span>
                </div>
                <CardBody className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-wide">
                      {categories?.find((cat) => cat.id === course.categoryId)?.name || "Academy"}
                    </span>
                    <h3 className="text-sm font-black text-foreground leading-snug line-clamp-1">{course.title}</h3>
                    <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">{course.description}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs font-semibold text-text-muted">{course.duration}</span>
                    <Link href={`/courses/${course.slug}`}>
                      <Button variant="outline" size="sm" className="group">
                        <span>Syllabus</span>
                        <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                      </Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Popular Categories */}
      <div className="space-y-6">
        <h2 className="text-lg font-black text-primary flex items-center gap-2">
          <Tag className="w-5 h-5 text-accent" />
          <span>Popular Categories</span>
        </h2>
        {categoriesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonPulse className="h-28 w-full" />
            <SkeletonPulse className="h-28 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/categories#${cat.slug}`}>
                <Card className="hover:border-primary/50 transition-all hover:bg-white/60 h-full">
                  <CardBody className="p-5 flex flex-col justify-between gap-3 h-full">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-black text-primary leading-tight truncate">{cat.name}</h3>
                      <p className="text-xs text-text-muted line-clamp-2 leading-normal">{cat.description}</p>
                    </div>
                    <div className="flex items-center justify-between mt-auto pt-2 text-[10px] text-accent font-black uppercase tracking-wider">
                      <span>{cat.coursesCount || 0} pathways</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
