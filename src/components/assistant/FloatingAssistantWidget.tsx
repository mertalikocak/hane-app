"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { HaneAsistanView } from "@/components/assistant/HaneAsistanView";
import { CloseIcon } from "@/components/ui/Icons";

function RobotIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3" />
      <circle cx="12" cy="2.5" r="1" fill="currentColor" stroke="none" />
      <rect x="4" y="6" width="16" height="13" rx="4" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2 12h2M20 12h2" />
      <circle cx="9.25" cy="11.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="14.75" cy="11.5" r="1.25" fill="currentColor" stroke="none" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 15.25h5" />
    </svg>
  );
}

export function FloatingAssistantWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Asistan sayfasındayken zaten tam ekran chat açık olduğu için yüzen butonu gizle
  if (pathname === "/asistan") {
    return null;
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed left-3 right-3 sm:right-auto sm:w-[420px] md:w-[450px] lg:left-[272px] bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-[60] h-[min(74dvh,620px)] animate-in fade-in slide-in-from-bottom-3 duration-150"
          role="dialog"
          aria-label="Hane Asistan Sohbeti"
        >
          <HaneAsistanView variant="widget" onClose={() => setIsOpen(false)} />
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`fixed left-4 lg:left-[272px] bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-[45] flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg border transition-all duration-150 cursor-pointer active:scale-95 ${
          isOpen
            ? "bg-surface text-foreground border-border-strong hover:bg-surface-raised"
            : "bg-primary text-primary-foreground border-primary/20 hover:opacity-95 hover:scale-105"
        }`}
        aria-label={isOpen ? "Hane Asistanı kapat" : "Hane Asistanı aç"}
        aria-expanded={isOpen}
        title={isOpen ? "Hane Asistanı kapat" : "Hane Asistan"}
      >
        {isOpen ? (
          <CloseIcon className="w-5 h-5" />
        ) : (
          <RobotIcon className="w-6 h-6" />
        )}
      </button>
    </>
  );
}
