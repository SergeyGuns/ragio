# Инструкция по запуску LLM Context Updater

## Быстрый старт

### 1. Клонирование и настройка

```bash
git clone https://github.com/your-username/llm-context-updater.git
cd llm-context-updater

# Копирование файла окружения
cp .env.example .env

# Редактирование переменных окружения
nano .env
```

### 2. Настройка переменных окружения

Отредактируйте файл `.env` и укажите ваши настройки:

```bash
# GitHub настройки
GITHUB_TOKEN=your_github_token_here
WEBHOOK_SECRET=your_webhook_secret_here

# LM Studio API
LM_STUDIO_URL=http://192.168.1.100:1234

# Репозитории для мониторинга
MONITORED_REPOSITORIES=owner/repo1,owner/repo2
```

### 3. Запуск через Docker Compose

```bash
# Сборка и запуск всех сервисов
docker-compose up -d

# Просмотр логов
docker-compose logs -f llm-context-updater

# Остановка сервисов
docker-compose down
```

### 4. Проверка работоспособности

```bash
# Health check
curl http://localhost:3001/health

# Статус сервисов
curl http://localhost:3001/ready

# API статус
curl http://localhost:3000/api/status
```

## Настройка GitHub Webhook

### 1. В настройках репозитория GitHub:

1. Перейдите в Settings → Webhooks
2. Нажмите "Add webhook"
3. Укажите Payload URL: `http://your-server:3000/webhook/github`
4. Content type: `application/json`
5. Secret: значение из `WEBHOOK_SECRET` в .env
6. Events: выберите "Just the push event"
7. Active: ✓

### 2. Проверка webhook'а:

```bash
# Просмотр логов webhook'ов
docker-compose logs -f llm-context-updater | grep webhook
```

## Настройка LM Studio

### 1. Запуск LM Studio:

1. Откройте LM Studio на отдельном компьютере
2. Загрузите модель (рекомендуется llama-2 или code-llama)
3. Перейдите в Server режим
4. Запустите сервер на порту 1234
5. Убедитесь, что сервер доступен из локальной сети

### 2. Проверка соединения:

```bash
# Тест соединения с LM Studio
curl http://192.168.1.100:1234/v1/models
```

## API Endpoints

### Основные endpoints:

```bash
# Получить статус системы
GET /api/status

# Список мониторимых репозиториев
GET /api/repositories

# Принудительное обновление репозитория
POST /api/repositories/{owner}/{repo}/update

# Поиск в контексте
GET /api/search?query=function&limit=10

# Статистика системы
GET /api/stats
```

### Health endpoints:

```bash
# Проверка здоровья
GET /health

# Проверка готовности сервисов
GET /ready
```

## Мониторинг и логи

### Просмотр логов:

```bash
# Все логи
docker-compose logs -f

# Только основное приложение
docker-compose logs -f llm-context-updater

# Только Qdrant
docker-compose logs -f qdrant

# Логи в файле
tail -f logs/app.log
```

### Мониторинг файловой системы:

```bash
# Просмотр активности watcher'а
docker-compose logs -f llm-context-updater | grep "File changed"
```

## Устранение неполадок

### Распространенные проблемы:

1. **Qdrant не запускается**:
   ```bash
   docker-compose down
   docker volume rm llm-context-updater_qdrant_storage
   docker-compose up -d
   ```

2. **Нет соединения с LM Studio**:
   - Проверьте, что LM Studio запущен в server режиме
   - Убедитесь, что URL правильный в .env
   - Проверьте firewall настройки

3. **GitHub webhook не работает**:
   - Проверьте secret в настройках webhook'а
   - Убедитесь, что сервер доступен из интернета
   - Используйте ngrok для тестирования:
     ```bash
     ngrok http 3000
     ```

4. **Embeddings не генерируются**:
   - Проверьте, что FastEmbed инициализировался
   - При первом запуске модель может скачиваться
   - Проверьте логи на ошибки

### Полезные команды:

```bash
# Перезапуск только основного приложения
docker-compose restart llm-context-updater

# Просмотр использования ресурсов
docker stats

# Подключение к контейнеру
docker exec -it llm-context-updater /bin/sh

# Очистка данных Qdrant
docker-compose down -v
docker-compose up -d
```

## Production настройки

### Безопасность:

1. Настройте HTTPS с помощью nginx
2. Используйте strong secrets
3. Ограничьте доступ к API
4. Настройте rate limiting

### Масштабирование:

1. Увеличьте ресурсы для Qdrant
2. Оптимизируйте batch size для embeddings
3. Настройте мониторинг производительности

### Backup:

```bash
# Backup Qdrant данных
docker run --rm -v llm-context-updater_qdrant_storage:/data -v $(pwd):/backup alpine tar czf /backup/qdrant-backup.tar.gz /data

# Restore Qdrant данных
docker run --rm -v llm-context-updater_qdrant_storage:/data -v $(pwd):/backup alpine tar xzf /backup/qdrant-backup.tar.gz -C /
```