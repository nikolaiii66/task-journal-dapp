"use client";

import { useState } from "react";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { TxState, TxStatus, errorMessage } from "~~/app/_components/TxStatus";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const TaskOption = ({ taskId }: { taskId: bigint }) => {
  const { data } = useScaffoldReadContract({
    contractName: "TaskJournal",
    functionName: "getTask",
    args: [taskId],
  });
  return (
    <option value={taskId.toString()}>
      #{taskId.toString()} — {data ? data[0] : "…"}
    </option>
  );
};

const WritePage: NextPage = () => {
  const { address } = useAccount();

  const { data: owner } = useScaffoldReadContract({ contractName: "TaskJournal", functionName: "owner" });
  const { data: taskCount } = useScaffoldReadContract({ contractName: "TaskJournal", functionName: "getTaskCount" });
  const isOwner = Boolean(address && owner && address.toLowerCase() === owner.toLowerCase());

  // Отдельный экземпляр хука на каждую форму, чтобы статусы tx не смешивались.
  const createTx = useScaffoldWriteContract({ contractName: "TaskJournal" });
  const statusTx = useScaffoldWriteContract({ contractName: "TaskJournal" });

  // writeContractAsync ждёт и подпись, и включение в блок: isPending — ждём MetaMask, isMining без isPending — майнинг.
  const live = (s: TxState, tx: typeof createTx): TxState =>
    s.kind === "signing" && tx.isMining && !tx.isPending ? { kind: "mining" } : s;

  // --- создание задачи ---
  const [title, setTitle] = useState("");
  const [createState, setCreateState] = useState<TxState>({ kind: "idle" });

  const createTask = async () => {
    setCreateState({ kind: "signing" });
    try {
      const hash = await createTx.writeContractAsync({ functionName: "createTask", args: [title.trim()] });
      if (!hash) return setCreateState({ kind: "error", message: "транзакция не отправлена" });
      setCreateState({ kind: "success", hash });
      setTitle("");
    } catch (e) {
      setCreateState({ kind: "error", message: errorMessage(e) });
    }
  };

  // --- отметка статуса ---
  const [taskId, setTaskId] = useState("0");
  const [statusState, setStatusState] = useState<TxState>({ kind: "idle" });

  const setStatus = async (completed: boolean) => {
    setStatusState({ kind: "signing" });
    try {
      const hash = await statusTx.writeContractAsync({
        functionName: "setTaskStatus",
        args: [BigInt(taskId), completed],
      });
      if (!hash) return setStatusState({ kind: "error", message: "транзакция не отправлена" });
      setStatusState({ kind: "success", hash });
    } catch (e) {
      setStatusState({ kind: "error", message: errorMessage(e) });
    }
  };

  const ids = Array.from({ length: Number(taskCount ?? 0n) }, (_, i) => BigInt(i));
  const busy = (s: TxState) => s.kind === "signing" || s.kind === "mining";

  return (
    <div className="flex flex-col items-center grow px-4 py-10 gap-8">
      <h1 className="text-4xl font-bold">Отметить выполнение</h1>
      {!address && (
        <div className="alert alert-warning max-w-2xl">Подключите MetaMask кнопкой «Connect Wallet» вверху.</div>
      )}

      <div className="card bg-base-100 shadow w-full max-w-2xl">
        <div className="card-body gap-4">
          <h2 className="card-title">Моя отметка по задаче</h2>
          {ids.length === 0 ? (
            <p className="opacity-70">Задач пока нет.</p>
          ) : (
            <>
              <select
                className="select select-bordered w-full"
                value={taskId}
                onChange={e => setTaskId(e.target.value)}
              >
                {ids.map(id => (
                  <TaskOption key={id.toString()} taskId={id} />
                ))}
              </select>
              <div className="flex gap-3">
                <button
                  className="btn btn-success flex-1"
                  disabled={!address || busy(statusState)}
                  onClick={() => setStatus(true)}
                >
                  Выполнил
                </button>
                <button
                  className="btn btn-error flex-1"
                  disabled={!address || busy(statusState)}
                  onClick={() => setStatus(false)}
                >
                  Не выполнил
                </button>
              </div>
            </>
          )}
          <TxStatus state={live(statusState, statusTx)} />
        </div>
      </div>

      <div className="card bg-base-100 shadow w-full max-w-2xl">
        <div className="card-body gap-4">
          <h2 className="card-title">
            Новая задача
            {isOwner ? (
              <span className="badge badge-primary">вы владелец</span>
            ) : (
              <span className="badge badge-ghost">только владелец</span>
            )}
          </h2>
          {!isOwner && address && (
            <p className="text-sm opacity-70">
              Вы не владелец журнала: контракт отклонит транзакцию через <code>require</code>.
            </p>
          )}
          <input
            className="input input-bordered w-full"
            placeholder="Название задачи"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
          <button
            className="btn btn-primary"
            disabled={!address || !title.trim() || busy(createState)}
            onClick={createTask}
          >
            Создать задачу
          </button>
          <TxStatus state={live(createState, createTx)} />
        </div>
      </div>
    </div>
  );
};

export default WritePage;
