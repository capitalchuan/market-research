/** 金额和美元估值与现金贷台账同一套换算。 */
// @ts-nocheck
// 2026-12-14 马来西亚国家银行正午牌价。令吉、欧元是每 1 单位兑令吉；卢比和印尼盾是每 100 单位兑令吉。
// 这一天的牌价没有比索和人民币。比索、人民币用 2026-12-15 09:00 中间价，并配当天的美元/令吉，避免和 12 月 14 日串日。
const FX = { myrPerUsd: 4.1783, myrPerEur: 4.5065, myrPer100Inr: 4.5260, myrPer100Idr: 0.0227, myrPer100Thb: 12.261 };
const FX_PHP = { myrPerUsd: 4.1785, myrPer100Php: 6.514, myrPerCny: 0.6241 };
const INR_PER_USD = FX.myrPerUsd / FX.myrPer100Inr * 100;
const IDR_PER_USD = FX.myrPerUsd / FX.myrPer100Idr * 100;
const USD_PER_EUR = FX.myrPerEur / FX.myrPerUsd;
const PHP_PER_USD = FX_PHP.myrPerUsd / FX_PHP.myrPer100Php * 100;
const CNY_PER_USD = FX_PHP.myrPerUsd / FX_PHP.myrPerCny;
const THB_PER_USD = FX.myrPerUsd / FX.myrPer100Thb * 100;
// 马来西亚国家银行牌价没有雷亚尔。巴西央行 PTAX 2026-12-15 收盘卖出价。
const BRL_PER_USD = 5.7868;
// 2026-12-16 09:00。100 越南盾中间价 0.016 令吉，美元中间价 4.173。不改 12 月 14 日、15 日已经写上的其他货币。
const FX_VND = { myrPerUsd: 4.173, myrPer100Vnd: 0.016 };
const VND_PER_USD = FX_VND.myrPerUsd / FX_VND.myrPer100Vnd * 100;
const FX_LINE = `美元估值按马来西亚国家银行牌价。2026-12-14：1 美元 = ${FX.myrPerUsd} 令吉，${trimNum(IDR_PER_USD)} 印尼盾，${trimNum(INR_PER_USD)} 卢比；1 欧元 = ${trimNum(USD_PER_EUR)} 美元。2026-12-15 09:00：1 美元 = ${PHP_PER_USD.toFixed(2)} 比索，${CNY_PER_USD.toFixed(2)} 人民币。`;
const THB_LINE = `泰铢按马来西亚国家银行 2026-12-14 正午牌价：1 美元 = ${trimNum(THB_PER_USD)} 泰铢。`;
const MXN_LINE = `比索按马来西亚国家银行 2026-12-15 09:00 牌价：1 美元 = ${PHP_PER_USD.toFixed(2)} 比索。`;
const BRL_LINE = `雷亚尔按巴西央行 PTAX 2026-12-15 收盘卖出价：1 美元 = ${BRL_PER_USD} 雷亚尔。马来西亚国家银行牌价没有雷亚尔。`;
const VND_LINE = `越南盾按马来西亚国家银行 2026-12-16 09:00 牌价：100 越南盾中间价 ${FX_VND.myrPer100Vnd} 令吉，1 美元 = ${FX_VND.myrPerUsd} 令吉，因此 1 美元 = ${trimNum(VND_PER_USD)} 越南盾。`;
const FX_PKR = { myrPerUsd: 4.173, myrPer100Pkr: 1.5095 };
const PKR_PER_USD = FX_PKR.myrPerUsd / FX_PKR.myrPer100Pkr * 100;
const PKR_LINE = `巴基斯坦卢比按马来西亚国家银行 2026-12-16 09:00 牌价：100 卢比中间价 ${FX_PKR.myrPer100Pkr} 令吉，1 美元 = ${FX_PKR.myrPerUsd} 令吉，因此 1 美元 = ${trimNum(PKR_PER_USD)} 卢比。`;
const BDT_LINE = "塔卡按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 09:00 的牌价没有塔卡。";
const ETB_LINE = "比尔按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 09:00 的牌价没有比尔。";
const TRY_LINE = "里拉按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 正午牌价没有里拉。";
const UZS_LINE = "苏姆按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 正午牌价没有苏姆。";
const TZS_LINE = "先令按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 正午牌价没有坦桑尼亚先令。";
const ZAR_LINE = "兰特按页面原文，这一页没有换算成美元。马来西亚国家银行 2026-12-16 正午牌价没有南非兰特。";
const FX_KRW = { myrPerUsd: 4.1785, myrPer100Krw: 0.3091 };
const KRW_PER_USD = FX_KRW.myrPerUsd / FX_KRW.myrPer100Krw * 100;
const KRW_LINE = `韩元按马来西亚国家银行 2026-12-16 正午牌价：100 韩元中间价 ${FX_KRW.myrPer100Krw} 令吉，1 美元 = ${FX_KRW.myrPerUsd} 令吉，因此 1 美元 = ${trimNum(KRW_PER_USD)} 韩元。这一套只用于韩国这一页。`;
const FX_EGP = { myrPerUsd: 4.173, myrPerEgp: 0.0769 };
const EGP_PER_USD = FX_EGP.myrPerUsd / FX_EGP.myrPerEgp;
const EGP_LINE = `埃及镑按马来西亚国家银行 2026-12-16 09:00 牌价：1 埃及镑中间价 ${FX_EGP.myrPerEgp} 令吉，1 美元 = ${FX_EGP.myrPerUsd} 令吉，因此 1 美元 = ${trimNum(EGP_PER_USD)} 埃及镑。`;

