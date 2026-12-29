import Image from "next/image";
import { FiArrowUpRight } from "react-icons/fi";
import { credentials, education, profile } from "@/data";
import portrait from "@/assets/portrait.jpg";

const certifications = credentials.filter(
  ({ kind }) => kind === "Certification",
);
const badges = credentials.filter(({ kind }) => kind !== "Certification");

export default function Background() {
  return (
    <section
      id="background"
      className="bg-ground pt-16 pb-20 md:pt-36 md:pb-44"
    >
      <div className="gutter">
        <div className="grid items-end gap-10 md:grid-cols-[1fr_minmax(0,380px)] md:gap-16 lg:gap-24">
          <div>
            <h2 className="display max-w-[11ch] text-[clamp(2.5rem,5vw,5rem)]">
              A developer who studied security
            </h2>
            <p className="mt-7 max-w-[50ch] text-lg text-soft md:text-xl md:leading-normal">
              I started out building web applications, then took a master’s in
              information systems security. Now I look after the platform other
              teams’ APIs depend on, and I still write code.
            </p>
          </div>
          <Image
            src={portrait}
            alt={`Portrait of ${profile.name}`}
            sizes="(min-width: 768px) 380px, 92vw"
            placeholder="blur"
            className="aspect-square w-full rounded-[18px] object-cover object-[50%_20%] max-md:order-first md:aspect-[4/5] md:max-w-[380px]"
          />
        </div>

        <div className="mt-14 grid gap-x-12 gap-y-14 lg:mt-28 lg:grid-cols-[260px_1fr]">
          <h3 className="-mb-9 text-soft lg:mb-0 lg:pt-2">Certifications</h3>
          <ul className="space-y-8">
            {certifications.map((item) => (
              <li key={item.title}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group block w-fit"
                >
                  <span className="text-[1.45rem] leading-[1.2] font-medium tracking-[-0.02em] underline decoration-line decoration-2 underline-offset-[7px] transition-colors group-hover:decoration-link lg:text-[2.25rem]">
                    {item.title}
                    <FiArrowUpRight
                      aria-hidden="true"
                      className="ml-2 inline text-link transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                  </span>
                </a>
                <p className="mt-3 text-soft">
                  {item.issuer}, {item.date}
                </p>
              </li>
            ))}
          </ul>

          <h3 className="-mb-9 text-soft lg:mb-0 lg:pt-1">
            Google Cloud skill badges
          </h3>
          <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {badges.map((item) => (
              <li key={item.title}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="-my-2 inline-block py-2 text-lg font-medium underline decoration-line decoration-2 underline-offset-[5px] transition-colors hover:decoration-link"
                >
                  {item.title}
                  <FiArrowUpRight
                    aria-hidden="true"
                    className="ml-1.5 inline text-link"
                  />
                </a>
                <p className="mt-1 text-soft">{item.date}</p>
              </li>
            ))}
          </ul>

          <h3 className="-mb-9 text-soft lg:mb-0 lg:pt-1">Education</h3>
          <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {education.map((item) => (
              <li key={item.title}>
                <p className="text-lg font-medium">{item.title}</p>
                <p className="mt-1 text-soft">
                  {item.place}, {item.period}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
