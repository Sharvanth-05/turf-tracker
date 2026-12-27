import Image from "next/image";
import Link from "next/link";
import { BiSolidCricketBall } from "react-icons/bi";
import HomeShowcase from "@/components/pages/HomeShowcase";
import { cookie } from "@/helpers/fonts";

export default function Home() {
  return (
    <section className="relative isolate flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden px-4 pt-24 pb-24 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden bg-neutral-950"
      >
        <Image
          src="/images/bg.png"
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Top (just below header, inside the dark area): Logo, Title & Subtitle (always white) */}
      <div className="mt-2 flex flex-col items-center">
        <Image
          src="/images/logo.png"
          alt="Turf Tracker logo"
          width={80}
          height={80}
          className="mb-1.5 size-16 rounded-2xl border border-neutral-800 bg-neutral-100 object-contain p-1 inset-shadow-[0_0_15px] inset-shadow-neutral-900/60 sm:size-20"
        />
        <h1
          className={`${cookie.className} text-5xl tracking-wide text-white sm:text-6xl`}
        >
          TurF Tracker
        </h1>
        <p className="-mt-2 text-sm font-medium text-white/80 sm:text-base">
          Tracking stats that everyone thinks of
        </p>
      </div>

      {/* Middle Showcase: Cap Holder Avatars + Live Score Trend Graph */}
      <HomeShowcase />

      {/* Start a Match Button (no border) just above the bottom nav bar */}
      <Link
        href="/match"
        className="flex items-center gap-2 rounded-2xl bg-black px-5 py-3 text-base font-semibold text-neutral-200 inset-shadow-[0_0_10px] inset-shadow-neutral-300 transition-transform duration-200 active:scale-90 dark:bg-white dark:text-neutral-900 dark:inset-shadow-neutral-700"
      >
        <BiSolidCricketBall className="size-5 shrink-0 text-lime-300/90 dark:text-lime-600" />
        <span>Start a Match</span>
      </Link>
    </section>
  );
}
