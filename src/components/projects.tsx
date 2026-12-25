import { projects } from "@/content/projects";

export function Projects() {
  return (
    <>
      <canvas className="devices" data-part="devices" aria-hidden="true" />
      {/* Follows the 3D screen so it can be clicked. The same link is written out below for
          keyboards and screen readers. */}
      <a
        className="device-link"
        data-part="device-link"
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
      />
      <section className="layer" aria-label="Projects">
        {projects.map((project) => (
          <article key={project.name} className="project" data-part="project">
            <h2>{project.name}</h2>
            <p className="mt-3 mb-3.5 phone:mt-1.5 phone:mb-2">{project.description}</p>
            <p className="mb-2.5 text-[15px] leading-normal opacity-85">{project.stack}</p>
            <a
              className="inline-block py-2.5 text-[17px] font-bold underline underline-offset-6"
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {project.linkLabel}
            </a>
          </article>
        ))}
      </section>
    </>
  );
}
