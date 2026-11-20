
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  House,
  History,
} from "lucide-react";

const workspaceLinks = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Predict Price", href: "/predict", icon: House },
  { label: "Prediction History", href: "/history", icon: History },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <div className="brand-icon">
          <House size={39} strokeWidth={1.8} />
        </div>
        <div className="brand-name">AMES PROPERTY</div>
        <div className="brand-subtitle">INTELLIGENCE</div>
      </Link>

      <div className="sidebar-divider" />

      <div className="sidebar-section">
        <p className="sidebar-heading">WORKSPACE</p>

        <nav className="sidebar-nav">
          {workspaceLinks.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${active ? "active" : ""}`}
              >
                <Icon size={20} strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-promo">
        <div className="promo-illustration">
          <House size={62} strokeWidth={1} />
        </div>
        <h3>Smarter Decisions.</h3>
        <h3>Stronger Investments.</h3>
        <p>
          Explore property values with data-driven price predictions.
        </p>
      </div>

      <div className="sidebar-footer">
        <p>AMES HOUSING PROJECT</p>
        <span>Version 1.0.0</span>
      </div>
    </aside>
  );
}
