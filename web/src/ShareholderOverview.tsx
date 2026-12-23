/**
 * 玩家总览：一行一个玩家，列出应用、国家、用户、在贷和累计放款。
 * 应用名后的括号是该国信贷类应用名次，与标的总览同一套。
 */
import { useMemo, useState, type CSSProperties } from "react";
import { holderMatches, SHAREHOLDERS } from "./data/cashloanShareholders";
import { formatAsOf, formatUsd, formatUsers, playerOverview } from "./data/playerOverview";
import { playerReportHash, playerReportOf } from "./data/playerReports";
import { useMapChrome } from "./HeatMapChrome";
import { countryLabel, useLocale } from "./locale";
import { PlayerHeadSwitch } from "./PlayerHeadSwitch";

export function ShareholderOverview({
  onCountry,
  onApp,
  onReport,
  onListed,
  onShareholders,
  onBanks,
}: {
  onCountry: (code: string) => void;
  onApp: (code: string, entity: string) => void;
  onReport: (slug: string) => void;
  onListed: () => void;
  onShareholders: () => void;
  onBanks: () => void;
}) {
  const { c } = useMapChrome();
  const { lang } = useLocale();
  const [query, setQuery] = useState("");
  const holders = useMemo(() => SHAREHOLDERS.filter((holder) => holderMatches(holder, query)), [query]);
  const rows = useMemo(() => holders.map((holder) => playerOverview(holder)), [holders]);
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
          <h2>玩家总览</h2>
        </div>
        <PlayerHeadSwitch
          current="players"
          onPlayers={() => undefined}
          onListed={onListed}
          onShareholders={onShareholders}
          onBanks={onBanks}
        />
      </div>
      <p className="meta">
        一行一个玩家。有公众号股东的，名册用公众号写出的集团，同一家的不同叫法并成一行。应用单独一列，名称后的括号是该国信贷类应用名次，与标的总览同一套。默认先按覆盖：国家多的在前，国家数相同则应用多的在前；覆盖相同再按该玩家上榜应用里最好的信贷名次，名次靠前的在前。用户、当前在贷和累计放款只取已经写下的数字；同一项有冲突时，取可信度更高的一笔。每个数字下面是来源写出的时点，来源没有写时点的，标「时点未写」。在贷和放款都换成美元，牌价与现金贷台账相同。没有牌价或没有写下的，显示 —。有独立报告的玩家，点玩家名可以打开报告。
      </p>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="搜索股东、国家或应用"
        aria-label="搜索股东、国家或应用"
        className="holder-search"
      />
      {rows.length ? (
        <div className="table-wrap">
          <table className="player-overview">
            <thead>
              <tr>
                <th>玩家</th>
                <th>应用</th>
                <th>国家</th>
                <th>用户总数</th>
                <th>当前在贷</th>
                <th>累计放款</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const report = playerReportOf(row.name);
                return (
                  <tr key={row.name}>
                    <td>
                      {report ? (
                        <a
                          href={playerReportHash(report.slug)}
                          onClick={(event) => {
                            event.preventDefault();
                            onReport(report.slug);
                          }}
                        >
                          {row.name}
                        </a>
                      ) : (
                        row.name
                      )}
                      {row.aliases.length ? <span className="fine">又名 {row.aliases.join("、")}</span> : null}
                      {report ? (
                        <a
                          className="fine"
                          href={playerReportHash(report.slug)}
                          onClick={(event) => {
                            event.preventDefault();
                            onReport(report.slug);
                          }}
                        >
                          报告
                        </a>
                      ) : null}
                    </td>
                    <td>
                      {row.apps.map((item) => {
                        const region = countryLabel(item.code, lang) || item.country;
                        const label = item.creditRank > 0 ? `${item.app}（${region} ${item.creditRank}）` : item.app;
                        return (
                          <span key={`${item.code}-${item.app}`} className="player-app">
                            {item.entity ? (
                              <button type="button" className="namebtn" onClick={() => onApp(item.code, item.entity)}>
                                {label}
                              </button>
                            ) : (
                              label
                            )}
                          </span>
                        );
                      })}
                    </td>
                    <td>
                      {row.markets.map((market) => (
                        <span key={market.code} className="player-market">
                          <button type="button" className="namebtn" onClick={() => onCountry(market.code)}>
                            {countryLabel(market.code, lang) || market.country}
                          </button>
                        </span>
                      ))}
                    </td>
                    <td className="numcell">
                      {formatUsers(row.users)}
                      {formatAsOf(row.users) ? <span className="fine">{formatAsOf(row.users)}</span> : null}
                    </td>
                    <td className="numcell">
                      {formatUsd(row.outstanding)}
                      {formatAsOf(row.outstanding) ? <span className="fine">{formatAsOf(row.outstanding)}</span> : null}
                    </td>
                    <td className="numcell">
                      {formatUsd(row.disbursed)}
                      {formatAsOf(row.disbursed) ? <span className="fine">{formatAsOf(row.disbursed)}</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">没有匹配的股东。</p>
      )}
    </div>
  );
}
