import type { ReactNode } from "react";

import { links, site } from "@/config/site";
import { DownloadIcon, GitHubIcon, LinkedInIcon, MailIcon } from "./icons";

const external = { target: "_blank", rel: "noopener noreferrer" };

/** A small sun that rises with the real one. */
function Sun({
  href,
  icon,
  children,
  ...rest
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <a className="sun" href={href} {...rest}>
      <span className="sun-disc">{icon}</span>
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
        <Sun href={links.github} icon={<GitHubIcon className="size-7" />} {...external}>
          GitHub
        </Sun>
        <Sun href={links.linkedin} icon={<LinkedInIcon className="size-6.5" />} {...external}>
          LinkedIn
        </Sun>
        <Sun href={`mailto:${links.email}`} icon={<MailIcon className="size-7" />}>
          <span className="sr-only">Email </span>
          {links.email}
        </Sun>
      </div>
    </section>
  );
}
