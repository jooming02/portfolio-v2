export interface Project {
  name: string;
  description: string;
  stack: string;
  url: string;
  linkLabel: string;
  /** Shown on the 3D device. The first two run on the laptop, the last two on the phone. */
  screen: string;
}

/** The scene has room for exactly four: two on the laptop, then two on the phone. */
export const projects: [Project, Project, Project, Project] = [
  {
    name: "Gaming Dashboard",
    description:
      "Live game analytics with a leaderboard that searches, sorts and pages through 10,000 players.",
    stack: "React, TypeScript, TanStack Table",
    url: "https://gaming-dashboard.lovable.app/",
    linkLabel: "Open the dashboard",
    screen: "/scene/screen-gaming-dashboard.webp",
  },
  {
    name: "HeyLaw",
    description: "Malaysian law, sorted into plain summaries you can search.",
    stack: "Figma prototype",
    url: "https://www.figma.com/proto/6ViFgcTwNO71KwSUFjtNPb/Heylaws?node-id=409-281&scaling=scale-down",
    linkLabel: "Try the prototype",
    screen: "/scene/screen-heylaw.webp",
  },
  {
    name: "MonitorCare",
    description:
      "A mobile app that tracks body test data to catch chronic disease early. Its model predicts heart disease with 94% accuracy.",
    stack: "React Native, Node.js, MongoDB, XGBoost",
    url: "https://github.com/jooming02/fyp_monitorcare",
    linkLabel: "See the code",
    screen: "/scene/screen-monitorcare.webp",
  },
  {
    name: "VerifyMy",
    description:
      "A digital identity card for Malaysian government services, designed around blockchain verification.",
    stack: "Figma prototype",
    url: "https://www.figma.com/proto/cgy2n56w7qVCOJulIGNF7M/VerifyMy?node-id=175-1630&scaling=scale-down",
    linkLabel: "Try the prototype",
    screen: "/scene/screen-verifymy.webp",
  },
];
