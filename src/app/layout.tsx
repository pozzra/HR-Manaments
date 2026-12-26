import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Khmer } from "next/font/google";
import "./globals.css";
import { HRStoreProvider } from "@/lib/hr-store";
import { AdminShell } from "@/components/admin/AdminShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const notoKhmer = Noto_Sans_Khmer({
  variable: "--font-khmer",
  subsets: ["khmer"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HR Management Admin v1.0",
  description:
    "Modern HR Management Admin Dashboard for managing all data in the Kotlin/Android mobile app.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoKhmer.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F5F7FB] text-slate-900 font-sans">
        <HRStoreProvider>
          <AdminShell>{children}</AdminShell>
        </HRStoreProvider>
      </body>
    </html>
  );
}
