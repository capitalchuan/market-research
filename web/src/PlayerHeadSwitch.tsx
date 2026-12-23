/**
 * 玩家总览、上市公司、股东、银行四个切换点。
 * 四个按钮都留在同一组里，当前页单独标出。
 */
const ITEMS = [
  { id: "players", label: "玩家总览" },
  { id: "listed", label: "上市公司" },
  { id: "shareholders", label: "股东" },
  { id: "banks", label: "银行" },
] as const;

export type PlayerHeadView = (typeof ITEMS)[number]["id"];

export function PlayerHeadSwitch({
  current,
  onPlayers,
  onListed,
  onShareholders,
  onBanks,
}: {
  current: PlayerHeadView;
  onPlayers: () => void;
  onListed: () => void;
  onShareholders: () => void;
  onBanks: () => void;
}) {
  const go = {
    players: onPlayers,
    listed: onListed,
    shareholders: onShareholders,
    banks: onBanks,
  };

  return (
    <div className="head-switch" role="tablist" aria-label="玩家页切换">
      {ITEMS.map((item) => {
        const active = current === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? "head-switch-btn is-active" : "head-switch-btn"}
            onClick={active ? undefined : go[item.id]}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
