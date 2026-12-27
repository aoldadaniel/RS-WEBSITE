const ALLOWED_ORIGINS = new Set([
  "https://aoldadaniel.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
  "null",
]);

function responseHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin),
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: responseHeaders(origin),
      });
    }

    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/channels") {
      return jsonResponse({ error: "Not found" }, 404, origin);
    }

    const handle = url.searchParams.get("handle");
    const channelId = url.searchParams.get("id");
    const validHandle = handle && /^@[\w.-]{1,30}$/.test(handle);
    const validChannelId = channelId && /^[\w-]{10,40}$/.test(channelId);
    if (Boolean(validHandle) === Boolean(validChannelId)) {
      return jsonResponse({ error: "Provide one valid channel handle or ID." }, 400, origin);
    }
    if (!env.YOUTUBE_API_KEY) {
      return jsonResponse({ error: "YouTube lookup is not configured." }, 503, origin);
    }

    const params = new URLSearchParams({
      key: env.YOUTUBE_API_KEY,
      part: "snippet,statistics",
    });
    if (validHandle) params.set("forHandle", handle);
    else params.set("id", channelId);

    let data;
    try {
      const youtubeUrl = `https://www.googleapis.com/youtube/v3/channels?${params}`;
      const response = await fetch(youtubeUrl);
      if (!response.ok) {
        console.error("YouTube Data API returned status", response.status);
        return jsonResponse({ error: "YouTube lookup failed." }, 502, origin);
      }
      data = await response.json();
    } catch (error) {
      console.error("YouTube Data API request failed.", error);
      return jsonResponse({ error: "YouTube lookup failed." }, 502, origin);
    }

    const item = data.items?.[0];
    if (!item) {
      return jsonResponse({ error: "Channel not found." }, 404, origin);
    }

    const thumbnails = item.snippet?.thumbnails || {};
    const logo = thumbnails.medium?.url || thumbnails.default?.url || "";
    return jsonResponse(
      {
        name: item.snippet?.title || "",
        description: item.snippet?.description || "",
        logo,
        subscribers: item.statistics?.hiddenSubscriberCount
          ? null
          : Number(item.statistics?.subscriberCount) || 0,
      },
      200,
      origin
    );
  },
};
