# 📒 Task Journal DApp — журнал выполнения задач

Децентрализованное приложение для учёта выполнения задач: владелец журнала создаёт задачи,
а любой адрес отмечает по каждой задаче свой статус: **«выполнил»** или **«не выполнил»**.
Все отметки хранятся в смарт-контракте, и каждое изменение статуса порождает событие в блокчейне.

Автор: Коноплянников Николай Дмитриевич, группа РИ-430934.

Стек: Solidity 0.8.30 · Hardhat 3 · [Scaffold-ETH 2](https://scaffoldeth.io) (Next.js, wagmi, viem, RainbowKit) · MetaMask.

## Смарт-контракт `TaskJournal`

Файл: [`packages/hardhat/contracts/TaskJournal.sol`](packages/hardhat/contracts/TaskJournal.sol)

| Тип | Элемент | Описание |
| --- | --- | --- |
| write | `createTask(string title)` | создать задачу (только владелец) |
| write | `setTaskStatus(uint256 taskId, bool completed)` | отметить свой статус по задаче; повторный вызов меняет отметку |
| view | `getTask(uint256 taskId)` | название и количество отметок «выполнил» / «не выполнил» |
| view | `getTaskCount()` | количество задач |
| view | `getStatus(uint256 taskId, address user)` | `(marked, completed)`: отмечался ли адрес и какой у него статус |
| event | `TaskStatusChanged(taskId, user, completed)` | эмитится при каждой отметке |
| event | `TaskCreated(taskId, title)` | эмитится при создании задачи |
| require | `onlyOwner`, `taskExists`, непустое название | защита от создания задач не владельцем и отметок по несуществующим задачам |

Владелец журнала — адрес, который задеплоил контракт (на локальной сети это аккаунт #0 Hardhat).

## Тесты

[`packages/hardhat/test/TaskJournal.ts`](packages/hardhat/test/TaskJournal.ts) — 3 теста:

1. **write**: `createTask` и `setTaskStatus` меняют состояние, повторная отметка корректно пересчитывает счётчики;
2. **event**: `setTaskStatus` эмитит `TaskStatusChanged` с правильными аргументами;
3. **require**: `createTask` от не-владельца и `setTaskStatus` по несуществующей задаче ревертятся.

```bash
yarn test
```

## Запуск локально

Нужны Node ≥ 22, Yarn и браузер с MetaMask.

```bash
yarn install
yarn chain      # терминал 1: локальная сеть Hardhat (chainId 31337, http://127.0.0.1:8545)
yarn deploy     # терминал 2: деплой TaskJournal
yarn seed       # (необязательно) создать 3 демо-задачи от имени владельца
yarn start      # терминал 3: фронтенд на http://localhost:3000
```

### MetaMask

1. Добавьте сеть: RPC `http://127.0.0.1:8545`, chainId `31337`, валюта `ETH`.
2. Чтобы создавать задачи, импортируйте аккаунт #0 Hardhat (он же владелец журнала): его публичный тестовый
   ключ печатает `yarn chain`. **Этот ключ общеизвестен, не используйте его вне локальной сети.**
3. Для отметок подойдёт любой аккаунт; пополнить его можно кнопкой Faucet в шапке приложения.
4. После перезапуска `yarn chain` сбросьте историю аккаунта в MetaMask (Settings → Advanced → Clear activity),
   иначе MetaMask возьмёт устаревший nonce.

## Страницы

- **Журнал** (`/`): список задач со счётчиками, статус выбранного адреса (по умолчанию — подключённого кошелька),
  лента событий `TaskStatusChanged`.
- **Отметить** (`/write`): кнопки «Выполнил» / «Не выполнил» по выбранной задаче и форма создания задачи.
  Под каждой формой показывается статус транзакции: подтверждение в кошельке → ожидание блока → успех (хеш tx)
  или ошибка (причина revert из `require`). Дополнительно работают всплывающие уведомления Scaffold-ETH.
- **Debug Contracts** (`/debug`): стандартная страница SE-2 для прямых вызовов контракта.

## Ручное тестирование

Чек-лист из 20 кейсов (подключение, чтение, запись, `require`, ошибки кошелька): [`docs/manual-tests.md`](docs/manual-tests.md).

## Скриншоты

| Действие | Результат |
| --- | --- |
| Отметка «Выполнил» по задаче #0 | ![](docs/screenshots/01-set-status-success.jpg) |
| Создание задачи не владельцем | ![](docs/screenshots/02-create-task-require-error.jpg) |
| Журнал: статусы и события | ![](docs/screenshots/03-journal-read-and-events.jpg) |

Репозиторий: https://github.com/nikolaiii66/task-journal-dapp · Отчёт (PDF): [`docs/report/`](docs/report/), пересборка — `python3 docs/report/build.py`. Структура отчёта: [`docs/report-outline.md`](docs/report-outline.md).
