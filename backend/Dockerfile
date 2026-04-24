# ── Stage: runtime ────────────────────────────────────────────────────────────
FROM node:20-alpine

# FFmpeg + font for the free-tier watermark
RUN apk add --no-cache ffmpeg ttf-dejavu

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# Create upload / output dirs with correct permissions
RUN mkdir -p uploads outputs && chown node:node uploads outputs

USER node

EXPOSE 5000

CMD ["node", "src/index.js"]
