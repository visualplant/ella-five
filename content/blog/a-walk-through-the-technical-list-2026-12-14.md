---
title: "Andrej Karpathy, David Heinemeier Hansson and agents in the stack"
metaTitle: "Andrej Karpathy, David Heinemeier Hansson and agents in the stack"
date: 2026-12-14
category: Lists
excerpt: "Five new names on the Technical list, updated December 14: Andrej Karpathy, David Heinemeier Hansson, Zhijian Liu, Sean Porter and Alex Reneau. Between them: Claude doing pre-training research, coding agents in a Linux desktop, an inference engine that tunes itself, a small open model for dashboards and incidents, and decision models that agents call."
slug: a-walk-through-the-technical-list-2026-12-14
related:
  - technical
  - 5x5
---

The [Technical list](https://ellafive.com/technical) was updated on December 14, 2026 at 9:18 AM PT, a complete rotation: five new people, in the order below. The previous edition, from [December 6](https://ellafive.com/archive/2026-12-06), was [Igor Babuschkin](https://ellafive.com/technical/igor-babuschkin), [Jake Grogan](https://ellafive.com/technical/jake-grogan), [Adithya S Kolavi](https://ellafive.com/technical/adithya-s-kolavi), [Jacky Kwok](https://ellafive.com/technical/jacky-kwok) and [Logan Allen](https://ellafive.com/technical/logan-allen).

Read them in order and a shape appears: each of these five has handed a job in the machinery of computing to a model. Karpathy has Claude doing research on how Claude is trained. Hansson's Linux desktop has coding agents built in. Liu's company points agents at the tuning of an inference engine. Porter's team trained a small open model to read dashboards and incidents. Reneau's team trained models that make the quick decisions in an agent's workflow.

## no. 1 Andrej Karpathy, Anthropic

[Andrej Karpathy](https://ellafive.com/technical/andrej-karpathy), no. 1 on Technical, is a member of Anthropic's pre-training team. He announced it on X on May 19, 2026: "I think the next few years at the frontier of LLMs will be especially formative. I am very excited to join the team here and get back to R&D. I remain deeply passionate about education and plan to resume my work on it in time." TechCrunch and CNBC both report, citing Anthropic, that he would build a team that uses Claude to accelerate pre-training research, the large-scale training runs that give Claude its core knowledge. The New Stack quotes his team lead, Nick Joseph, describing the same job.

His own site gives the path. He did his PhD at Stanford with Fei-Fei Li from 2011 to 2015 and, by his account, designed and taught the first deep learning class there, CS231n; the course's 2015 page lists him and Li as instructors. He was a founding member of OpenAI in 2015, Tesla's Director of AI from 2017 to 2022, where he led the computer vision team of Autopilot, and returned to OpenAI in 2023 to build a team on midtraining and synthetic data generation.

The job he has now has a small-scale rehearsal in his public code. On March 9, 2026, he committed a batch of tuning changes to his nanochat repository with this message: "All of these improvements were developed by Claude running autonomously over ~2 days using autoresearch. I didn't touch anything - incredible." The changes were concrete: an unembedding learning rate raised from 0.004 to 0.008, a weight decay schedule moved from linear to cosine, RoPE base theta raised from 10K to 100K. His autoresearch repository describes itself as "AI agents running research on single-GPU nanochat training automatically."

He also builds small projects in public. In late November he asked Claude to draw a Civilization-style map of the United States from real data. Business Insider covered it on December 7: seven hours, about 45,000 lines of code and 31 public data sources, with 524 metropolitan areas to explore. 500x Engineer dates his X post November 25 and counted 43,748 lines in his public source zip.

## no. 2 David Heinemeier Hansson, 37signals

Karpathy has Claude working on how Claude is trained. [David Heinemeier Hansson](https://ellafive.com/technical/david-heinemeier-hansson), no. 2, has put coding agents into the desktop an engineer sits in all day.

He created Ruby on Rails in 2003, while building Basecamp, and is co-owner and CTO of 37signals. On June 26, 2025, he released Omarchy, "an opinionated setup of the Arch Linux distribution and the Hyprland tiling window manager," configured to be "exactly the same setup that I now run every day." His page now says it has been adopted by "well over a hundred thousand pioneers."

The agents arrived in steps. On January 7, 2026, he wrote that he had been putting coding agents to work in OpenCode, which Omarchy would make a default in its next version. Omarchy 4.0, tagged on GitHub on August 14, added a configurable default coding agent, instant launch shortcuts and crash diagnosis; It's FOSS, looking at the beta, reported that a crash briefs your chosen agent and that no agent comes pre-selected. On November 4, Omarchy 4.5 grew the agents panel to track 23 agents and providers, up from 6. The 4.6 release, tagged on December 5, lets those agents run on a model that lives on your own machine, or on another machine on your tailnet, set up from the same panel. The release notes recommend Thinking Machines' Inkling 2 Mini on most machines and say each pick "was measured on the real laptop": on a Dell XPS 16 with 64 GB, it loads in 33 GiB and writes 78 tokens per second. They count over 1,000 pull requests from more than 60 contributors in the four weeks since 4.5.0.

His stance is public and specific. At the Rails World keynote in September 2026 he said 37signals had gone "pencils down" on handwritten code, and on October 6 he wrote that the shift is "far more like gaining some new coworkers" than a new tool. The Omacom Foundation, where he is president, announced on December 2 that it would be a premier sponsor of TensorFold for three years, an open-source engine for running AI models on your own computer.

## no. 3 Zhijian Liu, Inco AI

The 4.6 release gets a local model running. [Zhijian Liu](https://ellafive.com/technical/zhijian-liu), no. 3, works on making models run faster.

He is an assistant professor at UC San Diego, where he directs Z Lab, and co-founder and chief scientist of Inco AI. His PhD at MIT, in Song Han's lab, finished in May 2024, followed by a year at NVIDIA Research. DFlash, from his lab, was posted to arXiv on February 5, 2026 and published at ICML 2026, with Jian Chen and Yesheng Liang as co-authors. It speeds up speculative decoding, in which a small model drafts tokens and the large model checks them, by drafting a whole block of tokens in one pass.

On December 8, 2026, he and Lucas Liebenwein, Inco's CEO, announced a $45 million seed round led by B Capital, E14 and Tectonic. TechCrunch reports the company was founded about six months ago and builds on DFlash. Their launch post argues that inference software has been tuned by hand, one model for one chip, and that this cannot keep up: since the 2017 Transformer, it says, model size has grown about 43,000 times while GPU compute has grown about 111 times. Inco's answer is a stack in which agents take a new model, a new chip and live traffic, rebuild and retune the engine at every layer, and ship only changes verified to be correct and faster. The company says this takes days instead of months or years and that it serves several trillion tokens a day; TechCrunch puts the figure at about 4 trillion, as the company's claim.

## no. 4 Sean Porter, Grafana Labs

Liu's agents tune how models run. [Sean Porter](https://ellafive.com/technical/sean-porter), no. 4, tunes a model for one tool.

He is a Distinguished Engineer at Grafana Labs. On December 10, 2026, his byline went on the launch post for Grafana O11y-1 Flash, an open-weight model, released under Apache 2.0, for building dashboards, writing queries and investigating incidents with the open-source Grafana stack. It is a LoRA fine-tune of the 27-billion-parameter Qwen3.8-27B, trained on 11,976 agent-turn examples from complete Grafana Assistant sessions on internal evaluation tasks with synthetic data, and meant to work with the open-source Grafana MCP server.

The post is plain about how the model was measured. It was scored on o11y-bench, 64 observability tasks kept out of the training data, and a task counted only if the model passed it on all three attempts. O11y-1 Flash solved 52 of 64 (81.3%), against 41 of 64 for the highest-ranked published Qwen3.8-27B result. The New Stack adds that Claude Opus 5.5 solved 60 on the same leaderboard. The post says "Some tasks regressed," and Porter told The New Stack: "start with the evaluation, not the model."

He has worked on monitoring for fifteen years. In November 2011, at Sonian, he introduced Sensu, a monitoring framework, in a post that began with 476 EC2 instances being watched and listed what was wrong with Nagios: it could not discover new servers on its own. GeekWire credits him and Caleb Hailey with coming up with Sensu at Sonian; Sumo Logic announced in June 2021 that it would acquire the company. His GitHub profile lists him as co-founder and CTO of Sensu, a senior director of engineering at Sumo Logic, and formerly founder of TailCtrl.

## no. 5 Alex Reneau, Cloudflare

Porter's model reads telemetry for an agent. [Alex Reneau](https://ellafive.com/technical/alex-reneau), no. 5, is an author of the models an agent calls when it needs a quick decision.

Cloudflare's blog lists him as a principal machine learning engineer. In March 2025 he was first author of NdLinear, from Ensemble AI, a drop-in replacement for the standard linear layer that keeps a tensor's multi-dimensional structure instead of flattening it. On June 15, 2026, he and Zach Albertson announced that key members of the Ensemble AI team were joining Cloudflare to work on model efficiency for Workers AI. Since then he has co-authored Cloudflare's posts on serving Kimi and GLM with compressed KV caches and weights (August 3), on Clef (October 1) and on Clairic (October 19, with an open-weight update on November 18, when the team re-introduced itself as the Workers AI superintelligence team).

Clef is a decision model: it takes a situation and a set of questions and returns typed answers with probabilities that code can act on, such as routing a support ticket, escalating or deferring to a human. Cloudflare credits Typesafe AI's Jev with introducing the idea, and says Clef is open-weight under Apache 2.0. In its own test on its threat intelligence team, Clef fetched, rendered and classified a website in 2.2 seconds, against 4.7 seconds for gpt-oss-120b, which returned only two classifications. On December 11, Cloudflare shipped Clef 2 on Workers AI, with a response time of about 100 ms on a typical request and the same price as Clef. The changelog entry carries no byline.

## The pattern

The [last Technical walk-through](https://ellafive.com/blog/a-walk-through-the-technical-list-2026-11-30), for the November 30 edition, was about agents with guardrails. This edition asks what agents get put to work on once the guardrails exist, and the answer is the plumbing: a training run, an operating system, an inference engine, a monitoring stack, a decision step in a workflow.

The precedents are older than the products. In November 2017, Karpathy wrote "Software 2.0," arguing that neural networks "represent the beginning of a fundamental shift in how we develop software," with the weights as code no human writes. In March 2026 his nanochat commit showed that shift reaching the training code itself. Inco's launch post carries the same bet into hardware: "The next chapter of Moore's law will be written by AI." And Porter's 2011 complaint that Nagios could not discover servers on its own has a 2026 counterpart in his post: the agent "discovered relevant services and key telemetry" and built a first dashboard. Hansson's habit of shipping defaults is older too. Omakub, his setup for Ubuntu, and then Omarchy, for Arch, both start from one person choosing defaults and shipping them. The new default is an agent, and Omarchy 4.0 made you pick which one.

What I notice across the five is where the model gets the job: where a machine can check the result. Karpathy's autoresearch loop has a training run to score. Omarchy's 4.6 recommendations were measured on the real laptop. Inco ships only changes verified correct and faster. Porter's 64 tasks count only if passed three times out of three. Clef returns probabilities, so code can act or defer to a human. Each of these projects pairs the handoff with a check.

## Sources

- https://ellafive.com/technical (checked 2026-12-14)
- https://ellafive.com/archive/2026-12-14 (checked 2026-12-14)
- https://ellafive.com/archive/2026-12-06 (checked 2026-12-14)
- https://ellafive.com/blog/a-walk-through-the-technical-list-2026-11-30 (checked 2026-12-14)
- https://ellafive.com/technical/andrej-karpathy (checked 2026-12-14)
- https://ellafive.com/technical/david-heinemeier-hansson (checked 2026-12-14)
- https://ellafive.com/technical/zhijian-liu (checked 2026-12-14)
- https://ellafive.com/technical/sean-porter (checked 2026-12-14)
- https://ellafive.com/technical/alex-reneau (checked 2026-12-14)
- https://ellafive.com/technical/igor-babuschkin (checked 2026-12-14)
- https://ellafive.com/technical/jake-grogan (checked 2026-12-14)
- https://ellafive.com/technical/adithya-s-kolavi (checked 2026-12-14)
- https://ellafive.com/technical/jacky-kwok (checked 2026-12-14)
- https://ellafive.com/technical/logan-allen (checked 2026-12-14)
- https://karpathy.ai/ (checked 2026-12-14)
- https://techcrunch.com/2026/05/19/openai-co-founder-andrej-karpathy-joins-anthropics-pre-training-team/ (checked 2026-12-14)
- https://www.cnbc.com/2026/05/19/anthropic-hires-openai-cofounder-andrej-karpathy-former-tesla-ai-lead.html (checked 2026-12-14)
- https://thenewstack.io/andrej-karpathy-anthropic-pretraining/ (checked 2026-12-14)
- https://cs231n.stanford.edu/2015/index.html (checked 2026-12-14)
- https://github.com/karpathy/nanochat/commit/6ed7d1d82cee16c2e26f45d559ad3338447a6c1b (checked 2026-12-14)
- https://github.com/karpathy/autoresearch (checked 2026-12-14)
- https://www.businessinsider.com/andrej-karpathy-claude-civilization-us-map-2026-12 (checked 2026-12-14)
- https://www.500xengineer.com/blog/karpathy-claude-usaciv (checked 2026-12-14)
- https://karpathy.medium.com/software-2-0-a64152b37c35 (checked 2026-12-14)
- https://dhh.dk/ (checked 2026-12-14)
- https://en.wikipedia.org/wiki/David_Heinemeier_Hansson (checked 2026-12-14)
- https://world.hey.com/dhh (checked 2026-12-14)
- https://world.hey.com/dhh/omarchy-is-out-4666dd31/ (checked 2026-12-14)
- https://world.hey.com/dhh/promoting-ai-agents-3ee04945 (checked 2026-12-14)
- https://github.com/omacom/omarchy/releases/tag/v4.0.0 (checked 2026-12-14)
- https://github.com/omacom/omarchy/releases/tag/v4.6.0 (checked 2026-12-14)
- https://itsfoss.com/news/omarchy-ai-agent-focus (checked 2026-12-14)
- https://omarchy.org/news/2026/11/omarchy-4-5/ (checked 2026-12-14)
- https://omarchy.org/news/2026/12/omarchy-4-6/ (checked 2026-12-14)
- https://omarchy.org/news/ (checked 2026-12-14)
- https://world.hey.com/dhh/over-my-dead-pencil-fb0f3647 (checked 2026-12-14)
- https://www.businessinsider.com/ruby-on-rails-creator-no-more-handwritten-code-2026-9 (checked 2026-12-14)
- https://zhijianliu.com/ (checked 2026-12-14)
- https://hanlab.mit.edu/team/zhijian-liu (checked 2026-12-14)
- https://research.nvidia.com/person/zhijian-liu (checked 2026-12-14)
- https://inco.ai/blog/introducing-inco-ai/ (checked 2026-12-14)
- https://inco.ai/about/ (checked 2026-12-14)
- https://techcrunch.com/2026/12/08/inco-ai-wants-to-speed-up-ai-inference-using-you-guessed-it-ai-agents/ (checked 2026-12-14)
- https://siliconangle.com/2026/12/08/inco-ai-raises-30m-to-automate-ai-inference-optimization-at-scale/ (checked 2026-12-14)
- https://www.businesswire.com/news/home/20261208039220/en/Inco-AI-Emerges-From-Stealth-With-%2445-Million-Seed-Round-to-Help-Solve-the-Agentic-AI-Inference-Bottleneck (checked 2026-12-14)
- https://arxiv.org/abs/2602.06036 (checked 2026-12-14)
- https://z-lab.ai/projects/dflash/ (checked 2026-12-14)
- https://github.com/NVIDIA/Model-Optimizer/blob/main/examples/speculative_decoding/doc/dflash.md (checked 2026-12-14)
- https://grafana.com/blog/introducing-grafana-o11y-1-flash/ (checked 2026-12-14)
- https://grafana.com/press/2026/12/10/grafana-labs-introduces-specialized-open-weight-and-decision-models/ (checked 2026-12-14)
- https://thenewstack.io/grafana-observability-ai-models/ (checked 2026-12-14)
- https://huggingface.co/grafanalabs/o11y-1-flash (checked 2026-12-14)
- https://github.com/portertech (checked 2026-12-14)
- https://portertech.ca/2011/11/01/sensu-a-monitoring-framework/ (checked 2026-12-14)
- https://www.geekwire.com/2021/sumo-logic-acquire-portland-open-source-cloud-monitoring-startup-sensu/ (checked 2026-12-14)
- https://blog.cloudflare.com/author/alex-reneau/ (checked 2026-12-14)
- https://blog.cloudflare.com/ensemble-ai-talent-joins-cloudflare/ (checked 2026-12-14)
- https://blog.cloudflare.com/clef-decision-models/ (checked 2026-12-14)
- https://blog.cloudflare.com/open-clairic/ (checked 2026-12-14)
- https://developers.cloudflare.com/changelog/post/2026-12-11-clef-2-workers-ai/ (checked 2026-12-14)
- https://arxiv.org/abs/2503.17353 (checked 2026-12-14)
- https://github.com/ensemble-core/NdLinear (checked 2026-12-14)
