# Static publishing

[The profile](../portfolio/site.json) is the source of truth for names, routes and ordering. The page body comes from explicitly referenced Markdown. The builder validates the input, collects referenced media and writes a static directory including navigation data. Article links remain usable without JavaScript.

Use `npm run site` for the default profile or `npm run site:sound` for the alternate example. Both can be read as files. Set `--base /portfolio-demo/` for a nested deployment. Use `npm run test:site` for links, keyboard traversal, category filters, copy behavior, direct URLs and fallback checks. A build replaces the selected output directory.
