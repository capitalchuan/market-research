/**
 * 标的总览读本仓库 84国消费信贷排名.xlsx 导出的台账。
 * 版式、字体和粗体对齐现金贷页；颜色用当前主题。
 */
import { useEffect, useState, type CSSProperties } from "react";
import raw from "./data/cashloanLedger.json";
import { COUNTRY_COPY, INDIA_BOOK_NOTE } from "./data/cashloanCountryCopy";
import {
  INDIA_BALANCE,
  INDIA_BALANCE_GAP,
  INDIA_LEND,
  INDIA_LEND_GAP,
  INDIA_USER_GAP,
  INDIA_USERS,
  type Metric,
} from "./data/cashloanIndiaMetrics";
import { disbursementFigure, englishizeProse, fxLine, moneyFx, presentParts } from "./data/cashloanLedgerFormat";
import { useMapChrome } from "./HeatMapChrome";

export type LedgerRow = {
  cells: Record<string, string>;
  links: Record<string, string>;
};

export type LedgerSection = {
  title: string;
  columns: string[];
  rows: LedgerRow[];
};

type LedgerReview = {
  subject: string;
  content: string;
  asof: string;
  why: string;
  limit: string;
  url: string;
};

type LedgerSource = {
  material: string;
  explains: string;
  url: string;
};

export type CashloanLedgerCountry = {
  name: string;
  code: string;
  region: string;
  method: string;
  summary: string;
  market: string;
  notes: string[];
  sections: LedgerSection[];
  sources: LedgerSource[];
  review: LedgerReview[];
};

const BY_CODE = raw.byCode as Record<string, CashloanLedgerCountry>;

const FX_PAGE = new Set([
  "印度", "印度尼西亚", "菲律宾", "马来西亚", "泰国", "墨西哥", "尼日利亚", "肯尼亚",
  "巴西", "越南", "巴基斯坦", "孟加拉", "埃塞俄比亚", "埃及", "土耳其", "乌兹别克斯坦",
  "韩国", "坦桑尼亚", "南非",
]);

export function cashloanLedger(code: string): CashloanLedgerCountry | null {
  return BY_CODE[code] ?? null;
}

function rankNumber(row: LedgerRow): number {
  const rawRank = row.cells["金融榜名次"] || row.cells["名次"] || "";
  const match = String(rawRank).match(/\d+/);
  return match ? Number(match[0]) : 9999;
}

function siteHost(href: string): string {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return href;
  }
}

function HolderCell({ country, row }: { country: string; row: LedgerRow }) {
  const mark = (text: string) => moneyFx(country, text);
  const group = (row.cells["股东集团"] || "").trim();
  const holder = (row.cells["股东"] || row.cells["主要股东"] || "").trim();
  if (group && !group.startsWith("没有打开")) {
    const [name, ...rest] = group.split("\n");
    const note = [rest.join(" "), holder].filter(Boolean).join(" ");
    return (
      <>
        <span>{mark(name)}</span>
        {note ? <span className="fine">{mark(note)}</span> : null}
      </>
    );
  }
  return <span className="fine">{mark(holder || group || "没有打开到股东。")}</span>;
}

function Figure({ display, note }: { display: string; note?: string }) {
  return (
    <>
      <span className="numcell">{display || "—"}</span>
      {note?.trim() ? <span className="fine">{note}</span> : null}
    </>
  );
}

function looksNumeric(value: string): boolean {
  return /^[\d,.]/.test(value.trim());
}

export type LedgerJump = { code: string; entity: string; token: number };

export function CashloanLedgerView({ code, jump }: { code: string; jump?: LedgerJump | null }) {
  const { c } = useMapChrome();
  const country = cashloanLedger(code);
  const [entity, setEntity] = useState<string | null>(jump && jump.code === code ? jump.entity : null);

  useEffect(() => {
    if (jump && jump.code === code && jump.entity) setEntity(jump.entity);
    else setEntity(null);
  }, [code, jump]);

  if (!country) {
    return <p className="cashloan-ledger"><span className="empty">现金贷台账没有这一国。</span></p>;
  }

  const theme = {
    "--cl-ink": c.text,
    "--cl-muted": c.textTertiary,
    "--cl-line": c.panelBorder,
    "--cl-link": c.link,
    "--cl-soft": c.fillSoft,
    "--cl-paper": c.panelBg,
  } as CSSProperties;

  const credit = country.sections.find((section) => {
    const title = section.title || "";
    return title.startsWith("信贷应用。") || title.startsWith("信贷类应用。");
  });
  const chart = Boolean(credit);
  const notes = country.notes.filter((note) => note && !note.startsWith("市场总量"));

  if (entity) {
    return (
      <div className="cashloan-ledger" style={theme}>
        <button type="button" className="namebtn" onClick={() => setEntity(null)}>
          返回 {country.name}
        </button>
        <EntityPage country={country} entity={entity} />
      </div>
    );
  }

  return (
    <div className="cashloan-ledger" style={theme}>
      <div className="country-head">
        <div>
          <p className="kicker">
            {country.code}
            {country.region ? ` · ${country.region}` : ""}
          </p>
          <h2>{country.name}</h2>
        </div>
        <div>{country.method ? <span className="badge">{country.method}</span> : null}</div>
      </div>
      {country.market ? <p className="market">{englishizeProse(country.market)}</p> : null}
      {FX_PAGE.has(country.name) ? <p className="meta">{fxLine(country.name)}</p> : null}
      {country.name === "印度"
        ? notes.map((note) => (
            <p key={note} className="meta">
              {englishizeProse(note)}
            </p>
          ))
        : null}
      {country.name === "印度" ? (
        <IndiaTables country={country} onOpen={setEntity} />
      ) : chart && credit ? (
        <FocusTables country={country} section={credit} onOpen={setEntity} />
      ) : (
        <PlainTables country={country} notes={notes} />
      )}
      <SourceBlock items={country.sources} />
      {chart ? null : <ReviewBlock items={country.review} />}
    </div>
  );
}

