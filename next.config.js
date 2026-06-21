/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@langchain/langgraph", "@langchain/core", "@langchain/openai"],
  },
};

module.exports = nextConfig;
