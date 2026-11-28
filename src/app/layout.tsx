import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ForgeLab — Engineering, built for what's next",
  description: "Discover robotics, IoT, and software engineering projects built by independent engineering teams.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
