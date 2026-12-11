import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "اسمع مهري",
  description: "تطبيق زواج إسلامي مبني على التوافق الحقيقي",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
