import type { ReactNode } from "react";
import "./globals.css";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Discovery Studio",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Footer />
      </body>
    </html>
  );
}
