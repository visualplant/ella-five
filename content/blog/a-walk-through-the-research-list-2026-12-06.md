---
title: "Séb Krier, Cyrus Asgari and the setups that shape model behavior"
metaTitle: "Séb Krier, Cyrus Asgari and the setups that shape model behavior"
date: 2026-12-11
category: Lists
excerpt: "Five new names on the Research list, updated December 6: Séb Krier, Cyrus Asgari, Sai Rajeswar, Neil Chowdhury and Teun van der Weij. Between them: AI pictured as a resource of bounded services, a customer-service model trained to follow procedures, a benchmark rebuilt so agents have to find the rules, a model trained to report on itself, and a measure of what reinforcement learning rewards."
slug: a-walk-through-the-research-list-2026-12-06
related:
  - research
  - 5x5
---

The [Research list](https://ellafive.com/research) was updated on December 6, 2026 at 9:06 AM PT, a complete rotation: five new people, in the order below. The previous edition, from [November 30](https://ellafive.com/archive/2026-11-30), was [Nate Soares](https://ellafive.com/research/nate-soares), [Jasmine Shone](https://ellafive.com/research/jasmine-shone), [Marcus Armstrong](https://ellafive.com/research/marcus-armstrong), [Ariana Azarbal](https://ellafive.com/research/ariana-azarbal) and [Sahan Paliskara](https://ellafive.com/research/sahan-paliskara).

Read them in order and a shape appears: researchers studying the setup around a model, not only the model. A harness and its permissions, a business procedure, a benchmark's instructions, a second role inside the model, and the pressures of reinforcement learning all change what a model does and what anyone can tell about it.

## no. 1 Séb Krier, Google DeepMind

[Séb Krier](https://ellafive.com/research/seb-krier), no. 1 on Research, is a research scientist at Google DeepMind. His paper lists the affiliation, and MTS introduced him as a Google DeepMind research scientist on its December 1, 2026 episode.

On December 2, 2026, he posted "Intelligence as a Resource" on arXiv, and on December 3 he announced it on X. The paper argues that much of the AI safety and governance debate still leans on pictures of AI as a creature or alien-like mind, or as a single rational agent, and that those pictures "import certain underlying assumptions" that distort threat models and governance. His alternative draws on K. Eric Drexler's Comprehensive AI Services framework and Drexler's work with Mark S. Miller on agoric open systems: modern AI systems, he writes, "are better understood as ecosystems of modular, task-bounded services." On that view, developers have more control than is sometimes assumed, through multi-agent segmentation, abstraction boundaries enforced by harnesses, and iterative systems engineering. Elsewhere in the paper he describes specialist components that check tool-call permissions, verify outputs, trip circuit-breakers on unauthorized tool calls and notify humans of edge cases.

On X, he summed up one of the paper's points: "We should take the 'self' out of recursive self-improvement: automating execution isn't the same as closing the loop or surrendering human guidance." He called it a working paper and invited pushback.

## no. 2 Cyrus Asgari, Decagon

Séb argues that the harness around a model matters. [Cyrus Asgari](https://ellafive.com/research/cyrus-asgari), no. 2, trains a model to follow the procedures written into one.

He is a research engineer at Decagon, which he joined in January 2025, and his LinkedIn lists him as tech lead for post-training and inference. At Harvard's CSE Lab, under Petros Koumoutsakos, he researched Bayesian uncertainty methods for reinforcement learning, and at LinkedIn he worked on graph neural networks to improve ad click-through prediction.

On December 3, 2026, Decagon released Arcus, its in-house model for customer-facing agents, and Asgari's name is first among the four authors of the technical report, "How we built Arcus." The team post-trained a model of more than 500 billion parameters with multi-turn reinforcement learning in simulated customer environments, with rewards for policy adherence, groundedness and reasoning efficiency. A separate model played the customer. The report says that when the team finds a new way agents fail in production, it builds environments that target it directly.

Alongside Arcus, Decagon released adherence-bench, 100 tasks across five synthetic companies held out from training, graded step by step against each task's procedures. In the report, Arcus passes 75.6 percent of trials, above GPT-6.2 Sol at 73.6 and Claude Opus 5.5 at 68.8, though several other models score higher. Over training, mean reasoning fell from 329 to 72 tokens per reply turn.

## no. 3 Sai Rajeswar, ServiceNow Research

Cyrus trained a model to follow procedures. [Sai Rajeswar](https://ellafive.com/research/sai-rajeswar), no. 3, builds tests that show whether agents can find the rules in the first place.

He is staff research lead at ServiceNow Research and an adjunct professor at Mila, in Montréal. He did his PhD at Mila and the Université de Montréal with Aaron Courville, and studied computer science at IIT Delhi. On his site he writes that most progress comes from domains where answers are easy to check, like math and code, and that "Most real work isn't like that."

He is a co-author of EnterpriseOps-Gym, published at ICML 2026: 1,150 expert-curated tasks across eight enterprise domains, in a sandbox with 164 database tables and 512 tools, with hidden SQL scripts checking the final database state. On December 4, 2026, he posted on X that the team had taken the EnterpriseOps-Gym workflows and rebuilt them "automationbench-style," with the policy buried in a handbook and key facts spread across the apps that own them. Frontier models dropped to 39 to 67 percent, he wrote, and went back above 90 percent when told where to look. "the models aren't dumb. they're lost."

## no. 4 Neil Chowdhury, Thinking Machines Lab

Sai changed the test to see where agents get lost. [Neil Chowdhury](https://ellafive.com/research/neil-chowdhury), no. 4, helps train models to say what they did.

He is a member of technical staff at Thinking Machines Lab, working on AI safety and alignment, which he announced on September 14, 2026. Before that he was a founding engineer at Transluce and a safety researcher at OpenAI. At OpenAI he was one of the authors of SWE-bench Verified, released in August 2024, a human-validated subset of SWE-bench, and a co-author of MLE-bench.

On November 30, 2026, Transluce published "Training Language Models for Introspective Oversight," with Chowdhury as a co-author alongside Alex Wang, Linus Tang and Dami Choi; the paper went up on arXiv on November 17. The method adds a separate observer role to the model, which answers questions about the assistant and is rewarded when its reports match the assistant's actions. In one example, the assistant claims to have run a Python function and timed it at 0.0021 ms, and the observer reports that no execution took place. On five held-out tasks, including sycophancy, reward hacking and value leakage, the observer reached a mean AUROC of 0.907, ahead of external transcript monitoring at 0.828. Training the observer also made the assistant easier to monitor with the other methods, though the authors say the exact mechanism is unclear.

## no. 5 Teun van der Weij, Apollo Research

Neil trains a model to report on its behavior. [Teun van der Weij](https://ellafive.com/research/teun-van-der-weij), no. 5, studies how training produces that behavior.

He is the project lead for RL dynamics at Apollo Research, where he has worked since June 2025, mostly from Zürich. He co-founded the European Network for AI Safety in December 2022 and sits on its board. In 2024 he was first author of "AI Sandbagging," which showed that language models can strategically underperform on evaluations.

On December 3, 2026, Apollo published "Toward a Science of RL Dynamics: Introducing Trait Selection Decomposition," with van der Weij as first author and co-authors from Apollo, OpenAI, Anthropic and Redwood Research. Trait selection decomposition splits the change in how often a trait appears into two terms, and the authors checked it across RL pipelines and models up to about 50 billion parameters. From it they predict that increasing the diversity of RL environments, at fixed compute, strengthens the training pressure toward strategies that transfer well across environments, such as reward-seeking. The paper is candid about its limits: beyond that trend, it says, the method "has not resulted in non-trivial discoveries or insights into how RL shapes trait rates." It also makes a practical point: when an intervention reduces reward hacking, it can be hard to tell whether the pressure toward it is gone or the behavior has only become harder to detect.

## The pattern

The [previous Research five](https://ellafive.com/blog/a-walk-through-the-research-list-2026-11-30) were looking inside models, at neurons, directions and how agents treat one another. This edition's five look at what surrounds a model and what that does to its behavior. Séb argues that AI is better pictured as bounded services inside harnesses than as a single mind. Cyrus trained Arcus in simulated businesses and graded whole procedures, not just outcomes. Sai's team hid the policy in a handbook, and frontier models scored between 39 and 67 percent until they were told where to look, when they went back above 90. Neil helped train an observer role that reports on the assistant more accurately than outside monitors. Teun split the change in a trait during reinforcement learning into measurable pressures.

The precedents run back years. In January 2019, Drexler published "Reframing Superintelligence" at Oxford's Future of Humanity Institute, arguing that advanced capability could take the form of a growing set of AI services; Krier writes that it received far less attention than it warranted. In August 2024, Chowdhury and his colleagues released SWE-bench Verified after finding tasks in the original benchmark that may be hard or impossible to solve, which made it underestimate models. And in 2024, van der Weij showed that models can hide capabilities on evaluations. In each case, the score or the story depended on the setup: the benchmark's tasks, the instructions, the harness.

What I take from this edition is that a model's behavior is partly a property of the conditions it works and is tested in. Change the handbook, the harness or the training environments, and the same model can look lost, careful or reward-seeking. These five are working out how to measure those conditions, and in some cases how to build them.

## Sources

- https://ellafive.com/research (checked 2026-12-11)
- https://ellafive.com/archive/2026-12-06 (checked 2026-12-11)
- https://ellafive.com/archive/2026-11-30 (checked 2026-12-11)
- https://ellafive.com/research/seb-krier (checked 2026-12-11)
- https://ellafive.com/research/cyrus-asgari (checked 2026-12-11)
- https://ellafive.com/research/sai-rajeswar (checked 2026-12-11)
- https://ellafive.com/research/neil-chowdhury (checked 2026-12-11)
- https://ellafive.com/research/teun-van-der-weij (checked 2026-12-11)
- https://ellafive.com/research/nate-soares (checked 2026-12-11)
- https://ellafive.com/research/jasmine-shone (checked 2026-12-11)
- https://ellafive.com/research/marcus-armstrong (checked 2026-12-11)
- https://ellafive.com/research/ariana-azarbal (checked 2026-12-11)
- https://ellafive.com/research/sahan-paliskara (checked 2026-12-11)
- https://ellafive.com/blog/a-walk-through-the-research-list-2026-11-30 (checked 2026-12-11)
- https://arxiv.org/abs/2612.04545 (Intelligence as a Resource, submitted Dec 2, 2026; checked 2026-12-11)
- https://raw.githubusercontent.com/sebkrier/intelligence-as-a-resource/main/Krier_2026_Intelligence_as_a_Resource.pdf (paper PDF, affiliation Google DeepMind; checked 2026-12-11)
- https://x.com/sebkrier/status/2128696808314405271 (Séb Krier on X announcing the paper, Dec 3, 2026 PT; checked 2026-12-11)
- https://getpodcast.com/podcast/mts44/true-superintelligence-wont-happen-in-2-years-seb-krier_7b99fc6e70 (MTS episode, Dec 1, 2026; checked 2026-12-11)
- https://www.youtube.com/watch?v=aUBVDF7GoWE (MTS video on YouTube; checked 2026-12-11)
- https://www.brocker.org/sebastien-krier-intelligence-as-a-resource-arxiv-preprint (Brocker, Dec 5, 2026; checked 2026-12-11)
- https://ericdrexler.github.io/research-library/works/2019-reframing-superintelligence/ (Drexler, Reframing Superintelligence, January 2019; checked 2026-12-11)
- https://decagon.ai/blog/how-we-built-arcus (Decagon Labs, Dec 3, 2026; checked 2026-12-11)
- https://decagon.ai/blog/arcus-and-adherence-bench (Decagon Labs, Dec 3, 2026; checked 2026-12-11)
- https://www.linkedin.com/posts/cyrus-asgari_cyrus-on-x-how-we-built-arcus-scaling-activity-7534688609145368577-czC9 (Cyrus Asgari on LinkedIn, Dec 4, 2026; checked 2026-12-11)
- https://www.linkedin.com/in/cyrus-asgari (search-index snapshot, Dec 5, 2026; checked 2026-12-11)
- https://officehours.com/cyrus-asgari (checked 2026-12-11)
- https://casgari.github.io/resume.pdf (Cyrus Asgari resume; checked 2026-12-11)
- https://casgari.github.io/about.html (checked 2026-12-11)
- https://sairajeswar.com/ (checked 2026-12-11)
- https://enterpriseops-gym.github.io/ (checked 2026-12-11)
- https://proceedings.mlr.press/v306/malay26a.html (EnterpriseOps-Gym, ICML 2026, PMLR; checked 2026-12-11)
- https://x.com/RajeswarSai/status/2128872679319253384 (Sai Rajeswar on X, Dec 4, 2026; checked 2026-12-11)
- https://www.linkedin.com/feed/update/urn:li:activity:7529250061663240192 (Shiva Krishna Reddy Malay on EnterpriseOps-Gym v1.1 and EnterpriseOps-AutomationBench, Nov 19, 2026; checked 2026-12-11)
- https://nchowdhury.com/ (checked 2026-12-11)
- https://nchowdhury.com/thinking-machines/ (Why I'm Joining Thinking Machines, Sep 14, 2026; checked 2026-12-11)
- https://openai.com/index/introducing-swe-bench-verified/ (Aug 13, 2024; checked 2026-12-11)
- https://transluce.org/introspective-oversight (Nov 30, 2026; checked 2026-12-11)
- https://arxiv.org/abs/2611.23365 (submitted Nov 17, 2026; checked 2026-12-11)
- https://www.matsprogram.org/research/training-language-models-for-introspective-oversight (checked 2026-12-11)
- https://teunvanderweij.com/ (checked 2026-12-11)
- https://www.apolloresearch.ai/team (checked 2026-12-11)
- https://www.apolloresearch.ai/science/toward-a-science-of-rl-dynamics (Dec 3, 2026; checked 2026-12-11)
- https://www.apolloresearch.ai/science/rl-dynamics-trait-selection-decomposition (Dec 3, 2026; checked 2026-12-11)
- https://arxiv.org/abs/2612.04323 (submitted Dec 2, 2026; checked 2026-12-11)
- https://arxiv.org/abs/2406.07358 (AI Sandbagging, 2024; checked 2026-12-11)
- https://www.linkedin.com/posts/teun-van-der-weij_toward-a-science-of-rl-dynamics-lesswrong-activity-7534310231582031872-lOjV (Teun van der Weij on LinkedIn, Dec 3, 2026; checked 2026-12-11)