function trimNum(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function mag(abs) {
  const n = Math.abs(Number(abs));
  const units = [[1e9, "B"], [1e6, "M"], [1e3, "K"]];
  for (const [div, suffix] of units) {
    if (n >= div) return `${trimNum(n / div)}${suffix}`;
  }
  return trimNum(n);
}

function fmtAbs(abs, currency) {
  const word = { inr: "卢比", myr: "令吉", usd: "美元", eur: "欧元", idr: "印尼盾", php: "比索", cny: "人民币", thb: "泰铢", brl: "雷亚尔" }[currency] || "";
  let usd = null;
  if (currency === "inr") usd = abs / INR_PER_USD;
  if (currency === "idr") usd = abs / IDR_PER_USD;
  if (currency === "myr") usd = abs / FX.myrPerUsd;
  if (currency === "eur") usd = abs * USD_PER_EUR;
  if (currency === "php") usd = abs / PHP_PER_USD;
  if (currency === "cny") usd = abs / CNY_PER_USD;
  if (currency === "thb") usd = abs / THB_PER_USD;
  if (currency === "brl") usd = abs / BRL_PER_USD;
  const local = `${mag(abs)}${word}`;
  return usd == null ? local : `${local}（${mag(usd)}美元）`;
}

function usdTag(abs, floor) {
  return `（${mag(abs)}美元${floor ? "以上" : ""}）`;
}

function annotateFx(text) {
  let source = String(text || "");
  if (!source || source.includes("美元）")) return source;
  const bahtAbs = (figure, unit) => {
    const scales = { "百万": 1e6, "亿": 1e8, "万": 1e4 };
    return Number(String(figure).replace(/,/g, "")) * (scales[unit] || 1);
  };
  const bahtTagged = (figure, unit) => `${figure}${unit ? " " + unit : " "}泰铢${usdTag(bahtAbs(figure, unit) / THB_PER_USD, false)}`;
  source = source.replace(/(\d[\d,.]*)(\s*[–—-]\s*(\d[\d,.]*))?\s*(百万|亿|万)?泰铢/g, (match, left, _range, right, unit) => {
    if (match.includes("美元")) return match;
    return right ? `${bahtTagged(left, unit)}–${bahtTagged(right, unit)}` : bahtTagged(left, unit);
  });
  const pesoAbs = (figure, unit) => {
    const scales = { "百万": 1e6, "亿": 1e8, "万": 1e4, "千": 1e3 };
    return Number(String(figure).replace(/,/g, "")) * (scales[unit] || 1);
  };
  const pesoTagged = (figure, unit) => `${figure}${unit ? " " + unit : " "}比索${usdTag(pesoAbs(figure, unit) / PHP_PER_USD, false)}`;
  source = source.replace(/(\d[\d,.]*)(\s*[–—-]\s*(\d[\d,.]*))?\s*(百万|亿|万|千)?比索/g, (match, left, _range, right, unit) => {
    if (match.includes("美元")) return match;
    return right ? `${pesoTagged(left, unit)}–${pesoTagged(right, unit)}` : pesoTagged(left, unit);
  });
  source = source.replace(/(more than\s+|超过\s*|约\s*|over\s+)?([₱]|PHP\s+|P)(\d[\d,.]*)\s*(billion|million)(\+)?/gi, (match, hedge, _prefix, figure, unit, plus) => {
    if (match.includes("美元")) return match;
    const scale = unit.toLowerCase() === "billion" ? 1e9 : 1e6;
    const abs = Number(String(figure).replace(/,/g, "")) * scale / PHP_PER_USD;
    const floor = /more than|超过|over/i.test(hedge || "") || plus === "+";
    return `${match}${usdTag(abs, floor)}`;
  });
  source = source.replace(/€\s*(\d[\d,.]*)\s*(billion|million)/gi, (match, figure, unit) => {
    const scale = unit.toLowerCase() === "billion" ? 1e9 : 1e6;
    const abs = Number(String(figure).replace(/,/g, "")) * scale * USD_PER_EUR;
    return `${match}${usdTag(abs, false)}`;
  });
  source = source.replace(/RMB\s*(\d[\d,.]*)\s*(billion|million)/gi, (match, figure, unit) => {
    const scale = unit.toLowerCase() === "billion" ? 1e9 : 1e6;
    const abs = Number(String(figure).replace(/,/g, "")) * scale / CNY_PER_USD;
    return `${match}${usdTag(abs, false)}`;
  });
  source = source.replace(/(\d[\d,.]*)\s*亿元人民币/g, (match, figure) => {
    const abs = Number(String(figure).replace(/,/g, "")) * 1e8;
    return `${match}${usdTag(abs, false)}`;
  });
  source = source.replace(/([₱]|PHP\s+|P)(\d[\d,.]*)\s*B\b/g, (match, _prefix, figure) => {
    if (match.includes("美元")) return match;
    const abs = Number(String(figure).replace(/,/g, "")) * 1e9 / PHP_PER_USD;
    return `${match}${usdTag(abs, false)}`;
  });
  source = source.replace(/PHP\s+(\d{1,3}(?:,\d{3})+|\d{7,})(?!\s*(?:billion|million))/gi, (match, figure) => {
    if (match.includes("美元")) return match;
    const abs = Number(String(figure).replace(/,/g, "")) / PHP_PER_USD;
    return `${match}${usdTag(abs, false)}`;
  });
  const brlFigure = (token) => {
    const t = String(token).trim();
    if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
    return Number(t);
  };
  const brlScale = { "milhões": 1e6, "milhão": 1e6, "bilhões": 1e9, "bilhão": 1e9, "mil": 1e3 };
  source = source.replace(/(超过\s*|多于\s*)?R\$\s*(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(\s*(milhões|milhão|bilhões|bilhão|mil))?(\+)?/gi, (match, hedge, figure, _chunk, scale, plus) => {
    if (match.includes("美元")) return match;
    const abs = brlFigure(figure) * (brlScale[(scale || "").toLowerCase()] || 1);
    if (!Number.isFinite(abs)) return match;
    const floor = /超过|多于/.test(hedge || "") || plus === "+";
    return `${match}${usdTag(abs / BRL_PER_USD, floor)}`;
  });
  source = source.replace(/BRL\s*(\d[\d,.]*)\s*(billion|million)/gi, (match, figure, unit) => {
    if (match.includes("美元")) return match;
    const scale = unit.toLowerCase() === "billion" ? 1e9 : 1e6;
    const abs = Number(String(figure).replace(/,/g, "")) * scale / BRL_PER_USD;
    return `${match}${usdTag(abs, false)}`;
  });
  source = source.replace(/(\d{1,3}(?:,\d{3})+|\d+(?:[.,]\d+)?)\s*(百万|亿|万)?雷亚尔/g, (match, figure, unit) => {
    if (match.includes("美元")) return match;
    let n;
    if (/^\d{1,3}(?:,\d{3})+$/.test(figure)) n = Number(figure.replace(/,/g, ""));
    else if (figure.includes(",") && !figure.includes(".")) n = Number(figure.replace(",", "."));
    else n = Number(String(figure).replace(/,/g, ""));
    const scale = { "百万": 1e6, "亿": 1e8, "万": 1e4 }[unit] || 1;
    if (!Number.isFinite(n)) return match;
    return `${match}${usdTag(n * scale / BRL_PER_USD, false)}`;
  });
  return annotateVnd(source);
}

function vndFigure(token) {
  const t = String(token).trim();
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t);
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(?:,\d{3})+$/.test(t)) return Number(t.replace(/,/g, ""));
  if (t.includes(",") && !t.includes(".")) return Number(t.replace(",", "."));
  return Number(t);
}