const SITE_UNDER_APP = new Set([
  "泰国", "墨西哥", "尼日利亚", "肯尼亚", "巴西", "越南", "巴基斯坦", "孟加拉",
  "埃塞俄比亚", "埃及", "土耳其", "乌兹别克斯坦", "韩国", "坦桑尼亚", "南非",
]);

function prose(country: string, text: string): string {
  return country === "菲律宾" ? englishizeProse(text) : moneyFx(country, text);
}

function moneyCell(country: string, value: string, note: string, empty: string) {
  if (value.trim()) {
    const parts = presentParts(country, value, note);
    return <Figure display={parts.display} note={parts.rest} />;
  }
  return <Figure display="—" note={prose(country, empty)} />;
}

function FocusTables({
  country,
  section,
  onOpen,
}: {
  country: CashloanLedgerCountry;
  section: LedgerSection;
  onOpen: (entity: string) => void;
}) {
  const name = country.name;
  const apps = [...section.rows].sort((a, b) => rankNumber(a) - rankNumber(b));
  const copy = COUNTRY_COPY[name];
  const lead = (copy?.lead || section.title).replaceAll("{n}", String(apps.length));
  const disclose = copy?.disclose || "顺序与上面一致，一行一个应用。格子里是数字，口径写在小字里。";
  const finance = country.sections.find((item) => (item.title || "").startsWith("不参与上面名次"));
  const installNote = SITE_UNDER_APP.has(name) ? "" : "这份 2026-12-14 名次表没有累计安装。";
  const malaysia = name === "马来西亚";
  const mexicoNotes = name === "墨西哥" ? country.notes.filter((note) => note.startsWith("这一页印到")) : [];
  return (
    <>
      <section className="block">
        <h3>信贷类应用</h3>
        <p className="meta">{lead}</p>
        {mexicoNotes.map((note) => (
          <p key={note} className="meta">
            {note}
          </p>
        ))}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>信贷名次</th>
                <th>金融榜名次</th>
                <th>应用</th>
                <th>主体</th>
                <th>最大股东</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((row, index) => {
                const site = row.links["网站"] || "";
                const showSite = SITE_UNDER_APP.has(name) && site && !site.includes("play.google.com");
                return (
                  <tr key={`${row.cells["应用"]}-${index}`}>
                    <td className="numcell">{index + 1}</td>
                    <td className="numcell">{row.cells["金融榜名次"] || "—"}</td>
                    <td>
                      {row.cells["主体"] ? (
                        <button type="button" className="namebtn" onClick={() => onOpen(row.cells["主体"])}>
                          {row.cells["应用"] || "—"}
                        </button>
                      ) : (
                        row.cells["应用"] || "—"
                      )}
                      {showSite ? (
                        <a className="fine" href={site} target="_blank" rel="noreferrer">
                          {siteHost(site)}
                        </a>
                      ) : null}
                    </td>
                    <td>
                      {row.cells["主体"] ? (
                        <button type="button" className="namebtn" onClick={() => onOpen(row.cells["主体"])}>
                          {row.cells["主体"]}
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <HolderCell country={name} row={row} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {name === "墨西哥" ? <MexicoBanks country={country} onOpen={onOpen} /> : null}
      {name === "巴西" ? <DisclosedBalances country={country} onOpen={onOpen} blurb="这一行不是应用名次。" /> : null}
      {name === "韩国" ? (
        <>
          <DisclosedBalances country={country} onOpen={onOpen} blurb="这四家是信用卡公司，不进上面的应用名次。市场总量口径是非卡专业信贷金融公司。" />
          <KoreaInstallment country={country} onOpen={onOpen} />
        </>
      ) : null}
      <section className="block">
        <h3>主体披露</h3>
        <p className="meta">{disclose}</p>
        <div className="table-wrap">
          <table className="disclose">
            <thead>
              <tr>
                <th>主体</th>
                <th>{malaysia ? "最大股东集团" : "最大股东"}</th>
                <th>累计安装</th>
                <th>已披露余额</th>
                <th>时点</th>
                <th>用户</th>
                <th>累计放贷</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((row, index) => {
                const entity = row.cells["主体"] || "";
                const users = row.cells["服务客户"] || "";
                const lend = row.cells["放贷"] || "";
                const lendNote = row.cells["放贷说明"] || "";
                const lendIsAmount = name !== "菲律宾" || disbursementFigure(lend);
                const userIsNumber = looksNumeric(users);
                return (
                  <tr key={`${entity}-${index}`}>
                    <td>
                      {entity ? (
                        <button type="button" className="namebtn" onClick={() => onOpen(entity)}>
                          {entity}
                        </button>
                      ) : (
                        "—"
                      )}
                      {row.cells["应用"] ? <span className="fine">{row.cells["应用"]}</span> : null}
                    </td>
                    <td>
                      {malaysia ? <GroupCell row={row} /> : <HolderCell country={name} row={row} />}
                    </td>
                    <td>
                      <Figure display="—" note={installNote} />
                    </td>
                    <td>
                      {moneyCell(name, row.cells["已披露余额"] || "", row.cells["余额说明"] || "", row.cells["余额说明"] || "没有印出。")}
                    </td>
                    <td className="numcell">{row.cells["时点"] || "—"}</td>
                    <td>
                      {userIsNumber ? (
                        moneyCell(name, users, row.cells["用户说明"] || "", "")
                      ) : (
                        <Figure
                          display="—"
                          note={prose(
                            name,
                            name === "墨西哥"
                              ? [users, row.cells["用户说明"]].filter(Boolean).join(" ") || "没有印出。"
                              : users || row.cells["用户说明"] || "没有印出。",
                          )}
                        />
                      )}
                    </td>
                    <td>
                      {lend && lendIsAmount ? (
                        moneyCell(name, lend, lendNote, "")
                      ) : (
                        <Figure
                          display="—"
                          note={prose(name, [lend && !lendIsAmount ? lend : "", lendNote].filter(Boolean).join(" ") || "没有印出累计放贷。")}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <WechatHolders country={country} />
      {finance && finance.rows.length ? (
        <section className="block">
          <h3>融资公司自己披露的应收</h3>
          <p className="meta">这两家不在上面的名次里。数字是公司报表上的应收，不是应用商店名次，也不是拆开的现金贷。</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>主体</th>
                  <th>已披露余额</th>
                  <th>时点</th>
                  <th>口径</th>
                  <th>主要股东</th>
                </tr>
              </thead>
              <tbody>
                {finance.rows.map((row, index) => {
                  const unit = row.cells["单位"] || "";
                  const note = `${unit}${unit ? "。" : ""}${row.cells["口径"] || ""}`;
                  return (
                    <tr key={`${row.cells["运营商"]}-${index}`}>
                      <td>
                        {row.cells["运营商"] ? (
                          <button type="button" className="namebtn" onClick={() => onOpen(row.cells["运营商"])}>
                            {row.cells["运营商"]}
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>{moneyCell(name, row.cells["已披露余额"] || "", note, note)}</td>
                      <td className="numcell">{row.cells["时点"] || "—"}</td>
                      <td>{englishizeProse(row.cells["口径"] || "")}</td>
                      <td>{row.cells["主要股东"] || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}

function wechatSection(country: CashloanLedgerCountry): LedgerSection | undefined {
  return country.sections.find((section) => (section.title || "").startsWith("公众号股东"));
}

function wechatMatchesApp(row: LedgerRow, app: string): boolean {
  if (!app) return false;
  const short = (row.cells["应用"] || "").trim();
  const where = row.cells["表内名称"] || "";
  if (where.includes(app)) return true;
  return Boolean(short) && (app === short || app.startsWith(short));
}

function WechatHolders({
  country,
  apps,
}: {
  country: CashloanLedgerCountry;
  apps?: string[];
}) {
  const section = wechatSection(country);
  const rows = (section?.rows ?? []).filter((row) => !apps || apps.some((app) => wechatMatchesApp(row, app)));
  if (!section || !rows.length) return null;
  return (
    <section className="block">
      <h3>公众号股东</h3>
      <p className="meta">不参与名次。只记文章写出的集团，不改上面已经写下的股东。</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>应用</th>
              <th>公众号股东</th>
              <th>链接</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const href = row.links["链接"] || ((row.cells["链接"] || "").startsWith("http") ? row.cells["链接"] : "");
              return (
                <tr key={`${row.cells["应用"]}-${index}`}>
                  <td>
                    {row.cells["应用"] || "—"}
                    {row.cells["口径"] ? <span className="fine">{row.cells["口径"]}</span> : null}
                  </td>
                  <td>{row.cells["公众号股东"] || "—"}</td>
                  <td>
                    {href ? (
                      <a href={href} target="_blank" rel="noreferrer">
                        打开文章
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function GroupCell({ row }: { row: LedgerRow }) {
  const raw = (row.cells["股东集团"] || "").trim();
  if (!raw || raw.startsWith("没有打开")) {
    return (
      <>
        <span>—</span>
        <span className="fine">{raw || "没有打开到股东集团。"}</span>
      </>
    );
  }
  const [head, ...rest] = raw.split("\n");
  const note = rest.join(" ").trim();
  return (
    <>
      <span>{head}</span>
      {note ? <span className="fine">{note}</span> : null}
    </>
  );
}

function NameButton({ name, onOpen }: { name: string; onOpen: (entity: string) => void }) {
  if (!name) return "—";
  return (
    <button type="button" className="namebtn" onClick={() => onOpen(name)}>
      {name}
    </button>
  );
}

function PlainTables({ country, notes }: { country: CashloanLedgerCountry; notes: string[] }) {
  return (
    <>
      {notes.map((note) => (
        <p key={note} className="meta">
          {note}
        </p>
      ))}
      {country.sections.length ? (
        country.sections.map((section, sectionIndex) => (
          <section key={`${section.title}-${sectionIndex}`} className="block">
            <h3>{section.title || "运营商"}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {section.columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {section.columns.map((column) => {
                        const text = row.cells[column] || "—";
                        const href = row.links[column];
                        const numeric = column.includes("名次") || column === "时点" || column === "在贷余额" || column === "已披露余额";
                        return (
                          <td key={column} className={numeric ? "numcell" : undefined}>
                            {href ? (
                              <a href={href} target="_blank" rel="noreferrer">
                                {text}
                              </a>
                            ) : (
                              text
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      ) : (
        <p className="empty">这一国还没有可比较的运营商名次。下面是工作簿里已经写下的审校条目和来源，没有补造排名。</p>
      )}
    </>
  );
}

function MexicoBanks({ country, onOpen }: { country: CashloanLedgerCountry; onOpen: (entity: string) => void }) {
  const blocks: Array<[string, boolean]> = [
    ["2026 年 7 月", true],
    ["下面几家", false],
  ];
  return (
    <>
      {blocks.map(([prefix, withRank]) => {
        const section = country.sections.find((item) => (item.title || "").startsWith(prefix));
        if (!section?.rows.length) return null;
        return (
          <section key={prefix} className="block">
            <h3>{section.title}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {withRank ? <th>名次</th> : null}
                    <th>运营商</th>
                    <th>在贷余额</th>
                    <th>时点</th>
                  </tr>
                </thead>
                <tbody>
                  {section.rows.map((row, index) => {
                    const amount = row.cells["在贷余额"] || "";
                    const unit = row.cells["单位"] || "";
                    const value = amount ? (unit ? `${amount} ${unit}` : amount) : "";
                    return (
                      <tr key={`${row.cells["运营商"]}-${index}`}>
                        {withRank ? <td className="numcell">{row.cells["名次"] || ""}</td> : null}
                        <td>
                          <NameButton name={row.cells["运营商"] || ""} onOpen={onOpen} />
                        </td>
                        <td>{moneyCell(country.name, value, row.cells["口径"] || "", row.cells["口径"] || "")}</td>
                        <td className="numcell">{row.cells["时点"] || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}

function DisclosedBalances({
  country,
  onOpen,
  blurb,
}: {
  country: CashloanLedgerCountry;
  onOpen: (entity: string) => void;
  blurb: string;
}) {
  const section = country.sections.find((item) => (item.title || "").startsWith("个别公司已披露的余额"));
  if (!section?.rows.length) return null;
  return (
    <section className="block">
      <h3>{section.title}</h3>
      <p className="meta">
        {blurb}
        {fxLine(country.name)}
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>运营商</th>
              <th>已披露余额</th>
              <th>时点</th>
              <th>主要股东</th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row, index) => {
              const amount = row.cells["已披露余额"] || "";
              const unit = row.cells["单位"] || "";
              const note = [row.cells["口径"], row.cells["备注"]].filter((item) => item && item !== "—").join("。");
              const value = amount ? (unit ? `${amount} ${unit}` : amount) : "";
              return (
                <tr key={`${row.cells["运营商"]}-${index}`}>
                  <td>
                    <NameButton name={row.cells["运营商"] || ""} onOpen={onOpen} />
                  </td>
                  <td>{amount ? moneyCell(country.name, value, note, note) : <Figure display="—" note={note} />}</td>
                  <td className="numcell">{row.cells["时点"] || "—"}</td>
                  <td>{row.cells["主要股东"] || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function KoreaInstallment({ country, onOpen }: { country: CashloanLedgerCountry; onOpen: (entity: string) => void }) {
  const section = country.sections.find((item) => (item.title || "").startsWith("分期公司"));
  if (!section?.rows.length) return null;
  const rows = [...section.rows].sort((a, b) => Number(a.cells["名次"] || 0) - Number(b.cells["名次"] || 0));
  return (
    <section className="block">
      <h3>分期公司</h3>
      <p className="meta">
        {section.title}在贷余额是报表上的分期资产。客户数没有印出的是破折号。贷款总量里的当年新发放不是历史累计。{fxLine(country.name)}
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>名次</th>
              <th>主体</th>
              <th>在贷余额</th>
              <th>客户数</th>
              <th>贷款总量</th>
              <th>时点</th>
              <th>最大股东</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const figure = (value: string) =>
                value.trim() ? <span className="numcell">{moneyFx(country.name, value)}</span> : <span className="numcell">—</span>;
              const site = row.links["网站"] || "";
              return (
                <tr key={`${row.cells["主体"]}-${index}`}>
                  <td className="numcell">{row.cells["名次"] || ""}</td>
                  <td>
                    <NameButton name={row.cells["主体"] || ""} onOpen={onOpen} />
                    {row.cells["应用"] ? <span className="fine">{row.cells["应用"]}</span> : null}
                    {site && !site.includes("play.google.com") ? (
                      <a className="fine" href={site} target="_blank" rel="noreferrer">
                        {siteHost(site)}
                      </a>
                    ) : null}
                  </td>
                  <td>{figure(row.cells["已披露余额"] || "")}</td>
                  <td>{figure(row.cells["服务客户"] || "")}</td>
                  <td>{figure(row.cells["放贷"] || "")}</td>
                  <td className="numcell">{row.cells["时点"] || "—"}</td>
                  <td>
                    <HolderCell country={country.name} row={row} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function metricCell(country: string, table: Record<string, Metric>, gaps: Record<string, string>, entity: string, unit = "") {
  const hit = table[entity];
  if (hit) return moneyCell(country, hit[0], `${unit}${hit[1]}`, "");
  return <Figure display="—" note={gaps[entity] || "没有印出。"} />;
}

function IndiaBalance({ country, lines, shared, entity }: { country: string; lines: LedgerRow[]; shared: boolean; entity: string }) {
  const fixed = INDIA_BALANCE[entity];
  if (fixed) {
    const parts = presentParts(country, fixed[0], fixed[2]);
    return { balance: <Figure display={parts.display} note={parts.rest} />, asof: fixed[1] };
  }
  if (!lines.length) return { balance: <Figure display="—" note={INDIA_BALANCE_GAP[entity] || "没有带时点的余额。"} />, asof: "—" };
  const share = shared ? "同一主体多款应用共用，不加总。" : "";
  const dates = [...new Set(lines.map((line) => line.cells["时点"]).filter(Boolean))];
  return {
    balance: (
      <>
        {lines.map((line, index) => {
          const parts = presentParts(country, line.cells["已披露余额"] || "", `千万卢比。${line.cells["口径"] || ""}${share}`);
          return <Figure key={index} display={parts.display} note={parts.rest} />;
        })}
      </>
    ),
    asof: dates.join("\n") || "—",
  };
}

function IndiaDetailRow({
  country,
  entity,
  appRow,
  lines,
  store,
  shared,
  onOpen,
}: {
  country: string;
  entity: string;
  appRow: LedgerRow | null;
  lines: LedgerRow[];
  store: LedgerSection | undefined;
  shared: boolean;
  onOpen: (entity: string) => void;
}) {
  const money = IndiaBalance({ country, lines, shared, entity });
  const hits = store ? store.rows.filter((row) => appRow && sameApp(appRow.cells["应用"], row.cells["应用"])) : [];
  const share = shared ? "与同主体另一款不加总。" : "";
  return (
    <tr>
      <td>
        <NameButton name={entity} onOpen={onOpen} />
        {appRow?.cells["应用"] ? <span className="fine">{appRow.cells["应用"]}</span> : null}
      </td>
      <td>
        <GroupCell row={appRow || { cells: { 股东集团: "没有打开到股东集团" }, links: {} }} />
      </td>
      <td>
        {appRow ? (
          hits.length ? (
            <Figure display={hits[0].cells["全球累计安装"] || "—"} note={`次。2026-12-12 全球累计估值，不是印度月活。${share}`} />
          ) : (
            <Figure display="—" note="12月12日前 50 没有这款。" />
          )
        ) : (
          <Figure display="—" note="" />
        )}
      </td>
      <td>{money.balance}</td>
      <td className="numcell" style={{ whiteSpace: "pre-line" }}>
        {money.asof}
      </td>
      <td>{metricCell(country, INDIA_USERS, INDIA_USER_GAP, entity)}</td>
      <td>{metricCell(country, INDIA_LEND, INDIA_LEND_GAP, entity, "千万卢比。")}</td>
    </tr>
  );
}

function IndiaTables({ country, onOpen }: { country: CashloanLedgerCountry; onOpen: (entity: string) => void }) {
  const main = country.sections.find((section) => (section.title || "").startsWith("数字化非银与应用商店"));
  const digital = country.sections.find((section) => (section.title || "").startsWith("数字化非银。"));
  const books = country.sections.find((section) => (section.title || "").startsWith("非银行个人贷款"));
  const store = country.sections.find((section) => (section.title || "").startsWith("应用观察"));
  const credit = country.sections.find((section) => (section.title || "").startsWith("信贷类应用"));
  const apps = main ? [...main.rows].sort((a, b) => rankNumber(a) - rankNumber(b)) : [];
  const seen = new Set(apps.map((row) => row.cells["主体"]).filter(Boolean));
  const counts = new Map<string, number>();
  apps.forEach((row) => counts.set(row.cells["主体"], (counts.get(row.cells["主体"]) || 0) + 1));
  const byApp = new Map(apps.map((row) => [row.cells["应用"], row]));
  const creditRows = (credit?.rows ?? []).filter((row) => row.cells["信贷名次"]);
  const trailing: string[] = [];
  const trailingSeen = new Set<string>();
  (books?.rows ?? []).forEach((row) => {
    const entity = bookEntity(row.cells["运营商"] || "");
    if (!entity || seen.has(entity) || trailingSeen.has(entity)) return;
    trailingSeen.add(entity);
    trailing.push(entity);
  });
  const copy = COUNTRY_COPY["印度"];
  const lead = copy.lead.replaceAll("{n}", String(creditRows.length));
  const balanceLines = (entity: string, useDigital: boolean) => {
    const lines: LedgerRow[] = [];
    if (useDigital) {
      (digital?.rows ?? []).forEach((row) => {
        if (digitalEntity(row.cells["运营商"] || "") === entity) lines.push(row);
      });
    }
    (books?.rows ?? []).forEach((row) => {
      if (bookEntity(row.cells["运营商"] || "") === entity) lines.push(row);
    });
    return lines;
  };
  return (
    <>
      <section className="block">
        <h3>信贷类应用</h3>
        <p className="meta">{lead}</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>信贷名次</th>
                <th>金融榜名次</th>
                <th>应用</th>
                <th>主体</th>
                <th>最大股东</th>
              </tr>
            </thead>
            <tbody>
              {creditRows.map((row) => {
                const full = byApp.get(row.cells["应用"]) || { cells: {}, links: {} };
                const entity = full.cells["主体"] || row.cells["开发者"] || "";
                return (
                  <tr key={row.cells["信贷名次"]}>
                    <td className="numcell">{row.cells["信贷名次"]}</td>
                    <td className="numcell">{row.cells["金融榜名次"] || "—"}</td>
                    <td>
                      {entity ? (
                        <button type="button" className="namebtn" onClick={() => onOpen(entity)}>
                          {row.cells["应用"] || "—"}
                        </button>
                      ) : (
                        row.cells["应用"] || "—"
                      )}
                    </td>
                    <td>
                      <NameButton name={entity} onOpen={onOpen} />
                    </td>
                    <td>
                      <HolderCell country={country.name} row={full} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block">
        <h3>主体披露</h3>
        <p className="meta">{copy.disclose}</p>
        <div className="table-wrap">
          <table className="disclose">
            <thead>
              <tr>
                <th>主体</th>
                <th>最大股东集团</th>
                <th>累计安装</th>
                <th>已披露余额</th>
                <th>时点</th>
                <th>用户</th>
                <th>累计放贷</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((row) => {
                const entity = row.cells["主体"] || "";
                return (
                  <IndiaDetailRow
                    key={`${entity}-${row.cells["应用"]}`}
                    country={country.name}
                    entity={entity}
                    appRow={row}
                    lines={balanceLines(entity, true)}
                    store={store}
                    shared={(counts.get(entity) || 0) > 1}
                    onOpen={onOpen}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block">
        <h3>非银行个人贷款</h3>
        <p className="meta">{INDIA_BOOK_NOTE}</p>
        <div className="table-wrap">
          <table className="disclose">
            <thead>
              <tr>
                <th>主体</th>
                <th>最大股东集团</th>
                <th>累计安装</th>
                <th>已披露余额</th>
                <th>时点</th>
                <th>用户</th>
                <th>累计放贷</th>
              </tr>
            </thead>
            <tbody>
              {trailing.map((entity) => (
                <IndiaDetailRow
                  key={entity}
                  country={country.name}
                  entity={entity}
                  appRow={null}
                  lines={balanceLines(entity, false)}
                  store={store}
                  shared={false}
                  onOpen={onOpen}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function ReviewBlock({ items }: { items: LedgerReview[] }) {
  if (!items.length) return null;
  return (
    <section className="block">
      <h3>审校留下、但不编号的条目</h3>
      {items.map((item) => (
        <article key={`${item.subject}-${item.asof}`} className="review">
          <h4>{item.subject}</h4>
          {item.content ? <p>{item.content}</p> : null}
          <p>{[item.asof, item.limit].filter(Boolean).join(" · ")}</p>
          {item.url ? (
            <p>
              <a href={item.url} target="_blank" rel="noreferrer">
                来源
              </a>
            </p>
          ) : null}
        </article>
      ))}
    </section>
  );
}

const LISTING: Record<string, string> = {
  "AEON Credit Service (M) Berhad": "上市公司。Bursa Malaysia 5139。季报没有把个人融资从整组应收里拆开。",
  Navi: "未上市。2026-12-10 已交招股书，规模用招股书。",
  "Bajaj Finance": "上市公司。NSE：BAJFINANCE。规模用 2026-09-30 季报。",
  Moneyview: "上市公司。NSE：MONEYVIEW，2026-10-01 上市。规模用 2026-09-30 季报。",
  Snapmint: "未上市。规模用评级和官网。",
  KreditBee: "未上市。余额用评级。用户数是创始人访谈，不是评级表。",
  FatakPay: "未上市。规模用官网、博客和检索。",
  "True Balance": "未上市。规模用评级。官网无时点的累计放款不采用。",
  mPokket: "未上市。规模用评级。",
  Branch: "未上市。余额和发放用 CRISIL。手机分期页不当作这笔在贷。",
  Kissht: "上市公司。NSE：KISSHT，2026-05-08 上市。规模用 2026-09-30 季报。",
  "Roctogen Services": "未上市。条款页写明运营方是贷款服务商，不是放贷机构。官网写放贷方是 Innofin Solutions 和 Aeroflex Finance。母公司 Vartis Platforms 没有挂牌。",
  PayMe: "未上市。用户和放款用 2026-06-25 新闻稿。商店文案的用户数更小，写在小字里。",
  Pocketly: "未上市。用户和放款用公司自己的文章。商店文案另一套数，写在小字里。",
  Paizo: "未上市。官网没有印出规模。",
  Fibe: "未上市。发行至 2026-12-14，预定 2026-12-17 挂牌。规模用招股书，累计客户和累计放款用官网同一脚注。",
  "PayU Finance": "未上市。印度主体没有单独上市。规模用评级。",
  "Tata Capital": "上市公司。规模用 2026-09-30 季报。",
  "Poonawalla Fincorp": "上市公司。规模用 2026-09-30 季报。",
  "HDB Financial": "上市公司。规模用 2026-09-30 季报。",
  "Aditya Birla Capital": "上市公司。规模用 2026-09-30 季报。",
  "L&T Finance": "上市公司。规模用 2026-09-30 季报。",
  Olyv: "未上市。余额、用户和放款是创始人 2026-11-18 的说法，不是财报。",
  "Bajaj Markets": "未上市。主体是 Bajaj Finserv Direct，不并入 Bajaj Finance 的个人贷。",
  "DMI Finance": "未上市。余额用 ICRA 2025-09-30 的贷款账簿。用户用年报。",
  "TVS Credit": "未单独上市。个人贷用 2025-26 年报的部门敞口。客户数是全公司。",
  LoanFront: "未上市。余额和累计放款来自 IPO 新闻转述，招股书原件没有打开。",
  Finnable: "未上市。余额用 CRISIL 2026-06-30。关于页的客户数和年份对不齐，不写入用户。",
  "Innotech Creditsea": "未上市。目录里的服务商是 Innotech Creditsea Platforms，放贷方另有四家。这次没有打开到官网。",
  "Sayyam Investments": "未上市。PayRupik 由这家非银发放。余额和用户用 2026-07-03 新闻稿。更早的评级数字写在小字里。",
  "Home Credit": "未上市。余额和借款人用 India Ratings。2025-02 起 TVS Holdings 持有 80.74%。",
  lendingplate: "未上市。余额、用户和财年发放用 Unifinz 2025-26 年报。",
  Kubiz: "未上市。官网没有在贷。",
  ZapCash: "未上市。页面主体和商店开发者不一致，不采数字。",
  RapidRupee: "未上市。官网没有在贷。",
  Quid: "未上市。这次没有打开到带时点的在贷。",
  "Muthoot FinCorp": "未上市。不是上市的 Muthoot Finance。格子里是年报里的数字借贷账簿，不是公司全部黄金贷。",
  FlexeRupee: "未上市。这次没有打开到可核对的官网。",
  "Cash by CRED": "未上市。这次没有打开到带时点的在贷。",
  "Hero FinCorp": "未上市。个人贷款敞口和客户数用 2025-26 年报。合并规模更大，不并进这一格。",
  BharatLoan: "未上市。这次没有打开到可核对的官网。",
  "PT BFI Finance Indonesia Tbk": "上市公司。印尼交易所代码 BFIN。车贷和现金贷没有拆开，余额不写入应用这一行。",
  "PT Adira Dinamika Multi Finance Tbk": "上市公司。最大股东是印尼上市的 Bank Danamon，代码 BDMN。车贷没有从整包里拆开。",
};

function digitalEntity(name: string): string {
  if (name.startsWith("Navi")) return "Navi";
  if (name.startsWith("Moneyview")) return "Moneyview";
  if (name.startsWith("KrazyBee")) return "KreditBee";
  if (name.startsWith("Kissht")) return "Kissht";
  if (name.startsWith("Fibe")) return "Fibe";
  if (name.startsWith("True Credits")) return "True Balance";
  if (name.startsWith("PayU")) return "PayU Finance";
  if (name.startsWith("mPokket")) return "mPokket";
  return "";
}

function bookEntity(name: string): string {
  if (name.startsWith("Bajaj")) return "Bajaj Finance";
  if (name.startsWith("Tata")) return "Tata Capital";
  if (name.startsWith("Poonawalla")) return "Poonawalla Fincorp";
  if (name.startsWith("HDB")) return "HDB Financial";
  if (name.startsWith("Aditya")) return "Aditya Birla Capital";
  if (name.startsWith("L&T")) return "L&T Finance";
  return name;
}

function sameApp(a: string, b: string): boolean {
  const clean = (value: string) => String(value || "").replace(/（.*?）/g, "").trim();
  const x = clean(a);
  const y = clean(b);
  if (x && y && (x === y || x.startsWith(y) || y.startsWith(x))) return true;
  const shorter = x.length < y.length ? x : y;
  const longer = x.length < y.length ? y : x;
  if (shorter.length >= 8 && longer.includes(shorter)) return true;
  const pair = [x, y].join(" ");
  return pair.includes("PayWithRing") && pair.includes("RING by Kissht");
}

function shownField(country: string, row: LedgerRow, key: string, value: string): string {
  if (key === "已披露余额") {
    const note = row.cells["余额说明"] || (row.cells["单位"] ? `${row.cells["单位"]}。${row.cells["口径"] || ""}` : "");
    return presentParts(country, value, note).display;
  }
  if (key === "余额说明") return presentParts(country, row.cells["已披露余额"] || "", value).rest || value;
  if (key === "放贷") return presentParts(country, value, row.cells["放贷说明"] || "").display;
  if (key === "放贷说明") return presentParts(country, row.cells["放贷"] || "", value).rest || value;
  if (key === "服务客户") return presentParts(country, value, row.cells["用户说明"] || "").display;
  if (key === "用户说明") return presentParts(country, row.cells["服务客户"] || "", value).rest || value;
  return moneyFx(country, englishizeProse(value));
}

function FactList({ country, row }: { country: string; row: LedgerRow }) {
  const fields = Object.entries(row.cells).filter(
    ([key, value]) => value && key !== "主体" && key !== "股东" && key !== "股东集团" && key !== "牌照",
  );
  return (
    <dl className="fact">
      {fields.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>
            {row.links[key] ? (
              <a href={row.links[key]} target="_blank" rel="noreferrer">
                {shownField(country, row, key, value)}
              </a>
            ) : (
              shownField(country, row, key, value)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function EntityPage({ country, entity }: { country: CashloanLedgerCountry; entity: string }) {
  const name = country.name;
  const main = country.sections.find((section) => {
    const title = section.title || "";
    return title.startsWith("数字化非银与应用商店") || title.startsWith("信贷应用。");
  });
  const digital = country.sections.find((section) => (section.title || "").startsWith("数字化非银。"));
  const books = country.sections.find((section) => (section.title || "").startsWith("非银行个人贷款"));
  const store = country.sections.find((section) => (section.title || "").startsWith("应用观察"));
  const mine = (main?.rows ?? []).filter((row) => row.cells["主体"] === entity);
  const balances = (digital?.rows ?? []).filter((row) => digitalEntity(row.cells["运营商"] || "") === entity);
  const loans = (books?.rows ?? []).filter((row) => bookEntity(row.cells["运营商"] || "") === entity);
  const installs = (store?.rows ?? []).filter((row) => mine.some((item) => sameApp(item.cells["应用"], row.cells["应用"])));
  const finance = country.sections.find((section) => (section.title || "").startsWith("不参与上面名次"));
  const financeRows = (finance?.rows ?? []).filter((row) => (row.cells["运营商"] || "") === entity);
  const bankRows = country.sections
    .filter((section) => {
      const title = section.title || "";
      return title.startsWith("2026 年 7 月") || title.startsWith("下面几家");
    })
    .flatMap((section) => section.rows)
    .filter((row) => (row.cells["运营商"] || "") === entity);
  const installmentSection = country.sections.find((section) => (section.title || "").startsWith("分期公司"));
  const instRows = (installmentSection?.rows ?? []).filter((row) => row.cells["主体"] === entity);
  const productSection = country.sections.find((section) => (section.title || "").startsWith("产品简介。"));
  const productRows = (productSection?.rows ?? []).filter(
    (row) =>
      row.cells["主体"] === entity ||
      mine.some((item) => item.cells["应用"] === row.cells["应用"]) ||
      instRows.some((item) => item.cells["应用"] === row.cells["应用"]),
  );
  const site =
    mine.map((row) => row.links["网站"]).find(Boolean) ||
    instRows.map((row) => row.links["网站"]).find(Boolean) ||
    balances.map((row) => row.links["网站"]).find(Boolean) ||
    loans.map((row) => row.links["网站"]).find(Boolean);
  const holderLines = [...mine, ...instRows, ...balances, ...loans, ...financeRows]
    .map((row) => row.cells["股东"] || row.cells["主要股东"])
    .concat(bankRows.map((row) => row.cells["备注"]))
    .filter((text, index, all) => text && text !== "—" && all.indexOf(text) === index);
  const groupRaw = mine.map((row) => row.cells["股东集团"]).find(Boolean) || instRows.map((row) => row.cells["股东集团"]).find(Boolean) || "";
  const groupName = groupRaw.split("\n")[0].trim();
  const groupNote = groupRaw.split("\n").slice(1).join(" ").trim();
  const licenceRows = mine.length ? mine : instRows;
  const marked = new Set(["泰国", "墨西哥", "巴西", "越南", "巴基斯坦", "孟加拉", "埃塞俄比亚", "埃及", "土耳其", "乌兹别克斯坦", "韩国", "坦桑尼亚", "南非"]).has(name);
  const empty = !mine.length && !instRows.length && !balances.length && !loans.length && !financeRows.length && !bankRows.length;

  if (empty) return <p className="empty">没有这个主体。</p>;

  return (
    <article>
      <p className="kicker">{name}</p>
      <h2>{entity}</h2>
      {LISTING[entity] ? <p className="meta">{LISTING[entity]}</p> : mine.length ? <p className="meta">未上市。</p> : null}
      {site ? (
        <p>
          <a href={site} target="_blank" rel="noreferrer">
            打开网站
          </a>
        </p>
      ) : null}
      {productRows.length ? (
        <section className="block">
          <h3>产品</h3>
          {productRows.map((row, index) => (
            <div key={`${row.cells["应用"]}-${index}`}>
              <h4>{row.cells["应用"] || ""}</h4>
              <dl className="fact">
                {["产品", "额度", "期限", "利率", "费用", "原文"]
                  .filter((key) => row.cells[key])
                  .map((key) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{moneyFx(name, row.cells[key])}</dd>
                    </div>
                  ))}
                {row.links["来源"] ? (
                  <div>
                    <dt>来源</dt>
                    <dd>
                      <a href={row.links["来源"]} target="_blank" rel="noreferrer">
                        打开页面
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ))}
        </section>
      ) : null}
      {licenceRows.some((row) => (row.cells["牌照"] || "").trim()) ? (
        <section className="block">
          <h3>牌照</h3>
          {licenceRows.map((row, index) => {
            const raw = (row.cells["牌照"] || "").trim();
            if (!raw) return null;
            const [head, ...rest] = raw.split("\n");
            return (
              <article key={`${row.cells["应用"]}-${index}`} className="review">
                <h4>{head}</h4>
                {row.cells["应用"] ? <p>{row.cells["应用"]}</p> : null}
                {rest.filter(Boolean).map((part) => (
                  <p key={part}>{marked ? moneyFx(name, part) : part}</p>
                ))}
              </article>
            );
          })}
        </section>
      ) : null}
      <section className="block">
        <h3>股东</h3>
        {groupName && !groupName.startsWith("没有打开") ? (
          <>
            <p>
              <strong>{groupName}</strong>
            </p>
            {groupNote ? <p className="fine">{moneyFx(name, groupNote)}</p> : null}
          </>
        ) : null}
        {holderLines.length ? (
          holderLines.map((text) => <p key={text}>{moneyFx(name, text)}</p>)
        ) : (
          <p>这次没有打开到股东名册。</p>
        )}
      </section>
      <WechatHolders
        country={country}
        apps={[...mine, ...instRows].map((row) => row.cells["应用"] || "").filter(Boolean)}
      />
      {mine.length ? (
        <section className="block">
          <h3>应用商店里的应用</h3>
          {mine.map((row, index) => (
            <FactList key={`${row.cells["应用"]}-${index}`} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {instRows.length ? (
        <section className="block">
          <h3>分期报表</h3>
          {instRows.map((row, index) => (
            <FactList key={`${row.cells["应用"]}-${index}`} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {installs.length ? (
        <section className="block">
          <h3>同一天的安装量</h3>
          {installs.map((row, index) => (
            <FactList key={`${row.cells["应用"]}-${index}`} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {balances.length ? (
        <section className="block">
          <h3>数字化非银披露的规模</h3>
          {balances.map((row, index) => (
            <FactList key={index} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {loans.length ? (
        <section className="block">
          <h3>季报里的个人贷款行</h3>
          {loans.map((row, index) => (
            <FactList key={index} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {financeRows.length ? (
        <section className="block">
          <h3>融资公司报表上的应收</h3>
          {financeRows.map((row, index) => (
            <FactList key={index} country={name} row={row} />
          ))}
        </section>
      ) : null}
      {bankRows.length ? (
        <section className="block">
          <h3>在贷余额</h3>
          {bankRows.map((row, index) => {
            const value = `${row.cells["在贷余额"] || ""} ${row.cells["单位"] || ""}`.trim();
            const note = [row.cells["口径"], row.cells["时点"]].filter((item) => item && item !== "—").join("。");
            const parts = presentParts(name, value, note);
            return (
              <p key={index}>
                <span className="numcell">{parts.display}</span>
                {parts.rest ? <span className="fine">{parts.rest}</span> : null}
              </p>
            );
          })}
        </section>
      ) : null}
    </article>
  );
}

function SourceBlock({ items }: { items: LedgerSource[] }) {
  if (!items.length) return null;
  return (
    <section className="block">
      <h3>这一页的数据来源</h3>
      {items.map((item) => (
        <article key={`${item.material}-${item.url}`} className="source">
          <strong>{item.material}</strong>
          {item.explains ? <p>{englishizeProse(item.explains)}</p> : null}
          {item.url ? (
            <p>
              <a href={item.url} target="_blank" rel="noreferrer">
                {item.url}
              </a>
            </p>
          ) : null}
        </article>
      ))}
    </section>
  );
}
