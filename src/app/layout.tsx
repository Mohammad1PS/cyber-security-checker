import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "فاحص الأمان السيبراني | Cyber Security Checker",
  description: "تحقق من كلمات المرور وعناوين البريد الإلكتروني من الاختراقات المعروفة. خدمة أمنية سيبرانية احترافية.",
  keywords: ["أمان سيبراني", "كلمة المرور", "اختراق", "HIBP", "فحص الأمان"],
  authors: [{ name: "Cyber Security Team" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