function vndScale(unit) {
  const name = String(unit || "").toLowerCase();
  if (name === "tỷ") return 1e9;
  if (name === "triệu") return 1e6;
  if (name === "nghìn" || name === "ngàn") return 1e3;
  return 1;
}

function annotateVnd(source) {
  const token = "(?:\\d+\\.\\d{1,2}(?!\\d)|\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d{1,3}(?:,\\d{3})+|\\d+(?:,\\d+)?)";
  const unit = "tỷ|triệu|nghìn|ngàn";
  const re = new RegExp(
    `(?:hơn\\s+|接近\\s*)?${token}(?:\\s*(?:ngàn|nghìn))?\\s*tỷ(?:\\s*đồng)?|(?:hơn\\s+)?${token}M\\+\\s*(?:VND|VNĐ)|(?:hơn\\s+)?${token}(?:\\s*(?:${unit}))?(?:\\s*[–—\\-至]\\s*${token}(?:\\s*(?:${unit}))?)?\\s*(?:đồng|VNĐ|VND|₫)|₫\\s*${token}|${token}\\s*₫|${token}\\s*đ(?!ồ)|(?:最高|最低|约|đến|到)\\s*${token}\\s*triệu|${token}\\s*triệu(?=\\s*đến)|${token}\\s*triệu(?=、)|${token}\\s*[–—\\-]\\s*${token}\\s*triệu`,
    "gi"
  );
  const piece = new RegExp(`(${token})(?:\\s*(ngàn|nghìn))?(?:\\s*(${unit}))?`, "gi");
  return source.replace(re, (match, ...rest) => {
    const offset = rest[rest.length - 2];
    const whole = rest[rest.length - 1];
    const barePeople = /triệu/i.test(match) && !/(đồng|vnd|vnđ|₫|tỷ)/i.test(match);
    if (barePeople) {
      const around = whole.slice(Math.max(0, offset - 40), offset + match.length + 40);
      if (/khách|客户|用户|人数|里程碑|下载/.test(around)) return match;
    }
    const floor = /^hơn\s/i.test(match) || /M\+/.test(match);
    const found = [];
    piece.lastIndex = 0;
    let item;
    while ((item = piece.exec(match))) {
      found.push({ index: item.index, raw: item[0], fig: item[1], extra: item[2], unit: item[3] });
    }
    if (!found.length) return match;
    const inherited = found.find((part) => part.unit);
    const amounts = found.map((part) => {
      const unitName = part.unit || (found.length > 1 ? inherited && inherited.unit : "");
      let scale = vndScale(unitName) * (part.extra ? vndScale(part.extra) : 1);
      if (/M\+/.test(match) && !part.unit) scale = 1e6;
      return { ...part, abs: vndFigure(part.fig) * scale };
    });
    if (amounts.length === 1) {
      const abs = amounts[0].abs;
      return Number.isFinite(abs) && abs >= 1 ? `${match}${usdTag(abs / VND_PER_USD, floor)}` : match;
    }
    let out = "";
    let cursor = 0;
    amounts.forEach((part) => {
      const end = part.index + part.raw.length;
      out += match.slice(cursor, end);
      if (Number.isFinite(part.abs) && part.abs >= 1) out += usdTag(part.abs / VND_PER_USD, floor);
      cursor = end;
    });
    return out + match.slice(cursor);
  });
}

