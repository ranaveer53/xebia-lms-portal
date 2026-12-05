"use client";

import React, { useState, useEffect } from "react";
import PageHeader from "../../../components/common/PageHeader";
import Card, { CardBody } from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import Input from "../../../components/common/Input";
import ErrorState from "../../../components/common/ErrorState";
import useToast from "../../../hooks/useToast";
import { adminService } from "../../../services/api";
import { Save, Database, Palette, Settings } from "lucide-react";

export default function AdminSettingsPage() {
  const toast = useToast();

  const [tenantName, setTenantName] = useState("Xebia Academy Enterprise");
  const [themeAccent, setThemeAccent] = useState("primary");
  const [supportEmail, setSupportEmail] = useState("academy-support@xebia.com");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getSettings();
      if (data) {
        if (data.tenantName) setTenantName(data.tenantName);
        if (data.themeAccent) setThemeAccent(data.themeAccent);
        if (data.supportEmail) setSupportEmail(data.supportEmail);
      }
    } catch (err) {
      setError(err?.message || "Unable to fetch settings from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.saveSettings({
        tenantName: tenantName.trim(),
        themeAccent,
        supportEmail: supportEmail.trim(),
      });
      toast.addToast("System configurations successfully saved to database!", "success");
    } catch (err) {
      toast.addToast(`Failed to save settings: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Console System Settings"
        description="Configure tenant portal properties and enterprise parameters stored in the backend database."
        breadcrumbs={[
          { label: "Admin Console", href: "/admin" },
          { label: "Settings", href: "/admin/settings" },
        ]}
      />

      {error ? (
        <ErrorState message={error} onRetry={loadSettings} />
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardBody className="p-6 space-y-4">
                <h3 className="text-sm font-black text-primary flex items-center gap-2 uppercase tracking-wider pb-2 border-b border-border">
                  <Settings className="w-4 h-4 text-accent" />
                  <span>Portal Configuration</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Organization Tenant Name"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    disabled={loading}
                  />
                  <Input
                    label="System Admin Support Email"
                    value={supportEmail}
                    type="email"
                    onChange={(e) => setSupportEmail(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="p-6 space-y-4">
                <h3 className="text-sm font-black text-primary flex items-center gap-2 uppercase tracking-wider pb-2 border-b border-border">
                  <Palette className="w-4 h-4 text-accent" />
                  <span>Branding Customization</span>
                </h3>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Portal Theme Accent Scheme</label>
                  <select
                    value={themeAccent}
                    onChange={(e) => setThemeAccent(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2 border border-border bg-white rounded-xl text-sm focus:outline-none focus:border-primary/50"
                  >
                    <option value="primary">Purple (Standard Xebia palette)</option>
                    <option value="indigo">Indigo (Enterprise Steel)</option>
                    <option value="emerald">Emerald (Modern Mint)</option>
                    <option value="rose">Coral Rose (Vibrant Warmth)</option>
                  </select>
                </div>
              </CardBody>
            </Card>

            <div className="flex items-center justify-end gap-3">
              <Button type="submit" variant="primary" loading={saving} disabled={loading} className="flex items-center gap-1.5 shadow-sm">
                <Save className="w-4 h-4" />
                <span>Save System Settings</span>
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            <Card className="border-emerald-200 bg-emerald-50/20">
              <CardBody className="p-6 space-y-3">
                <h3 className="text-sm font-black text-emerald-800 flex items-center gap-2 uppercase tracking-wider pb-2 border-b border-emerald-200">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>Live Database Status</span>
                </h3>
                <p className="text-xs text-text-muted leading-relaxed font-medium">
                  All tenant configuration changes persist directly in the Spring Boot SQL database and synchronize across sessions in real time.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Spring Boot JPA Persistence Active</span>
                </div>
              </CardBody>
            </Card>
          </div>
        </form>
      )}
    </div>
  );
}
