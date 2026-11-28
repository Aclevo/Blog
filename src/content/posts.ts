/*
  The post index. The data behind it is generated from the Markdown in
  content/posts/ — edit those files, then run `bun run content` (the dev,
  build, test and typecheck scripts all do it for you).

  A generated module is used instead of `import.meta.glob` so the same data
  loads in three places without a bundler-specific API: the browser bundle, the
  Cloudflare Worker (feeds, sitemap, share cards) and `bun test`.
*/
export { POSTS } from './posts.generated'