function moneyParts(value, note) {
  const raw = String(value ?? "").trim();
  const noteText = String(note ?? "").trim();
  if (!raw || raw === "—") return { display: raw || "—", rest: noteText };
  const scales = { "十亿": 1e9, "千万": 1e7, "百万": 1e6, "亿": 1e8, "万": 1e4 };
  const embedded = raw.replace(/,/g, "").match(/^(-?[\d.]+)\s*(十亿|千万|百万|亿|万)(.*)$/);
  if (embedded) {
    const abs = Number(embedded[1]) * scales[embedded[2]];
    const tail = embedded[3] || "";
    const currency = /卢比/.test(tail) ? "inr" : /令吉/.test(tail) ? "myr" : /欧元/.test(tail) ? "eur" : /美元/.test(tail) ? "usd" : /泰铢/.test(tail) ? "thb" : /比索/.test(tail) ? "php" : /雷亚尔/.test(tail) ? "brl" : "";
    return { display: currency ? fmtAbs(abs, currency) : `${mag(abs)}${tail}`, rest: noteText };
  }
  const units = [
    ["万亿印尼盾", 1e12, "idr"],
    ["十亿印尼盾", 1e9, "idr"],
    ["百万印尼盾", 1e6, "idr"],
    ["十亿美元", 1e9, "usd"],
    ["千万卢比", 1e7, "inr"],
    ["百万令吉", 1e6, "myr"],
    ["百万美元", 1e6, "usd"],
    ["百万欧元", 1e6, "eur"],
    ["亿元人民币", 1e8, "cny"],
    ["亿美元", 1e8, "usd"],
    ["亿令吉", 1e8, "myr"],
    ["亿卢比", 1e8, "inr"],
    ["万美元", 1e4, "usd"],
    ["万令吉", 1e4, "myr"],
    ["万卢比", 1e4, "inr"],
    ["万欧元", 1e4, "eur"],
  ];
  const lead = units.find(([name]) => noteText.startsWith(name));
  if (lead && /^-?[\d,.]+$/.test(raw.replace(/,/g, ""))) {
    const abs = Number(raw.replace(/,/g, "")) * lead[1];
    const rest = noteText.slice(lead[0].length).replace(/^[。．\s]*/, "");
    return { display: fmtAbs(abs, lead[2]), rest };
  }
  return { display: raw, rest: noteText };
}

