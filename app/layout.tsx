import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "متجري الإلكتروني",
  description: "واجهة متجر إلكتروني مبنية بـ Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
