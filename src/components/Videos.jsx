import Image from "next/image";
import { ArrowUpRight, Play } from "lucide-react";
import { FadeUp, MaskHeading, Stagger, StaggerItem } from "./Reveal";
import { site } from "@/content/profile";

const day = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : "";

const views = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "view" : "views"}`;

export default function Videos({ videos, subscribers }) {
  const [latest, ...rest] = videos;
  return (
    <section id="videos" className="sec alt" aria-labelledby="videos-h">
      <div className="wrap">
        <MaskHeading id="videos-h" text="Videos" className="t-h2" />
        <div className="mt-16 grid gap-x-6 gap-y-14 lg:grid-cols-12">
          {latest && (
            <FadeUp className="lg:col-span-7">
              <a href={latest.url} target="_blank" rel="noopener noreferrer" className="group block">
                <span className="relative block aspect-video overflow-hidden rounded-[var(--radius)]">
                  <Image
                    src={latest.thumb}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 45rem, 100vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-enter)] group-hover:scale-[1.035]"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                  >
                    <Play size={20} fill="currentColor" />
                  </span>
                </span>
                <span className="t-h3 mt-5 block text-[1.3rem]">{latest.title}</span>
                <span className="t-muted t-num mt-1 block text-[0.9rem]">
                  {[day(latest.date), views(latest.views)].filter(Boolean).join(", ")}
                </span>
              </a>
            </FadeUp>
          )}

          <div className={latest ? "lg:col-span-4 lg:col-start-9" : "lg:col-span-7"}>
            <FadeUp delay={0.1}>
              <h3 className="t-h3 text-[1.4rem]">Sandwired on YouTube</h3>
              <p className="t-serif mt-4 text-[clamp(1.8rem,3vw,2.4rem)]">
                Sand gets wired, and somehow it starts thinking.
              </p>
              <p className="t-muted mt-4">
                I take apart how computers and AI really work, from the chips up. Intuition first, then how it actually
                works, then real numbers.
              </p>
              {subscribers > 0 && (
                <p className="t-num mt-4 font-medium">
                  {subscribers.toLocaleString("en-US")} {subscribers === 1 ? "subscriber" : "subscribers"}
                </p>
              )}
            </FadeUp>

            {rest.length > 0 && (
              <Stagger as="ol" className="mt-8" gap={0.045}>
                {rest.slice(0, 4).map((v) => (
                  <StaggerItem as="li" key={v.id} className="row-rule">
                    <a href={v.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 items-center gap-4 py-3.5">
                      <Image src={v.thumb} alt="" width={96} height={54} className="aspect-video w-24 shrink-0 rounded-md object-cover" />
                      <span className="flex-1 text-[0.9375rem] leading-snug transition-transform duration-300 group-hover:translate-x-1.5">{v.title}</span>
                      <ArrowUpRight size={15} aria-hidden className="shrink-0 opacity-50 group-hover:opacity-100" />
                    </a>
                  </StaggerItem>
                ))}
              </Stagger>
            )}

            <a href={site.youtubeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-8">
              Watch on YouTube
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
