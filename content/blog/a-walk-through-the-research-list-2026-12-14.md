---
title: "Xiang Deng, Seth Lazar and learning from what happens next"
metaTitle: "Xiang Deng, Seth Lazar and learning from what happens next"
date: 2026-12-18
category: Lists
excerpt: "Five new names on the Research list, updated December 14: Xiang Deng, Seth Lazar, Justin Kay, Boxin Wang and Jiatao Gu. Between them: a benchmark that gives an agent an accounting job to learn, a test of whether models change their minds for good reasons, an award-winning benchmark for forecasting where animals go, reinforcement learning run one domain at a time, and world models built from normalizing flows."
slug: a-walk-through-the-research-list-2026-12-14
related:
  - research
  - 5x5
---

The [Research list](https://ellafive.com/research) updated on December 14, 2026 at 9:18 AM PT with five new people. The [December 6](https://ellafive.com/archive/2026-12-06) five were [Séb Krier](https://ellafive.com/research/seb-krier), [Cyrus Asgari](https://ellafive.com/research/cyrus-asgari), [Sai Rajeswar](https://ellafive.com/research/sai-rajeswar), [Neil Chowdhury](https://ellafive.com/research/neil-chowdhury) and [Teun van der Weij](https://ellafive.com/research/teun-van-der-weij).

Each asks what a system does with what happens next: feedback on a bill, a new reason, an animal's next move, the next training stage.

## no. 1 Xiang Deng, NeoCognition

[Xiang Deng](https://ellafive.com/research/xiang-deng), no. 1 on Research, is co-founder and CTO of NeoCognition, which he co-founded with Yu Su and Yu Gu in August 2025. During his Ohio State PhD, advised by Huan Sun, he was first author of Mind2Web, a NeurIPS 2023 benchmark for web agents. At Scale AI he was first-listed author of SWE-Bench Pro.

In a talk for LMSYS published December 9, he presented ApprenticeBench, which NeoCognition calls a benchmark "set in a real job." The agent joins a simulated construction company as an accounts-payable clerk, starts with past bills and the handbook, then gets detailed feedback for a month and only month-end notes after that. Most evaluations, he said, are "a typical exam session," while employers judge "how a person actually grows." In December the lab also described symbolic world models: an agent builds a map of the software, notes on the business and reusable skills as it works.

## no. 2 Seth Lazar, Johns Hopkins University and Resolution

[Seth Lazar](https://ellafive.com/research/seth-lazar), no. 2, is a professor at the Johns Hopkins School of Government and Policy and a research scientist at Resolution, an alignment research nonprofit. A philosopher with an Oxford DPhil, he previously led the MINT Lab at the Australian National University.

On December 5, he and Menghang Zhu posted Moved by Reasons: "When good reasons appear, they change their conclusions; when bad reasons and irrelevant details appear, they remain unmoved." Their seven tests work as conversations: a second model questions the tested model over several turns, then judges it. GPT-6.2 Sol and Claude Opus 5.5 each passed 342 of 350 tests; models failed mainly at weighing conflicting reasons and telling good analogies from bad ones. In a talk posted December 2, he defined intelligence as "being responsive to reasons."

## no. 3 Justin Kay, MIT

[Justin Kay](https://ellafive.com/research/justin-kay), no. 3, is a PhD student at MIT advised by Sara Beery, working on machine learning for conservation. Before MIT he co-founded Ai.Fish, a computer vision company for sustainable fisheries.

He is first author of MoveBench, winner of the Best Paper award in the NeurIPS 2026 Evaluations and Datasets track, announced December 8. It gathers 2.6 million GPS locations from 800 animals of 110 species, paired with 160 environmental variables. Because animal movement is "highly stochastic," it scores a forecast as a spread of possible future locations, not a single path. Methods predicted future movements of animals they had seen better than those of animals they had never seen.

## no. 4 Boxin Wang, NVIDIA

[Boxin Wang](https://ellafive.com/research/boxin-wang), no. 4, is a senior research scientist at NVIDIA working on post-training. At UIUC, advised by Bo Li, he was first author of DecodingTrust, which won a NeurIPS 2023 Best Paper award.

He is first-listed author of Nemotron-Cascade, a NeurIPS 2026 Best Paper winner on December 8; the authors contributed equally and are listed alphabetically. Instead of mixing math, code and instruction-following prompts in one reinforcement learning run, Cascade RL trains on one domain at a time, each with its own settings. The paper reports that later stages "rarely degrade" earlier gains, and that starting with RLHF, training tuned to human preferences, improved reasoning "far beyond mere preference optimization."

## no. 5 Jiatao Gu, University of Pennsylvania and AMI Labs

[Jiatao Gu](https://ellafive.com/research/jiatao-gu), no. 5, is an assistant professor at the University of Pennsylvania and, per his own site, a member of technical staff at AMI Labs. He previously worked at Meta FAIR and Apple.

On November 25, his group posted Normalizing Flows are Capable World Models, with him last-listed. A world model lets an agent "ask what would happen under different actions before executing them." Theirs pairs an invertible encoder with a predictor conditioned on actions; an agent can plan in its learned space and decode sampled futures to inspect them. In Flappy Bird, they report, it reached 100 pipes in all ten games tested.

## The pattern

The [December 6 Research walk-through](https://ellafive.com/blog/a-walk-through-the-research-list-2026-12-06) looked at the setups that shape model behavior. This edition is about learning from what happens next.

Benchmarks are stretching over time. Mind2Web scored single web tasks in 2023; ApprenticeBench follows one agent through months of a job. Seth's tests stretch a moral judgment across several turns, and MoveBench scores a spread of futures rather than one answer.

World models appeared on earlier lists. [Danijar Hafner](https://ellafive.com/research/danijar-hafner), no. 3 on [October 19](https://ellafive.com/archive/2026-10-19), created Dreamer, an agent that learns by imagining outcomes. [Hang Qi](https://ellafive.com/research/hang-qi), no. 4 on November 23, co-wrote Genie 4, a world model you can steer live. Jiatao's flows and NeoCognition's symbolic models carry the idea to the rules of a job. The useful question across all five: what does a system keep from experience, and does it change for the right reasons?

## Sources

- https://ellafive.com/research (checked 2026-12-18)
- https://ellafive.com/research/xiang-deng (checked 2026-12-18)
- https://ellafive.com/research/seth-lazar (checked 2026-12-18)
- https://ellafive.com/research/justin-kay (checked 2026-12-18)
- https://ellafive.com/research/boxin-wang (checked 2026-12-18)
- https://ellafive.com/research/jiatao-gu (checked 2026-12-18)
- https://ellafive.com/archive/2026-12-06 (checked 2026-12-18)
- https://ellafive.com/archive/2026-10-19 (checked 2026-12-18)
- https://ellafive.com/research/seb-krier (checked 2026-12-18)
- https://ellafive.com/research/cyrus-asgari (checked 2026-12-18)
- https://ellafive.com/research/sai-rajeswar (checked 2026-12-18)
- https://ellafive.com/research/neil-chowdhury (checked 2026-12-18)
- https://ellafive.com/research/teun-van-der-weij (checked 2026-12-18)
- https://ellafive.com/research/danijar-hafner (checked 2026-12-18)
- https://ellafive.com/research/hang-qi (checked 2026-12-18)
- https://ellafive.com/blog/a-walk-through-the-research-list-2026-12-06 (checked 2026-12-18)
- https://xiang-deng.github.io/content/about.md (Xiang Deng's site; checked 2026-12-18)
- https://xiang-deng.github.io/content/experience.html (checked 2026-12-18)
- https://neocognition.io/ (founders; checked 2026-12-18)
- https://www.prnewswire.com/news-releases/neocognition-emerges-from-stealth-with-40-million-seed-round-to-advance-specialized-intelligence-and-expert-agents-302749108.html (Apr 21, 2026; checked 2026-12-18)
- https://neocognition.io/blog/apprentice-bench (NeoCognition Team; checked 2026-12-18)
- https://neocognition.io/blog/continual-learning-is-world-modeling (December 2026, NeoCognition Team; checked 2026-12-18)
- https://www.youtube.com/watch?v=Z-cmq_mOCkw (LMSYS, published Dec 9, 2026, with transcript; checked 2026-12-18)
- https://arxiv.org/abs/2306.06070 (Mind2Web; checked 2026-12-18)
- https://arxiv.org/abs/2509.16941 (SWE-Bench Pro; checked 2026-12-18)
- https://mintresearch.org/ (checked 2026-12-18)
- https://mintresearch.org/cv/ (checked 2026-12-18)
- https://arxiv.org/abs/2612.08465 (Moved by Reasons, v1 Dec 5, 2026; checked 2026-12-18)
- https://arxiv.org/html/2612.08465v2 (checked 2026-12-18)
- https://www.youtube.com/watch?v=R2j4yIpqZGw (posted Dec 2, 2026, with transcript; checked 2026-12-18)
- https://resolution.org/post/rebrand/ (checked 2026-12-18)
- https://justinkay.github.io/ (checked 2026-12-18)
- https://www.csail.mit.edu/person/justin-kay (checked 2026-12-18)
- https://arxiv.org/abs/2609.15780 (MoveBench; checked 2026-12-18)
- https://data.csail.mit.edu/movebench/ (checked 2026-12-18)
- https://blog.neurips.cc/2026/12/08/neurips-2026-best-paper-awards/ (Dec 8, 2026; checked 2026-12-18)
- https://neurips.cc/virtual/2026/awards_detail (checked 2026-12-18)
- https://boxin.wang/ (checked 2026-12-18)
- https://research.nvidia.com/labs/nemotron/nemotron-cascade/ (checked 2026-12-18)
- https://jiataogu.me/ (checked 2026-12-18)
- https://www.cis.upenn.edu/jiatao-gu/ (checked 2026-12-18)
- https://arxiv.org/abs/2611.33872 (Normalizing Flows are Capable World Models, Nov 25, 2026; checked 2026-12-18)
- https://nfwm-project.github.io/ (checked 2026-12-18)