function disbursementFigure(text) {
  const raw = String(text || "").trim();
  if (!raw) return false;
  if (/^(more than\s+)?[₱$€]|^(more than\s+)?P\d/i.test(raw)) return true;
  if (/^\d/.test(raw) && /billion|million|亿|万/i.test(raw)) return true;
  return /billion|million/i.test(raw) && /\d/.test(raw);
}

function annotatePkr(text) {
  let source = String(text || "");
  if (!source || /美元(以上)?）/.test(source)) return source;
  const scaleOf = (unit) => ({ million: 1e6, billion: 1e9, bn: 1e9, mn: 1e6, crore: 1e7, lakh: 1e5, lac: 1e5 }[(unit || "").toLowerCase()] || 1);
  const tag = (match, figure, unit, hedge, plus) => {
    if (match.includes("美元")) return match;
    let abs = Number(String(figure).replace(/,/g, ""));
    abs *= scaleOf(unit);
    if (!Number.isFinite(abs) || abs < 1) return match;
    const floor = /超过|多于|more than/i.test(hedge || "") || plus === "+";
    return `${match}${usdTag(abs / PKR_PER_USD, floor)}`;
  };
  const lead = "(超过\\s*|多于\\s*|up to\\s+|more than\\s+)?";
  const amount = "(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)";
  const unit = "(million|billion|bn|mn|crore|lakh|lac)";
  const cur = "(Rupees|Rs\\.?|PKR|₨)";
  source = source.replace(new RegExp(`${lead}${cur}\\s*${amount}(\\s*${unit})?(\\+)?`, "gi"), (match, hedge, _cur, figure, _space, u, plus) => tag(match, figure, u, hedge, plus));
  source = source.replace(new RegExp(`${lead}${amount}(\\s*${unit})?\\s*${cur}(\\+)?`, "gi"), (match, hedge, figure, _space, u, _cur, plus) => tag(match, figure, u, hedge, plus));
  return source;
}

