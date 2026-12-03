import type { Metadata } from "next";
import { Inter, Montserrat, Noto_Sans_KR } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500"], display: "swap" });
const notoSansKR = Noto_Sans_KR({ variable: "--font-noto-kr", weight: ["400", "500"], preload: false, display: "swap" });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: "600", display: "swap" });

export const metadata: Metadata = {
  title: "한국어 TTS - 텍스트를 음성으로 변환",
  description: "ElevenLabs를 활용한 한국어 텍스트 음성 변환 서비스",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${inter.variable} ${notoSansKR.variable} ${montserrat.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <header className="sticky top-0 z-10 border-b border-border-soft bg-background">
          <div className="gqai-container flex min-h-16 items-center">
            <Link href="/" aria-label="GQAI TTS" className="inline-flex min-h-11 items-center gap-3 rounded-control md:gap-4">
              <Image
                src="/brand/gqai.svg"
                alt=""
                width={2172}
                height={724}
                unoptimized
                className="h-auto w-[95px] shrink-0 md:w-[110px]"
              />
              <span aria-hidden="true" className="h-[18px] w-px bg-border-strong md:h-5" />
              <span className="whitespace-nowrap font-brand text-[16.94px] leading-[18px] font-semibold md:text-[19.36px] md:leading-5">TTS</span>
            </Link>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
