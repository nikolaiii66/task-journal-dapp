/**
 * Создаёт демо-задачи в локально задеплоенном TaskJournal от имени владельца
 * (аккаунт #0 Hardhat — тот же, что деплоит контракт в `yarn deploy`).
 *
 * Запуск: yarn seed   (нужны запущенные `yarn chain` и `yarn deploy`)
 */
import { readFileSync } from "node:fs";
import { Contract, JsonRpcProvider, NonceManager, Wallet } from "ethers";

const RPC_URL = "http://127.0.0.1:8545";
// Публичный тестовый ключ аккаунта #0 Hardhat. Только для локальной сети.
const HARDHAT_ACCOUNT_0 = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

const TASKS = ["Сдать лабораторную по блокчейну", "Прочитать главу 3 учебника", "Подготовить отчёт по практике"];

async function main() {
  const deployment = JSON.parse(
    readFileSync(new URL("../deployments/default/TaskJournal.json", import.meta.url), "utf8"),
  );
  const provider = new JsonRpcProvider(RPC_URL);
  // NonceManager: автомайнинг Hardhat быстрее кэша ethers, иначе ловим «nonce has already been used».
  const owner = new NonceManager(new Wallet(HARDHAT_ACCOUNT_0, provider));
  const journal = new Contract(deployment.address, deployment.abi, owner);

  for (const title of TASKS) {
    const tx = await journal.createTask(title);
    await tx.wait();
    console.log(`➕ ${title}  (tx ${tx.hash})`);
  }
  console.log("📒 Всего задач:", (await journal.getTaskCount()).toString());
}

main().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
