
"use client";

import { usePathname } from "next/navigation";
import { ChevronDown, CircleCheck } from "lucide-react";

const pageNames: Record<string, string> = {
  "/": "Dashboard",
  "/predict": "Predict Price",
  "/history": "Prediction History",
  "/model": "Model Performance",
  "/about": "About Project",
};

export default function Header() {
  const pathname = usePathname();
  const currentPage = pageNames[pathname] || "Dashboard";

  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>Workspace</span>
        <span className="breadcrumb-separator">›</span>
        <strong>{currentPage}</strong>
      </div>

      <div className="topbar-right">
        <div className="system-status">
          <CircleCheck size={15} />
          <span>System Ready</span>
        </div>

        <button className="profile-button" aria-label="User profile">
          <span>AP</span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}
