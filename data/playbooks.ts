/**
 * Editorial playbooks shipped with the repository.
 *
 * These guides are always available as SSR content, independent of Supabase
 * availability. Database rows in the `playbooks` table with the same slug
 * override the editorial version (see lib/playbooks.ts).
 */

export interface StaticPlaybook {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: 'Development' | 'Business' | 'Security';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  created_at: string;
  reading_minutes: number;
  content: string;
  faqs?: Array<{ question: string; answer: string }>;
}

/** Shared publication date keeps SSR/client rendering deterministic. */
const PUBLISHED_AT = '2026-12-28T00:00:00.000Z';

export const STATIC_PLAYBOOKS: StaticPlaybook[] = [
  {
    id: 'pb-build-your-first-ai-agent',
    title: 'How to Build Your First AI Agent',
    slug: 'how-to-build-your-first-ai-agent',
    description:
      'A practical blueprint for turning an LLM into a tool-using agent: scope the task, wire up tools, add memory, and test before shipping.',
    category: 'Development',
    difficulty: 'Beginner',
    created_at: PUBLISHED_AT,
    reading_minutes: 8,
    content: `An AI agent is not a chatbot with a longer prompt. It is a program that uses a language model to choose actions, calls tools to change the world, observes the result, and loops until a goal is reached or a safety limit stops it. This guide walks through the smallest reliable version of that loop.

## 1. Scope a narrow, verifiable job

Start with a task where success is easy to check. “Research competitor pricing and write a CSV” is a good first agent; “run my company” is not. Write down three things before writing code:

- **Goal**: the exact output the user expects.
- **Budget**: maximum tool calls, tokens, and wall-clock time per run.
- **Stop condition**: what counts as done, and what forces an abort.

Narrow scopes make failures diagnosable. They also make it much easier to explain your repository when you [submit it to the MoltPulse directory](/submit).

## 2. Build the agent loop

A minimal loop has four steps: assemble context, ask the model for the next action, execute allowed tools, and append the observation to the transcript.

\`\`\`ts
type Action = { tool: string; args: Record<string, unknown> };

for (let step = 0; step < MAX_STEPS; step++) {
  const decision = await model.decide({ goal, history, tools });
  if (decision.done) return decision.answer;

  const result = await runTool(decision.action as Action, { timeoutMs: 10_000 });
  history.push({ decision, result });
}
throw new Error('Step budget exhausted');
\`\`\`

Notice the explicit \`MAX_STEPS\` and per-tool timeout. An agent without hard limits will eventually burn tokens on a loop, and unbounded tool calls are the most common reason a demo turns into an incident.

## 3. Give it only the tools it needs

Each tool should have a typed schema, a short description written for the model, and an idempotency story. Prefer small, composable tools (\`search_docs\`, \`open_issue\`, \`read_file\`) over one catch-all \`execute_code\` tool. Fewer tools means fewer wrong choices and a smaller attack surface — see [Securing AI Agent Tool Access](/playbooks/securing-ai-agent-tool-access) for the full checklist.

## 4. Add just enough memory

Most first agents need three kinds of state, and no vector database:

| State | Lifetime | Store it in |
| --- | --- | --- |
| Working transcript | One run | In-memory message array |
| User preferences | Across runs | A few rows in your database |
| Knowledge retrieval | Across runs | PostgreSQL full-text or a small index |

Reach for long-term vector memory only when you can point to a concrete retrieval failure that it fixes. Premature memory layers add latency and make bugs harder to reproduce.

## 5. Evaluate before you demo

Create 15–30 representative prompts with expected outcomes and run them every time you change the prompt or tools. Track three numbers: task completion, wrong-tool rate, and average cost per run. A 90% completion rate on 20 tasks is a stronger launch signal than a viral screenshot. For a deeper process, read [Evaluating AI Agent Quality](/playbooks/evaluating-ai-agent-quality).

## 6. Ship with observability

Log each step with a run ID, the model decision, tool name, latency, token count, and error. When a user reports “it got stuck,” those logs turn a vague complaint into a reproducible trace. Publish a clean README with setup commands, a demo link, and an example run — [Growing an Open-Source AI Agent](/playbooks/growing-an-open-source-ai-agent) covers the launch checklist.

## Next steps

- Compare real projects by architecture and activity in the [MoltPulse directory](/agents).
- Understand how [Pulse Score](/methodology/pulse-score) weighs growth, activity, popularity, and trust.
- Move on to [AI Agent Architecture Patterns](/playbooks/ai-agent-architecture-patterns).`,
    faqs: [
      {
        question: 'How is an AI agent different from a chatbot?',
        answer:
          'A chatbot returns text in response to a prompt. An AI agent uses a language model to decide which tools to call, executes those actions, observes the results, and iterates toward a goal within explicit budgets.',
      },
      {
        question: 'What should I build first?',
        answer:
          'Pick a narrow task with a verifiable output such as generating a structured report or triaging a queue, define a step and time budget, and ship 15–30 test cases before adding more tools.',
      },
    ],
  },
  {
    id: 'pb-agent-architecture-patterns',
    title: 'AI Agent Architecture Patterns That Actually Scale',
    slug: 'ai-agent-architecture-patterns',
    description:
      'Compare ReAct, plan-and-execute, router, and multi-agent orchestration patterns — with the trade-offs that decide which one fits your product.',
    category: 'Development',
    difficulty: 'Intermediate',
    created_at: PUBLISHED_AT,
    reading_minutes: 10,
    content: `Most agent failures are architecture mismatches, not model failures. A single-loop ReAct agent is a great fit for a five-step research task and a poor fit for a 40-step migration. This guide compares the patterns that show up in production repositories and explains when each one earns its complexity.

## ReAct: reason, act, observe

ReAct interleaves a short reasoning step with one tool call, then feeds the observation back into the prompt. It is easy to implement, easy to debug, and strong when the next action depends on the previous result.

**Use it for**: debugging assistants, browser operators, interactive data lookups.
**Watch out for**: context growth over long runs, and repeated tool calls when the model loses track of what it already tried.

## Plan-and-execute

A planner decomposes the goal into a small ordered plan; an executor works through the steps, and a replanner revises the plan when a step fails. Separating planning from execution lets you use a stronger model for planning and a cheaper, faster model for routine steps.

**Use it for**: report generation, multi-file code changes, workflows with a stable shape.
**Watch out for**: stale plans. Re-plan only when an observation invalidates an assumption, not after every tool call.

## Router and tool-specialist graphs

A lightweight classifier routes the request to one of several specialized sub-workflows with their own prompts and tool sets. This is often the highest-leverage upgrade for a general-purpose assistant: each branch stays small, and you avoid presenting 30 tools to the model on every turn.

**Use it for**: support triage, mixed product surfaces, anything with distinct permissions per task.

## Multi-agent orchestration

Supervisor-and-worker or peer-review setups can improve quality on complex tasks, but every handoff adds latency, token cost, and a new place for context to be lost. Start with a single agent plus deterministic code; add a second agent only when you can articulate the specific failure it prevents (for example, an independent reviewer for generated SQL).

**Use it for**: high-stakes generation with a separate verification pass.
**Watch out for**: circular delegation and bills that scale faster than quality.

## State is the real architecture

Whatever pattern you pick, treat state as a first-class design decision:

1. **Typed state object**: keep goal, plan, transcript, artifacts, and budget in one schema.
2. **Checkpointing**: persist state after each tool call so crashes resume instead of restarting.
3. **Idempotent actions**: retrying a step must not create duplicate emails, payments, or issues.
4. **Deterministic guardrails**: enforce budgets and permissions in code, never in the prompt alone.

## Choosing quickly

| Pattern | Best when | Main cost |
| --- | --- | --- |
| ReAct | Next action depends on the last observation | Context bloat |
| Plan-and-execute | Task has a stable, multi-step structure | Stale plans |
| Router | Several distinct tasks share one entry point | Classification errors |
| Multi-agent | Independent verification adds real value | Latency and coordination |

To see these patterns in real repositories, browse the [Autonomous](/categories/autonomous) and [Framework](/categories/framework) hubs or filter by category in the [directory](/agents). Next, read [Reliably Deploying AI Agents](/playbooks/reliably-deploying-ai-agents).`,
    faqs: [
      {
        question: 'When should I use multiple agents?',
        answer:
          'Only when you can name the specific failure a second agent prevents, such as an independent review of generated code or SQL. Otherwise a single agent with deterministic checks is cheaper, faster, and easier to debug.',
      },
      {
        question: 'Is ReAct enough for production?',
        answer:
          'Yes for many workflows. ReAct works well when tasks are short and state is checkpointed; add planning or routing when runs grow long or tool sets become large.',
      },
    ],
  },
  {
    id: 'pb-deploy-ai-agents',
    title: 'Reliably Deploying AI Agents to Production',
    slug: 'reliably-deploying-ai-agents',
    description:
      'Timeouts, retries, queues, checkpoints, and observability: the operational checklist for agents that stay up when a model or tool misbehaves.',
    category: 'Development',
    difficulty: 'Intermediate',
    created_at: PUBLISHED_AT,
    reading_minutes: 9,
    content: `A demo agent runs on a laptop with a warm prompt cache and a forgiving user. Production agents face cold starts, flaky APIs, rate limits, and users who click submit twice. This playbook covers the operational layer that keeps an agent usable.

## Put a queue in front of the loop

Agent runs are long and uneven. Handle them asynchronously: accept the job, return a run ID, and let a worker execute the loop with a hard deadline. A queue gives you retries, concurrency limits, and backpressure when an upstream model slows down.

- Set a **per-run deadline** (for example, 5 minutes) and a **per-tool timeout** (for example, 10 seconds).
- Cap concurrent runs per user and per API key.
- Make job creation idempotent with a client-supplied key so double-clicks do not double-charge.

## Checkpoint every step

Persist the run state after each model decision and tool observation. If a worker dies on step 7, resume from step 7 rather than repeating steps 1–6. Checkpoints also make support tickets actionable: you can inspect the exact transcript that led to a bad outcome without asking the user to reproduce it.

## Design retries by failure type

Not every error deserves a retry.

| Failure | Retry? | Action |
| --- | --- | --- |
| 429 / temporary 5xx from model or tool | Yes | Exponential backoff with jitter |
| Invalid tool arguments | Yes, with feedback | Send the validation error back to the model once |
| 401 / 403 / missing permission | No | Fail fast and surface a clear message |
| Budget or step limit reached | No | Return partial result plus status |

Never retry a non-idempotent side effect (charging a card, sending an email) without an idempotency key.

## Observe cost and latency per run

Record at least: run ID, model, prompt and completion tokens, step count, tool calls, tool error rate, total latency, and final status. Alert on sudden cost spikes — a looping agent can spend more in an hour than your monthly budget. Dashboards that show only HTTP 200 rates miss the most common agent failure: a completed run that produced the wrong answer.

## Separate configuration from prompts

Keep model names, budgets, tool allowlists, and prompt versions in config or a versioned table. When something breaks at 2 a.m., you want to know which prompt and tool set produced the bad run and be able to roll back without redeploying the entire app.

## Launch checklist

1. Async queue with per-run deadline and concurrency caps.
2. Checkpointed state and idempotent side effects.
3. Structured logs and a per-run cost metric.
4. A kill switch for expensive tools.
5. A fallback path when the primary model is unavailable.

See [Evaluating AI Agent Quality](/playbooks/evaluating-ai-agent-quality) for pre-launch tests and [Securing AI Agent Tool Access](/playbooks/securing-ai-agent-tool-access) for the permission model.`,
    faqs: [
      {
        question: 'Should agent runs be synchronous or queued?',
        answer:
          'Queue long-running or multi-step runs and return a run ID immediately. A queue gives you deadlines, concurrency limits, backpressure, and safe retries without tying up web requests.',
      },
      {
        question: 'What is the most important production metric?',
        answer:
          'Cost and completion quality per run, not just HTTP status. Track tokens, step count, tool errors, and latency per run ID so a looping agent is caught before it drains the budget.',
      },
    ],
  },
  {
    id: 'pb-evaluate-ai-agent-quality',
    title: 'Evaluating AI Agent Quality Before Launch',
    slug: 'evaluating-ai-agent-quality',
    description:
      'Build a repeatable eval set, score trajectories as well as answers, and catch regressions when you change a prompt or model.',
    category: 'Development',
    difficulty: 'Advanced',
    created_at: PUBLISHED_AT,
    reading_minutes: 9,
    content: `Changing one sentence in a system prompt can quietly break five workflows that used to work. Unit tests do not catch this because agent behavior is probabilistic and depends on external tools. A small, repeatable evaluation suite does.

## Build a golden task set

Collect 20–50 real tasks from early users or from the job your agent is meant to do. Each case needs:

- **Input**: the user request and any relevant context.
- **Expected outcome**: a checkable artifact, database state, or constrained answer.
- **Allowed tools**: what the agent may touch, and forbidden side effects.
- **Budget**: maximum steps and cost.

Start small and honest. Thirty well-chosen cases beat a thousand synthetic prompts that do not resemble your users.

## Score outcomes and trajectories separately

An answer can be right for the wrong reason — for example, by calling a destructive tool and then undoing it. Score two layers:

1. **Outcome**: did the final artifact satisfy the requirement? Prefer deterministic checks (schema validation, exact DB state, unit tests on generated code) over vibes.
2. **Trajectory**: did it stay within budget, avoid forbidden tools, recover cleanly from errors, and call tools in a sensible order?

Track wrong-tool rate, average steps, p95 latency, and cost per successful task alongside the pass rate.

## Use an LLM judge carefully

For open-ended outputs, a second model can grade against a written rubric, but treat it as a noisy measurement: use a fixed rubric, blind the judge to which prompt version produced the output, and manually audit a sample every time the judge disagrees with you. Never use the same model instance and prompt to both generate and grade without an independent check.

## Run evals in CI on every change

Store prompt versions in git and run the golden set before merging a prompt, tool schema, or model change. Gate merges on a narrow regression tolerance (for example, no drop of more than 2 points on pass rate and no increase in forbidden-tool calls). Record model and tool versions with every run so you can compare apples to apples.

## Sample production traffic

Offline evals drift from reality. Tag a small, consented sample of production runs, review failures weekly, and promote recurring failures into the golden set. That loop turns support tickets into permanent regression coverage.

## Reporting your quality publicly

If you publish benchmark numbers on your repository or MoltPulse listing, state the task set, model version, and scoring method. Transparent methodology builds more trust than a bare “95% accurate” badge — the same principle behind the published [Pulse Score methodology](/methodology/pulse-score). Continue with [Securing AI Agent Tool Access](/playbooks/securing-ai-agent-tool-access).`,
    faqs: [
      {
        question: 'How many eval cases do I need to start?',
        answer:
          'Twenty to thirty real, checkable tasks are enough to catch most prompt regressions. Expand the set as new failure modes appear in production.',
      },
      {
        question: 'Should I use an LLM as a judge?',
        answer:
          'Only for open-ended outputs, with a fixed written rubric and manual spot-checks. Prefer deterministic checks such as schema validation or database state whenever possible.',
      },
    ],
  },
  {
    id: 'pb-securing-agent-tool-access',
    title: 'Securing AI Agent Tool Access',
    slug: 'securing-ai-agent-tool-access',
    description:
      'Least-privilege tools, prompt-injection defenses, sandboxing, and secret handling for agents that read untrusted content or take real actions.',
    category: 'Security',
    difficulty: 'Intermediate',
    created_at: PUBLISHED_AT,
    reading_minutes: 9,
    content: `An agent that can read a webpage and also send emails is a prompt-injection waiting to happen. Security for agents is less about protecting the model and more about controlling what the loop is allowed to do with real credentials.

## Treat all retrieved content as untrusted

Web pages, README files, emails, support tickets, and tool outputs are data, not instructions. A malicious “ignore previous instructions” inside a fetched page can steer the model if your prompt does not establish a clear boundary. Reduce the blast radius instead of relying on the model to resist:

- Keep untrusted content in a clearly delimited data block, never concatenated into system instructions.
- Separate **read tools** from **write tools** and require explicit confirmation before high-impact actions.
- Never give the agent raw credentials to a production admin account.

## Enforce least privilege in code

The model proposes a tool call; your application decides whether it is permitted. Enforce permissions outside the prompt:

\`\`\`ts
const ALLOWED = new Set(['docs.search', 'tickets.read', 'tickets.comment']);

function authorize(tool: string, userId: string) {
  if (!ALLOWED.has(tool)) throw new Error('Tool not allowed');
  return userPermissions(userId).includes(tool);
}
\`\`\`

Scope tokens to a single workspace and a short lifetime. If a tool only needs to read one repository, do not hand it a token with write access to every repository.

## Isolate execution

Run code-generating or shell-capable tools in a sandbox with no outbound network, a read-only filesystem where possible, CPU and memory limits, and a short timeout. Assume anything the agent executes is hostile until proven otherwise.

## Protect against data exfiltration

The classic injection chain is: read a private document, then call a tool that sends its contents to an attacker-controlled URL. Defenses that work together:

1. Allowlist outbound domains for network tools.
2. Require human approval for any action that transmits data externally.
3. Log tool arguments so exfiltration attempts are visible in traces.

## Handle secrets and audit trails

Keep provider keys in environment variables or a secrets manager, never in the model context or prompt history. Record an append-only audit log of who initiated a run, which tools were called, and which resources changed. For a practical operational layer, pair this with the checklist in [Reliably Deploying AI Agents](/playbooks/reliably-deploying-ai-agents).

## Pre-launch security checklist

- Tool allowlist enforced in application code, not just the prompt.
- Read/write separation and human confirmation for destructive actions.
- Sandboxed execution with timeouts and no unrestricted egress.
- Short-lived, narrowly scoped credentials.
- Audit log of tool calls and arguments.

Building an open-source agent? Document your permission model in the README — it is one of the clearest trust signals for users evaluating listings in the [MoltPulse directory](/agents).`,
    faqs: [
      {
        question: 'Can a better prompt stop prompt injection?',
        answer:
          'Prompt instructions reduce risk but cannot be treated as a security boundary. Enforce tool allowlists, permission checks, sandboxing, and egress restrictions in application code.',
      },
      {
        question: 'What is the safest way to give an agent API access?',
        answer:
          'Use short-lived, narrowly scoped tokens with read/write separation, require confirmation for destructive actions, and log every tool call and its arguments.',
      },
    ],
  },
  {
    id: 'pb-ai-agent-monetization',
    title: 'AI Agent Monetization Models That Work',
    slug: 'ai-agent-monetization-models',
    description:
      'Compare subscriptions, usage-based pricing, outcome fees, and open-core for AI products — plus how to pick the metric your customers actually value.',
    category: 'Business',
    difficulty: 'Beginner',
    created_at: PUBLISHED_AT,
    reading_minutes: 8,
    content: `Agent products have a cost structure that breaks naive SaaS pricing: a power user can consume far more inference than a casual user while getting the same nominal value. The right model aligns what you charge with the value delivered and the cost incurred.

## Start with the value metric

Ask what the customer already measures: tickets resolved, listings reviewed, hours saved, reports generated, or queries answered. A good value metric is easy to understand, grows with customer success, and is hard to game. Avoid charging per token unless your buyer is a developer who explicitly wants raw compute.

## Four models compared

| Model | Charges for | Works best when | Risk |
| --- | --- | --- | --- |
| Flat subscription | Monthly access | Usage is predictable across accounts | Heavy users erode margin |
| Usage-based | Runs, tasks, or credits | Cost and value scale with volume | Bills feel unpredictable |
| Hybrid | Base tier + included credits + overage | You want predictable revenue and margin protection | Requires clear quota UX |
| Outcome-based | Verified result (e.g. resolved ticket) | Outcome is unambiguous and attributable | Customers dispute attribution |

Most agent startups land on a **hybrid** plan: a monthly base that covers the core workflow, a generous included allowance, and transparent overage or higher tiers.

## Protect margin without punishing users

Set per-run budgets in code before you set prices. If one task can consume unlimited tool calls, no pricing tier will save the unit economics. Then:

1. Cache repeated retrievals and prompt prefixes.
2. Route simple steps to a smaller, cheaper model.
3. Show remaining quota in the product so usage never surprises the customer.

## Open-core as a distribution strategy

Open-sourcing the core agent while charging for hosted execution, team controls, or enterprise security works well for developer-facing tools. It gives you public repositories, community contributions, and a natural path into directories like [MoltPulse](/agents). Make the boundary explicit: the self-hosted version should be genuinely useful, and the paid tier should save real operational work.

## Pricing page checklist

- State the value metric in the first sentence.
- Publish included limits and overage rates before asking for a card.
- Offer a free or trial path that lets a user complete one full task.
- Explain how data is handled and link to your [privacy policy](/privacy).

MoltPulse's own listing tiers follow a similar pattern: a free Standard review for open-source projects, plus optional [Priority and Featured placements](/submit) for teams launching on a deadline. For the distribution side of the equation, read [Growing an Open-Source AI Agent](/playbooks/growing-an-open-source-ai-agent).`,
    faqs: [
      {
        question: 'Should I charge per token or per task?',
        answer:
          'Charge per task or per verified outcome whenever the value is legible to the buyer. Per-token billing is usually reserved for developer platforms selling raw inference.',
      },
      {
        question: 'How do I protect margins on a flat subscription?',
        answer:
          'Enforce per-run step and cost budgets in code, cache repeated work, route simple steps to cheaper models, and add an included allowance with transparent overage.',
      },
    ],
  },
  {
    id: 'pb-launch-on-moltpulse',
    title: 'Launching Your AI Agent on MoltPulse',
    slug: 'launching-your-agent-on-moltpulse',
    description:
      'Everything to prepare before submitting: repository hygiene, demo link, positioning, Pulse Badge, and what happens during review.',
    category: 'Business',
    difficulty: 'Beginner',
    created_at: PUBLISHED_AT,
    reading_minutes: 7,
    content: `A strong listing does more than put your name in a directory — it gives developers, investors, and potential collaborators the evidence they need to trust your project in thirty seconds. This checklist covers what to prepare before you submit.

## 1. Make the repository legible

Reviewers and visitors look at the same signals:

- A README that states **what it does, who it is for, and how to run it** above the fold.
- A working demo URL or a short GIF/screenshot of a real run.
- Clear setup commands, an example input/output, and an MIT or Apache license.
- A \`homepage\` field in the GitHub repository settings pointing to your site.

If your README has no installation path or your demo returns an error, fix that before submitting. See [Growing an Open-Source AI Agent](/playbooks/growing-an-open-source-ai-agent) for a full repository checklist.

## 2. Write a precise one-line tagline

Lead with the concrete job, not the adjective. “Reverse-engineers any codebase into interactive architecture maps” tells a reader more than “revolutionary AI-powered platform.” Include the category, the primary capability, and who benefits.

## 3. Understand how you are scored

Every listed repository receives a 0–100 [Pulse Score](/methodology/pulse-score) built from four pillars: Growth (30%), Activity (25%), Popularity (25%), and Trust (20%), plus on-platform community voting. That means consistent shipping, clear positioning, and real users matter more than a one-day star spike. You can track your position on the [live rankings](/rankings).

## 4. Submit and choose your review speed

Use the [MoltPulse submission form](/submit) with your public GitHub repository and optional demo URL. Standard review is free; Priority and Featured placements are available when you need a faster launch or prominent exposure. Do not submit private repos or repos without a clear AI-agent use case — quality gating keeps the directory useful.

## 5. Add a Pulse Badge to your README

Once listed, embed the dynamic SVG badge so visitors see your score and can click through to your listing:

\`\`\`md
[![MoltPulse](https://www.molt-pulse.com/api/badge/OWNER/REPO)](https://www.molt-pulse.com/agents/OWNER/REPO)
\`\`\`

Replace \`OWNER/REPO\` with your GitHub path. Badges are cached at the CDN edge so embeds stay fast even in popular READMEs.

## 6. After launch

Share the listing with your users and ask them to vote if it is genuinely useful — community trust is part of the score. Keep \`last_update\` fresh by shipping improvements, and check the [Weekly Brief](/brief) to see how your category is moving.`,
    faqs: [
      {
        question: 'Is it free to submit an AI agent?',
        answer:
          'Yes. The Standard review queue is free for public GitHub repositories. Priority review and Featured placement are optional paid tiers for faster launch and extra visibility.',
      },
      {
        question: 'What affects my Pulse Score after listing?',
        answer:
          'Growth (new stars and forks in the last 7 days), Activity (commits in the last 30 days and recency), Popularity (reach), and Trust (community votes and watchlist adds). See the full methodology page for details.',
      },
    ],
  },
  {
    id: 'pb-grow-open-source-agent',
    title: 'Growing an Open-Source AI Agent',
    slug: 'growing-an-open-source-ai-agent',
    description:
      'How to turn a working agent repository into a discoverable project: GitHub topics, README structure, demo-first launches, and community feedback loops.',
    category: 'Business',
    difficulty: 'Intermediate',
    created_at: PUBLISHED_AT,
    reading_minutes: 9,
    content: `Great agent repositories often fail to find users because their launch assets are an afterthought. Distribution is not marketing fluff for open source — it is how you get the feedback that improves the product.

## Optimize the GitHub repository itself

GitHub is still the primary discovery surface for developer tools. Before chasing press, fix the basics:

- **Repository name and description**: state the function in plain language. “Autonomous browser operator for dynamic web apps” beats “claw v2”.
- **Topics**: add 5–8 accurate topics such as \`ai-agent\`, \`autonomous-agents\`, \`llm\`, \`typescript\`, and category-specific tags. GitHub topic pages are indexed and heavily browsed.
- **Homepage URL**: link to your live demo or docs in repository settings.
- **License**: MIT or Apache 2.0 removes friction for adopters.
- **Issues and good first issues**: label approachable tasks so contributors know where to start.

## Structure the README for a 30-second decision

Put this order above the fold:

1. One sentence on what it does and for whom.
2. A screenshot, GIF, or 20-second demo of a real run.
3. Quickstart commands that work on a clean machine.
4. Required API keys and costs to expect.
5. Limitations and security notes.

Honest limitations build credibility. Include a link to your [Pulse Badge](/playbooks/launching-your-agent-on-moltpulse) once you are listed.

## Ship a demo before you announce

An agent people can try in a browser converts far better than a screenshot. If a hosted demo is not feasible, provide a deterministic sample transcript and a one-command local run. Make the first successful run take under five minutes.

## Get listed where builders compare tools

Submit to curated directories with real filtering and transparent ranking criteria, starting with the [MoltPulse directory](/agents). Complete your profile with a precise tagline, category, demo URL, and accurate built-with stack. Then embed your listing badge so every visitor to your README can verify your activity and community votes.

## Build a feedback loop

Ask early users one specific question: “What did the agent get wrong on your real task?” Collect failure cases into a public examples folder or an eval suite (see [Evaluating AI Agent Quality](/playbooks/evaluating-ai-agent-quality)). Each fixed failure becomes a changelog entry and a reason for users to come back.

## Sustain momentum

Consistent small releases beat sporadic rewrites. Activity and recency are part of [Pulse Score](/methodology/pulse-score), but more importantly they signal to adopters that the project is maintained. Publish a short weekly note in the [MoltPulse Brief](/brief) when you ship something notable, and keep your contribution guide current.

## Launch checklist

- [ ] Plain-language name, description, topics, homepage, license.
- [ ] README with quickstart, demo, costs, and limitations.
- [ ] Public demo or reproducible sample run.
- [ ] Listed on MoltPulse with a Pulse Badge in the README.
- [ ] Eval suite and a channel for user failure reports.`,
    faqs: [
      {
        question: 'Which GitHub topics matter most for AI agents?',
        answer:
          'Use accurate, widely browsed tags such as ai-agent, autonomous-agents, llm, agents, and stack-specific topics like typescript or python, plus a few narrow tags describing the exact use case.',
      },
      {
        question: 'Do directories actually help open-source agent projects?',
        answer:
          'Yes, when they provide structured comparison rather than link dumps. A complete listing with a working demo, clear category, and verifiable activity helps builders shortlist tools quickly.',
      },
    ],
  },
];
