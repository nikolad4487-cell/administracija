import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "AdminPoint 360", description: "Samostalna poslovna platforma" };
export default function Layout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="hr"><body>{children}</body></html>; }
