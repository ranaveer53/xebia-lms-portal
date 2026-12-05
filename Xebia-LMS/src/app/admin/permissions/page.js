"use client";

import React, { useState, useEffect } from "react";
import PageHeader from "../../../components/common/PageHeader";
import Card, { CardBody } from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import ErrorState from "../../../components/common/ErrorState";
import useToast from "../../../hooks/useToast";
import { adminService } from "../../../services/api";
import { Save, RefreshCw } from "lucide-react";

export default function AdminPermissionsPage() {
  const toast = useToast();
  const [permissionsMatrix, setPermissionsMatrix] = useState({
    ADMIN: ["read:courses", "write:courses", "delete:courses", "manage:users", "view:analytics", "publish:content"],
    TEACHER: ["read:courses", "write:courses", "view:analytics", "publish:content"],
    LEARNER: ["read:courses"],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const availablePermissions = [
    { key: "read:courses", label: "Read Syllabus Courses", desc: "Allows viewing course catalog, syllabus outline, and reading lesson blocks." },
    { key: "write:courses", label: "Write Syllabus Courses", desc: "Allows creating, updating, and reordering courses, modules, and submodules." },
    { key: "delete:courses", label: "Delete Syllabus Courses", desc: "Allows permanent removal of courses, modules, and submodules from curriculum." },
    { key: "manage:users", label: "Manage IAM Users", desc: "Allows provisioning learner & teacher credentials and updating roles." },
    { key: "view:analytics", label: "View Analytics Telemetry", desc: "Allows viewing metrics charts, study session logs, and exam scores." },
    { key: "publish:content", label: "Approve & Publish Content", desc: "Allows publishing assessments, events, and curriculum blocks." },
  ];

  const loadPermissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getPermissions();
      if (data && typeof data === "object") {
        setPermissionsMatrix({
          ADMIN: data.ADMIN || [],
          TEACHER: data.TEACHER || data.EDITOR || [],
          LEARNER: data.LEARNER || [],
        });
      }
    } catch (err) {
      setError(err?.message || "Failed to load security permissions from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
  }, []);

  const handleToggle = async (role, permKey) => {
    const currentList = permissionsMatrix[role] || [];
    const newList = currentList.includes(permKey)
      ? currentList.filter((k) => k !== permKey)
      : [...currentList, permKey];
    const updated = { ...permissionsMatrix, [role]: newList };
    setPermissionsMatrix(updated);

    try {
      await adminService.savePermissions(updated);
      toast.addToast(`Saved permission matrix for ${role}`, "success");
    } catch (err) {
      toast.addToast(`Failed to save permissions: ${err.message}`, "error");
      loadPermissions();
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const saved = await adminService.savePermissions(permissionsMatrix);
      if (saved) setPermissionsMatrix(saved);
      toast.addToast("Security permissions matrix saved to database!", "success");
    } catch (err) {
      toast.addToast(`Save failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const defaults = await adminService.resetPermissions();
      if (defaults) {
        setPermissionsMatrix({
          ADMIN: defaults.ADMIN || [],
          TEACHER: defaults.TEACHER || defaults.EDITOR || [],
          LEARNER: defaults.LEARNER || [],
        });
      }
      toast.addToast("Security matrix reset to default database policies.", "success");
    } catch (err) {
      toast.addToast(`Reset failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Security Policies"
        description="Configure role-based access control (RBAC) permission switches persisted in the database."
        breadcrumbs={[
          { label: "Admin Console", href: "/admin" },
          { label: "Roles & Permissions", href: "/admin/permissions" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleReset} disabled={saving} className="flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveAll} loading={saving} className="flex items-center gap-1 shadow-sm">
              <Save className="w-3.5 h-3.5" />
              <span>Save Policy</span>
            </Button>
          </div>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={loadPermissions} />
      ) : (
        <Card>
          <CardBody className="p-0">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="min-w-full divide-y divide-border text-left text-xs font-semibold">
                <thead className="bg-gray-50/50 text-[10px] text-text-muted font-black uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4 max-w-xs">Capability Scope / Permission key</th>
                    <th className="px-6 py-4 text-center">Administrator</th>
                    <th className="px-6 py-4 text-center">Teacher / Instructor</th>
                    <th className="px-6 py-4 text-center">Learner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-text-muted">
                        Loading RBAC matrix from database...
                      </td>
                    </tr>
                  ) : (
                    availablePermissions.map((perm) => (
                      <tr key={perm.key} className="hover:bg-gray-50/20 transition-colors">
                        <td className="px-6 py-4 max-w-xs space-y-1">
                          <span className="font-extrabold text-foreground block">{perm.label}</span>
                          <span className="text-[10px] text-text-muted font-medium block leading-normal">{perm.desc}</span>
                          <code className="text-[9px] bg-gray-100 text-primary px-1 rounded font-mono font-bold block w-fit">{perm.key}</code>
                        </td>

                        {["ADMIN", "TEACHER", "LEARNER"].map((roleKey) => (
                          <td key={roleKey} className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={permissionsMatrix[roleKey]?.includes(perm.key) || false}
                              onChange={() => handleToggle(roleKey, perm.key)}
                              className="w-4 h-4 text-primary focus:ring-primary border-gray-300 rounded cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
