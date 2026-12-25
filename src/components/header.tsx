import { sections } from "@/film/timeline";
import { Menu } from "./menu";

export function Header() {
  return (
    <nav className="site-nav" aria-label="Main">
      {sections.map(({ id, label }) => (
        <a key={id} href={`#${id}`} className={id === "top" ? "mr-auto" : "phone:hidden"}>
          {label}
        </a>
      ))}
      <Menu />
    </nav>
  );
}
