"use client";

import React, { useState, useEffect, useCallback } from "react";
import { QuickActionModal, type QuickActionTab } from "./QuickActionModal";

export function QuickActionLauncher() {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<QuickActionTab>("shopping");

  const openModal = useCallback((targetTab: QuickActionTab = "shopping") => {
    setTab(targetTab);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    const handleCustomOpen = (e: CustomEvent<{ tab?: QuickActionTab }>) => {
      openModal(e.detail?.tab || "shopping");
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hane:open-quick-action" as any, handleCustomOpen);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hane:open-quick-action" as any, handleCustomOpen);
    };
  }, [openModal]);

  return (
    <QuickActionModal
      isOpen={isOpen}
      onClose={closeModal}
      initialTab={tab}
    />
  );
}

export function triggerQuickAction(tab: QuickActionTab = "shopping") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("hane:open-quick-action", { detail: { tab } })
    );
  }
}
