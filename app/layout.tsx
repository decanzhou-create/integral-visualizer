import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Noto_Serif_SC } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-math",
  display: "swap",
});

const notoSerif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-serif-sc",
  display: "swap",
});

export const metadata: Metadata = {
  title: "积分 3D 可视化 | Integral Visualizer",
  description: "高等数学二重/三重积分 3D 交互式可视化学习工具 — 直观理解积分的几何意义",
  metadataBase: new URL("https://integral-visualizer.vercel.app"),
  openGraph: {
    title: "积分 3D 可视化 | Integral Visualizer",
    description: "高等数学二重/三重积分 3D 交互式可视化学习工具",
    type: "website",
    locale: "zh_CN",
    siteName: "积分 3D 可视化",
  },
  twitter: {
    card: "summary_large_image",
    title: "积分 3D 可视化 | Integral Visualizer",
    description: "高等数学二重/三重积分 3D 交互式可视化学习工具",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`antialiased ${cormorant.variable} ${notoSerif.variable}`}>
        {children}
      </body>
    </html>
  );
}
