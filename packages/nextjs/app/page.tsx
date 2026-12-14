"use client";

import { useState } from "react";
import Link from "next/link";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { useScaffoldEventHistory, useScaffoldReadContract, useTargetNetwork } from "~~/hooks/scaffold-eth";

const StatusBadge = ({ taskId, user }: { taskId: bigint; user?: string }) => {
  const { data } = useScaffoldReadContract({
    contractName: "TaskJournal",
    functionName: "getStatus",
    args: [taskId, user],
    query: { enabled: Boolean(user) },
  });

  if (!user) return <span className="opacity-50">—</span>;
  if (!data) return <span className="loading loading-dots loading-xs" />;
  const [marked, completed] = data;
  if (!marked) return <span className="badge badge-ghost whitespace-nowrap">нет отметки</span>;
  return completed ? (
    <span className="badge badge-success whitespace-nowrap">выполнил</span>
  ) : (
    <span className="badge badge-error whitespace-nowrap">не выполнил</span>
  );
};

const TaskRow = ({ taskId, user }: { taskId: bigint; user?: string }) => {
  const { data } = useScaffoldReadContract({
    contractName: "TaskJournal",
    functionName: "getTask",
    args: [taskId],
  });

  return (
    <tr>
      <td>{taskId.toString()}</td>
      <td className="font-medium">{data ? data[0] : <span className="loading loading-dots loading-xs" />}</td>
      <td className="text-success">{data?.[1].toString() ?? "…"}</td>
      <td className="text-error">{data?.[2].toString() ?? "…"}</td>
      <td>
        <StatusBadge taskId={taskId} user={user} />
      </td>
    </tr>
  );
};

const Journal: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const [otherAddress, setOtherAddress] = useState("");

  const viewedAddress = otherAddress || connectedAddress;

  const { data: taskCount } = useScaffoldReadContract({
    contractName: "TaskJournal",
    functionName: "getTaskCount",
  });
  const { data: owner } = useScaffoldReadContract({
    contractName: "TaskJournal",
    functionName: "owner",
  });

  const { data: events, isLoading: eventsLoading } = useScaffoldEventHistory({
    contractName: "TaskJournal",
    eventName: "TaskStatusChanged",
    watch: true,
  });

  const ids = Array.from({ length: Number(taskCount ?? 0n) }, (_, i) => BigInt(i));

  return (
    <div className="flex flex-col items-center grow px-4 py-10 gap-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2">Журнал выполнения задач</h1>
        <p className="opacity-70">Отметки «выполнил / не выполнил» хранятся в смарт-контракте TaskJournal.</p>
        <div className="flex flex-wrap justify-center items-center gap-2 mt-2 text-sm">
          <span>Владелец журнала:</span>
          <Address address={owner} chain={targetNetwork} />
        </div>
      </div>

      <div className="card bg-base-100 shadow w-full max-w-4xl">
        <div className="card-body">
          <div className="flex flex-col md:flex-row md:items-end gap-4 justify-between">
            <div>
              <h2 className="card-title">Задачи ({taskCount?.toString() ?? "…"})</h2>
              <div className="text-sm opacity-70 flex flex-wrap items-center gap-1">
                Статус показан для адреса:{" "}
                {viewedAddress ? (
                  <Address address={viewedAddress} chain={targetNetwork} size="sm" />
                ) : (
                  "кошелёк не подключён"
                )}
              </div>
            </div>
            <div className="w-full md:w-96">
              <AddressInput
                placeholder="Другой адрес (пусто — мой кошелёк)"
                value={otherAddress}
                onChange={value => setOtherAddress(value)}
              />
            </div>
          </div>

          {ids.length === 0 ? (
            <p className="py-6 text-center opacity-70">
              Задач пока нет. Владелец может создать их на странице{" "}
              <Link href="/write" className="link">
                «Отметить»
              </Link>
              .
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Задача</th>
                    <th>Выполнили</th>
                    <th>Не выполнили</th>
                    <th>Статус адреса</th>
                  </tr>
                </thead>
                <tbody>
                  {ids.map(id => (
                    <TaskRow key={id.toString()} taskId={id} user={viewedAddress} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card bg-base-100 shadow w-full max-w-4xl">
        <div className="card-body">
          <h2 className="card-title">События TaskStatusChanged</h2>
          {eventsLoading ? (
            <span className="loading loading-spinner" />
          ) : !events || events.length === 0 ? (
            <p className="opacity-70">Отметок ещё не было.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Блок</th>
                    <th>Задача</th>
                    <th>Адрес</th>
                    <th>Отметка</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(e => (
                    <tr key={`${e.transactionHash}-${e.logIndex}`}>
                      <td>{e.blockNumber?.toString()}</td>
                      <td>#{e.args.taskId?.toString()}</td>
                      <td>
                        <Address address={e.args.user} chain={targetNetwork} size="sm" />
                      </td>
                      <td>
                        {e.args.completed ? (
                          <span className="badge badge-success whitespace-nowrap">выполнил</span>
                        ) : (
                          <span className="badge badge-error whitespace-nowrap">не выполнил</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Journal;
