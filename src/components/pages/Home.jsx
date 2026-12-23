import Image from "next/image";
import Link from "next/link";
import { BiSolidCricketBall } from "react-icons/bi";
import { cookie } from "@/helpers/fonts";

export default function Home() {
  return (
    <section className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-4 pt-20 pb-20 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden bg-white dark:bg-neutral-900"
      >
        <Image
          src="/images/common-background.png"
          alt=""
          fill
          sizes="100vw"
          className="origin-bottom scale-[1.50] object-contain object-bottom sm:scale-100 md:object-cover"
        />
      </div>

      <div className="flex flex-col items-center">
        <Image
          src="/images/logo.png"
          alt="Turf Tracker logo"
          width={80}
          height={80}
          className="mb-1 size-16 object-contain sm:size-20 border border-neutral-300 p-1 inset-shadow-[0_0_15px] inset-shadow-neutral-400 rounded-2xl bg-black dark:border-neutral-800 dark:bg-neutral-100 dark:inset-shadow-neutral-900/60"
        />
        <h1
          className={`${cookie.className} text-5xl tracking-wide text-neutral-900 sm:text-6xl dark:text-white`}
        >
          TurF Tracker
        </h1>
        <p className="-mt-2.5 text-sm font-medium text-neutral-600 sm:text-base dark:text-neutral-400">
          Tracking stats that everyone thinks of
        </p>
      </div>

      <div className="relative aspect-square w-full max-w-85 mask-radial-from-15% sm:max-w-100">
        <Image
          src="/images/hero.png"
          alt="Isometric turf pitch with a batsman and wickets"
          fill
          preload
          fetchPriority="high"
          sizes="(max-width: 640px) 100vw, 400px"
          className="pointer-events-none select-none object-contain"
        />
      </div>

      <Link
        href="/match"
        className="flex items-center gap-2 rounded-2xl border-2 dark:border-neutral-900 dark:bg-white dark:text-neutral-900 border-neutral-100 bg-black p-3 text-base font-semibold text-neutral-200 inset-shadow-[0_0_10px] dark:inset-shadow-neutral-700 inset-shadow-neutral-300 transition-transform duration-200 active:scale-90"
      >
        <BiSolidCricketBall className="size-5 dark:text-lime-600 text-lime-300/90 shrink-0" />
        <span>Start a Match</span>
      </Link>
    </section>
  );
}
