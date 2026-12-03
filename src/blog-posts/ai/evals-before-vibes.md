---
title: 'Evals Before Vibes'
slug: 'evals-before-vibes'
date: '2026-12-03'
tags: 'ai'
description: 'How do you know a prompt change made an AI agent better? Lessons from building an eval system for a production agent.'
---

**TL;DR**

- We reviewed prompt changes to a production AI agent by reading the output and deciding whether it felt better. That approach does not scale.
- An eval system replaced it with four parts: a golden dataset, standard scores, custom checks, and a trigger anyone on the team could use.
- The custom checks caught problems that reading the output did not, including a run that scored 5 out of 5 everywhere yet had roughly 1 bad citation in 12.
- The most important result was not accuracy. It was that our PM could test a prompt change without an engineer.

## "Looks good to me!" in the AI era

How do you know a prompt change made an AI agent better? It is a simple question, but I have found it surprisingly hard to answer well.

We built an AI agent that researches a company and writes an account plan for a sales team. The plan covers:

- financials
- recent news
- competitors
- the people worth knowing

The output went straight onto a canvas that real account teams used to research their customers.

Every week someone wanted to improve the prompt. The product manager brought feedback from customers. An engineer had an idea for the financial section. Each change went through the same review:

1. Run it on a company or two.
2. Read the output.
3. Decide whether it *felt* better.

This kind of review has three problems:

1. **It is anecdotal.** One good run on one company tells us very little about the next fifty.
2. **It cannot see regressions.** A change that improves the news section can quietly break the citations, and nobody reads closely enough to notice.
3. **It requires an engineer.** The PM, who talked with customers every week and had the best sense of what "good" means, could not test a change without asking a developer to run it.

In other words, we were judging an agent's output by vibes. So we built an eval system to replace them.

## What is an eval?

An eval is a test for output you cannot assert exactly.

- You cannot write `expect(summary).toEqual(...)` for an LLM, because the wording changes on every run.
- You *can* check whether it did what it was asked, used the tools it was supposed to use, stayed relevant, and backed its claims with real sources.

For a fuller introduction, I recommend Hamel Husain's [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/) and Anthropic's guide to [defining success criteria and building tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests).

Our system came down to four parts.

### 1. A golden dataset

- **Five public companies**, one each from consumer goods, media, technology, agriculture, and insurance.
- **Different shapes on purpose.** A media company's news looks nothing like an insurer's financials, and a prompt that only works for one of them is not a good prompt.
- **Small, but stable.** Because every run uses the same five companies, each run can be compared with the last one.
- **The golden run lives in git** next to the eval code. A reviewer compares a new run against it rather than against someone's memory.

### 2. Standard scores for the general questions

Off-the-shelf evaluators use a second model to grade the agent's run, an approach known as [LLM-as-a-judge](https://arxiv.org/abs/2306.05685). We used [Azure AI Foundry's evaluators](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/agent-evaluators), which score from 1 to 5:

| Evaluator | Question it answers |
| --- | --- |
| [Intent resolution](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/agent-evaluators) | Did it understand what was asked? |
| [Task adherence](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/agent-evaluators) | Did it do the task it was given, and not some other one? |
| [Relevance](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/rag-evaluators) | Is the output about the company in question? |
| [Tool call accuracy](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/agent-evaluators) | Did it call its tools with sensible arguments? |

These are useful and easy to adopt. They are also generic, which means they cannot check the rules that matter most for a particular product.

### 3. Custom checks for the rules that matter most

Two of our rules were non-negotiable, so I wrote [custom evaluators](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/custom-evaluators) for them:

| Check | Rule | Score |
| --- | --- | --- |
| **Required tool call** | The agent must call its research tool before writing. An agent that skips research writes from the model's memory, which can sound confident and still be a year out of date. | Pass / fail |
| **Citation validity** | Every cited source must be one the agent actually retrieved. | % of citations that check out |

In practice, these custom checks found more real problems than the standard scores did.

### 4. A trigger anyone can use

- Our prompts lived in the CMS, not in code.
- Publishing a prompt sent a [webhook](https://www.contentful.com/developers/docs/concepts/webhooks/) that started an eval run.
- The run went through the **real pipeline**, with the same tools, data, and output formatting as production, plus an eval flag.
- Nobody needed a laptop, a special branch, or an engineer to run it.

Of the four parts, I believe this one mattered most. It changed testing a prompt from "ask a developer" to "publish, wait, and read the scores."

## What it caught

**A run that looked perfect but was not.**

- A prompt change scored 5 out of 5 on intent, tool use, and relevance, but only **92% on citation validity**. About 1 citation in 12 pointed at something the agent never retrieved.
- Reading the output would not have caught this. A reviewer sees footnotes and moves on, because nobody opens every source.

**A small change that helped the most.**

- The financial section's prompt asked for "key financial information."
- I rewrote it to name the specific fields the research tool actually returns.
- The model stopped reaching for numbers it half-remembered and used the ones it had been given.
- The scores confirmed the improvement. Before we had evals, I would have been guessing.

## What I would do differently

1. **Use one scale.** The first time our PM read a report, they asked a fair question: why does one check pass at 1.0 and another at 5? The standard evaluators scored 1 to 5 and mine scored 0 to 1, so every reader needed a cheat sheet. I would normalize everything to pass/fail plus a percentage before anyone else reads a report.
2. **Write the process down before handing it over.** If only one engineer can run a system, the team still depends on that engineer. I documented how to trigger a run, how to read the results, and how to change a prompt, then walked the team through it. After that:
   - the PM tested changes without me
   - one engineer updated the citation check when the output format changed
   - another sent the scores to our [Datadog](https://docs.datadoghq.com/dashboards/) dashboards
3. **Do not automate more than you need to at first.** I spent a while trying to get infrastructure provisioned so evals could run unattended in a shared environment. It needed another team's time, and it was not the bottleneck. The simple loop of trigger, wait, and read delivered most of the value months earlier.
4. **Start small.** Five companies and six checks felt too thin at first. They were enough, though, to turn "I think it's better" into "intent held at 5, and citations are at 92%." A claim like that is far easier to discuss than an impression.

## The takeaway

Evals are not really about the model. They are about **who decides what "better" means, and how they show it.**

- **Before:** the people closest to the customer had opinions, and the engineers had the keys.
- **After:** everyone could see the same numbers on the same five companies, and a prompt change became an experiment rather than a debate.

I have kept this habit since. On my current project, a change to how meeting notes are summarized ships with an eval run in CI, and it has to show a measurable improvement before it merges. It is slower at first. Over time, though, it saves time, because the team no longer has to argue about the same changes again and again.

**Further reading**

- [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/), Hamel Husain
- [Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685), Zheng et al.
- [Building effective agents](https://www.anthropic.com/research/building-effective-agents), Anthropic
- [Agent evaluators](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/agent-evaluators), Azure AI Foundry docs
