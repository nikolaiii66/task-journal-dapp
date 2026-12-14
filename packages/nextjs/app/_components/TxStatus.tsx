"use client";

export type TxState =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "mining" }
  | { kind: "success"; hash: string }
  | { kind: "error"; message: string };

/** Строка со статусом транзакции под формой: подпись в MetaMask → майнинг → успех / ошибка. */
export const TxStatus = ({ state }: { state: TxState }) => {
  switch (state.kind) {
    case "idle":
      return null;
    case "signing":
      return (
        <div className="alert alert-info py-2 text-sm">
          <span className="loading loading-spinner loading-sm" />
          Подтвердите транзакцию в MetaMask…
        </div>
      );
    case "mining":
      return (
        <div className="alert alert-warning py-2 text-sm">
          <span className="loading loading-spinner loading-sm" />
          Транзакция отправлена, ждём включения в блок…
        </div>
      );
    case "success":
      return (
        <div className="alert alert-success py-2 text-sm break-all">
          ✅ Успешно. Tx: <code>{state.hash}</code>
        </div>
      );
    case "error":
      return <div className="alert alert-error py-2 text-sm break-words">❌ Ошибка: {state.message}</div>;
  }
};

/** Короткое человекочитаемое сообщение из ошибки viem / MetaMask. */
export const errorMessage = (e: unknown): string => {
  const err = e as { shortMessage?: string; message?: string };
  const raw = err?.shortMessage || err?.message || String(e);
  const reason = raw.match(/TaskJournal: [^"\n]+/);
  if (reason) return reason[0];
  if (/user rejected|denied/i.test(raw)) return "транзакция отклонена в кошельке";
  return raw.split("\n")[0];
};
