FROM node:24.22.1-bookworm-slim
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts/check-node-version.cjs ./scripts/check-node-version.cjs
RUN npm ci --include=dev
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3990
RUN mkdir -p /app/data
EXPOSE 3990
CMD ["npm", "run", "start"]
