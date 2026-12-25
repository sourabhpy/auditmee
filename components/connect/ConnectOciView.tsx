"use client";

import React, { useRef, useState } from "react";
import {
  IntegrationStatus,
  OciCredentials,
  PermissionCheck,
} from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileKey2,
  KeyRound,
  Lock,
  PowerOff,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import clsx from "clsx";

interface ConnectOciViewProps {
  credentials: OciCredentials;
  setCredentials: (creds: OciCredentials) => void;
  status: IntegrationStatus;
  setStatus: (status: IntegrationStatus) => void;
  permissions: PermissionCheck[];
  setPermissions: (perms: PermissionCheck[]) => void;
  simulateMissingPerm: boolean;
  onToggleMissingPerm: () => void;
  onProceedToDiscover: () => void;
}

const OCI_POLICY_SNIPPET = `Allow group AuditmeeCustomConnect to inspect users in tenancy
Allow group AuditmeeCustomConnect to inspect groups in tenancy
Allow group AuditmeeCustomConnect to read policies in tenancy
Allow group AuditmeeCustomConnect to read audit-events in tenancy`;

export const ConnectOciView: React.FC<ConnectOciViewProps> = ({
  credentials,
  setCredentials,
  status,
  setStatus,
  permissions,
  simulateMissingPerm,
  onToggleMissingPerm,
  onProceedToDiscover,
}) => {
  const [isValidating, setIsValidating] = useState(false);
  const [copiedPolicy, setCopiedPolicy] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopyPolicy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(OCI_POLICY_SNIPPET);
      setCopiedPolicy(true);
      setTimeout(() => setCopiedPolicy(false), 2000);
    }
  };

  const handleValidateAndConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setIsValidating(true);
    setStatus("validating");

    setTimeout(() => {
      setIsValidating(false);
      setIsRotating(false);
      setStatus(simulateMissingPerm ? "degraded" : "connected");
    }, 650);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCredentials({
      ...credentials,
      privateKeyFileName: file.name,
      privateKeyMasked: "••••••••••••••••••••••••••••••••••••••••••••••••",
      lastRotatedAt: new Date().toISOString(),
    });
    setIsRotating(false);
  };

  const handleRotateCredential = () => {
    setIsRotating(true);
    setCredentials({
      ...credentials,
      privateKeyMasked: "",
      privateKeyFileName: undefined,
    });
  };

  const handleDisconnect = () => {
    setStatus("not_configured");
    setIsRotating(false);
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-neutral-500">
        <span>Integrations</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Custom Connect</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Cloud Providers</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-neutral-900">
          Oracle Cloud Infrastructure (OCI)
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            Step 1: Connect Oracle Cloud Infrastructure
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Configure a dedicated read-only OCI integration identity. auditmee
            never requests write access to customer infrastructure.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge
            variant={
              status === "connected"
                ? "pass"
                : status === "degraded"
                ? "inconclusive"
                : status === "not_configured"
                ? "fail"
                : "neutral"
            }
            size="md"
          >
            {status === "connected"
              ? "Connected & Verified"
              : status === "degraded"
              ? "Degraded (Missing Perm)"
              : status === "validating"
              ? "Validating..."
              : "Disconnected"}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Guided Read-Only Setup & Permissions */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-neutral-950 text-base">
                  Read-Only Permission Scope
                </h2>
                <p className="text-xs text-neutral-500">
                  Least-privilege IAM policy (inspect/read only; zero write)
                </p>
              </div>
            </div>

            <ol className="space-y-3 text-sm text-neutral-700 list-decimal list-inside">
              <li>
                Create a dedicated service user{" "}
                <code className="px-1.5 py-0.5 bg-neutral-100 rounded text-xs font-mono">
                  auditmee-ro-collector
                </code>{" "}
                and group{" "}
                <code className="px-1.5 py-0.5 bg-neutral-100 rounded text-xs font-mono">
                  AuditmeeCustomConnect
                </code>
                .
              </li>
              <li>Attach the read-only tenancy policy statements below:</li>
            </ol>

            <div className="relative bg-neutral-950 text-neutral-100 rounded-xl p-3.5 font-mono text-xs overflow-x-auto leading-relaxed">
              <button
                type="button"
                onClick={handleCopyPolicy}
                className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedPolicy ? "Copied" : "Copy"}</span>
              </button>
              <pre className="pr-14 whitespace-pre-wrap">{OCI_POLICY_SNIPPET}</pre>
            </div>
          </div>

          {/* Permission Verification Checklist */}
          <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-neutral-950 text-sm">
                API Permission & Health Checks
              </h3>
              <button
                type="button"
                onClick={onToggleMissingPerm}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {simulateMissingPerm
                  ? "Restore Full Permissions"
                  : "Simulate Missing Permission"}
              </button>
            </div>

            <div className="space-y-2">
              {permissions.map((perm) => {
                const isSimulatedMissing =
                  simulateMissingPerm && perm.id === "perm-1";
                const effectiveStatus = isSimulatedMissing
                  ? "missing"
                  : perm.status;
                return (
                  <div
                    key={perm.id}
                    className={clsx(
                      "p-3 rounded-xl border text-xs space-y-1",
                      effectiveStatus === "granted"
                        ? "bg-emerald-50/40 border-emerald-200/70"
                        : effectiveStatus === "missing"
                        ? "bg-red-50/70 border-red-200"
                        : "bg-amber-50/50 border-amber-200/70"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-neutral-900">
                        {perm.resource}
                      </span>
                      {effectiveStatus === "granted" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      ) : effectiveStatus === "missing" ? (
                        <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-neutral-600">
                      {perm.permission}
                    </p>
                    <p className="text-neutral-600">
                      {isSimulatedMissing
                        ? "404 NotAuthorizedOrNotFound: Missing 'inspect users in tenancy'. Dependent tests will report Inconclusive."
                        : perm.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: auditmee Credential Vault Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleValidateAndConnect}
            className="bg-white rounded-2xl p-5 sm:p-6 plate-card space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center flex-shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-neutral-950 text-base">
                    OCI API Credentials (Mock Vault)
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Mock Vault · Production encryption not implemented
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" />
                  Mock Vault
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                  Read-Only Scope
                </span>
              </div>
            </div>

            {/* Credential Validation & Encryption Summary */}
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="font-semibold text-neutral-900">
                  Demo Connection:{" "}
                  <span
                    className={clsx(
                      status === "connected"
                        ? "text-emerald-700"
                        : status === "degraded"
                        ? "text-amber-700"
                        : "text-red-700"
                    )}
                  >
                    {status === "connected"
                      ? "Connected"
                      : status === "degraded"
                      ? "Degraded (Permission Warning)"
                      : "Disconnected"}
                  </span>
                </div>
                <div className="text-neutral-500">
                  Simulated validation only; credentials are not sent to OCI
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRotateCredential}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Replace / Rotate</span>
                </Button>
                {status !== "not_configured" && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleDisconnect}
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>Disconnect</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Tenancy OCID"
                  value={credentials.tenancyOcid}
                  onChange={(e) =>
                    setCredentials({ ...credentials, tenancyOcid: e.target.value })
                  }
                  placeholder="ocid1.tenancy.oc1..aaaaaaa..."
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="User OCID"
                  value={credentials.userOcid}
                  onChange={(e) =>
                    setCredentials({ ...credentials, userOcid: e.target.value })
                  }
                  placeholder="ocid1.user.oc1..aaaaaaa..."
                  required
                />
              </div>

              <Input
                label="API Key Fingerprint"
                value={credentials.fingerprint}
                onChange={(e) =>
                  setCredentials({ ...credentials, fingerprint: e.target.value })
                }
                placeholder="4b:8e:19:c3:..."
                required
              />

              <div className="w-full flex flex-col gap-1.5">
                <label
                  htmlFor="oci-region"
                  className="text-sm font-semibold text-neutral-800"
                >
                  Home Region
                </label>
                <select
                  id="oci-region"
                  value={credentials.region}
                  onChange={(e) =>
                    setCredentials({ ...credentials, region: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3.5 text-base sm:text-sm text-neutral-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="us-ashburn-1">us-ashburn-1 (US East)</option>
                  <option value="us-phoenix-1">us-phoenix-1 (US West)</option>
                  <option value="eu-frankfurt-1">eu-frankfurt-1 (Germany)</option>
                  <option value="uk-london-1">uk-london-1 (UK South)</option>
                  <option value="ap-mumbai-1">ap-mumbai-1 (India West)</option>
                </select>
              </div>

              {/* Masked Credential Input or PEM File Upload */}
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label
                  htmlFor="oci-private-key-masked"
                  className="text-sm font-semibold text-neutral-800"
                >
                  API Signing Private Key (Encrypted Vault Credential)
                </label>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      id="oci-private-key-masked"
                      type="password"
                      value={credentials.privateKeyMasked}
                      onChange={(e) =>
                        setCredentials({
                          ...credentials,
                          privateKeyMasked: e.target.value,
                        })
                      }
                      placeholder={
                        isRotating
                          ? "Paste new masked secret or upload .pem file..."
                          : "Stored securely in auditmee Credential Vault"
                      }
                      className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-base sm:text-sm font-mono text-neutral-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pem,.key"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload .pem Key</span>
                  </Button>
                </div>

                <p className="text-xs text-neutral-500">
                  Demo only: file name is captured; key contents are not uploaded or processed.
                </p>

                {credentials.privateKeyFileName && (
                  <div className="flex items-center gap-1.5 text-xs text-neutral-600">
                    <FileKey2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Selected key file:{" "}
                      <strong className="font-mono">
                        {credentials.privateKeyFileName}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-neutral-100">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isValidating}
              >
                <RefreshCw className="w-4 h-4" />
                <span>Validate & Sync OCI</span>
              </Button>

              <Button
                type="button"
                variant="accent"
                size="md"
                onClick={onProceedToDiscover}
              >
                <span>Next: Discover & Map Data</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
