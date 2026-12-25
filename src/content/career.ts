import type { StaticImageData } from "next/image";

import apuGraduation from "@/assets/career/apu-1.webp";
import apuConcert from "@/assets/career/apu-2.webp";
import bankTeam from "@/assets/career/bank-1.webp";
import bankOrientation from "@/assets/career/bank-2.webp";
import sunwayTeam from "@/assets/career/sunway-1.webp";
import sunwayCertificate from "@/assets/career/sunway-2.webp";
import tencentTeam from "@/assets/career/tencent-1.webp";
import tencentMascot from "@/assets/career/tencent-2.webp";

export type CareerId = "apu" | "sunway" | "bank" | "tencent" | "komax";

export interface CareerPhoto {
  image: StaticImageData;
  alt: string;
  /** Width divided by height of the frame the photo sits in. */
  ratio: number;
}

export interface CareerStop {
  id: CareerId;
  name: string;
  /** Short line under the star. */
  summary: string;
  /** Full line in the opened view. */
  role: string;
  details: string[];
  tools?: string;
  photos: CareerPhoto[];
  /** Where the star sits on a wide screen, as a fraction of the stage. */
  star: { x: number; y: number };
}

export const career: CareerStop[] = [
  {
    id: "apu",
    name: "APU",
    summary: "Computer Science degree, 2021 to 2024",
    role: "BSc Computer Science, 2021 to 2024",
    details: [
      "Graduated with First Class Honours and a CGPA of 3.59 out of 4.00.",
      "Board secretary and treasurer of the Asia Pacific Analytic Club. Grew the committee to more than 20 active members and supported events with over 100 attendees.",
      "Head of media for the APU CLCS Chinese Orchestra concert in 2023. Led four designers to deliver more than 30 promotional pieces for an audience of over 400.",
      "Top 15 at Can You Hack It 2023 and top 30 at V Hack 2023.",
    ],
    photos: [
      {
        image: apuGraduation,
        alt: "Joo Ming and four friends in graduation gowns, holding flowers",
        ratio: 1.5,
      },
      {
        image: apuConcert,
        alt: "The APU CLCS concert team seated in an auditorium",
        ratio: 1.5,
      },
    ],
    star: { x: 0.085, y: 0.5 },
  },
  {
    id: "sunway",
    name: "Sunway",
    summary: "Frontend intern, 2023",
    role: "Frontend web developer intern, October to December 2023",
    details: [
      "Designed, prototyped and built a learning management system, turning business requirements into responsive pages that are easy to use.",
      "Worked with stakeholders during user acceptance testing to gather feedback, refine the features and improve the experience.",
    ],
    tools: "Figma, Svelte, SvelteKit, Bootstrap",
    photos: [
      { image: sunwayTeam, alt: "The Sunway team sitting together in the office", ratio: 1.333 },
      {
        image: sunwayCertificate,
        alt: "Sunway internship certificate for Lau Joo Ming, October to December 2023",
        ratio: 0.713,
      },
    ],
    star: { x: 0.265, y: 0.435 },
  },
  {
    id: "bank",
    name: "Public Bank",
    summary: "Trainee analyst programmer, 2024 to 2025",
    role: "Trainee analyst programmer, December 2024 to July 2025",
    details: [
      "Moved legacy banking systems from Lotus Notes to .NET Core, keeping the data intact and compliant throughout and making the systems easier to maintain.",
      "Built and maintained internal banking modules with C#, .NET Framework, SQL Server, JavaScript and jQuery.",
      "Used Azure DevOps for version control and CI/CD pipelines, to streamline deployments to development and production.",
    ],
    tools: ".NET, C#, SQL Server, JavaScript, Azure DevOps",
    photos: [
      { image: bankTeam, alt: "The Public Bank team standing in a meeting room", ratio: 1.333 },
      {
        image: bankOrientation,
        alt: "A large group at Public Bank orientation training",
        ratio: 1.333,
      },
    ],
    star: { x: 0.445, y: 0.395 },
  },
  {
    id: "tencent",
    name: "Tencent",
    summary: "Frontend developer, 2025 to 2026",
    role: "Frontend developer, July 2025 to November 2026",
    details: [
      "Main frontend contributor to the Strategic Management Dashboard, part of the DataBrain analytics platform. Over 1,000 commits across executive reporting, studio portfolio management and publishing operations.",
      "Built dashboards with ECharts and REST APIs, with auto-save protection and full English and Chinese versions, and checked them in every environment before each release.",
      "Added more than 170 analytics tracking events, wrote the tracking documentation, and built an agent skill that writes those specs from the code.",
      "Contributed to a framework of more than 10 agent skills and rules. Used MCP and Cursor to deliver over 50 requirements in 12 sprints, with about 96% AI-assisted code and 13% faster delivery.",
    ],
    tools: "React, TypeScript, UmiJS, ECharts, MCP",
    photos: [
      {
        image: tencentTeam,
        alt: "The DataBrain developers on a sofa with Tencent mascots",
        ratio: 1.333,
      },
      {
        image: tencentMascot,
        alt: "DataBrain developers sitting in front of a large penguin mascot",
        ratio: 0.75,
      },
    ],
    star: { x: 0.63, y: 0.265 },
  },
  {
    id: "komax",
    name: "Komax",
    summary: "Full stack embedded software engineer, since 2026",
    role: "Full stack embedded software engineer, since December 2026",
    details: ["I joined in December 2026, so this chapter is just starting."],
    photos: [],
    star: { x: 0.81, y: 0.16 },
  },
];
