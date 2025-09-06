# Multi-stage Dockerfile для Node.js приложения

# Стадия сборки
FROM node:18-alpine AS builder

WORKDIR /app

# Копируем package файлы для кеширования зависимостей
COPY package*.json ./
COPY tsconfig.json ./

# Устанавливаем все зависимости (включая dev)
RUN npm ci

# Копируем исходный код
COPY src/ ./src/

# Компилируем TypeScript в JavaScript
RUN npm run build

# Production стадия
FROM node:18-alpine AS production

# Создаем пользователя для безопасности
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

# Устанавливаем системные зависимости
RUN apk add --no-cache \
    git \
    curl \
    ca-certificates

# Копируем только production dependencies
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Копируем скомпилированные файлы из стадии сборки
COPY --from=builder /app/dist ./dist

# Создаем необходимые директории
RUN mkdir -p /app/data/repositories /app/logs && \
    chown -R nodejs:nodejs /app

# Переключаемся на непривилегированного пользователя
USER nodejs

# Проверка здоровья приложения
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3001/health || exit 1

# Экспортируем порты
EXPOSE 3000 3001

# Команда запуска
CMD ["node", "dist/index.js"]