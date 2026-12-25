export interface Skill {
  name: string;
  logo: string;
  /** For logos that are white in the file: print them dark on the lantern paper. */
  ink?: boolean;
}

export interface SkillGroup {
  name: string;
  skills: Skill[];
}

/**
 * Each skill is a lantern. If you change how many a group has, also give the new ones a place
 * in `src/film/lanterns.ts` (WIDE_LAYOUT).
 */
export const skillGroups: SkillGroup[] = [
  {
    name: "Frontend",
    skills: [
      { name: "React", logo: "/logos/react.svg" },
      { name: "TypeScript", logo: "/logos/typescript.svg" },
      { name: "JavaScript", logo: "/logos/javascript.svg" },
      { name: "React Native", logo: "/logos/react.svg" },
      { name: "Svelte", logo: "/logos/svelte.svg" },
      { name: "Tailwind CSS", logo: "/logos/tailwind.svg" },
      { name: "UmiJS", logo: "/logos/umijs.png" },
      { name: "ECharts", logo: "/logos/echart.svg" },
    ],
  },
  {
    name: "Backend and data",
    skills: [
      { name: ".NET, C#", logo: "/logos/net.svg" },
      { name: "Node.js", logo: "/logos/nodejs.svg" },
      { name: "SQL Server", logo: "/logos/sql.svg" },
      { name: "MongoDB", logo: "/logos/mongodb.svg" },
    ],
  },
  {
    name: "Tools",
    skills: [
      { name: "Figma", logo: "/logos/figma.svg" },
      { name: "Git", logo: "/logos/git.svg" },
      { name: "MCP", logo: "/logos/mcp.svg", ink: true },
    ],
  },
];
