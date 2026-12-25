import Image from "next/image";

import { skillGroups } from "@/content/skills";

export function Skills() {
  return (
    <>
      <canvas className="lantern-glow" data-part="lantern-glow" aria-hidden="true" />
      <section className="layer" data-part="lanterns" aria-labelledby="skills-title">
        <h2 id="skills-title" className="scene-title lanterns-title" data-part="lanterns-title">
          What I work with
        </h2>
        {skillGroups.map((group) => (
          <div key={group.name}>
            <h3 className="lantern-label" data-part="lantern-label">
              {group.name}
            </h3>
            <ul data-part="lantern-group">
              {group.skills.map((skill) => (
                <li key={skill.name} className="lantern">
                  <span>
                    <Image
                      src={skill.logo}
                      alt=""
                      width={48}
                      height={48}
                      unoptimized
                      className={skill.ink ? "opacity-80 brightness-0" : undefined}
                    />
                    {skill.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
