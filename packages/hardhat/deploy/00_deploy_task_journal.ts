import { deployScript, artifacts } from "../rocketh/deploy.js";

/**
 * Деплоит TaskJournal. Владелец журнала — аккаунт деплоера
 * (на localhost это первый аккаунт Hardhat).
 */
export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    const taskJournal = await env.deploy("TaskJournal", {
      account: deployer,
      artifact: artifacts.TaskJournal,
      args: [deployer],
    });

    const owner = await env.read(taskJournal, { functionName: "owner" });
    console.log("📒 TaskJournal deployed, owner:", owner);
  },
  {
    tags: ["TaskJournal"],
  },
);
