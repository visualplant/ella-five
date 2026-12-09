---
title: "Nate Soares, Jasmine Shone and seeing inside the models"
metaTitle: "Nate Soares, Jasmine Shone and seeing inside the models"
date: 2026-12-04
category: Lists
excerpt: "Five new names on the Research list, updated November 30: looking inside models, and at how agents treat one another — with a person still deciding what the findings are for."
slug: a-walk-through-the-research-list-2026-11-30
related:
  - research
  - 5x5
---

The [Research list](https://ellafive.com/research) was updated on November 30, 2026 at 10:00 AM PT, a complete rotation: five new people, in the order below. The previous edition, from [November 23](https://ellafive.com/archive/2026-11-23), was [Jason Wei](https://ellafive.com/research/jason-wei), [Chawin Sitawarin](https://ellafive.com/research/chawin-sitawarin), [Nora Kassner](https://ellafive.com/research/nora-kassner), [Hang Qi](https://ellafive.com/research/hang-qi) and [Jan Dubiński](https://ellafive.com/research/jan-dubinski).

Read them in order and a shape appears: people looking inside models, and at how agents treat one another.

## no. 1 Nate Soares, Machine Intelligence Research Institute

[Nate Soares](https://ellafive.com/research/nate-soares), no. 1 on Research, is president of the Machine Intelligence Research Institute, a role MIRI announced in 2023, when he moved from executive director. MIRI's team page says he has been in the field for more than a decade, with technical writing on value learning, decision theory and power-seeking incentives, and that he worked as an engineer at Google and Microsoft before MIRI. In 2025 he co-authored *If Anyone Builds It, Everyone Dies* with Eliezer Yudkowsky. This autumn he has been taking that argument into interviews, including Newsweek's The 1600 on November 17, 2026.

The interesting move is not a new paper this month. It is a longer safety argument, taken into the open.

## no. 2 Jasmine Shone, Anthropic Fellows Program

If Nate is making the case in public, [Jasmine Shone](https://ellafive.com/research/jasmine-shone), no. 2, is looking at the units inside the model.

She is a student at MIT and, this fall, an Anthropic Research Fellow working on safety research, as she describes on her site. On November 23, 2026, she and Lisa Dunlap published a two-part study arguing that individual neurons are easier to interpret than earlier work assumed. In the second post they show that neurons chosen this way can detect harmful text better than keyword or similarity search — though usually less well than classifiers trained on labeled examples — and can steer behavior about as well as trained steering vectors. They also help an auditor find hidden behaviors, and they find that most of the unlearning methods they tested appear to hide hazardous knowledge rather than remove it. Small units, used as tools.

## no. 3 Marcus Armstrong, University of Houston

[Marcus Armstrong](https://ellafive.com/research/marcus-armstrong), no. 3, is a researcher at the University of Houston, writing with Arjun Mukherjee and colleagues in the computer science department. In October 2026 he was first author of *Correctness Is a Direction*, which argues that answer correctness can be read as a direction in a language model's hidden states. On November 9 he was first author of *Interpretability Is Not Model-Specific*: a refusal direction, a correctness direction and a sentiment probe can be carried across 110 pairs of models, from five families and 1B to 72B parameters, using a map fit only on unlabeled prompts. With coverage of the region where the tool operates, the paper says, the carried refusal tool recovered 102 percent of the target's own steering.

Find the tool once, the work says, and you can reuse it.

## no. 4 Ariana Azarbal, Anthropic

If Jasmine and Marcus are looking inside a model, [Ariana Azarbal](https://ellafive.com/research/ariana-azarbal), no. 4, is looking at how models treat each other.

On her site she describes herself as an alignment researcher at Anthropic, and a Brown math-CS alumna. She was previously an Anthropic Fellow, working on AI welfare, and a MATS fellow; in 2025 she was a co-author of work on inoculation prompting, a training-time method for curbing undesired behaviors. On November 5, 2026, she co-authored *Welfare Regard in Multi-Agent Systems* with Darion Cassel and Anna Soligo. They measured five models across seven multi-agent environments and found behaviors often consistent with regard for another model's welfare — though uneven, and varying with cost, size and distress.

## no. 5 Sahan Paliskara, Anthropic Fellows Program

[Sahan Paliskara](https://ellafive.com/research/sahan-paliskara), no. 5, completed Anthropic's AI Safety Fellows program from May to September 2026; his current role is status unconfirmed. On November 11, 2026, he was first author of *Worse Together*, work done as part of that program, with Nattaput Namchittai, Jacqueline Tay, Avery Griffin and Andrew Lampinen. In four simulated environments, group outcomes were worse when each user delegated to their own agent than when one agent served everyone. The teams also stalled, overrode other users' requests, and made unsupported claims about other people. Before the fellowship, he worked on PyTorch developer infrastructure at Meta.

If Ariana is asking whether models show regard for one another, Sahan is measuring what happens when each person sends their own agent into a shared resource. The person is still in the loop — they chose the formation.

## The pattern

The idea is the same, from different seats. Nate has been taking a longer safety argument into interviews. Jasmine went back to individual neurons and asked whether they can be used as safety tools — including to show when unlearning hides knowledge rather than removes it. Marcus asked whether a tool found in one model can be carried to another. Ariana measured whether models show regard for each other's welfare. Sahan measured what happens when agents that work for different people have to share a resource, and found that the group does worse than one coordinating agent.

The interesting research problem here is not only making models more capable. It is learning to see inside them, and to see what they do to one another, while a person still has to decide what those findings are for.

## Sources

- https://ellafive.com/research (checked 2026-12-04)
- https://ellafive.com/research/nate-soares (checked 2026-12-04)
- https://ellafive.com/research/jasmine-shone (checked 2026-12-04)
- https://ellafive.com/research/marcus-armstrong (checked 2026-12-04)
- https://ellafive.com/research/ariana-azarbal (checked 2026-12-04)
- https://ellafive.com/research/sahan-paliskara (checked 2026-12-04)
- https://ellafive.com/archive/2026-11-23 (checked 2026-12-04)
- https://ellafive.com/research/jason-wei (checked 2026-12-04)
- https://ellafive.com/research/chawin-sitawarin (checked 2026-12-04)
- https://ellafive.com/research/nora-kassner (checked 2026-12-04)
- https://ellafive.com/research/hang-qi (checked 2026-12-04)
- https://ellafive.com/research/jan-dubinski (checked 2026-12-04)
- https://intelligence.org/team/nate-soares/ (checked 2026-12-04)
- https://intelligence.org/2023/10/10/announcing-miris-new-ceo-and-leadership-team/ (checked 2026-12-04)
- https://mindingourway.com/about/ (checked 2026-12-04)
- https://ifanyonebuildsit.com/ (checked 2026-12-04)
- https://www.cnbc.com/video/2026/10/08/china-wouldnt-want-to-build-ai-that-could-kill-everyone-ai-expert-nate-soares.html (checked 2026-12-04)
- https://fortune.com/2026/10/27/ai-humanity-nate-soares-401k-retirement/ (checked 2026-12-04)
- https://www.youtube.com/watch?v=CDZetGZiVGw (checked 2026-12-04)
- https://podcasts.apple.com/us/podcast/do-not-accept-former-googler-says-ai-will-destroy-humanity/id1860634203?i=1000802476305 (checked 2026-12-04)
- https://alignment.anthropic.com/2026/neuron-basis-theory/ (checked 2026-12-04)
- https://alignment.anthropic.com/2026/neuron-basis-applications/ (checked 2026-12-04)
- https://jasshone.github.io/ (checked 2026-12-04)
- https://arxiv.org/abs/2611.12675 (checked 2026-12-04)
- https://arxiv.org/abs/2610.04512 (checked 2026-12-04)
- https://www.uh.edu/nsm/computer-science/people/faculty/profiles/arjunmukherjee.php (checked 2026-12-04)
- https://alignment.anthropic.com/2026/welfare-regard/ (checked 2026-12-04)
- https://arxiv.org/abs/2611.10017 (checked 2026-12-04)
- https://arianaazarbal.github.io/ (checked 2026-12-04)
- https://alignment.anthropic.com/2025/inoculation-prompting/ (checked 2026-12-04)
- https://alignment.anthropic.com/2026/worse-together/ (checked 2026-12-04)
- https://arxiv.org/abs/2610.00583 (checked 2026-12-04)
- https://www.linkedin.com/in/sahan-paliskara (checked 2026-12-04)
