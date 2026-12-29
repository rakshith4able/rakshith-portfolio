import Background from "@/components/Background";
import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import Nav from "@/components/Nav";
import Playground from "@/components/Playground";
import Projects from "@/components/Projects";
import Stage from "@/components/Stage";
import Tools from "@/components/Tools";
import Work from "@/components/Work";
import { profile } from "@/data";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  url: profile.siteUrl,
  sameAs: [profile.github, profile.linkedin],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Stage />
      <Nav />
      <div className="relative">
        <main>
          <Hero />
          <Work />
          <Playground />
          <Projects />
          <Tools />
          <Background />
        </main>
        <Contact />
      </div>
    </>
  );
}
