llm-context-updater/
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── src/
│   ├── index.ts              # Точка входа
│   ├── config/
│   │   ├── database.ts       # Конфигурация Qdrant
│   │   └── environment.ts    # Переменные окружения
│   ├── services/
│   │   ├── embeddings.ts     # Сервис создания эмбеддингов
│   │   ├── vectorStore.ts    # Работа с векторной БД
│   │   ├── fileWatcher.ts    # Мониторинг файловой системы
│   │   ├── gitService.ts     # Работа с Git
│   │   └── lmStudioApi.ts    # Интеграция с LM Studio
│   ├── handlers/
│   │   ├── webhookHandler.ts # Обработка git webhooks
│   │   └── fileHandler.ts    # Обработка изменений файлов
│   ├── utils/
│   │   ├── fileParser.ts     # Парсинг кода
│   │   ├── chunker.ts        # Разделение на чанки
│   │   └── logger.ts         # Логирование
│   └── types/
│       └── index.ts          # TypeScript типы
├── data/
│   └── repositories/         # Клонированные репозитории
└── logs/
    └── app.log              # Логи приложения
