// Cloudflare Worker Code (Paste this in Cloudflare)

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const targetUrl = url.searchParams.get("url");

    // 1. Agar URL nahi hai to error do
    if (!targetUrl) {
      return new Response("Missing URL parameter", { status: 400 });
    }

    // 2. Headers set karo (Taaki Original Server ko lage request valid hai)
    const newHeaders = new Headers({
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Referer": "https://appx-play.akamai.net.in/", // Ye bahut zaroori hai
      "Origin": "https://appx-play.akamai.net.in"
    });

    try {
      const response = await fetch(targetUrl, {
        headers: newHeaders,
        method: "GET"
      });

      // 3. Agar M3U8 Playlist hai (URL Rewrite Logic)
      if (targetUrl.includes(".m3u8")) {
        let text = await response.text();
        const baseUrl = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
        
        // Har .ts file ke aage wapas yehi Cloudflare Worker ka URL laga do
        text = text.replace(/^(?!#)([^\r\n]+)$/gm, (line) => {
          if (line.startsWith("http")) {
             return `${url.origin}?url=${encodeURIComponent(line)}`;
          }
          return `${url.origin}?url=${encodeURIComponent(baseUrl + line)}`;
        });

        return new Response(text, {
          headers: {
            "Content-Type": "application/vnd.apple.mpegurl",
            "Access-Control-Allow-Origin": "*", // CORS Error Fix
            "Cache-Control": "no-cache"
          }
        });
      }

      // 4. Agar TS Segment (Video Data) hai - Direct Stream karo
      const newRes = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": response.headers.get("Content-Type") || "video/mp2t"
        }
      });
      return newRes;

    } catch (e) {
      return new Response("Proxy Error: " + e.message, { status: 500 });
    }
  }
};
