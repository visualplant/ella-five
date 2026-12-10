import path from "path";
const root = path.dirname(new URL(import.meta.url).pathname);
export default {
  poweredByHeader: false, outputFileTracingRoot: root,
  // Content is read with fs at request time (root layout, dynamic pages like /confirm).
  // Trace it into every serverless function so it exists on /var/task.
  outputFileTracingIncludes: { "/**": ["./content/**/*", "./data/**/*", "./assets/fonts/Inter-*.ttf", "./assets/fonts/Newsreader-*.ttf"] },
  webpack: (c) => { c.resolve.alias["@"] = root; return c; },
  // The default vertical (AI) lives at the root; /ai is an alias that points to the canonical root.
  // Share images (opengraph-image routes) are for social cards, not search results. noindex keeps them
  // out of Search Console's "Crawled - currently not indexed" report; social scrapers ignore it.
  async headers() { return [{ source: "/opengraph-image", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }, { source: "/:path*/opengraph-image", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }, { source: "/api/v1/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }, { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" }, { key: "Access-Control-Allow-Headers", value: "Authorization, Content-Type" }] }]; },
  // Markdown for AI agents (app/md): only when the request asks for text/markdown, or for a ".md" URL.
  // Browsers never send that Accept value, so HTML pages and their caching are unchanged. Pages without a
  // markdown version (directory, forms, API, files) are excluded and keep serving their normal response.
  async rewrites() {
    const md = [{ type: "header", key: "accept", value: "(.*)text/markdown(.*)" }];
    const skip = "(?!api/|_next/|md(?:/|$)|people(?:/|$)|claim|confirm|unsubscribe|subscribe|developers|privacy|release-notes|badge|b(?:/|$)|search)(?!.*opengraph-image)(?!.*\\.[A-Za-z0-9]+$)";
    return {
      beforeFiles: [
        { source: "/", has: md, destination: "/md" },
        { source: `/:path(${skip}.+)`, has: md, destination: "/md/:path" },
        { source: "/index.md", destination: "/md" },
        { source: "/:path((?!api/|_next/|md/).+)\\.md", destination: "/md/:path" },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/ai", destination: "/", permanent: true },
      { source: "/ai/:category", destination: "/:category", permanent: true },
      { source: "/rising", destination: "/rising-stars", permanent: false },
      { source: "/changelog", destination: "/release-notes", permanent: true },
      { source: "/archive/2026-10-20", destination: "/archive/2026-10-19", permanent: false },
      { source: "/blog/a-walk-through-the-design-list", destination: "/blog/a-walk-through-the-design-list-2026-11-30", statusCode: 301 },
      { source: "/blog/a-walk-through-the-technical-list", destination: "/blog/a-walk-through-the-technical-list-2026-11-30", statusCode: 301 },
    ];
  },
};
