import type { ReactNode } from "react";

import { links, site } from "@/config/site";
import { DownloadIcon, GitHubIcon, LinkedInIcon, MailIcon } from "./icons";

const external = { target: "_blank", rel: "noopener noreferrer" };

/** A small sun that rises with the real one. The label is for screen readers and on hover. */
function Sun({
  href,
  label,
  children,
  ...rest
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a className="sun" href={href} aria-label={label} title={label} {...rest}>
      {children}
    </a>
  );
}

export function Contact() {
  return (
    <section className="scene contact" data-scene="contact" aria-labelledby="contact-title">
      <h2 id="contact-title">Good morning.</h2>
      <p>
        I’m a {site.role.toLowerCase()} at {site.company}, and I’m always happy to meet people who
        care about how software feels to use.
      </p>
      <a className="resume" href={links.resume} download>
        <DownloadIcon />
        Download resume
      </a>
      <div className="suns">
        <Sun href={links.github} label="GitHub" {...external}>
          <GitHubIcon className="size-7" />
        </Sun>
        <Sun href={links.linkedin} label="LinkedIn" {...external}>
          <LinkedInIcon className="size-6.5" />
        </Sun>
        <Sun href={`mailto:${links.email}`} label={`Email ${links.email}`}>
          <MailIcon className="size-7" />
        </Sun>
      </div>
    </section>
  );
}
