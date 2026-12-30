export const dynamic = 'force-static';

const CONTENT = `# MoltPulse

> MoltPulse is an open-source discovery platform for AI-built software and autonomous agents, tracking 1,000+ public GitHub repositories with a 0-100 Pulse Score and community voting.

MoltPulse helps developers, investors, and builders discover, compare, and rank AI agents, AI-built apps, task bots, and developer frameworks using live GitHub telemetry and community votes.

## Key pages

- [Directory](https://www.molt-pulse.com/agents): browse and filter 1,000+ AI agents and AI-built software by category, Pulse Score, stars, and activity.
- [Rankings](https://www.molt-pulse.com/rankings): live leaderboards by GitHub stars and community votes.
- [Pulse Score methodology](https://www.molt-pulse.com/methodology/pulse-score): how the 0-100 score is calculated (Growth 30%, Activity 25%, Popularity 25%, Trust 20%).
- [Weekly Brief](https://www.molt-pulse.com/brief): weekly new listings, rising repositories, and ecosystem signals.
- [Playbooks](https://www.molt-pulse.com/playbooks): guides for building, deploying, securing, and growing AI software.
- [Submit a product](https://www.molt-pulse.com/submit): list an AI agent or AI-built app (free Standard review, Priority, or Featured).
- [Privacy Policy](https://www.molt-pulse.com/privacy)
- [Terms of Service](https://www.molt-pulse.com/terms)
- [Source code on GitHub](https://github.com/kartikgarg3000/MoltPulse)

## Playbooks

- [How to Build Your First AI Agent](https://www.molt-pulse.com/playbooks/how-to-build-your-first-ai-agent)
- [AI Agent Architecture Patterns That Actually Scale](https://www.molt-pulse.com/playbooks/ai-agent-architecture-patterns)
- [Reliably Deploying AI Agents to Production](https://www.molt-pulse.com/playbooks/reliably-deploying-ai-agents)
- [Evaluating AI Agent Quality Before Launch](https://www.molt-pulse.com/playbooks/evaluating-ai-agent-quality)
- [Securing AI Agent Tool Access](https://www.molt-pulse.com/playbooks/securing-ai-agent-tool-access)
- [AI Agent Monetization Models That Work](https://www.molt-pulse.com/playbooks/ai-agent-monetization-models)
- [Launching Your AI Agent on MoltPulse](https://www.molt-pulse.com/playbooks/launching-your-agent-on-moltpulse)
- [Growing an Open-Source AI Agent](https://www.molt-pulse.com/playbooks/growing-an-open-source-ai-agent)

## Machine-readable endpoints

- [Pulse Score badge](https://www.molt-pulse.com/api/badge/{owner}/{repo}): dynamic SVG badge for GitHub READMEs.
- [XML sitemap](https://www.molt-pulse.com/sitemap.xml)

## Definition

Pulse Score: a 0-100 ranking metric published by MoltPulse that combines Growth (30%, new stars and forks in the last 7 days), Activity (25%, commits in the last 30 days and recency), Popularity (25%, total reach), and Trust (20%, on-platform votes and watchlist additions).
`;

export function GET() {
  return new Response(CONTENT, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
