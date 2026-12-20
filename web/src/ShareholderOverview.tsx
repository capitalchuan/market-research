/**
 * 股东总览：按现金贷首页「股东」一节，把各国应用归到控股方下面。
 */
import { useMemo, useState, type CSSProperties } from "react";
import { holderMatches, SHAREHOLDERS } from "./data/cashloanShareholders";
import { useMapChrome } from "./HeatMapChrome";
import { countryLabel, useLocale } from "./locale";

export function ShareholderOverview({
  onCountry,
  onApp,
}: {
  onCountry: (code: string) => void;
  onApp: (code: string, entity: string) => void;
}) {
  const { c } = useMapChrome();
  const { lang } = useLocale();
  const [query, setQuery] = useState("");
  const holders = useMemo(() => SHAREHOLDERS.filter((holder) => holderMatches(holder, query)), [query]);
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
          <p className="kicker">股东</p>
          <h2>股东总览</h2>
        </div>
      </div>
      <p className="meta">
        按股东栏里已经写出的名字汇总。同一家并成一列：Krungsri 与 Bank of Ayudhya 归在三菱日联（MUFG）下，直接持股人写在应用下面。信贷名次是该国信贷名单里的位置，金融榜是商店原名次。点应用进入该主体，点国家进入该国。
      </p>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="搜索股东、国家或应用"
        aria-label="搜索股东、国家或应用"
        className="holder-search"
      />
      {holders.length ? (
        holders.map((holder) => (
          <article key={holder.name} className="holder">
            <h3>{holder.name}</h3>
            <p className="meta">
              {holder.markets.length} 个市场 · {holder.apps.length} 款 · {holder.markets.join("、")}
            </p>
            <div className="table-wrap">
              <table className="holders">
                <thead>
                  <tr>
                    <th>信贷名次</th>
                    <th>金融榜</th>
                    <th>国家</th>
                    <th>应用</th>
                  </tr>
                </thead>
                <tbody>
                  {holder.apps.map((item) => {
                    const same = item.direct === holder.name;
                    const note = [same ? "" : item.direct, item.note].filter(Boolean).join(" ");
                    return (
                      <tr key={`${item.code}-${item.app}-${item.creditRank}`}>
                        <td className="numcell">{item.creditRank}</td>
                        <td className="numcell">{item.storeRank || "—"}</td>
                        <td>
                          <button type="button" className="namebtn" onClick={() => onCountry(item.code)}>
                            {countryLabel(item.code, lang) || item.country}
                          </button>
                        </td>
                        <td>
                          {item.entity ? (
                            <button type="button" className="namebtn" onClick={() => onApp(item.code, item.entity)}>
                              {item.app}
                            </button>
                          ) : (
                            item.app
                          )}
                          {note ? <span className="fine">{note}</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>
        ))
      ) : (
        <p className="empty">没有匹配的股东。</p>
      )}
    </div>
  );
}
