/**
 * 上市公司：按市场列出消费信贷相关挂牌公司。
 */
import { type CSSProperties } from "react";
import {
  LISTED_FX_LINE,
  LISTED_MARKETS,
  LISTED_NOTES,
  formatListedMoney,
  listedCompaniesIn,
  yahooQuoteUrl,
} from "./data/listedCompanies";
import { useMapChrome } from "./HeatMapChrome";
import { PlayerHeadSwitch } from "./PlayerHeadSwitch";

export function ListedCompanies({
  onBack,
  onShareholders,
  onBanks,
}: {
  onBack: () => void;
  onShareholders: () => void;
  onBanks: () => void;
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
          <h2>上市公司</h2>
        </div>
        <PlayerHeadSwitch
          current="listed"
          onPlayers={onBack}
          onListed={() => undefined}
          onShareholders={onShareholders}
          onBanks={onBanks}
        />
      </div>
      <p className="meta">
        按市场列出消费信贷相关上市公司。每家写上市地点、市值、实控人地点、最近一个完整财年营收和业务地区。没有写下的显示 —。两地上市的公司在两个市场各列一行。点公司名打开 Yahoo Finance 公开行情页。
      </p>
      <p className="meta">{LISTED_FX_LINE}</p>
      {LISTED_NOTES.map((note) => (
        <p key={note} className="meta">
          {note}
        </p>
      ))}
      <p className="listed-jump">
        {LISTED_MARKETS.map((market, index) => (
          <span key={market.id}>
            {index ? " · " : ""}
            <button
              type="button"
              className="head-link"
              onClick={() => document.getElementById(`listed-${market.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              {market.name}
            </button>
          </span>
        ))}
      </p>
      {LISTED_MARKETS.map((market) => {
        const rows = listedCompaniesIn(market.id);
        return (
          <section key={market.id} id={`listed-${market.id}`} className="listed-market">
            <h3>
              {market.name}
              <span className="fine">{market.exchange}</span>
            </h3>
            <div className="table-wrap">
              <table className="listed-overview">
                <thead>
                  <tr>
                    <th>公司</th>
                    <th>上市地点</th>
                    <th>市值</th>
                    <th>实控人地点</th>
                    <th>营收</th>
                    <th>业务地区</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <a href={yahooQuoteUrl(row)} target="_blank" rel="noreferrer">
                          {row.name}
                        </a>
                        <span className="fine">
                          {row.nameEn} · {row.ticker}
                        </span>
                      </td>
                      <td>{row.listing}</td>
                      <td className="numcell">
                        {formatListedMoney(row.cap, row.capCurrency)}
                        <span className="fine">{row.capAsOf}</span>
                      </td>
                      <td>
                        {row.controllerPlace}
                        <span className="fine">{row.controller}</span>
                      </td>
                      <td className="numcell">
                        {formatListedMoney(row.revenue, row.revenueCurrency)}
                        <span className="fine">
                          {row.revenueLabel} · {row.revenuePeriod}
                        </span>
                        {row.note ? <span className="fine">{row.note}</span> : null}
                      </td>
                      <td>{row.regions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
