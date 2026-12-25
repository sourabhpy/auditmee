"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { AppTab } from "./types";

interface OverlayEntry {
  id: string;
  close: () => void;
}

interface BackStackContextType {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  registerOverlay: (id: string, close: () => void) => () => void;
  goBack: () => void;
  canGoBack: boolean;
  stackDepth: number;
}

const BackStackContext = createContext<BackStackContextType | undefined>(
  undefined
);

export function BackStackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeTab, setActiveTabState] = useState<AppTab>("overview");
  const tabHistoryRef = useRef<AppTab[]>(["overview"]);
  const overlaysRef = useRef<OverlayEntry[]>([]);
  const isProgrammaticBackRef = useRef(false);
  const isPopstateHandlingRef = useRef(false);
  const [stackDepth, setStackDepth] = useState(0);

  const updateStackDepth = useCallback(() => {
    setStackDepth(
      overlaysRef.current.length + (tabHistoryRef.current.length - 1)
    );
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const currentState = window.history.state;
      if (!currentState || currentState.auditmeeApp !== true) {
        window.history.replaceState(
          {
            ...(currentState && typeof currentState === "object"
              ? currentState
              : {}),
            auditmeeApp: true,
            auditmeeType: "tab",
            tab: "overview",
            index: 0,
          },
          "",
          window.location.href
        );
      }
    } catch (err) {
      console.warn("Backstack init replaceState skipped:", err);
    }

    const handlePopState = (e: PopStateEvent) => {
      if (isProgrammaticBackRef.current) {
        isProgrammaticBackRef.current = false;
        updateStackDepth();
        return;
      }

      isPopstateHandlingRef.current = true;

      try {
        // 1. If any overlay (modal, drawer, popover) is open, close the topmost one
        if (overlaysRef.current.length > 0) {
          const topOverlay = overlaysRef.current.pop();
          if (topOverlay) {
            topOverlay.close();
          }
          updateStackDepth();
          return;
        }

        // 2. Otherwise, navigate to the previous tab in history
        if (tabHistoryRef.current.length > 1) {
          tabHistoryRef.current.pop();
          const previousTab =
            tabHistoryRef.current[tabHistoryRef.current.length - 1];
          setActiveTabState(previousTab);
          updateStackDepth();
          return;
        }

        // 3. Fallback: if browser state has a tab specified
        if (
          e.state &&
          e.state.auditmeeApp &&
          e.state.auditmeeType === "tab" &&
          e.state.tab
        ) {
          setActiveTabState(e.state.tab);
          tabHistoryRef.current = [e.state.tab];
          updateStackDepth();
        }
      } finally {
        isPopstateHandlingRef.current = false;
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [updateStackDepth]);

  const setActiveTab = useCallback(
    (newTab: AppTab) => {
      setActiveTabState((prevTab) => {
        if (prevTab === newTab) return prevTab;

        const history = tabHistoryRef.current;
        if (history[history.length - 1] !== newTab) {
          history.push(newTab);
          if (typeof window !== "undefined") {
            try {
              const currentState = window.history.state;
              window.history.pushState(
                {
                  ...(currentState && typeof currentState === "object"
                    ? currentState
                    : {}),
                  auditmeeApp: true,
                  auditmeeType: "tab",
                  tab: newTab,
                  depth: history.length,
                },
                "",
                window.location.href
              );
            } catch (err) {
              console.warn("Backstack tab pushState skipped:", err);
            }
          }
        }

        updateStackDepth();
        return newTab;
      });
    },
    [updateStackDepth]
  );

  const registerOverlay = useCallback(
    (id: string, close: () => void) => {
      if (typeof window === "undefined") {
        return () => {};
      }

      const entry: OverlayEntry = { id, close };
      overlaysRef.current.push(entry);

      try {
        const currentState = window.history.state;
        window.history.pushState(
          {
            ...(currentState && typeof currentState === "object"
              ? currentState
              : {}),
            auditmeeApp: true,
            auditmeeType: "overlay",
            overlayId: id,
            depth: overlaysRef.current.length,
          },
          "",
          window.location.href
        );
      } catch (err) {
        console.warn("Backstack overlay pushState skipped:", err);
      }
      updateStackDepth();

      return () => {
        const index = overlaysRef.current.findIndex((o) => o === entry);
        if (index !== -1) {
          overlaysRef.current.splice(index, 1);
          updateStackDepth();

          if (!isPopstateHandlingRef.current) {
            try {
              if (
                typeof window !== "undefined" &&
                window.history.state &&
                window.history.state.auditmeeApp === true &&
                window.history.state.auditmeeType === "overlay" &&
                window.history.state.overlayId === id
              ) {
                isProgrammaticBackRef.current = true;
                window.history.back();
              }
            } catch (err) {
              console.warn("Backstack overlay history rollback skipped:", err);
            }
          }
        }
      };
    },
    [updateStackDepth]
  );

  const goBack = useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.back();
    }
  }, []);

  const canGoBack = stackDepth > 0;

  return (
    <BackStackContext.Provider
      value={{
        activeTab,
        setActiveTab,
        registerOverlay,
        goBack,
        canGoBack,
        stackDepth,
      }}
    >
      {children}
    </BackStackContext.Provider>
  );
}

export function useBackStack() {
  const context = useContext(BackStackContext);
  if (!context) {
    return {
      activeTab: "overview" as AppTab,
      setActiveTab: () => {},
      registerOverlay: () => () => {},
      goBack: () => {
        if (typeof window !== "undefined") window.history.back();
      },
      canGoBack: false,
      stackDepth: 0,
    };
  }
  return context;
}

/**
 * Convenience hook for modals, drawers, and overlay menus to automatically hook into back stack.
 */
export function useBackStackOverlay(
  isOpen: boolean,
  onClose: () => void,
  id: string = "overlay"
) {
  const { registerOverlay } = useBackStack();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const unregister = registerOverlay(id, () => {
      onCloseRef.current();
    });

    return () => {
      unregister();
    };
  }, [isOpen, id, registerOverlay]);
}
