"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Card from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import Input from "../../../components/common/Input";
import Modal, { ConfirmModal } from "../../../components/common/Modal";
import { TableSkeleton } from "../../../components/common/Skeleton";
import ErrorState from "../../../components/common/ErrorState";
import useToast from "../../../hooks/useToast";
import PageHeader from "../../../components/common/PageHeader";
import DataTable from "../../../components/common/DataTable";
import SearchFilterBar from "../../../components/common/SearchFilterBar";
import StatusBadge from "../../../components/common/StatusBadge";
import { useGetCategories } from "../../../hooks/useCategories";
import {
  useGetCourses,
  useCreateCourse,
  useUpdateCourse,
  useDeleteCourse,
} from "../../../hooks/useCourses";
import { courseService, learnerCredentialService } from "../../../services/api";
import { Plus, Edit2, Trash2, Users, UserCheck, UserMinus } from "lucide-react";

export default function AdminCoursesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useGetCategories();
  const { data: courses, isLoading, isError, refetch } = useGetCourses();
  const { data: teachers = [] } = useQuery({
    queryKey: ["users", "teacher"],
    queryFn: () => learnerCredentialService.getUsers("teacher"),
  });
  const { data: learners = [] } = useQuery({
    queryKey: ["users", "learner"],
    queryFn: () => learnerCredentialService.getUsers("learner"),
  });

  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const deleteMutation = useDeleteCourse();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [editingCourse, setEditingCourse] = useState(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [duration, setDuration] = useState("");
  const [language, setLanguage] = useState("English");
  const [status, setStatus] = useState("PUBLISHED");
  const [featured, setFeatured] = useState("false");
  const [thumbnail, setThumbnail] = useState("https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60");
  const [banner, setBanner] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoScore, setSeoScore] = useState(85);
  const [deletingId, setDeletingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Enrollment management modal
  const [enrollCourse, setEnrollCourse] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setTitle("");
    setSlug("");
    setDescription("");
    setCategoryId(categories?.[0]?.id || "");
    setTeacherId(teachers?.[0]?.id || "");
    setLevel("Beginner");
    setDuration("");
    setLanguage("English");
    setStatus("PUBLISHED");
    setFeatured("false");
    setThumbnail("https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60");
    setBanner("");
    setSeoTitle("");
    setSeoDescription("");
    setSeoScore(85);
    setFormErrors({});
    setModalOpen(true);
  };

  const handleOpenEdit = (course) => {
    setEditingCourse(course);
    setTitle(course.title || "");
    setSlug(course.slug || "");
    setDescription(course.description || "");
    setCategoryId(course.categoryId || categories?.[0]?.id || "");
    setTeacherId(course.teacherId || "");
    setLevel(course.level || "Beginner");
    setDuration(course.duration || "");
    setLanguage(course.language || "English");
    setStatus(course.status || "PUBLISHED");
    setFeatured(String(Boolean(course.featured)));
    setThumbnail(course.thumbnail || "");
    setBanner(course.banner || "");
    setSeoTitle(course.seoTitle || "");
    setSeoDescription(course.seoDescription || "");
    setSeoScore(course.seoScore ?? 85);
    setFormErrors({});
    setModalOpen(true);
  };

  const handleOpenDelete = (id) => {
    setDeletingId(id);
    setDeleteOpen(true);
  };

  const openEnrollModal = async (course) => {
    setEnrollCourse(course);
    setEnrollLoading(true);
    setSelectedLearnerId("");
    try {
      const list = await courseService.getEnrollments(course.id);
      setEnrollments(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.addToast(`Failed to load enrollments: ${err.message}`, "error");
      setEnrollments([]);
    } finally {
      setEnrollLoading(false);
    }
  };

  const handleEnrollLearner = async () => {
    if (!enrollCourse || !selectedLearnerId) return;
    setEnrolling(true);
    try {
      await courseService.enrollLearner(enrollCourse.id, selectedLearnerId);
      const list = await courseService.getEnrollments(enrollCourse.id);
      setEnrollments(Array.isArray(list) ? list : []);
      setSelectedLearnerId("");
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.addToast("Learner enrolled into course!", "success");
    } catch (err) {
      toast.addToast(`Enrollment failed: ${err.message}`, "error");
    } finally {
      setEnrolling(false);
    }
  };

  const handleUnenrollLearner = async (learnerId) => {
    if (!enrollCourse) return;
    try {
      await courseService.unenrollLearner(enrollCourse.id, learnerId);
      setEnrollments((prev) => prev.filter((e) => e.learnerId !== learnerId));
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast.addToast("Learner removed from course.", "success");
    } catch (err) {
      toast.addToast(`Failed to unenroll: ${err.message}`, "error");
    }
  };

  const validateForm = () => {
    const err = {};
    if (!title.trim()) err.title = "Course title is required";
    if (!duration.trim()) err.duration = "Duration is required";
    if (!description.trim()) err.description = "Description is required";
    setFormErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const assignedTeacher = teachers.find((t) => t.id === teacherId);
    const payload = {
      title: title.trim(),
      slug: slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: description.trim(),
      categoryId,
      teacherId: teacherId || null,
      teacherName: assignedTeacher?.learnerName || assignedTeacher?.name || editingCourse?.teacherName || null,
      level,
      duration: duration.trim(),
      language: language.trim() || "English",
      thumbnail: thumbnail.trim() || "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60",
      banner: banner.trim(),
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoScore: Number(seoScore) || 85,
      status,
      featured: featured === "true",
      views: editingCourse?.views || 0,
      clicks: editingCourse?.clicks || 0,
      ctr: editingCourse?.ctr || "0%",
    };

    if (editingCourse) {
      updateMutation.mutate(
        { id: editingCourse.id, data: payload },
        {
          onSuccess: async () => {
            if (teacherId && teacherId !== editingCourse.teacherId) {
              try {
                await courseService.assignTeacher(editingCourse.id, teacherId);
              } catch (_) {}
            }
            toast.addToast("Course details updated successfully!", "success");
            setModalOpen(false);
          },
          onError: (err) => {
            toast.addToast(`Update failed: ${err.message}`, "error");
          },
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: async (created) => {
          if (teacherId && created?.id) {
            try {
              await courseService.assignTeacher(created.id, teacherId);
            } catch (_) {}
          }
          toast.addToast("New course path published!", "success");
          setModalOpen(false);
        },
        onError: (err) => {
          toast.addToast(`Creation failed: ${err.message}`, "error");
        },
      });
    }
  };

  const handleDeleteConfirm = async () => {
    deleteMutation.mutate(deletingId, {
      onSuccess: () => {
        toast.addToast("Course path deleted successfully!", "success");
        setDeleteOpen(false);
      },
      onError: (err) => {
        toast.addToast(`Deletion failed: ${err.message}`, "error");
      },
    });
  };

  const filteredCourses = (courses || []).filter((course) => {
    const matchesSearch =
      (course.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (course.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All" || course.categoryId === categoryFilter;
    const matchesLevel = levelFilter === "All" || course.level === levelFilter;
    const matchesStatus = statusFilter === "All" || (course.status || "PUBLISHED") === statusFilter;
    return matchesSearch && matchesCategory && matchesLevel && matchesStatus;
  });

  const columns = [
    {
      header: "Course details",
      key: "title",
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.thumbnail}
            alt={row.title}
            className="w-12 h-8 rounded object-cover bg-gray-100 flex-shrink-0"
          />
          <div className="min-w-0">
            <span className="font-bold text-foreground block truncate max-w-xs">{row.title}</span>
            <span className="text-[10px] text-text-muted font-bold block capitalize">
              {categories?.find((cat) => cat.id === row.categoryId)?.name || "Technical"} &middot; {row.level}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: "Assigned Teacher",
      key: "teacherName",
      render: (row) => (
        <span className="text-xs font-bold text-foreground block">
          {row.teacherName || <span className="text-text-muted font-medium">Unassigned</span>}
        </span>
      ),
    },
    {
      header: "Enrolled",
      key: "enrolledCount",
      render: (row) => (
        <button
          type="button"
          onClick={() => openEnrollModal(row)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition-colors cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" />
          <span>{row.enrolledCount ?? 0} learners</span>
        </button>
      ),
    },
    {
      header: "Duration / Lang",
      key: "duration",
      render: (row) => (
        <div>
          <span className="font-bold text-foreground block">{row.duration}</span>
          <span className="text-[10px] text-text-muted font-semibold block">{row.language}</span>
        </div>
      ),
    },
    {
      header: "Status",
      key: "status",
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={row.status || "PUBLISHED"} />
          {row.featured && (
            <span className="px-1.5 py-0.5 bg-purple-50 border border-purple-200 text-purple-700 font-black rounded-md text-[8px] tracking-wide uppercase">
              Featured
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Actions",
      key: "actions",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openEnrollModal(row)} title="Manage Enrollments">
            <Users className="w-3.5 h-3.5 text-primary" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleOpenEdit(row)} title="Edit Course">
            <Edit2 className="w-3.5 h-3.5 text-foreground/75" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleOpenDelete(row.id)} title="Delete Course">
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  const availableLearnersToEnroll = learners.filter(
    (l) => !enrollments.some((e) => e.learnerId === l.id)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Courses"
        description="Build curriculum pathways, assign course instructors, and enroll learners."
        breadcrumbs={[
          { label: "Admin Console", href: "/admin" },
          { label: "Courses", href: "/admin/courses" },
        ]}
        actions={
          <Button variant="primary" size="md" className="flex items-center gap-1.5 shadow-sm" onClick={handleOpenCreate}>
            <Plus className="w-4.5 h-4.5" />
            <span>New Course</span>
          </Button>
        }
      />

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search courses..."
        filters={[
          {
            value: categoryFilter,
            onChange: setCategoryFilter,
            placeholder: "All Categories",
            options: (categories || []).map((cat) => ({ value: cat.id, label: cat.name })),
          },
          {
            value: levelFilter,
            onChange: setLevelFilter,
            placeholder: "All Levels",
            options: [
              { value: "Beginner", label: "Beginner" },
              { value: "Intermediate", label: "Intermediate" },
              { value: "Advanced", label: "Advanced" },
            ],
          },
          {
            value: statusFilter,
            onChange: setStatusFilter,
            placeholder: "All Statuses",
            options: [
              { value: "PUBLISHED", label: "Published" },
              { value: "DRAFT", label: "Draft" },
              { value: "PENDING_APPROVAL", label: "Pending" },
            ],
          },
        ]}
        onClear={() => {
          setSearch("");
          setCategoryFilter("All");
          setLevelFilter("All");
          setStatusFilter("All");
        }}
      />

      {isLoading ? (
        <TableSkeleton rows={4} cols={6} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          data={filteredCourses}
          emptyTitle="No courses registered"
          emptyDescription="Click 'New Course' to create your first educational curriculum pathway."
        />
      )}

      {/* Modal Form - Create / Edit Course */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCourse ? "Edit Course Parameters" : "Publish New Course Pathway"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Course Title"
              placeholder="e.g. Next.js Production Architecture"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={formErrors.title}
            />

            <Input
              label="Custom URL Slug (Optional)"
              placeholder="e.g. nextjs-production-architecture"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Capability Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50 cursor-pointer"
              >
                {categories?.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Assign Teacher</label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50 cursor-pointer"
              >
                <option value="">-- Unassigned --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.learnerName || t.name} ({t.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Syllabus Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50 cursor-pointer"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Input
              label="Duration Frame"
              placeholder="e.g. 14 hours"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              error={formErrors.duration}
            />
            <Input
              label="Language"
              placeholder="e.g. English"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Publishing Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50 cursor-pointer"
              >
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft / Unlisted</option>
                <option value="PENDING_APPROVAL">Pending Review</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Highlight Option</label>
              <select
                value={featured}
                onChange={(e) => setFeatured(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50 cursor-pointer"
              >
                <option value="false">Standard Course</option>
                <option value="true">Featured Ribbon</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Cover Thumbnail URL"
              placeholder="https://images.unsplash.com/..."
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              error={formErrors.thumbnail}
            />
            <Input
              label="Banner Cover URL (Optional)"
              placeholder="https://images.unsplash.com/..."
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
            />
          </div>

          <Input
            label="Course Syllabus Outline Description"
            placeholder="Introduce the subject matter and learning tracks..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={formErrors.description}
            textarea
            rows={3}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={createMutation.isPending || updateMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={createMutation.isPending || updateMutation.isPending}>
              Save Course
            </Button>
          </div>
        </form>
      </Modal>

      {/* Enroll Learners Modal */}
      <Modal
        isOpen={Boolean(enrollCourse)}
        onClose={() => setEnrollCourse(null)}
        title={`Enroll Learners · ${enrollCourse?.title || ""}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end p-4 bg-gray-50 rounded-xl border border-border">
            <div className="flex-1 space-y-1.5">
              <label className="text-xs font-bold text-foreground">Select Learner to Enroll</label>
              <select
                value={selectedLearnerId}
                onChange={(e) => setSelectedLearnerId(e.target.value)}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50"
              >
                <option value="">-- Choose a learner --</option>
                {availableLearnersToEnroll.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.learnerName || l.name} ({l.email} · {l.batch || "Batch A"})
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={handleEnrollLearner}
              loading={enrolling}
              disabled={!selectedLearnerId}
              className="flex items-center gap-1.5"
            >
              <UserCheck className="w-4 h-4" />
              <span>Enroll Learner</span>
            </Button>
          </div>

          <div className="border border-border rounded-xl overflow-hidden">
            <div className="bg-gray-50/70 px-4 py-2.5 border-b border-border flex items-center justify-between">
              <span className="text-xs font-black text-foreground uppercase tracking-wider">
                Enrolled Learners ({enrollments.length})
              </span>
            </div>
            {enrollLoading ? (
              <div className="p-6 text-center text-xs text-text-muted">Loading enrollments...</div>
            ) : enrollments.length === 0 ? (
              <div className="p-6 text-center text-xs text-text-muted">
                No learners enrolled in this course yet.
              </div>
            ) : (
              <div className="divide-y divide-border max-h-72 overflow-y-auto">
                {enrollments.map((enr) => (
                  <div key={enr.id} className="px-4 py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-foreground">{enr.learnerName || enr.learnerId}</p>
                      <p className="text-[11px] text-text-muted">
                        {enr.learnerEmail} &middot; Progress: {enr.progressPercentage ?? 0}%
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnenrollLearner(enr.learnerId)}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <UserMinus className="w-3.5 h-3.5 mr-1" />
                      <span>Remove</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        loading={deleteMutation.isPending}
        title="Delete Course Syllabus?"
        message="Are you sure you want to delete this course? All modules, submodules, and lesson content blocks mapped to this course will be deleted."
      />
    </div>
  );
}
