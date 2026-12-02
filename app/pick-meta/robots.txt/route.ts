// robots.txt of pickplanner.com. AI search crawlers are listed explicitly so
// their access never depends on the wildcard rule. Nothing is disallowed.
import { SITE } from "@/lib/pick/site"

export const dynamic = "force-static"

const AI = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "anthropic-ai", "PerplexityBot",
  "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "Bingbot", "DuckAssistBot", "Amazonbot",
  "meta-externalagent",
]

export function GET() {
  const blocks = AI.map((ua) => `User-Agent: ${ua}\nAllow: /\n`).join("\n")
  const body = `User-Agent: *\nAllow: /\n\n${blocks}\nSitemap: ${SITE.origin}/sitemap.xml\n`
  return new Response(body, { headers: { "Content-Type": "text/plain" } })
}
