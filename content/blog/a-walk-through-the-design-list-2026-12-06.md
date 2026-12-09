---
title: "shadcn, Karl Koch and the designers writing rules for agents"
metaTitle: "shadcn, Karl Koch and the designers writing rules for agents"
date: 2026-12-08
category: Lists
excerpt: "Five new names on the Design list, updated December 6: shadcn, Karl Koch, Emily Campbell, Nikola Kostadinović and Alex Burdin. Between them: interface behaviors for agents, a router for design skills, patterns for judging model output, a design system packaged as a skill, and an AR try-on checked against your own face."
slug: a-walk-through-the-design-list-2026-12-06
related:
  - design
  - 5x5
---

The [Design list](https://ellafive.com/design) was updated on December 6, 2026 at 9:06 AM PT, a complete rotation: five new people, in the order below. The previous edition, from [November 30](https://ellafive.com/archive/2026-11-30), was [Pat Capulong](https://ellafive.com/design/pat-capulong), [Sandeep Baskaran](https://ellafive.com/design/sandeep-baskaran), [Roman Kovalenko](https://ellafive.com/design/roman-kovalenko), [Geoff Teehan](https://ellafive.com/design/geoff-teehan) and [Zach Leach](https://ellafive.com/design/zach-leach).

Read them in order and a shape appears: designers writing their judgment down as behaviors, skills and rules an agent can follow, and one who designed an AR try-on the person checks on their own face.

## no. 1 shadcn, Vercel

[shadcn](https://ellafive.com/design/shadcn), no. 1 on Design, is a design engineer on Vercel's AI team. His site says he created shadcn/ui, shadcn/registry and the UI SDK, and co-created v0. The shadcn/ui docs put its approach in two sentences: "This is not a component library. It is how you build your component library." You copy the component code into your project and change it there.

On November 12, 2026, Vercel released UI SDK, which he built with Shu Ding. It breaks components into behaviors: opening a popup, moving focus with the arrow keys, jumping to an option by typing. Give an agent a finished Select, the UI SDK site says, and it can build a Select; give it the popup, selection and typeahead, and it can also build an autocomplete or a combobox. In a post published alongside the launch, he wrote: "Agents are becoming both the builders and the users of interfaces. So we asked ourselves: where should the abstraction live?" On December 3, shadcn/ui 4.24 made UI SDK a base option when you start a new project.

## no. 2 Karl Koch, DuckDuckGo

If shadcn gives agents the pieces, [Karl Koch](https://ellafive.com/design/karl-koch), no. 2, gives them the order.

He is DuckDuckGo's founding design engineer, a role his site dates to 2023. His case study says he has owned design and frontend for Search Assist, DuckDuckGo's AI-assisted answers, which cite the web sources behind them.

On November 27, 2026 he wrote "The future of design at scale is as the quality controller." His example is a generated sign-up form with a required first and last name: what does someone with one name put in the second box? Rather than sign off every generated screen, he argues, a designer can build skills that ask what a service needs to know, and tests that catch a receipt addressed to "Hi undefined". On December 4 he released kstack, a router for the d×e design skills he had been writing. Describe the job in ordinary words, and kstack picks the playbooks it needs, one at a time. He credits Lauren Tan's pstack, which lets an agent pick a playbook for the job, as its model.

## no. 3 Emily Campbell, Figma

Karl writes down which question comes first. [Emily Campbell](https://ellafive.com/design/emily-campbell), no. 3, has been writing down what good looks like.

In February 2024 she launched The Shape of AI, a library of interaction patterns showing up in AI products. In its launch essay, "A new pattern language for a new paradigm shift," she wrote that she had spent a weekend revisiting Christopher Alexander's *A Pattern Language*, published in 1977.

In August 2026 she joined Figma as Director of Design for AI Models. Her work page says she leads the model design team, shapes "the intended behavior of our creative models," and is defining an evals framework "to accelerate training across the axes of quality."

A pattern library tells a designer how an AI product should behave with a person. An evals framework tells a team how to score what a model produces. She moved from writing the first to defining the second.

## no. 4 Nikola Kostadinović, Steel

If Emily writes down what good looks like, [Nikola Kostadinović](https://ellafive.com/design/nikola-kostadinovic), no. 4, writes down the reasons behind the rules, so an agent can make the same call on a new screen.

Known online as Kosta, he announced on LinkedIn in June 2026 that he had joined Steel, the open-source browser infrastructure for AI agents, as its founding designer, after working with the team for more than 15 months.

In October 2026 he published the Steel Design Skill, which packages Steel's design system, from its type and palette to its motion, as an agent skill. Its README says it is there so "any agent builds things that look like steel.dev," and a script checks projects for off-palette colors and gradients. His tactile-design skill says it "records the rules and the thinking behind them, so an agent can apply them to a new screen instead of copying an old one."

He is now opening 4hands, a design playbook of lessons, before-and-after demos and agent skills; the site says full access opens on December 14, 2026.

## no. 5 Alex Burdin, Wabi

The other four write the judgment down for an agent to read. [Alex Burdin](https://ellafive.com/design/alex-burdin), no. 5, designed a feature where the person checks the result on their own face.

His site says he led design at the Pinterest R&D team, where they built augmented reality experiences used by millions. On January 28, 2020, Pinterest launched Try On, starting with lipstick. Pinterest's newsroom said it would not add skin smoothing or other image-altering effects, and tied Try On to its skin tone range feature. Two days later, Burdin posted on LinkedIn: "The first AR experience in Pinterest launched! I'm glad that finally, I can share one of my projects." Pinterest's U.S. patent application "Skin tone determination and filtering," published in April 2022, lists Aleksandr Burdin first among its inventors.

His site says that at Universe and Wabi he worked on generative AI to make creative tools more accessible, and lists Replika AI among his selected work. Ella lists him as Designer at Wabi, but his site and X bio describe Wabi as past work, so his current status is unconfirmed.

## The pattern

Last edition's Design five designed places where people meet an agent, such as money accounts an agent can spend from within limits. This edition's five are mostly designing what an agent is given before it builds anything: the pieces of a component, the order of design decisions, a way to score quality, a design system with its reasons attached.

The precedent is older than agents. In 1977, Christopher Alexander published *A Pattern Language*, a catalog of recurring design solutions written so other people could reuse them, and Emily invoked it in the 2024 essay launching her library of AI patterns. What changed is who reads the catalog: shadcn's behaviors, Karl's playbooks and Kosta's skills are written for an agent to load and follow.

Burdin's Try On points the other way: the person looking in the camera checks the result. The question running through all five is who decides whether the result is good: a checklist loaded into an agent, a test that catches a bad receipt, or the person looking at the screen.

## Sources

- https://ellafive.com/design (checked 2026-12-08)
- https://ellafive.com/design/shadcn (checked 2026-12-08)
- https://ellafive.com/design/karl-koch (checked 2026-12-08)
- https://ellafive.com/design/emily-campbell (checked 2026-12-08)
- https://ellafive.com/design/nikola-kostadinovic (checked 2026-12-08)
- https://ellafive.com/design/alex-burdin (checked 2026-12-08)
- https://ellafive.com/archive/2026-12-06 (checked 2026-12-08)
- https://ellafive.com/archive/2026-11-30 (checked 2026-12-08)
- https://ellafive.com/design/pat-capulong (checked 2026-12-08)
- https://ellafive.com/design/sandeep-baskaran (checked 2026-12-08)
- https://ellafive.com/design/roman-kovalenko (checked 2026-12-08)
- https://ellafive.com/design/geoff-teehan (checked 2026-12-08)
- https://ellafive.com/design/zach-leach (checked 2026-12-08)
- https://shadcn.com (checked 2026-12-08)
- https://ui.shadcn.com/docs (checked 2026-12-08)
- https://github.com/shadcn-ui/ui/releases/tag/shadcn%404.24.0 (checked 2026-12-08)
- https://vercel.com/blog/announcing-v0-generative-ui (checked 2026-12-08)
- https://shud.ing/projects (checked 2026-12-08)
- https://ui-sdk.dev (checked 2026-12-08)
- https://ui-sdk.dev/docs/core/changelog/introducing-ui-sdk (checked 2026-12-08)
- https://news.sulat.com/2026/11/13/vercel-ui-sdk/ (checked 2026-12-08)
- https://www.infoq.com/news/2026/11/vercel-ui-sdk/ (checked 2026-12-08)
- https://karlkoch.me/ (checked 2026-12-08)
- https://karlkoch.me/about (checked 2026-12-08)
- https://karlkoch.me/work/duckassist (checked 2026-12-08)
- https://karlkoch.me/writing/introducing-kstack/ (checked 2026-12-08)
- https://karlkoch.me/writing/the-future-of-design-at-scale-is-as-the-quality-controller (checked 2026-12-08)
- https://github.com/cursor/plugins/blob/main/pstack/README.md (checked 2026-12-08)
- https://emilycampbell.co/work (checked 2026-12-08)
- https://emilycampbell.co/writing/a-new-pattern-language-for-a-new-paradigm-shift (checked 2026-12-08)
- https://www.shapeof.ai/ (checked 2026-12-08)
- https://www.shapeof.ai/about (checked 2026-12-08)
- https://www.linkedin.com/posts/emmiecampbell_ai-aiux-artificialintelligence-activity-7499118409016627201-ix9H (checked 2026-12-08)
- https://kosta.fyi/ (checked 2026-12-08)
- https://www.4hands.dev/ (checked 2026-12-08)
- https://steel.dev/ (checked 2026-12-08)
- https://github.com/kosta4a/steel-design-skill (checked 2026-12-08)
- https://github.com/kosta4a/tactile-design (checked 2026-12-08)
- https://www.linkedin.com/posts/nikola-kostadinovi%C4%87-83b88230b_steel-open-source-headless-browser-api-activity-7474086334425645057-oTbI (checked 2026-12-08)
- https://burd.in/ (checked 2026-12-08)
- https://newsroom-archive.pinterest.com/pinterests-new-ar-tech-lets-you-try-on-makeup-before-you-buy (checked 2026-12-08)
- https://techcrunch.com/2020/01/28/pinterest-launches-virtual-makeup-try-on-feature-starting-with-lipstick/ (checked 2026-12-08)
- https://www.linkedin.com/posts/buburdin_pinterest-launches-virtual-makeup-try-on-activity-6628437267105091584-E24R (checked 2026-12-08)
- https://x.com/buburdin (X bio "designer. prev @wabi …", read via the public mirror nitter.gq, checked 2026-12-08)
- https://patents.google.com/patent/US20220122354A1/en (checked 2026-12-08)
