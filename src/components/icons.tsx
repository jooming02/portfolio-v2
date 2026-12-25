import { faGithub, faLinkedinIn } from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";

interface IconProps {
  className?: string;
}

/** Simple line icons share one style: 20 units square, rounded strokes. */
const line = (d: string) =>
  function LineIcon({ className = "size-5" }: IconProps) {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className={`line-icon ${className}`}>
        <path d={d} />
      </svg>
    );
  };

export const MenuIcon = line("M2 7h16M2 13h16");
export const CloseIcon = line("M4 4l12 12M16 4L4 16");
export const DownloadIcon = line("M10 2.5v10M5.5 8.5 10 13l4.5-4.5M3 17h14");
export const MailIcon = line("M3 4.7h14v10.6H3zM3.4 5.5 10 10.8l6.6-5.3");

const brand = ({ icon: [width, height, , , path] }: IconDefinition) =>
  function BrandIcon({ className = "size-5" }: IconProps) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={className}>
        <path d={String(path)} fill="currentColor" />
      </svg>
    );
  };

export const GitHubIcon = brand(faGithub);
export const LinkedInIcon = brand(faLinkedinIn);
