import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-context";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Agentic Placement Intelligence Platform",
  description:
    "Multi-tenant evidence-based placement intelligence platform for Students, Colleges, and Companies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-[100dvh] bg-background font-sans text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
