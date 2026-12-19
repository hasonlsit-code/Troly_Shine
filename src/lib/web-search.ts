export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

/**
 * Lightweight, keyless live search fallback using DuckDuckGo HTML + Hacker News Algolia API.
 * Used for real-time lookup when OpenAI provider is selected or as supplemental live tech news.
 */
export async function searchWebLive(query: string, limit = 5): Promise<WebSearchResult[]> {
  const results: WebSearchResult[] = [];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(ddgUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const html = await res.text();
      const blocks = html.split(/class="result__body"/g).slice(1);
      for (const block of blocks) {
        if (results.length >= limit) break;
        const linkMatch = block.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        const snipMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i);
        if (!linkMatch) continue;

        let rawHref = linkMatch[1].replace(/&amp;/g, "&");
        // Unwrap DuckDuckGo redirect uddg parameter
        const uddg = rawHref.match(/[?&]uddg=([^&]+)/);
        if (uddg) {
          try {
            rawHref = decodeURIComponent(uddg[1]);
          } catch {
            // keep rawHref
          }
        }
        const title = stripHtml(linkMatch[2]);
        const snippet = snipMatch ? stripHtml(snipMatch[1]) : "";
        if (title && rawHref.startsWith("http")) {
          let host = "Web";
          try {
            host = new URL(rawHref).hostname.replace(/^www\./, "");
          } catch {
            // ignore
          }
          results.push({ title, url: rawHref, snippet, source: host });
        }
      }
    }
  } catch {
    // Fall through to HN search
  }

  // If tech/AI query returned few results, supplement from Hacker News Algolia API (fast, reliable JSON)
  if (results.length < 3) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const hnUrl = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
        query
      )}&tags=story&hitsPerPage=${limit}`;
      const res = await fetch(hnUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as {
          hits?: Array<{
            title?: string;
            url?: string;
            objectID?: string;
            points?: number;
            created_at?: string;
          }>;
        };
        for (const hit of data.hits ?? []) {
          if (results.length >= limit) break;
          const url = hit.url || (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : "");
          if (hit.title && url) {
            results.push({
              title: hit.title,
              url,
              snippet: `Thảo luận công nghệ nổi bật (${hit.points ?? 0} điểm • ${hit.created_at?.slice(0, 10) ?? ""})`,
              source: "Hacker News",
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return results;
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}
