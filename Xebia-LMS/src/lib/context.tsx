"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useSession, signOut, signIn } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { User, Assessment, Submission, Material, ClassInfo } from "../types";
import { apiService } from "./apiService";

export interface NotificationItem {
  id: string;
  recipientId?: string;
  recipientRole?: string;
  title: string;
  message: string;
  type: string;
  relatedId?: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

interface AppContextType {
  currentUser: User | null;
  classes: ClassInfo[];
  assessments: Assessment[];
  submissions: Submission[];
  materials: Material[];
  notifications: NotificationItem[];
  unreadCount: number;
  backendError: string | null;
  lastRealtimeEvent: { type: string; timestamp: string } | null;
  login: (email: string, password: string, role?: "teacher" | "learner" | "admin") => Promise<boolean>;
  logout: () => void;
  saveAssessment: (assessment: Assessment) => Promise<void>;
  publishAssessment: (id: string) => Promise<void>;
  deleteAssessment: (id: string) => Promise<void>;
  submitAssessment: (submission: Submission) => Promise<void>;
  gradeSubmission: (submissionId: string, marks: number, feedback?: string) => Promise<void>;
  uploadMaterial: (material: Material) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  bulkGradeSubmissions: (items: { id: string; marks: number; feedback: string }[]) => Promise<void>;
  bulkReviewedSubmissions: (ids: string[]) => Promise<void>;
  refreshSubmissions: (filters?: any) => Promise<void>;
  refreshAllData: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  loading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const REALTIME_EVENTS = [
  "course_updated",
  "category_updated",
  "curriculum_updated",
  "assessment_updated",
  "assessment_published",
  "submission_created",
  "submission_graded",
  "submission_updated",
  "event_updated",
  "event_published",
  "batch_updated",
  "class_updated",
  "material_updated",
  "certificate_updated",
  "user_updated",
  "notification_updated",
  "admin_updated",
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const userRef = useRef<User | null>(null);

  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState<{ type: string; timestamp: string } | null>(null);

  const sUser = session?.user as any;
  const sessionUserId = sUser?.id || "";
  const sessionRole = (sUser?.role || "learner").toLowerCase();
  const sessionBatch = sUser?.batch || "";

  useEffect(() => {
    if (status === "authenticated" && sessionUserId) {
      const mappedUser: User = {
        id: sessionUserId,
        name: sUser.name || "",
        email: sUser.email || "",
        role: sessionRole as User["role"],
        avatar: sUser.avatar || "",
        batch: sessionBatch,
        rollNumber: sUser.rollNumber || "",
      };
      userRef.current = mappedUser;
      setCurrentUser(mappedUser);
      apiService.setCurrentUser(mappedUser);
    } else if (status === "unauthenticated") {
      userRef.current = null;
      setCurrentUser(null);
      apiService.setCurrentUser(null);
    }
  }, [status, sessionUserId, sessionRole, sessionBatch, sUser?.name, sUser?.email, sUser?.avatar, sUser?.rollNumber]);

  const loadNotifications = useCallback(async (user: User | null = userRef.current) => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }
    try {
      const list = await apiService.getNotifications(user.id, user.role);
      setNotifications(Array.isArray(list) ? list : []);
    } catch (_) {}
  }, []);

