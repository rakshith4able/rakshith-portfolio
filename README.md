# Rakshith Raj, portfolio

Personal site built with Next.js, React Three Fiber, GSAP, Lenis, Motion and Tailwind CSS.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Before pushing, run `npm run typecheck`, `npm run lint` and `npm run build`.

## Put it live

The site builds to plain files in `out/` and runs on Cloudflare at https://rakshithraj.com.

```bash
npx wrangler login   # once per computer
npm run deploy
```

`npm run preview` serves the same files locally first. Domain settings are in `wrangler.jsonc`.

## Update it

All text lives in [`src/data/index.ts`](src/data/index.ts): profile, jobs, projects, tools, education and certifications.

| Path | What it is |
| --- | --- |
| `src/components/SkillSculpture.tsx` | The strands behind the page and every shape they take |
| `src/lib/stage.ts` | How a section tells the strands what to draw |
| `src/lib/reel.ts` | The cards that are swiped sideways on phones and tablets |
| `src/lib/hello.ts` | The handwritten hello at the start |
| `src/lib/gateway.ts` | Rules behind the request playground |
| `src/components/demos/` | The small demo on each project |

Animations respect the "reduce motion" system setting.
