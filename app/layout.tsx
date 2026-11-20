
import type { Metadata } from "next";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "AMES Property Intelligence",
  description: "Data-driven residential property price prediction.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <Sidebar />
          <div className="main-shell">
            <Header />
            <main className="page-content">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
