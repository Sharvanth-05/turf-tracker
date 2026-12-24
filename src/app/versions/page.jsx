import Link from "next/link";
import { LuBug, LuSparkles, LuTrendingUp } from "react-icons/lu";
import { PiArrowLeftBold, PiSparkleBold } from "react-icons/pi";
import { cookie } from "@/helpers/fonts";
import { VERSION_NOTES } from "@/helpers/versionNotes";

const CHANGE_SECTIONS = [
  {
    key: "features",
    label: "New Features",
    Icon: LuSparkles,
    badgeClass:
      "bg-lime-100 text-lime-900 dark:bg-lime-900/40 dark:text-lime-300",
    dotClass: "bg-lime-500",
  },
  {
    key: "improvements",
    label: "Improvements",
    Icon: LuTrendingUp,
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-300",
    dotClass: "bg-sky-500",
  },
  {
    key: "fixes",
    label: "Bug Fixes",
    Icon: LuBug,
    badgeClass:
      "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-300",
    dotClass: "bg-rose-500",
  },
];

export default function VersionsPage() {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-24">
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white/85 px-4 pt-4 pb-2.5 backdrop-blur-xs dark:bg-neutral-900/85">
        <Link
          href="/"
          aria-label="Home"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-800 backdrop-blur-xs transition-transform active:scale-95 dark:border-neutral-700 dark:text-neutral-200"
        >
          <PiArrowLeftBold className="size-3.5" />
        </Link>

        <h1
          className={`${cookie.className} text-3xl text-neutral-900 dark:text-white`}
        >
          What&apos;s New
        </h1>

        <span className="w-9" />
      </div>

      <div className="flex flex-col gap-3">
        {VERSION_NOTES.map((entry, idx) => (
          <section
            key={entry.version}
            className="animate-card-in rounded-3xl border border-neutral-200 bg-white p-4 inset-shadow-[0_-24px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:bg-neutral-800/70 dark:inset-shadow-neutral-900/50"
          >
            <div className="mb-3 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black ${
                    idx === 0
                      ? "bg-lime-400 text-lime-950"
                      : "bg-neutral-100 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
                  }`}
                >
                  <PiSparkleBold className="size-3" />
                  {entry.version}
                </span>
                <h2 className="text-sm font-black text-neutral-900 dark:text-white">
                  {entry.title}
                </h2>
              </div>
              <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                Date Released: {entry.date}
              </p>
            </div>

            <div className="flex flex-col gap-3.5">
              {CHANGE_SECTIONS.map(
                ({ key, label, Icon, badgeClass, dotClass }) => {
                  const items = entry[key];
                  if (!items?.length) return null;
                  return (
                    <div key={key} className="flex flex-col gap-2">
                      <span
                        className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${badgeClass}`}
                      >
                        <Icon className="size-3" />
                        {label}
                      </span>
                      <ul className="flex flex-col gap-1.5">
                        {items.map((note) => (
                          <li
                            key={note}
                            className="flex items-start gap-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300"
                          >
                            <span
                              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${dotClass}`}
                            />
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                },
              )}

              {entry.changes?.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {entry.changes.map((note) => (
                    <li
                      key={note}
                      className="flex items-start gap-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300"
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lime-500" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
