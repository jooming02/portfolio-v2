import { site } from "@/config/site";

const updated = new Date(`${site.lastUpdated}T00:00:00Z`);

export function Footer() {
  return (
    <footer className="relative flex flex-wrap justify-between gap-x-8 gap-y-1.5 bg-ground px-[max(6vw,18px)] pt-6.5 pb-7 text-[15px] text-cream phone:pt-5 phone:pb-5.5">
      <p>
        © {updated.getUTCFullYear()} {site.name}. All rights reserved.
      </p>
      <p>
        Last updated{" "}
        <time dateTime={site.lastUpdated}>
          {updated.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </time>
      </p>
    </footer>
  );
}
