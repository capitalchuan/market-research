/**
 * 玩家报告页。从玩家总览的报告链接打开。
 * 页顶先列出这一家已经收进总览的用户、在贷和累计放款，正文里的同类数字加亮。
 */
import type { ReactNode } from "react";
import { SHAREHOLDERS } from "./data/cashloanShareholders";
import { formatAsOf, formatUsd, formatUsers, playerOverview } from "./data/playerOverview";
import { playerReportBySlug, playerReportMarkdown } from "./data/playerReports";

const METRIC_HIT =
  /（[^）]{0,48}美元[^）]{0,12}）|[\d,.]+\s*(?:万|亿)(?:以上|人)?|[\d,.]+\s*(?:million|m\+|Ths)\b|超过\s*[\d,.]+\s*万/gi;

function inline(text: string) {
  const parts = text.split(/(https?:\/\/[^\s)]+|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={index} href={part} target="_blank" rel="noreferrer">
          {part}
        </a>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return <span key={index}>{highlight(part, index)}</span>;
  });
}

function highlight(text: string, key: number) {
  const nodes: ReactNode[] = [];
  let last = 0;
  const source = text;
  source.replace(METRIC_HIT, (match, offset) => {
    if (offset > last) nodes.push(source.slice(last, offset));
    nodes.push(
      <mark key={`${key}-${offset}`} className="metric-hit">
        {match}
      </mark>,
    );
    last = offset + match.length;
    return match;
  });
  if (last < source.length) nodes.push(source.slice(last));
  return nodes.length ? nodes : source;
}

function ReportBody({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (line.startsWith("# ")) {
      blocks.push(<h2 key={i}>{line.slice(2)}</h2>);
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(<h3 key={i}>{line.slice(3)}</h3>);
      i += 1;
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i]
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim());
        if (!cells.every((cell) => /^:?-{3,}:?$/.test(cell))) rows.push(cells);
        i += 1;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={`t${i}`} className="table-wrap">
          <table>
            <thead>
              <tr>
                {(head ?? []).map((cell) => (
                  <th key={cell}>{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{inline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) {
        items.push(lines[i].slice(2));
        i += 1;
      }
      blocks.push(
        <ul key={`u${i}`}>
          {items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    blocks.push(
      <p key={i} className="meta">
        {inline(line)}
      </p>,
    );
    i += 1;
  }
  return <>{blocks}</>;
}

export function PlayerReportView({
  slug,
  onBack,
  backLabel = "返回玩家总览",
}: {
  slug: string;
  onBack: () => void;
  backLabel?: string;
}) {
  const row = playerReportBySlug(slug);
  const markdown = playerReportMarkdown(slug);
  const holder = row ? SHAREHOLDERS.find((item) => item.name === row.name) : undefined;
  const overview = holder ? playerOverview(holder) : null;
  return (
    <div className="cashloan-ledger">
      <p className="meta">
        <button type="button" className="namebtn" onClick={onBack}>
          {backLabel}
        </button>
      </p>
      {row && markdown ? (
        <article className="player-report">
          {overview ? (
            <div className="player-metrics">
              <div>
                <span>用户总数</span>
                <strong>{formatUsers(overview.users)}</strong>
                {formatAsOf(overview.users) ? <em>{formatAsOf(overview.users)}</em> : null}
              </div>
              <div>
                <span>当前在贷</span>
                <strong>{formatUsd(overview.outstanding)}</strong>
                {formatAsOf(overview.outstanding) ? <em>{formatAsOf(overview.outstanding)}</em> : null}
              </div>
              <div>
                <span>累计放款</span>
                <strong>{formatUsd(overview.disbursed)}</strong>
                {formatAsOf(overview.disbursed) ? <em>{formatAsOf(overview.disbursed)}</em> : null}
              </div>
            </div>
          ) : null}
          <ReportBody markdown={markdown} />
        </article>
      ) : (
        <p className="empty">这份报告还没有写上。</p>
      )}
    </div>
  );
}
