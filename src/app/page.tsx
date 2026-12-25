import { preload } from "react-dom";

import { Career } from "@/components/career";
import { Clock } from "@/components/clock";
import { Contact } from "@/components/contact";
import { FilmRunner } from "@/components/film-runner";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Intro, Person, Story, Title } from "@/components/opening";
import { Projects } from "@/components/projects";
import { Skills } from "@/components/skills";
import { StructuredData } from "@/components/structured-data";

export default function Home() {
  preload("/scene/portrait.webp", { as: "image", fetchPriority: "high" });

  return (
    <>
      <StructuredData />
      <a className="skip-link" href="#contact">
        Skip the scenes and go to contact
      </a>
      <main id="film" className="film">
        <div className="stage" data-part="stage">
          {/* From back to front */}
          <canvas className="fill" data-part="sky" aria-hidden="true" />
          <Title />
          <canvas className="far" data-part="far" aria-hidden="true" />
          <Header />
          <Person />
          <Intro />
          <Story />
          <Career />
          <Projects />
          <Skills />
          <Contact />
          <Clock />
        </div>
      </main>
      <Footer />
      <FilmRunner />
    </>
  );
}