function annotateEgp(text) {
  let source = String(text || "");
  if (!source || /美元(以上)?）/.test(source)) return source;
  const scaleOf = (unit) => ({ million: 1e6, billion: 1e9, bn: 1e9, mn: 1e6 }[(unit || "").toLowerCase()] || 1);
  const tag = (match, figure, unit, hedge, plus) => {
    if (match.includes("美元")) return match;
    let abs = Number(String(figure).replace(/,/g, ""));
    abs *= scaleOf(unit);
    if (!Number.isFinite(abs) || abs < 1) return match;
    const floor = /超过|多于|more than/i.test(hedge || "") || plus === "+";
    return `${match}${usdTag(abs / EGP_PER_USD, floor)}`;
  };
  const lead = "(超过\\s*|多于\\s*|up to\\s+|more than\\s+)?";
  const amount = "(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)";
  const unit = "(million|billion|bn|mn)";
  const cur = "(EGP|E£|L\\.E\\.?|LE)";
  const unitAfter = `(?!\\s*(?:${unit})\\b)`;
  source = source.replace(new RegExp(`${lead}${cur}\\s*${amount}(\\s*${unit})?(\\+)?`, "gi"), (match, hedge, _cur, figure, _space, u, plus) => tag(match, figure, u, hedge, plus));
  source = source.replace(new RegExp(`${lead}${amount}(\\s*${unit})?\\s*${cur}${unitAfter}(\\+)?`, "gi"), (match, hedge, figure, _space, u, _cur, plus) => tag(match, figure, u, hedge, plus));
  source = source.replace(new RegExp(`${lead}${amount}\\s*${cur}\\s*${unit}(\\+)?`, "gi"), (match, hedge, figure, _cur, u, plus) => tag(match, figure, u, hedge, plus));
  return source;
}

