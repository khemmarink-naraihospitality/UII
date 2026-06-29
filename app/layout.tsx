import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ถอดเสียง MP3 เป็นข้อความ",
  description: "เครื่องมือถอดเสียง MP3/WAV/M4A เป็นข้อความและไฟล์ SRT ฟรี",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className="dark">
      <body>{children}</body>
    </html>
  );
}
