# Glama health-check image: proves the MCP server starts and answers
# introspection (initialize + tools/list) inside a clean container.
# Runtime use stays local on the operator's Mac — this image is for
# registry verification only (no node data, no secrets inside).
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
EXPOSE 3000
CMD ["node", "src/mcp.mjs"]
