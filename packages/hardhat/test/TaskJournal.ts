import { expect } from "chai";
import { network } from "hardhat";
import type { Abi_TaskJournal } from "../generated/abis/TaskJournal.js";
import { loadAndExecuteDeploymentsFromFiles } from "../rocketh/environment.js";

const { provider, networkHelpers, ethers } = await network.create();

async function deployFixture() {
  const env = await loadAndExecuteDeploymentsFromFiles({ provider });
  const { address, abi } = env.get<Abi_TaskJournal>("TaskJournal");
  const [owner, alice, bob] = await ethers.getSigners();
  const taskJournal = await ethers.getContractAt(abi, address, owner);
  // connect() в ethers v6 теряет тип контракта, возвращаем его явно.
  const as = (signer: typeof alice) => taskJournal.connect(signer) as typeof taskJournal;
  return { taskJournal, as, owner, alice, bob };
}

describe("TaskJournal", function () {
  it("write: createTask и setTaskStatus меняют состояние", async function () {
    const { taskJournal, as, alice } = await networkHelpers.loadFixture(deployFixture);

    await taskJournal.createTask("Сдать лабораторную");
    expect(await taskJournal.getTaskCount()).to.equal(1n);

    const [title] = await taskJournal.getTask(0);
    expect(title).to.equal("Сдать лабораторную");

    // До отметки статуса нет
    let [marked] = await taskJournal.getStatus(0, alice.address);
    expect(marked).to.equal(false);

    // Alice отмечает «выполнил», затем меняет на «не выполнил»
    await as(alice).setTaskStatus(0, true);
    let completed: boolean;
    [marked, completed] = await taskJournal.getStatus(0, alice.address);
    expect(marked).to.equal(true);
    expect(completed).to.equal(true);
    let [, doneCount, notDoneCount] = await taskJournal.getTask(0);
    expect(doneCount).to.equal(1n);
    expect(notDoneCount).to.equal(0n);

    await as(alice).setTaskStatus(0, false);
    [, completed] = await taskJournal.getStatus(0, alice.address);
    expect(completed).to.equal(false);
    [, doneCount, notDoneCount] = await taskJournal.getTask(0);
    expect(doneCount).to.equal(0n);
    expect(notDoneCount).to.equal(1n);
  });

  it("event: setTaskStatus эмитит TaskStatusChanged с нужными аргументами", async function () {
    const { taskJournal, as, bob } = await networkHelpers.loadFixture(deployFixture);

    await expect(taskJournal.createTask("Прочитать главу 3"))
      .to.emit(taskJournal, "TaskCreated")
      .withArgs(0n, "Прочитать главу 3");

    await expect(as(bob).setTaskStatus(0, true))
      .to.emit(taskJournal, "TaskStatusChanged")
      .withArgs(0n, bob.address, true);
  });

  it("require: не-owner не может создать задачу, статус по несуществующей задаче ревертится", async function () {
    const { as, alice } = await networkHelpers.loadFixture(deployFixture);

    await expect(as(alice).createTask("Чужая задача")).to.be.revertedWith("TaskJournal: caller is not the owner");

    await expect(as(alice).setTaskStatus(42, true)).to.be.revertedWith("TaskJournal: task does not exist");
  });
});
