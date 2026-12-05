"use client";

import { useState, useEffect } from "react";

const API_BASE_URL = "/api";

let isBackendOffline = false;
const statusListeners = new Set();

export const apiStatus = {
  isOffline: () => isBackendOffline,
  subscribe: (listener) => {
    statusListeners.add(listener);
    return () => statusListeners.delete(listener);
  },
  notify: () => {
    statusListeners.forEach((listener) => listener(isBackendOffline));
  },
};

export function resetOfflineStatus() {
  if (isBackendOffline) {
    isBackendOffline = false;
    apiStatus.notify();
  }
}

export function useApiStatus() {
  const [offline, setOffline] = useState(isBackendOffline);

  useEffect(() => {
    setOffline(isBackendOffline);
    return apiStatus.subscribe((status) => {
      setOffline(status);
    });
  }, []);

  return offline;
}

export function useDataMode() {
  const offline = useApiStatus();
  return {
    isDemoMode: false,
    isFallback: offline,
    mode: offline ? "OFFLINE" : "LIVE_DB",
  };
}

async function parseErrorMessage(response) {
  try {
    const text = await response.text();
    if (!text) return response.statusText || `HTTP ${response.status}`;
    try {
      const json = JSON.parse(text);
      return json.error || json.message || text;
    } catch (_) {
      return text;
    }
  } catch (_) {
    return response.statusText || "Request failed";
  }
}

async function request(url, options = {}) {
  const headers = {
    ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, {
      cache: "no-store",
      ...options,
      headers,
    });
  } catch (networkErr) {
    if (!isBackendOffline) {
      isBackendOffline = true;
      apiStatus.notify();
    }
    throw new Error(
      `Cannot connect to LMS backend service: ${networkErr?.message || "Network error"}`
    );
  }

  if (response.status === 503 || response.status === 502 || response.status === 504) {
    if (!isBackendOffline) {
      isBackendOffline = true;
      apiStatus.notify();
    }
    const msg = await parseErrorMessage(response);
    throw new Error(msg || "Backend database service is currently unavailable.");
  }

  if (isBackendOffline) {
    isBackendOffline = false;
    apiStatus.notify();
  }

  if (!response.ok) {
    if (response.status === 401) throw new Error("Unauthorized: Please sign in.");
    if (response.status === 403) throw new Error("Forbidden: Insufficient permissions.");
    const msg = await parseErrorMessage(response);
    throw new Error(msg || `Request failed (${response.status})`);
  }

  if (response.status === 204) return true;

  const responseText = await response.text();
  if (!responseText) return true;

  return JSON.parse(responseText);
}

