import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NIMechE-NSF | University of Jos Chapter",
    template: "%s | NIMechE-NSF UNIJOS",
  },
  description:
    "The digital home of the NIMechE-NSF University of Jos Chapter. Connect, learn, explore academic resources and stay involved in the engineering community.",
  applicationName: "NIMechE-NSF UNIJOS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
