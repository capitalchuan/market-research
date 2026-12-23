# 消费信贷

网页：https://www.chuanx.xyz/market-research/

备用地址：https://capitalchuan.github.io/market-research/

源码与部署仓库：https://github.com/capitalchuan/market-research

- `main`：源码
- `gh-pages`：静态构建产物

## 本地开发

```bash
cd web
npm install
npm run dev
```

## 标的总览底稿

玩家名单和排名以 `84国消费信贷排名.xlsx` 为准。查新国家或改排名后，重新导出：

```bash
python3 scripts/cashloan_ledger_status.py
python3 scripts/fetch_cashloan_play_chart.py CA
python3 scripts/export_cashloan_ledger.py
```

查法见 `.cursor/skills/cashloan-country-research/SKILL.md`。商店榜脚本只给出起点，每一款仍要单独核对后再写入工作簿。

## 部署到 gh-pages

```bash
cd web
npm run deploy
```