function annotateKrw(text) {
  let source = String(text || "");
  if (!source || source.includes("美元）")) return source;
  const tag = (match, figure, scale, hedge) => {
    const abs = Number(String(figure).replace(/,/g, "")) * scale;
    if (!Number.isFinite(abs) || abs < 1) return match;
    const floor = /超过|多于|more than/i.test(hedge || "");
    return `${match}${usdTag(abs / KRW_PER_USD, floor)}`;
  };
  const lead = "(超过\\s*|多于\\s*|up to\\s+|more than\\s+)?";
  const amount = "(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)";
  source = source.replace(new RegExp(`${lead}${amount}\\s*万亿韩元`, "g"), (match, hedge, figure) => tag(match, figure, 1e12, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*亿韩元`, "g"), (match, hedge, figure) => tag(match, figure, 1e8, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*万韩元`, "g"), (match, hedge, figure) => tag(match, figure, 1e4, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*백만원`, "g"), (match, hedge, figure) => tag(match, figure, 1e6, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*억원`, "g"), (match, hedge, figure) => tag(match, figure, 1e8, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*만원`, "g"), (match, hedge, figure) => tag(match, figure, 1e4, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*천원`, "g"), (match, hedge, figure) => tag(match, figure, 1e3, hedge));
  source = source.replace(new RegExp(`${lead}(?:KRW|₩)\\s*${amount}`, "gi"), (match, hedge, figure) => tag(match, figure, 1, hedge));
  source = source.replace(new RegExp(`${lead}${amount}\\s*(?:KRW|원)`, "gi"), (match, hedge, figure) => tag(match, figure, 1, hedge));
  return source;
}

function moneyFx(name, text) {
  if (name === "巴基斯坦") return annotatePkr(text);
  if (name === "埃及") return annotateEgp(text);
  if (name === "韩国") return annotateKrw(text);
  if (name === "泰国" || name === "墨西哥" || name === "巴西" || name === "越南") return annotateFx(text);
  return text;
}

export function presentParts(country, value, note) {
  const parts = moneyParts(value, note);
  const dress = (text) => {
    const shown = englishizeProse(text);
    if (country === "巴基斯坦") return annotatePkr(shown);
    if (country === "埃及") return annotateEgp(shown);
    if (country === "韩国") return annotateKrw(shown);
    return shown;
  };
  return { display: dress(parts.display) || "—", rest: dress(parts.rest) };
}

export function fxLine(name) {
  if (name === "泰国") return THB_LINE;
  if (name === "墨西哥") return MXN_LINE;
  if (name === "尼日利亚") return "奈拉按页面原文，这一页没有换算成美元。";
  if (name === "肯尼亚") return "先令按页面原文，这一页没有换算成美元。";
  if (name === "巴西") return BRL_LINE;
  if (name === "越南") return VND_LINE;
  if (name === "巴基斯坦") return PKR_LINE;
  if (name === "孟加拉") return BDT_LINE;
  if (name === "埃塞俄比亚") return ETB_LINE;
  if (name === "埃及") return EGP_LINE;
  if (name === "土耳其") return TRY_LINE;
  if (name === "乌兹别克斯坦") return UZS_LINE;
  if (name === "韩国") return KRW_LINE;
  if (name === "坦桑尼亚") return TZS_LINE;
  if (name === "南非") return ZAR_LINE;
  return FX_LINE;
}

export {
  moneyFx,
  englishizeProse,
  disbursementFigure,
  INR_PER_USD,
  IDR_PER_USD,
  USD_PER_EUR,
  PHP_PER_USD,
  CNY_PER_USD,
  THB_PER_USD,
  BRL_PER_USD,
  VND_PER_USD,
  PKR_PER_USD,
  KRW_PER_USD,
  EGP_PER_USD,
  FX,
};

function englishizeProse(text) {
  const money = annotateFx(String(text || "")).replace(/(\d[\d,.]*)\s*(万亿印尼盾|十亿印尼盾|百万印尼盾|十亿美元|千万卢比|百万令吉|百万美元|百万欧元|亿元人民币|亿美元|亿令吉|亿卢比|万美元|万令吉|万卢比|万欧元)/g, (_, figure, unit) => {
    return moneyParts(figure, unit).display;
  });
  return money.replace(/(\d[\d,.]*)\s*(亿|万)(?!笔|令吉|卢比|美元|欧元|印尼盾|人民币|比索|泰铢|亿)/g, (_, figure, unit) => {
    const abs = Number(String(figure).replace(/,/g, "")) * (unit === "亿" ? 1e8 : 1e4);
    return mag(abs);
  });
}

