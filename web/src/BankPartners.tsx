/**
 * 银行页：各玩家已经写下的合作银行共性。
 */
import { type CSSProperties } from "react";
import {
  BANK_NOTES,
  BANK_NOT_FUNDING,
  BANK_STRUCTURE,
  INDONESIA_BANKS,
  OTHER_BANKS,
  type BankOverlapRow,
  type BankPlayerRef,
} from "./data/bankPartners";
import { playerReportHash } from "./data/playerReports";
import { useMapChrome } from "./HeatMapChrome";
import { PlayerHeadSwitch } from "./PlayerHeadSwitch";

function PlayerLinks({
  players,
  onReport,
}: {
  players: BankPlayerRef[];
  onReport: (slug: string) => void;
}) {
  return (
    <>
      {players.map((player, index) => (
        <span key={`${player.name}-${index}`}>
          {index ? "、" : ""}
          {player.slug ? (
            <a
              href={playerReportHash(player.slug)}
              onClick={(event) => {
                event.preventDefault();
                onReport(player.slug!);
              }}
            >
              {player.name}
            </a>
          ) : (
            player.name
          )}
        </span>
      ))}
    </>
  );
}

function OverlapTable({
  rows,
  onReport,
}: {
  rows: BankOverlapRow[];
  onReport: (slug: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="shareholder-common">
        <thead>
          <tr>
            <th>市场</th>
            <th>银行</th>
            <th>点名的玩家</th>
            <th>报告怎么写</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.market}-${row.bank}`}>
              <td>{row.market}</td>
              <td>{row.bank}</td>
              <td>
                <PlayerLinks players={row.players} onReport={onReport} />
              </td>
              <td>{row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BankPartners({
  onPlayers,
  onListed,
  onShareholders,
  onReport,
}: {
  onPlayers: () => void;
  onListed: () => void;
  onShareholders: () => void;
  onReport: (slug: string) => void;
}) {
  const { c } = useMapChrome();
  const theme = {
    "--cl-ink": c.text,
    "--cl-muted": c.textTertiary,
    "--cl-line": c.panelBorder,
    "--cl-link": c.link,
    "--cl-soft": c.fillSoft,
    "--cl-paper": c.panelBg,
  } as CSSProperties;

  return (
    <div className="cashloan-ledger" style={theme}>
      <div className="country-head">
        <div>
          <p className="kicker">玩家</p>
          <h2>银行</h2>
        </div>
        <PlayerHeadSwitch
          current="banks"
          onPlayers={onPlayers}
          onListed={onListed}
          onShareholders={onShareholders}
          onBanks={() => undefined}
        />
      </div>
      {BANK_NOTES.map((note) => (
        <p key={note} className="meta">
          {note}
        </p>
      ))}
      <p className="listed-jump">
        <button type="button" className="head-link" onClick={() => document.getElementById("bank-indonesia")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          印尼
        </button>
        {" · "}
        <button type="button" className="head-link" onClick={() => document.getElementById("bank-other")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          其他市场
        </button>
        {" · "}
        <button type="button" className="head-link" onClick={() => document.getElementById("bank-structure")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          合作方式
        </button>
        {" · "}
        <button type="button" className="head-link" onClick={() => document.getElementById("bank-roles")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          不是出资银行
        </button>
      </p>

      <section id="bank-indonesia" className="listed-market">
        <h3>印尼至少两家点名的出资或通道银行</h3>
        <p className="meta">只计报告里写成 loan channeling、融资设施或向用户放贷的记录。托管、发卡和集团名单不计入。</p>
        <OverlapTable rows={INDONESIA_BANKS} onReport={onReport} />
      </section>

      <section id="bank-other" className="listed-market">
        <h3>其他市场至少两家重复出现的机构</h3>
        <OverlapTable rows={OTHER_BANKS} onReport={onReport} />
      </section>

      <section id="bank-structure" className="listed-market">
        <h3>各市场已经能分开的合作方式</h3>
        <div className="table-wrap">
          <table className="shareholder-common">
            <thead>
              <tr>
                <th>市场</th>
                <th>反复出现的结构</th>
                <th>已经打开的例子</th>
              </tr>
            </thead>
            <tbody>
              {BANK_STRUCTURE.map((row) => (
                <tr key={row.market}>
                  <td>{row.market}</td>
                  <td>{row.pattern}</td>
                  <td>{row.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="bank-roles" className="listed-market">
        <h3>名字出现了，但不是出资银行</h3>
        <p className="meta">这些记录用来避免把开户、托管和还款通道收成合作银行共性。</p>
        <div className="table-wrap">
          <table className="shareholder-common">
            <thead>
              <tr>
                <th>类型</th>
                <th>已经打开的例子</th>
              </tr>
            </thead>
            <tbody>
              {BANK_NOT_FUNDING.map((row) => (
                <tr key={row.kind}>
                  <td>{row.kind}</td>
                  <td>{row.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
