/**
 * 股东页：重复出现的投资人，以及创始人或家族控股。
 */
import { type CSSProperties } from "react";
import {
  FAMILY_OR_FOUNDER_CONTROL,
  INDONESIA_8515,
  OVERLAP_SHAREHOLDERS,
  SHAREHOLDER_NOTES,
} from "./data/shareholderCommon";
import { playerReportHash } from "./data/playerReports";
import { useMapChrome } from "./HeatMapChrome";
import { PlayerHeadSwitch } from "./PlayerHeadSwitch";

export function ShareholderCommon({
  onPlayers,
  onListed,
  onBanks,
  onReport,
}: {
  onPlayers: () => void;
  onListed: () => void;
  onBanks: () => void;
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

  const openReport = (slug: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    onReport(slug);
  };

  return (
    <div className="cashloan-ledger" style={theme}>
      <div className="country-head">
        <div>
          <p className="kicker">玩家</p>
          <h2>股东</h2>
        </div>
        <PlayerHeadSwitch
          current="shareholders"
          onPlayers={onPlayers}
          onListed={onListed}
          onShareholders={() => undefined}
          onBanks={onBanks}
        />
      </div>
      {SHAREHOLDER_NOTES.map((note) => (
        <p key={note} className="meta">
          {note}
        </p>
      ))}
      <p className="listed-jump">
        <button type="button" className="head-link" onClick={() => document.getElementById("shareholder-overlap")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          共性股东
        </button>
        {" · "}
        <button type="button" className="head-link" onClick={() => document.getElementById("shareholder-control")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          创始人或家族控股
        </button>
        {" · "}
        <button type="button" className="head-link" onClick={() => document.getElementById("shareholder-8515")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          印尼 85% / 15%
        </button>
      </p>

      <section id="shareholder-overlap" className="listed-market">
        <h3>共性股东</h3>
        <p className="meta">同一名字出现在两家及以上玩家的融资新闻、披露或上市公司实控人栏。领投和加速器没有写成控股。</p>
        <div className="table-wrap">
          <table className="shareholder-common">
            <thead>
              <tr>
                <th>股东</th>
                <th>出现的玩家</th>
                <th>页面怎么写</th>
              </tr>
            </thead>
            <tbody>
              {OVERLAP_SHAREHOLDERS.map((row) => (
                <tr key={row.name}>
                  <td>
                    {row.name}
                    <span className="fine">{row.kind}</span>
                  </td>
                  <td>
                    {row.players.map((player) => (
                      <span key={`${row.name}-${player.name}`} className="shareholder-player">
                        {player.slug ? (
                          <a href={playerReportHash(player.slug)} onClick={openReport(player.slug)}>
                            {player.name}
                          </a>
                        ) : (
                          player.name
                        )}
                        <span className="fine">{player.note}</span>
                      </span>
                    ))}
                  </td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="shareholder-control" className="listed-market">
        <h3>创始人或家族控股</h3>
        <p className="meta">只列来源已经写出创始人、家族、自然人控股，或上市公司名册里的个人投票权、持股。没有印出比例的，按原文保留。</p>
        <div className="table-wrap">
          <table className="shareholder-common">
            <thead>
              <tr>
                <th>玩家</th>
                <th>已打开的持股</th>
                <th>出处</th>
              </tr>
            </thead>
            <tbody>
              {FAMILY_OR_FOUNDER_CONTROL.map((row) => (
                <tr key={`${row.player}-${row.holding}`}>
                  <td>
                    {row.slug ? (
                      <a href={playerReportHash(row.slug)} onClick={openReport(row.slug)}>
                        {row.player}
                      </a>
                    ) : (
                      row.player
                    )}
                  </td>
                  <td>{row.holding}</td>
                  <td>{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="shareholder-8515" className="listed-market">
        <h3>印尼持牌主体的 85% / 15%</h3>
        <p className="meta">打开的官网、年报或新闻里，这些印尼经营主体印出境外或集团一方约 85%、本地一方约 15%。控股公司自己的最终自然人，多数页面没有继续打开。</p>
        <div className="table-wrap">
          <table className="shareholder-common">
            <thead>
              <tr>
                <th>玩家</th>
                <th>多数一方</th>
                <th>少数一方</th>
                <th>出处</th>
              </tr>
            </thead>
            <tbody>
              {INDONESIA_8515.map((row) => (
                <tr key={row.player}>
                  <td>
                    {row.slug ? (
                      <a href={playerReportHash(row.slug)} onClick={openReport(row.slug)}>
                        {row.player}
                      </a>
                    ) : (
                      row.player
                    )}
                  </td>
                  <td>{row.majority}</td>
                  <td>{row.minority}</td>
                  <td>{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
