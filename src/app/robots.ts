import type { MetadataRoute } from "next";
import { site } from "@/config/site";

const disallow = ["/ama/", "/book/manage", "/api/"];

/**
 * Search and AI answer-engine crawlers are named explicitly so it is clear they are welcome
 * (ChatGPT, Claude, Perplexity, Gemini, Apple, Bing Copilot, etc.). Private paths stay blocked for all.
 */
const aiAndSearchBots = [
  "Googlebot",
  "Bingbot",
  "Google-Extended",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "DuckAssistBot",
  "Amazonbot",
  "meta-externalagent",
  "MistralAI-User",
  "cohere-ai",
  "YouBot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: aiAndSearchBots, allow: "/", disallow },
      { userAgent: "*", allow: "/", disallow },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
