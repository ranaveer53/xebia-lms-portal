import {
  Assessment,
  Submission,
  Material,
  ClassInfo,
  User,
  Certificate,
  Batch,
  ScorecardResponse,
  Event,
  EventRegistrationResponse,
} from "@/types";

const API_BASE = "/api";

let activeSessionUser: User | null = null;

async function extractError(res: Response, fallback: string): Promise<string> {
  try {
    const err = await res.json();
    return err.error || err.message || fallback;
  } catch (_) {
    return res.statusText || fallback;
  }
}

export const apiService = {
  // --- SESSION USER SYNC (No localStorage fallback auth) ---
  getCurrentUser: (): User | null => activeSessionUser,

  setCurrentUser: (user: User | null): void => {
    activeSessionUser = user;
  },

  login: async (email: string, password: string, role?: string): Promise<User> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    });
    if (!res.ok) {
      throw new Error(await extractError(res, "Login failed"));
    }
    return res.json();
  },

  // --- USERS & IAM ---
  getUsers: async (role?: string): Promise<any[]> => {
    const url = `${API_BASE}/iam/users${role ? `?role=${encodeURIComponent(role)}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch users"));
    return res.json();
  },

  createUser: async (payload: any): Promise<any> => {
    const res = await fetch(`${API_BASE}/iam/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to create user"));
    return res.json();
  },

  updateUser: async (id: string, payload: any): Promise<any> => {
    const res = await fetch(`${API_BASE}/iam/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to update user"));
    return res.json();
  },

  deleteUser: async (id: string): Promise<boolean> => {
    const res = await fetch(`${API_BASE}/iam/users/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to delete user"));
    return true;
  },

  // --- CLASSES ---
  getClasses: async (): Promise<ClassInfo[]> => {
    const url = `${API_BASE}/classes`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`[API ERROR ${res.status}] GET ${url} failed: ${await extractError(res, "Failed to load classes")}`);
    }
    return res.json();
  },

  createClass: async (payload: Partial<ClassInfo>): Promise<ClassInfo> => {
    const res = await fetch(`${API_BASE}/classes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to create class"));
    return res.json();
  },

  // --- COURSES, ENROLLMENTS & PROGRESS ---
  getCourses: async (filters?: Record<string, string>): Promise<any[]> => {
    const params = new URLSearchParams(filters || {}).toString();
    const res = await fetch(`${API_BASE}/courses${params ? `?${params}` : ""}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch courses"));
    return res.json();
  },

  getLearnerEnrollments: async (learnerId?: string): Promise<any[]> => {
    const url = `${API_BASE}/courses/enrollments${learnerId ? `?learnerId=${encodeURIComponent(learnerId)}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch enrollments"));
    return res.json();
  },

  assignTeacher: async (courseId: string, teacherId: string): Promise<any> => {
    const res = await fetch(`${API_BASE}/courses/${courseId}/assign-teacher`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teacherId }),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to assign teacher"));
    return res.json();
  },

  enrollLearner: async (courseId: string, learnerId: string): Promise<any> => {
    const res = await fetch(`${API_BASE}/courses/${courseId}/enroll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ learnerId }),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to enroll learner"));
    return res.json();
  },

  markLessonProgress: async (courseId: string, submoduleId: string, completed = true): Promise<any> => {
    const res = await fetch(`${API_BASE}/courses/${courseId}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submoduleId, completed }),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to save lesson progress"));
    return res.json();
  },

  getCourseProgress: async (courseId: string, learnerId?: string): Promise<any> => {
    const url = `${API_BASE}/courses/${courseId}/progress${learnerId ? `?learnerId=${encodeURIComponent(learnerId)}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to load course progress"));
    return res.json();
  },

  // --- ASSESSMENTS ---
  getAssessments: async (batch?: string, timeFilter?: string, status?: string, role?: string): Promise<Assessment[]> => {
    const params = new URLSearchParams();
    if (batch && batch !== "All Batches" && batch !== "") params.set("batch", batch);
    if (timeFilter && timeFilter !== "All") params.set("timeFilter", timeFilter);
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    const query = params.toString();
    const url = `${API_BASE}/assessments${query ? `?${query}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`[API ERROR ${res.status}] GET ${url} failed: ${await extractError(res, "Failed to fetch assessments")}`);
    }
    return res.json();
  },

  saveAssessment: async (assessment: Assessment): Promise<Assessment> => {
    const res = await fetch(`${API_BASE}/assessments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assessment),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to save assessment"));
    return res.json();
  },

  saveDraftAssessment: async (assessment: Assessment): Promise<Assessment> => {
    const res = await fetch(`${API_BASE}/assessments/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assessment),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to save draft assessment"));
    return res.json();
  },

  savePublishAssessment: async (assessment: Assessment): Promise<Assessment> => {
    const res = await fetch(`${API_BASE}/assessments/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assessment),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to publish assessment"));
    return res.json();
  },

  publishAssessmentById: async (id: string): Promise<Assessment> => {
    const res = await fetch(`${API_BASE}/assessments/${id}/publish`, {
      method: "PATCH",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to publish assessment"));
    return res.json();
  },

  deleteAssessment: async (id: string): Promise<boolean> => {
    const res = await fetch(`${API_BASE}/assessments/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to delete assessment"));
    return true;
  },

  // --- SUBMISSIONS ---
  getSubmissions: async (filters?: {
    assessmentId?: string;
    batches?: string[];
    learnerId?: string;
    status?: string;
    search?: string;
    timeFilter?: string;
    sortBy?: string;
    page?: number;
    size?: number;
  }): Promise<Submission[]> => {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.assessmentId) params.set("assessmentId", filters.assessmentId);
      if (filters.batches && filters.batches.length > 0) {
        filters.batches.forEach((b) => params.append("batches", b));
      }
      if (filters.learnerId) params.set("learnerId", filters.learnerId);
      if (filters.status) params.set("status", filters.status);
      if (filters.search) params.set("search", filters.search);
      if (filters.timeFilter) params.set("timeFilter", filters.timeFilter);
      if (filters.sortBy) params.set("sortBy", filters.sortBy);
      if (filters.page !== undefined) params.set("page", String(filters.page));
      if (filters.size !== undefined) params.set("size", String(filters.size));
    }
    const query = params.toString();
    const url = `${API_BASE}/submissions${query ? `?${query}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`[API ERROR ${res.status}] GET ${url} failed: ${await extractError(res, "Failed to fetch submissions")}`);
    }
    return res.json();
  },

  submitAssessment: async (submission: Submission): Promise<Submission> => {
    const res = await fetch(`${API_BASE}/submissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submission),
    });
    if (!res.ok) {
      throw new Error(await extractError(res, "Failed to submit assessment"));
    }
    return res.json();
  },

  gradeSubmission: async (submissionId: string, marks: number, feedback?: string): Promise<Submission> => {
    const url = `${API_BASE}/submissions/${submissionId}/grade`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marks, feedback }),
    });
    if (!res.ok) {
      throw new Error(await extractError(res, "Failed to grade submission"));
    }
    return res.json();
  },

  bulkGradeSubmissions: async (items: { id: string; marks: number; feedback: string }[]): Promise<Submission[]> => {
    const res = await fetch(`${API_BASE}/submissions/bulk-grade`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(items),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to bulk grade submissions"));
    return res.json();
  },

  bulkReviewedSubmissions: async (ids: string[]): Promise<Submission[]> => {
    const res = await fetch(`${API_BASE}/submissions/bulk-reviewed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to mark submissions reviewed"));
    return res.json();
  },

  getScorecard: async (submissionId: string): Promise<ScorecardResponse> => {
    const res = await fetch(`${API_BASE}/submissions/${submissionId}/scorecard`, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(await extractError(res, `Failed to fetch scorecard (Status: ${res.status})`));
    }
    return res.json();
  },

  // --- MATERIALS ---
  getMaterials: async (batch?: string): Promise<Material[]> => {
    const params = new URLSearchParams();
    if (batch && batch !== "All Batches" && batch !== "") {
      params.set("batch", batch);
    }
    const query = params.toString();
    const url = `${API_BASE}/materials${query ? `?${query}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to load materials"));
    return res.json();
  },

  uploadMaterial: async (material: Material): Promise<Material> => {
    const res = await fetch(`${API_BASE}/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(material),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to upload material"));
    return res.json();
  },

  deleteMaterial: async (id: string): Promise<boolean> => {
    const res = await fetch(`${API_BASE}/materials/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to delete material"));
    return true;
  },

  // --- DASHBOARD STATS & NOTIFICATIONS ---
  getDashboardStats: async (role: "admin" | "teacher" | "learner", userId: string, timeFilter = "All", batchFilter = "") => {
    const params = new URLSearchParams({
      role,
      userId,
      timeFilter,
      batchFilter,
    });
    const res = await fetch(`${API_BASE}/dashboard?${params.toString()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch dashboard stats"));
    return res.json();
  },

  getAdminDashboardOverview: async () => {
    const res = await fetch(`${API_BASE}/admin/overview`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch admin overview"));
    return res.json();
  },

  getNotifications: async (userId?: string, role?: string) => {
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (role) params.set("role", role);
    const q = params.toString();
    const res = await fetch(`${API_BASE}/notifications${q ? `?${q}` : ""}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to load notifications"));
    return res.json();
  },

  markNotificationRead: async (id: string) => {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, { method: "PUT" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to mark notification read"));
    return res.json();
  },

  markAllNotificationsRead: async (userId?: string, role?: string) => {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to mark notifications read"));
    return res.json();
  },

  // --- FILE UPLOADS ---
  uploadFile: async (file: File): Promise<{
    originalName: string;
    filename: string;
    fileUrl: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
  }> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/uploads`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to upload file"));
    return res.json();
  },

  // --- CERTIFICATES ---
  generateCertificate: async (studentId: string, assessmentId: string): Promise<Certificate> => {
    const res = await fetch(`${API_BASE}/certificates/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, assessmentId }),
    });
    if (!res.ok) throw new Error(await extractError(res, "Certificate cannot be generated. Check rules."));
    return res.json();
  },

  getStudentCertificates: async (studentId: string): Promise<Certificate[]> => {
    const url = `${API_BASE}/certificates/student/${studentId}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch certificates"));
    return res.json();
  },

  getCertificateById: async (certificateId: string): Promise<Certificate> => {
    const res = await fetch(`${API_BASE}/certificates/${certificateId}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch certificate"));
    return res.json();
  },

  getCertificatePreviewUrl: (certificateId: string): string => `${API_BASE}/certificates/preview/${certificateId}`,
  getCertificateDownloadUrl: (certificateId: string): string => `${API_BASE}/certificates/download/${certificateId}`,

  // --- BATCHES ---
  getBatches: async (): Promise<Batch[]> => {
    const res = await fetch(`${API_BASE}/batches`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch batches"));
    return res.json();
  },

  createBatch: async (batch: Batch): Promise<Batch> => {
    const res = await fetch(`${API_BASE}/batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(batch),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to create batch"));
    return res.json();
  },

  getBatchById: async (id: string): Promise<Batch> => {
    const res = await fetch(`${API_BASE}/batches/${id}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch batch"));
    return res.json();
  },

  updateBatch: async (id: string, updates: Partial<Batch>): Promise<Batch> => {
    const res = await fetch(`${API_BASE}/batches/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to update batch"));
    return res.json();
  },

  deleteBatch: async (id: string): Promise<boolean> => {
    const res = await fetch(`${API_BASE}/batches/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to delete batch"));
    return true;
  },

  // --- EVENTS ---
  getEvents: async (filters?: {
    category?: string;
    department?: string;
    mode?: string;
    status?: string;
    timeFilter?: string;
    search?: string;
    role?: string;
    batch?: string;
    seatsAvailable?: boolean;
  }): Promise<Event[]> => {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.category) params.set("category", filters.category);
      if (filters.department) params.set("department", filters.department);
      if (filters.mode) params.set("mode", filters.mode);
      if (filters.status) params.set("status", filters.status);
      if (filters.timeFilter) params.set("timeFilter", filters.timeFilter);
      if (filters.search) params.set("search", filters.search);
      if (filters.role) params.set("role", filters.role);
      if (filters.batch) params.set("batch", filters.batch);
      if (filters.seatsAvailable !== undefined) params.set("seatsAvailable", String(filters.seatsAvailable));
    }
    const query = params.toString();
    const res = await fetch(`${API_BASE}/events${query ? `?${query}` : ""}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch events"));
    return res.json();
  },

  getAdminEvents: async (): Promise<Event[]> => {
    const res = await fetch(`${API_BASE}/events/admin`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch admin events"));
    return res.json();
  },

  getEventById: async (id: string): Promise<Event> => {
    const res = await fetch(`${API_BASE}/events/${id}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch event details"));
    return res.json();
  },

  createEvent: async (event: Event, userId?: string): Promise<Event> => {
    const url = `${API_BASE}/events${userId ? `?userId=${userId}` : ""}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to create event"));
    return res.json();
  },

  updateEvent: async (id: string, event: Event): Promise<Event> => {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to update event"));
    return res.json();
  },

  deleteEvent: async (id: string): Promise<boolean> => {
    const res = await fetch(`${API_BASE}/events/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to delete event"));
    return true;
  },

  publishEvent: async (id: string): Promise<Event> => {
    const res = await fetch(`${API_BASE}/events/${id}/publish`, { method: "POST" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to publish event"));
    return res.json();
  },

  closeEventRegistration: async (id: string): Promise<Event> => {
    const res = await fetch(`${API_BASE}/events/${id}/close`, { method: "POST" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to close event registration"));
    return res.json();
  },

  registerForEvent: async (id: string, userId: string): Promise<{ message: string; event: Event }> => {
    const res = await fetch(`${API_BASE}/events/${id}/register?userId=${userId}`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to register for event"));
    return res.json();
  },

  cancelEventRegistration: async (id: string, userId: string): Promise<{ message: string; event: Event }> => {
    const res = await fetch(`${API_BASE}/events/${id}/register?userId=${userId}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(await extractError(res, "Failed to cancel event registration"));
    return res.json();
  },

  getEventRegistrations: async (id: string): Promise<EventRegistrationResponse[]> => {
    const res = await fetch(`${API_BASE}/events/${id}/registrations`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch registrations"));
    return res.json();
  },

  getMyRegisteredEvents: async (userId: string): Promise<Event[]> => {
    const res = await fetch(`${API_BASE}/events/my?userId=${userId}`, { cache: "no-store" });
    if (!res.ok) throw new Error(await extractError(res, "Failed to fetch my registered events"));
    return res.json();
  },
};
