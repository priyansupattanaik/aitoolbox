import { ENV } from "./env.js";

/**
 * Site metadata and branding defaults
 */
export const SITE_CONFIG = {
  title: ENV.SITE_TITLE,
  author: ENV.SITE_AUTHOR,
  language: "en",
  githubUrl: ENV.GITHUB_REPO_URL,
  description: "Discover AI tools and resources in a curated directory. Search by name, task or category, and explore tools that match your needs.",
  themeColor: "#0C0C0D",
};