// -------------------------------------------------------------
// Category Service
// -------------------------------------------------------------
export const categoryService = {
  getCategories: async () => request("/categories"),
  getCategoryBySlug: async (slug) => request(`/categories/slug/${encodeURIComponent(slug)}`),
  createCategory: async (data) =>
    request("/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCategory: async (id, data) =>
    request(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteCategory: async (id) =>
    request(`/categories/${id}`, {
      method: "DELETE",
    }),
};

// -------------------------------------------------------------
// Course Service
// -------------------------------------------------------------
export const courseService = {
  getCourses: async (filters = {}) => {
    const clean = {};
    Object.entries(filters || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        clean[k] = String(v);
      }
    });
    const query = new URLSearchParams(clean).toString();
    return request(`/courses${query ? `?${query}` : ""}`);
  },

  getCourseBySlug: async (slug) => request(`/courses/slug/${encodeURIComponent(slug)}`),

  createCourse: async (data) =>
    request("/courses", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateCourse: async (id, data) =>
    request(`/courses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteCourse: async (id) =>
    request(`/courses/${id}`, {
      method: "DELETE",
    }),

  assignTeacher: async (courseId, teacherId) =>
    request(`/courses/${courseId}/assign-teacher`, {
      method: "PUT",
      body: JSON.stringify({ teacherId }),
    }),

  enrollLearner: async (courseId, learnerId) =>
    request(`/courses/${courseId}/enroll`, {
      method: "POST",
      body: JSON.stringify({ learnerId }),
    }),

  unenrollLearner: async (courseId, learnerId) =>
    request(`/courses/${courseId}/enroll/${learnerId}`, {
      method: "DELETE",
    }),

  getEnrollments: async (courseId) => request(`/courses/${courseId}/enrollments`),

  getLearnerEnrollments: async (learnerId) =>
    request(`/courses/enrollments${learnerId ? `?learnerId=${encodeURIComponent(learnerId)}` : ""}`),

  getCourseProgress: async (courseId, learnerId) =>
    request(`/courses/${courseId}/progress${learnerId ? `?learnerId=${encodeURIComponent(learnerId)}` : ""}`),

  markLessonProgress: async (courseId, submoduleId, completed = true, learnerId = null) =>
    request(`/courses/${courseId}/progress`, {
      method: "POST",
      body: JSON.stringify({ submoduleId, completed, ...(learnerId ? { learnerId } : {}) }),
    }),
};

// -------------------------------------------------------------
// Module Service
// -------------------------------------------------------------
export const moduleService = {
  getModules: async (courseId) => request(`/courses/${courseId}/modules`),
  createModule: async (data) =>
    request("/modules", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateModule: async (id, data) =>
    request(`/modules/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteModule: async (id) =>
    request(`/modules/${id}`, {
      method: "DELETE",
    }),
  reorderModules: async (courseId, orderedIds) =>
    request(`/courses/${courseId}/modules/reorder`, {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    }),
};

// -------------------------------------------------------------
// Submodule Service
// -------------------------------------------------------------
export const submoduleService = {
  getSubmodules: async (moduleId) => request(`/modules/${moduleId}/submodules`),
  getSubmoduleBySlug: async (courseSlug, submoduleSlug) =>
    request(`/courses/${encodeURIComponent(courseSlug)}/learn/${encodeURIComponent(submoduleSlug)}`),
  createSubmodule: async (data) =>
    request("/submodules", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSubmodule: async (id, data) =>
    request(`/submodules/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteSubmodule: async (id) =>
    request(`/submodules/${id}`, {
      method: "DELETE",
    }),
  reorderSubmodules: async (moduleId, orderedIds) =>
    request(`/modules/${moduleId}/submodules/reorder`, {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    }),
};

// -------------------------------------------------------------
// Content Service
// -------------------------------------------------------------
export const contentService = {
  getContents: async (submoduleId) => request(`/submodules/${submoduleId}/contents`),
  createContent: async (data) =>
    request("/contents", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateContent: async (id, data) =>
    request(`/contents/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteContent: async (id) =>
    request(`/contents/${id}`, {
      method: "DELETE",
    }),
  reorderContents: async (submoduleId, orderedIds) =>
    request(`/submodules/${submoduleId}/contents/reorder`, {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    }),
};

// -------------------------------------------------------------
// IAM / User & Learner Credential Service
// -------------------------------------------------------------
export const learnerCredentialService = {
  getLearnerCredentials: async () => request("/iam/learner-credentials"),
  createLearnerCredential: async (data) =>
    request("/iam/learner-credentials", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteLearnerCredential: async (id) =>
    request(`/iam/learner-credentials/${id}`, {
      method: "DELETE",
    }),
  getUsers: async (role = "") =>
    request(`/iam/users${role ? `?role=${encodeURIComponent(role)}` : ""}`),
  createUser: async (data) =>
    request("/iam/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateUser: async (id, data) =>
    request(`/iam/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteUser: async (id) =>
    request(`/iam/users/${id}`, {
      method: "DELETE",
    }),
};

export const userService = learnerCredentialService;

// -------------------------------------------------------------
// Unified Assessment Service (persisted in Spring Boot H2)
// -------------------------------------------------------------
export const assessmentService = {
  getAssessments: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/assessments${query ? `?${query}` : ""}`);
  },

  getAssessmentById: async (id) => request(`/assessments/${id}`),

  getAssessmentsForLearner: async (learnerEmail) =>
    request(`/assessments/assigned${learnerEmail ? `?email=${encodeURIComponent(learnerEmail)}` : ""}`),

  createAssessment: async (data) =>
    request("/assessments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateAssessment: async (id, data) =>
    request(`/assessments/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  assignToLearners: async (assessmentId, learnerEmails) =>
    request(`/assessments/${assessmentId}/assign`, {
      method: "POST",
      body: JSON.stringify({ learnerEmails }),
    }),

  unassignFromLearner: async (assessmentId, learnerEmail) =>
    request(`/assessments/${assessmentId}/unassign`, {
      method: "POST",
      body: JSON.stringify({ learnerEmail }),
    }),

  deleteAssessment: async (id) =>
    request(`/assessments/${id}`, {
      method: "DELETE",
    }),

  submitAssessment: async (id, payload) =>
    request(`/assessments/${id}/submit`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getResults: async (learnerEmail) =>
    request(`/assessments/results${learnerEmail ? `?email=${encodeURIComponent(learnerEmail)}` : ""}`),

  getAllResults: async () => request("/assessments/results/all"),
};

// -------------------------------------------------------------
// Notification Service
// -------------------------------------------------------------
export const notificationService = {
  getNotifications: async (userId, role) => {
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (role) params.set("role", role);
    const q = params.toString();
    return request(`/notifications${q ? `?${q}` : ""}`);
  },
  markAsRead: async (id) =>
    request(`/notifications/${id}/read`, {
      method: "PUT",
    }),
  markAllAsRead: async (userId, role) =>
    request("/notifications/read-all", {
      method: "PUT",
      body: JSON.stringify({ userId, role }),
    }),
};

// -------------------------------------------------------------
// Admin Overview, Settings, Permissions Service
// -------------------------------------------------------------
export const adminService = {
  getOverview: async () => request("/admin/overview"),
  getSettings: async () => request("/admin/settings"),
  saveSettings: async (settings) =>
    request("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),
  getPermissions: async () => request("/admin/permissions"),
  savePermissions: async (permissions) =>
    request("/admin/permissions", {
      method: "PUT",
      body: JSON.stringify(permissions),
    }),
  resetPermissions: async () =>
    request("/admin/permissions/reset", {
      method: "POST",
    }),
};

// -------------------------------------------------------------
// Analytics Service
// -------------------------------------------------------------
export const analyticsService = {
  getExecutiveSummary: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/executive-summary${query ? `?${query}` : ""}`);
  },
  getLearningCoverage: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/learning-coverage${query ? `?${query}` : ""}`);
  },
  getLearningHours: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/learning-hours${query ? `?${query}` : ""}`);
  },
  getLearningPillars: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/learning-pillars${query ? `?${query}` : ""}`);
  },
  getAITransformation: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/ai-transformation${query ? `?${query}` : ""}`);
  },
  getCertifications: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/certifications${query ? `?${query}` : ""}`);
  },
  getFlagshipPrograms: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/flagship-programs${query ? `?${query}` : ""}`);
  },
  getLearningTrends: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/learning-trends${query ? `?${query}` : ""}`);
  },
  getTrainingEffectiveness: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/training-effectiveness${query ? `?${query}` : ""}`);
  },
  getLearningChampions: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/learning-champions${query ? `?${query}` : ""}`);
  },
  getProjectInvestment: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/project-investment${query ? `?${query}` : ""}`);
  },
  getFresherJourney: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/fresher-journey${query ? `?${query}` : ""}`);
  },
  getSkillGap: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/skill-gap${query ? `?${query}` : ""}`);
  },
  getRecommendations: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/recommendations${query ? `?${query}` : ""}`);
  },
  getPredictiveInsights: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/predictive-insights${query ? `?${query}` : ""}`);
  },
};
