# Frontend

React + TypeScript + Vite.

## Запуск

Нужны Node.js и Yarn. Yarn ставится один раз глобально, а не внутрь проекта:

```bash
npm install -g yarn
```

Из папки `frontend`:

```bash
cd frontend
yarn install
yarn start
```

`yarn start` поднимает dev-сервер Vite. Адрес будет в терминале, обычно http://localhost:5173.

## Другие команды

```bash
yarn dev       # то же, что yarn start
yarn build     # сборка в dist
yarn preview   # просмотр собранной версии
yarn lint      # проверка ESLint
```
