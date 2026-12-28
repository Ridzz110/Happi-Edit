import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Happy Edit",
  description: "A lightweight collaborative document editor",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
