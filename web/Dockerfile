# 安装并构建 Vue 前端，再使用 Vite 提供本地联调页面。
FROM node:22-bookworm-slim
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY styles.css /app/styles.css
COPY assets /app/assets
COPY web .
RUN npm run build
USER node
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173", "--strictPort", "--configLoader", "native"]
