"use client";

import React, { useEffect, useState } from "react";
import { AuditmeeBrand } from "@/components/ui/AuditmeeBrand";
import { Button } from "@/components/ui/Button";
import { AppTab, IntegrationStatus } from "@/lib/types";
import { useBackStackOverlay } from "@/lib/back-stack";
import {
  LayoutDashboard,
  Plug,
  GitCompare,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  Menu,
  X,
  Play,
  Download,
  CheckCircle2,
  AlertTriangle,
  Bell,
} from "lucide-react";
import clsx from "clsx";

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  integrationStatus: IntegrationStatus;
  activeFramework: "SOC 2 Type II" | "ISO 27001";
  setActiveFramework: (fw: "SOC 2 Type II" | "ISO 27001") => void;
  onRunAllTests: () => void;
  onExportEvidence: () => void;
  unapprovedAiCount: number;
  failedTestsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  integrationStatus,
  activeFramework,
  setActiveFramework,
  onRunAllTests,
  onExportEvidence,
  unapprovedAiCount,
  failedTestsCount,
}) => {
  const [showFrameworkMenu, setShowFrameworkMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Hook overlays into browser back stack
  useBackStackOverlay(isMobileDrawerOpen, () => setIsMobileDrawerOpen(false), "mobile-drawer");
  useBackStackOverlay(showFrameworkMenu, () => setShowFrameworkMenu(false), "framework-menu");
  useBackStackOverlay(showUserMenu, () => setShowUserMenu(false), "user-menu");
  useBackStackOverlay(showNotifications, () => setShowNotifications(false), "notifications-menu");

  // Lock body scroll & prevent overscroll chaining while mobile drawer is open (matching portfolio Nav)
  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, [isMobileDrawerOpen]);

  // Close mobile drawer on Escape or resize to lg+ (>= 1024px)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMobileDrawerOpen) {
        setIsMobileDrawerOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024 && isMobileDrawerOpen) {
        setIsMobileDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isMobileDrawerOpen]);

  const navigationTabs: {
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
      { id: "overview", label: "Overview", shortLabel: "Overview", icon: LayoutDashboard },
      { id: "connect", label: "1. Connect Cloud", shortLabel: "Connect", icon: Plug },
      { id: "discover", label: "2. Discover & Map", shortLabel: "Map Data", icon: GitCompare },
      { id: "tests", label: "3. Test Builder", shortLabel: "Tests", icon: Sparkles },
      { id: "evidence", label: "4. Evidence & Runs", shortLabel: "Evidence", icon: ShieldCheck },
    ];

  const frameworks: {
    name: "SOC 2 Type II" | "ISO 27001";
    status: "Active" | "Planned (Next Year)";
  }[] = [
      { name: "SOC 2 Type II", status: "Active" },
      { name: "ISO 27001", status: "Planned (Next Year)" },
    ];

  const alertCount = unapprovedAiCount + failedTestsCount;

  return (
    <>
      <header className="h-14 border-b border-neutral-200 bg-white px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 select-none">
        {/* Left: Brand + Framework Switcher + Desktop Nav */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="cursor-pointer flex items-center focus:outline-none"
            >
              <AuditmeeBrand size="lg" />
            </button>

            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide bg-neutral-100 text-neutral-700 border border-neutral-200">
              Custom Connect
            </span>

            <div className="h-4 w-px bg-neutral-200 mx-0.5 hidden sm:block" />

            {/* Framework Switcher */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setShowFrameworkMenu(!showFrameworkMenu);
                  setShowUserMenu(false);
                }}
                className="flex items-center gap-1.5 text-sm font-semibold px-2.5 py-1.5 rounded-lg hover:bg-neutral-100 text-neutral-800 transition-colors"
              >
                <span className="line-clamp-1 max-w-[130px]">{activeFramework}</span>
                <ChevronDown
                  className={clsx(
                    "w-4 h-4 text-neutral-400 flex-shrink-0 transition-transform duration-150",
                    showFrameworkMenu && "rotate-180 text-neutral-700"
                  )}
                />
              </button>

              {showFrameworkMenu && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowFrameworkMenu(false)}
                  />
                  <div className="absolute top-full left-0 mt-1 w-64 bg-white rounded-xl shadow-[0px_10px_38px_rgba(0,0,0,0.12),0px_3px_10px_rgba(0,0,0,0.06)] border border-neutral-100 py-2 z-40 animate-in fade-in zoom-in-95">
                    <div className="px-3.5 pb-1.5">
                      <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                        Compliance Scope
                      </span>
                    </div>
                    <div className="px-1.5 space-y-0.5">
                      {frameworks.map((fw) => (
                        <button
                          key={fw.name}
                          type="button"
                          disabled={fw.status !== "Active"}
                          onClick={() => {
                            if (fw.status === "Active") {
                              setActiveFramework(fw.name);
                              setShowFrameworkMenu(false);
                            }
                          }}
                          className={clsx(
                            "w-full text-left px-3 py-2 text-sm rounded-lg flex items-center justify-between transition-colors",
                            fw.status !== "Active"
                              ? "opacity-60 cursor-not-allowed text-neutral-500"
                              : fw.name === activeFramework
                                ? "bg-blue-50 text-blue-700 font-semibold"
                                : "hover:bg-neutral-50 text-neutral-700"
                          )}
                        >
                          <span>{fw.name}</span>
                          {fw.status === "Active" && fw.name === activeFramework ? (
                            <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0" />
                          ) : (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
                              {fw.status}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 px-3.5 border-t border-neutral-100 text-xs text-neutral-500">
                      Acme Cloud Inc. • 40 SaaS Tools
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Center: Desktop Tabs (Visible on lg+, horizontally scrollable like portfolio Nav) */}
          <div className="hidden lg:flex shrink min-w-0 items-center overflow-hidden">
            <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 shrink min-w-0">
              {navigationTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      "flex shrink-0 items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap",
                      isActive
                        ? "bg-neutral-100 text-neutral-950 font-semibold"
                        : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50"
                    )}
                  >
                    <Icon
                      className={clsx(
                        "w-4 h-4 flex-shrink-0",
                        tab.id === "tests" && "text-blue-600"
                      )}
                    />
                    <span className="line-clamp-1">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Right: Demo Indicator + Notifications + User Profile + Mobile Hamburger */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          <span
            className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap"
            title="Simulated prototype using mocked OCI & HRIS data"
          >
            DEMO ENVIRONMENT
          </span>
          {/* OCI Health Pill (sm+) */}
          {/* <button
            type="button"
            onClick={() => setActiveTab("connect")}
            className={clsx(
              "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors",
              integrationStatus === "connected"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                : integrationStatus === "degraded"
                  ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                  : "bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200"
            )}
          >
            <span
              className={clsx(
                "w-1.5 h-1.5 rounded-full",
                integrationStatus === "connected"
                  ? "bg-emerald-500"
                  : integrationStatus === "degraded"
                    ? "bg-amber-500"
                    : "bg-neutral-400"
              )}
            />
            <span>
              OCI:{" "}
              {integrationStatus === "connected"
                ? "Healthy"
                : integrationStatus === "degraded"
                  ? "Degraded"
                  : "Setup"}
            </span>
          </button> */}

          {/* Notifications Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowFrameworkMenu(false);
                setShowUserMenu(false);
              }}
              className="relative p-2 text-neutral-600 hover:text-neutral-950 rounded-lg hover:bg-neutral-100 transition-colors flex-shrink-0"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 flex-shrink-0" />
              {alertCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowNotifications(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-72 sm:w-80 bg-white rounded-xl shadow-[0px_10px_38px_rgba(0,0,0,0.12),0px_3px_10px_rgba(0,0,0,0.06)] border border-neutral-100 py-2.5 z-40 animate-in fade-in zoom-in-95">
                  <div className="px-3.5 pb-2 border-b border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                      Notifications ({alertCount})
                    </span>
                  </div>

                  <div className="p-2 space-y-1.5">
                    {alertCount === 0 ? (
                      <p className="text-xs text-neutral-500 px-2 py-3 text-center">
                        All caught up! No pending reviews or findings.
                      </p>
                    ) : (
                      <>
                        {failedTestsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              setActiveTab("evidence");
                            }}
                            className="w-full text-left p-2.5 rounded-lg hover:bg-red-50/70 transition-colors flex items-start gap-2.5"
                          >
                            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-neutral-900">
                                {failedTestsCount} Compliance Test(s) Failed
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Review findings and evidence in Step 4.
                              </p>
                            </div>
                          </button>
                        )}
                        {unapprovedAiCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              setActiveTab("discover");
                            }}
                            className="w-full text-left p-2.5 rounded-lg hover:bg-purple-50/70 transition-colors flex items-start gap-2.5"
                          >
                            <Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-neutral-900">
                                {unapprovedAiCount} AI Mapping Suggestion(s)
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Review and approve field mappings in Step 2.
                              </p>
                            </div>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="h-4 w-px bg-neutral-200 hidden lg:block" />

          {/* User Profile (Desktop lg+) */}
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowFrameworkMenu(false);
              }}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-neutral-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                SS
              </div>
              <span className="hidden xl:inline text-sm font-medium text-neutral-800 line-clamp-1 max-w-[120px]">
                Sourabh Sharma
              </span>
              <ChevronDown
                className={clsx(
                  "w-3.5 h-3.5 text-neutral-400 flex-shrink-0 transition-transform",
                  showUserMenu && "rotate-180"
                )}
              />
            </button>

            {showUserMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowUserMenu(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-60 bg-white rounded-xl shadow-[0px_10px_38px_rgba(0,0,0,0.12),0px_3px_10px_rgba(0,0,0,0.06)] border border-neutral-100 py-2.5 z-40 animate-in fade-in zoom-in-95">
                  <div className="px-3.5 py-1.5">
                    <p className="text-sm font-semibold text-neutral-900">
                      Sourabh Sharma
                    </p>
                    <p className="text-xs text-neutral-500">
                      Security & GRC Lead • Acme Cloud
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700 font-semibold">
                        GRC Admin
                      </span>
                      <span className="text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded font-semibold">
                        Rule Approver
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Mobile Drawer Toggle Button (< lg) */}
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            className="lg:hidden p-2 text-neutral-700 hover:text-neutral-950 rounded-lg hover:bg-neutral-100 transition-colors flex-shrink-0"
            aria-label="Open mobile menu"
          >
            <Menu className="w-5 h-5 flex-shrink-0" />
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Slide-in Drawer (< lg) matching plate-frontend */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end lg:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-hidden="true"
          />

          <div className="fixed top-0 bottom-0 right-0 w-full max-w-xs bg-white h-full max-h-[100dvh] pt-[max(0px,env(safe-area-inset-top))] pb-[max(0px,env(safe-area-inset-bottom))] flex flex-col shadow-[0px_0px_30px_rgba(0,0,0,0.2)] z-10 animate-in slide-in-from-right duration-200 overscroll-contain">
            {/* Drawer Header */}
            <div className="p-4 border-b border-neutral-100 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-2">
                <AuditmeeBrand size="lg" />
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700">
                  Custom Connect
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 flex-shrink-0 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5 flex-shrink-0" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 flex flex-col gap-5">
              {/* Quick Actions */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider px-1">
                  Quick Actions
                </span>

                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    onRunAllTests();
                    setIsMobileDrawerOpen(false);
                  }}
                  className="w-full justify-start gap-3 shadow-[0px_0px_20px_rgba(0,0,0,0.08)]"
                >
                  <Play className="w-4 h-4 text-white flex-shrink-0" />
                  <span className="font-semibold">Run All Active Tests</span>
                </Button>

                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    onExportEvidence();
                    setIsMobileDrawerOpen(false);
                  }}
                  className="w-full justify-start gap-3"
                >
                  <Download className="w-4 h-4 text-neutral-700 flex-shrink-0" />
                  <span className="font-semibold">Export Evidence Bundle</span>
                </Button>
              </div>

              {/* Navigation Tabs */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider px-1">
                  Workflow
                </span>

                {navigationTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsMobileDrawerOpen(false);
                      }}
                      className={clsx(
                        "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left",
                        isActive
                          ? "bg-neutral-900 text-white font-semibold shadow-[0px_0px_20px_rgba(0,0,0,0.12)]"
                          : "text-neutral-700 hover:bg-neutral-100"
                      )}
                    >
                      <Icon
                        className={clsx(
                          "w-4 h-4 flex-shrink-0",
                          isActive ? "text-white" : "text-neutral-500"
                        )}
                      />
                      <span className="line-clamp-1">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compliance Scope */}
              <div className="flex flex-col gap-2 pt-2 border-t border-neutral-100">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider px-1">
                  Compliance Scope
                </span>
                <div className="flex flex-col gap-1">
                  {frameworks.map((fw) => (
                    <button
                      key={fw.name}
                      type="button"
                      disabled={fw.status !== "Active"}
                      onClick={() => {
                        if (fw.status === "Active") {
                          setActiveFramework(fw.name);
                          setIsMobileDrawerOpen(false);
                        }
                      }}
                      className={clsx(
                        "w-full text-left px-3 py-2 text-sm rounded-lg flex items-center justify-between transition-colors",
                        fw.status !== "Active"
                          ? "opacity-60 cursor-not-allowed text-neutral-500"
                          : fw.name === activeFramework
                            ? "bg-blue-50 text-blue-700 font-semibold"
                            : "hover:bg-neutral-50 text-neutral-700"
                      )}
                    >
                      <span>{fw.name}</span>
                      {fw.status === "Active" && fw.name === activeFramework ? (
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      ) : (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
                          {fw.status}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Health Summary */}
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {integrationStatus === "connected" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-neutral-800">
                    OCI Connector: {integrationStatus === "connected" ? "Healthy" : integrationStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-neutral-100 bg-neutral-50/60 flex items-center gap-3 shrink-0 mt-auto">
              <div className="w-8 h-8 rounded-full bg-neutral-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                SS
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-neutral-900 truncate">
                  Sourabh Sharma
                </p>
                <p className="text-xs text-neutral-500 truncate">
                  Security & GRC Lead • Acme Cloud
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
