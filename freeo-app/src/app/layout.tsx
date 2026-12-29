import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Toaster from "@/components/Toaster";

export const metadata: Metadata = {
  title: "Freeo - Give what you don't need. Take what you do.",
  description: "Give away things gathering dust at home and discover what you really need—for free, nearby.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col bg-background">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="bg-white mt-8 border-t border-border py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-text-muted">
            <p>&copy; 2026 Freeo. Give what you don&apos;t need. Take what you do.</p>
          </div>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
