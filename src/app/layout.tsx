import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LifeOsProvider } from "@/context/LifeOsContext";

export const metadata: Metadata = {
  title: "LifeOS — DREAM 2027 Couple Goal & Life Tracker",
  description:
    "Aplikasi web pribadi pasangan untuk merencanakan, melacak, dan mengevaluasi target tahun 2027 berdasarkan motto DREAM (Discipline, Routine, Education, Action, Mentality).",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LifeOS",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#6366f1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <LifeOsProvider>{children}</LifeOsProvider>
      </body>
    </html>
  );
}