  const loadData = useCallback(async (user: User | null = userRef.current) => {
    if (!user?.id) {
      setClasses([]);
      setAssessments([]);
      setSubmissions([]);
      setMaterials([]);
      setNotifications([]);
      setBackendError(null);
      return;
    }

    const userBatch = user.role === "learner" && user.batch?.trim() ? user.batch.trim() : undefined;
    const submissionFilter = user.role === "learner" ? { learnerId: user.id } : undefined;

    const results = await Promise.allSettled([
      apiService.getClasses(),
      apiService.getAssessments(),
      apiService.getSubmissions(submissionFilter),
      apiService.getMaterials(userBatch),
      apiService.getNotifications(user.id, user.role),
    ]);

    let failedCount = 0;
    if (results[0].status === "fulfilled") setClasses(results[0].value);
    else failedCount++;

    if (results[1].status === "fulfilled") setAssessments(results[1].value);
    else failedCount++;

    if (results[2].status === "fulfilled") setSubmissions(results[2].value);
    else failedCount++;

    if (results[3].status === "fulfilled") setMaterials(results[3].value);
    else failedCount++;

    if (results[4].status === "fulfilled") {
      setNotifications(Array.isArray(results[4].value) ? results[4].value : []);
    }

    if (failedCount === 4) {
      const firstErr = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      setBackendError(firstErr?.reason?.message || "Unable to connect to LMS backend database.");
    } else {
      setBackendError(null);
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    if (sessionUserId) {
      loadData({
        id: sessionUserId,
        name: sUser?.name || "",
        email: sUser?.email || "",
        role: sessionRole as User["role"],
        avatar: sUser?.avatar || "",
        batch: sessionBatch,
        rollNumber: sUser?.rollNumber || "",
      });
    } else {
      loadData(null);
    }
    // Only re-fetch full portal dataset when authenticated identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, sessionUserId, sessionRole, sessionBatch]);

  // Real-time Server-Sent Events (SSE) with selective query invalidation & debounced refresh
  useEffect(() => {
    if (!sessionUserId || typeof EventSource === "undefined") return;

    const es = new EventSource("/api/realtime/stream");
    const pendingTypes = new Set<string>();
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flushUpdates = () => {
      flushTimer = null;
      const types = Array.from(pendingTypes);
      pendingTypes.clear();
      const user = userRef.current;
      if (!user?.id) return;

      const has = (...prefixes: string[]) => types.some((t) => prefixes.some((p) => t.startsWith(p)));

      if (has("course_", "category_", "curriculum_")) {
        queryClient.invalidateQueries({ queryKey: ["courses"] });
        queryClient.invalidateQueries({ queryKey: ["categories"] });
        queryClient.invalidateQueries({ queryKey: ["modules"] });
        queryClient.invalidateQueries({ queryKey: ["submodules"] });
        queryClient.invalidateQueries({ queryKey: ["contents"] });
        queryClient.invalidateQueries({ queryKey: ["my-enrollments"] });
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
        loadNotifications(user);
      }

      if (has("assessment_")) {
        apiService.getAssessments().then(setAssessments).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ["assessments"] });
        queryClient.invalidateQueries({ queryKey: ["assigned-assessments"] });
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
        loadNotifications(user);
      }

      if (has("submission_", "certificate_")) {
        const filter = user.role === "learner" ? { learnerId: user.id } : undefined;
        apiService.getSubmissions(filter).then(setSubmissions).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
        queryClient.invalidateQueries({ queryKey: ["my-certificates"] });
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
        loadNotifications(user);
      }

      if (has("event_")) {
        queryClient.invalidateQueries({ queryKey: ["events"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-events"] });
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        loadNotifications(user);
      }

      if (has("class_", "batch_")) {
        apiService.getClasses().then(setClasses).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ["batches"] });
      }

      if (has("material_")) {
        const userBatch = user.role === "learner" && user.batch?.trim() ? user.batch.trim() : undefined;
        apiService.getMaterials(userBatch).then(setMaterials).catch(() => {});
      }

      if (has("user_", "admin_")) {
        queryClient.invalidateQueries({ queryKey: ["learnerCredentials"] });
        queryClient.invalidateQueries({ queryKey: ["users"] });
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      }

      if (has("notification_")) {
        loadNotifications(user);
      }
    };

    const handleEvent = (ev: MessageEvent) => {
      try {
        const parsed = ev.data ? JSON.parse(ev.data) : {};
        const evtType = parsed.type || ev.type;
        setLastRealtimeEvent({
          type: evtType,
          timestamp: parsed.timestamp || new Date().toISOString(),
        });
        pendingTypes.add(evtType);
      } catch (_) {
        pendingTypes.add(ev.type);
      }
      if (!flushTimer) {
        flushTimer = setTimeout(flushUpdates, 120);
      }
    };

    REALTIME_EVENTS.forEach((evt) => {
      es.addEventListener(evt, handleEvent as EventListener);
    });

    return () => {
      if (flushTimer) clearTimeout(flushTimer);
      REALTIME_EVENTS.forEach((evt) => {
        es.removeEventListener(evt, handleEvent as EventListener);
      });
      es.close();
    };
  }, [sessionUserId, queryClient, loadNotifications]);

  const login = async (
    email: string,
    password: string,
    _role?: "teacher" | "learner" | "admin"
  ): Promise<boolean> => {
    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });
      return Boolean(result && !result.error);
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    }
  };

  const logout = () => {
    signOut({ callbackUrl: "/signin" });
  };

  const handleSaveAssessment = async (assessment: Assessment) => {
    if (assessment.status === "draft") {
      await apiService.saveDraftAssessment(assessment);
    } else {
      await apiService.savePublishAssessment(assessment);
    }
    const updated = await apiService.getAssessments();
    setAssessments(updated);
    queryClient.invalidateQueries({ queryKey: ["assessments"] });
    queryClient.invalidateQueries({ queryKey: ["assigned-assessments"] });
  };

  const handlePublishAssessment = async (id: string) => {
    await apiService.publishAssessmentById(id);
    const updated = await apiService.getAssessments();
    setAssessments(updated);
    queryClient.invalidateQueries({ queryKey: ["assessments"] });
    queryClient.invalidateQueries({ queryKey: ["assigned-assessments"] });
  };

  const handleDeleteAssessment = async (id: string) => {
    await apiService.deleteAssessment(id);
    const updated = await apiService.getAssessments();
    setAssessments(updated);
    queryClient.invalidateQueries({ queryKey: ["assessments"] });
    queryClient.invalidateQueries({ queryKey: ["assigned-assessments"] });
  };

  const handleSubmitAssessment = async (submission: Submission) => {
    await apiService.submitAssessment(submission);
    const filter = submission.learnerId ? { learnerId: submission.learnerId } : undefined;
    const updated = await apiService.getSubmissions(filter);
    setSubmissions(updated);
    queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
    queryClient.invalidateQueries({ queryKey: ["my-certificates"] });
  };

  const handleGradeSubmission = async (submissionId: string, marks: number, feedback?: string) => {
    await apiService.gradeSubmission(submissionId, marks, feedback);
    const updated = await apiService.getSubmissions();
    setSubmissions(updated);
    queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
  };

  const handleBulkGradeSubmissions = async (items: { id: string; marks: number; feedback: string }[]) => {
    await apiService.bulkGradeSubmissions(items);
    const updated = await apiService.getSubmissions();
    setSubmissions(updated);
    queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
  };

  const handleBulkReviewedSubmissions = async (ids: string[]) => {
    await apiService.bulkReviewedSubmissions(ids);
    const updated = await apiService.getSubmissions();
    setSubmissions(updated);
    queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
  };

  const handleRefreshSubmissions = async (filters?: any) => {
    const updated = await apiService.getSubmissions(filters);
    setSubmissions(updated);
  };

  const handleUploadMaterial = async (material: Material) => {
    await apiService.uploadMaterial(material);
    const updated = await apiService.getMaterials();
    setMaterials(updated);
  };

  const handleDeleteMaterial = async (id: string) => {
    await apiService.deleteMaterial(id);
    const updated = await apiService.getMaterials();
    setMaterials(updated);
  };

  const handleMarkNotificationRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await apiService.markNotificationRead(id);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!currentUser) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await apiService.markAllNotificationsRead(currentUser.id, currentUser.role);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const loading = status === "loading";

  return (
    <AppContext.Provider
      value={{
        currentUser,
        classes,
        assessments,
        submissions,
        materials,
        notifications,
        unreadCount,
        backendError,
        lastRealtimeEvent,
        login,
        logout,
        saveAssessment: handleSaveAssessment,
        publishAssessment: handlePublishAssessment,
        deleteAssessment: handleDeleteAssessment,
        submitAssessment: handleSubmitAssessment,
        gradeSubmission: handleGradeSubmission,
        bulkGradeSubmissions: handleBulkGradeSubmissions,
        bulkReviewedSubmissions: handleBulkReviewedSubmissions,
        refreshSubmissions: handleRefreshSubmissions,
        uploadMaterial: handleUploadMaterial,
        deleteMaterial: handleDeleteMaterial,
        refreshAllData: () => loadData(userRef.current),
        refreshNotifications: () => loadNotifications(userRef.current),
        markNotificationRead: handleMarkNotificationRead,
        markAllNotificationsRead: handleMarkAllNotificationsRead,
        loading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
