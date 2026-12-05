"use client";

import React, { useState } from "react";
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
import MetricCard from "../../../components/common/MetricCard";
import {
  useGetLearnerCredentials,
  useCreateLearnerCredential,
  useUpdateUser,
  useDeleteLearnerCredential,
} from "../../../hooks/useLearnerCredentials";
import { UserPlus, Trash2, KeyRound, Copy, Users, ShieldCheck, Edit2 } from "lucide-react";

const initialForm = {
  learnerName: "",
  email: "",
  username: "",
  password: "",
  role: "learner",
  tenantId: "xebia-enterprise",
  batchId: "batch-a",
  batchName: "Batch A",
  forcePasswordReset: true,
};

export default function AdminUsersPage() {
  const toast = useToast();
  const { data: credentials, isLoading, isError, refetch } = useGetLearnerCredentials();
  const createMutation = useCreateLearnerCredential();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteLearnerCredential();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [batchFilter, setBatchFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [createdCredential, setCreatedCredential] = useState(null);

  const openCreate = () => {
    setForm(initialForm);
    setFormErrors({});
    setCreatedCredential(null);
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser({
      id: user.id,
      learnerName: user.learnerName || "",
      role: (user.role || "learner").toLowerCase(),
      batch: user.batch || "Batch A",
      status: user.status || "ACTIVE",
    });
    setEditModalOpen(true);
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    const err = {};
    if (!form.learnerName.trim()) err.learnerName = "Full name is required";
    if (!form.email.trim()) err.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) err.email = "Invalid email address";
    if (form.password && form.password.length < 6) {
      err.password = "Password must be at least 6 characters";
    }
    setFormErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;

    createMutation.mutate(
      {
        learnerName: form.learnerName.trim(),
        email: form.email.trim().toLowerCase(),
        username: form.username.trim().toLowerCase() || undefined,
        password: form.password.trim() || undefined,
        role: form.role,
        tenantId: form.tenantId.trim() || "xebia-enterprise",
        batchId: form.batchId.trim() || "batch-a",
        batchName: form.batchName.trim() || "Batch A",
        forcePasswordReset: form.forcePasswordReset,
      },
      {
        onSuccess: (credential) => {
          setCreatedCredential(credential);
          toast.addToast("User account created in database.", "success");
        },
        onError: (error) => {
          toast.addToast(`Account creation failed: ${error.message}`, "error");
        },
      }
    );
  };

  const handleUpdateSubmit = (e) => {
    e.preventDefault();
    if (!editingUser) return;
    updateMutation.mutate(
      {
        id: editingUser.id,
        data: {
          learnerName: editingUser.learnerName,
          role: editingUser.role,
          batch: editingUser.batch,
          status: editingUser.status,
        },
      },
      {
        onSuccess: () => {
          toast.addToast("User account updated successfully.", "success");
          setEditModalOpen(false);
        },
        onError: (err) => toast.addToast(`Update failed: ${err.message}`, "error"),
      }
    );
  };

  const copyCredential = async () => {
    if (!createdCredential) return;
    const text = [
      `Name: ${createdCredential.learnerName}`,
      `Role: ${createdCredential.role}`,
      `Email: ${createdCredential.email}`,
      `Password: ${createdCredential.temporaryPassword}`,
      `Batch: ${createdCredential.batch}`,
    ].join("\n");
    await navigator.clipboard.writeText(text);
    toast.addToast("Credential details copied.", "success");
  };

  const openDelete = (id) => {
    setDeletingId(id);
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = () => {
    deleteMutation.mutate(deletingId, {
      onSuccess: () => {
        toast.addToast("User account removed.", "success");
        setDeleteOpen(false);
      },
      onError: (error) => {
        toast.addToast(`Deletion failed: ${error.message}`, "error");
      },
    });
  };

  const filteredCredentials = (credentials || []).filter((cred) => {
    const matchesSearch =
      (cred.learnerName || "").toLowerCase().includes(search.toLowerCase()) ||
      (cred.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (cred.username || "").toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "All" || (cred.role || "").toLowerCase() === roleFilter.toLowerCase();
    const matchesBatch = batchFilter === "All" || cred.batch === batchFilter || cred.batchId === batchFilter;
    return matchesSearch && matchesRole && matchesBatch;
  });

  const learnerCount = (credentials || []).filter((c) => (c.role || "").toLowerCase() === "learner").length;
  const teacherCount = (credentials || []).filter((c) => (c.role || "").toLowerCase() === "teacher").length;

  const columns = [
    {
      header: "User Details",
      key: "learnerName",
      render: (row) => (
        <div>
          <span className="font-bold text-foreground block">{row.learnerName}</span>
          <span className="text-[10px] text-text-muted font-semibold block">{row.email}</span>
        </div>
      ),
    },
    {
      header: "Role",
      key: "role",
      render: (row) => (
        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-primary/10 text-primary">
          {row.role || "learner"}
        </span>
      ),
    },
    {
      header: "Username",
      key: "username",
      render: (row) => <span className="font-semibold text-foreground/80 block">{row.username}</span>,
    },
    {
      header: "Batch Group",
      key: "batch",
      render: (row) => <span className="font-bold text-foreground/80 text-[10px] block uppercase">{row.batch || row.batchId}</span>,
    },
    {
      header: "Status",
      key: "status",
      render: (row) => <StatusBadge status={row.status || "ACTIVE"} />,
    },
    {
      header: "Actions",
      key: "actions",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(row)} title="Edit User">
            <Edit2 className="w-3.5 h-3.5 text-foreground/75" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => openDelete(row.id)} title="Delete User">
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Credentials (IAM)"
        description="Manage Learner, Teacher, and Admin accounts with BCrypt password hashing in the H2 database."
        breadcrumbs={[
          { label: "Admin Console", href: "/admin" },
          { label: "Users & IAM", href: "/admin/learners" },
        ]}
        actions={
          <Button variant="primary" size="md" className="flex items-center gap-1.5 shadow-sm" onClick={openCreate}>
            <UserPlus className="w-4.5 h-4.5" />
            <span>Create User Account</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title="Learner Accounts"
          value={learnerCount}
          icon={Users}
          description="Registered learners in database"
        />
        <MetricCard
          title="Teacher Accounts"
          value={teacherCount}
          icon={ShieldCheck}
          description="Instructors available for courses"
        />
        <MetricCard
          title="Password Hash Strategy"
          value="BCrypt"
          icon={KeyRound}
          description="Salted hash enforcement in DB"
        />
      </div>

      <div className="space-y-4">
        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          placeholder="Search by name, email, or username..."
          filters={[
            {
              value: roleFilter,
              onChange: setRoleFilter,
              placeholder: "All Roles",
              options: [
                { value: "learner", label: "Learners" },
                { value: "teacher", label: "Teachers" },
                { value: "admin", label: "Admins" },
              ],
            },
            {
              value: batchFilter,
              onChange: setBatchFilter,
              placeholder: "All Batches",
              options: [
                { value: "Batch A", label: "Batch A" },
                { value: "Batch B", label: "Batch B" },
                { value: "Batch C", label: "Batch C" },
              ],
            },
          ]}
          onClear={() => {
            setSearch("");
            setRoleFilter("All");
            setBatchFilter("All");
          }}
        />

        {isLoading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <DataTable
            columns={columns}
            data={filteredCredentials}
            emptyTitle="No users found"
            emptyDescription="Create a Learner or Teacher account to provision portal access."
          />
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={createdCredential ? "Account Created" : "Create User Account"}
        size="lg"
      >
        {createdCredential ? (
          <div className="space-y-5">
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-sm font-extrabold text-emerald-800">Account stored with BCrypt hash in H2 database.</p>
              <p className="text-xs text-emerald-700 mt-1">Share this temporary password once; it is hashed server-side.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted font-mono">Email</p>
                <p className="font-extrabold text-foreground">{createdCredential.email}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted font-mono">Temporary Password</p>
                <p className="font-extrabold text-foreground font-mono bg-gray-100 px-2 py-1 rounded w-fit select-all">
                  {createdCredential.temporaryPassword}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted font-mono">Role</p>
                <p className="font-extrabold text-foreground uppercase">{createdCredential.role}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted font-mono">Batch</p>
                <p className="font-extrabold text-foreground">{createdCredential.batch}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={copyCredential} className="flex items-center gap-1">
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Details</span>
              </Button>
              <Button variant="primary" onClick={() => setModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                placeholder="Jane Doe"
                value={form.learnerName}
                onChange={(e) => updateField("learnerName", e.target.value)}
                error={formErrors.learnerName}
              />
              <Input
                label="Email Address"
                placeholder="jane.doe@xebia.com"
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                error={formErrors.email}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => updateField("role", e.target.value)}
                  className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50"
                >
                  <option value="learner">Learner</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <Input
                label="Username (Optional)"
                placeholder="janedoe"
                value={form.username}
                onChange={(e) => updateField("username", e.target.value)}
              />
              <Input
                label="Initial Password"
                placeholder="Min 6 characters"
                type="password"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                error={formErrors.password}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Tenant ID"
                value={form.tenantId}
                onChange={(e) => updateField("tenantId", e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Assign to Batch</label>
                <select
                  value={form.batchName}
                  onChange={(e) => {
                    const selected = e.target.value;
                    updateField("batchName", selected);
                    updateField("batchId", selected.toLowerCase().replace(/\s+/g, "-"));
                  }}
                  className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50"
                >
                  <option value="Batch A">Batch A</option>
                  <option value="Batch B">Batch B</option>
                  <option value="Batch C">Batch C</option>
                  <option value="Batch D">Batch D</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => setModalOpen(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={createMutation.isPending}>
                Create Account
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit User Account"
        size="md"
      >
        {editingUser && (
          <form onSubmit={handleUpdateSubmit} className="space-y-4">
            <Input
              label="Full Name"
              value={editingUser.learnerName}
              onChange={(e) => setEditingUser({ ...editingUser, learnerName: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Role</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm"
                >
                  <option value="learner">Learner</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Batch</label>
                <select
                  value={editingUser.batch}
                  onChange={(e) => setEditingUser({ ...editingUser, batch: e.target.value })}
                  className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm"
                >
                  <option value="Batch A">Batch A</option>
                  <option value="Batch B">Batch B</option>
                  <option value="Batch C">Batch C</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Status</label>
              <select
                value={editingUser.status}
                onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button variant="outline" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={updateMutation.isPending}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        loading={deleteMutation.isPending}
        title="Delete User Account?"
        message="Are you sure you want to remove this user? They will immediately lose portal access."
      />
    </div>
  );
}
