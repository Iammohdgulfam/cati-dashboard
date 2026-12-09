// Vercel serverless function: reads the Google Sheet "Report" tab as CSV and returns a grid.
const SHEET_ID = process.env.SHEET_ID || "1CAJKvPXYfh9iAwpe6sGqaC7osqybRInHZIslB56TB5w";
const GID = process.env.SHEET_GID || "25490387";

function parseCSV(t) {
  const rows = []; let r = [], c = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { r.push(c); c = ""; }
    else if (ch === "\n") { r.push(c); rows.push(r); r = []; c = ""; }
    else if (ch !== "\r") c += ch;
  }
  if (c || r.length) { r.push(c); rows.push(r); }
  return rows;
}

module.exports = async (req, res) => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${GID}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error("Sheet returned " + r.status + ". Share it as 'Anyone with the link can view'.");
    const g = parseCSV(await r.text());
    const n = (x) => Number(String(x ?? "").replace(/[,%\s]/g, "")) || 0;
    const s = (x) => String(x ?? "").trim();
    const cell = (row, col) => (g[row] || [])[col];

    const totals = (cols) => ({
      total: n(cell(3, cols[0])), approved: n(cell(3, cols[1])), flagged: n(cell(3, cols[2])),
      resubmitted: n(cell(3, cols[3])), pending: n(cell(3, cols[4])),
    });
    const agents = (c) => {
      const out = [];
      for (let i = 13; i < g.length; i++) {
        const name = s(cell(i, c.name));
        if (!name) break;
        out.push({ name, progress: n(cell(i, c.progress)), submitted: n(cell(i, c.sub)),
          approved: n(cell(i, c.app)), flagged: n(cell(i, c.flag)), pending: n(cell(i, c.pend)) });
      }
      return out;
    };
    const daily = (c) => ({ from: s(cell(6, c)), to: s(cell(7, c)), target: n(cell(8, c)),
      achieved: n(cell(9, c)), progress: s(cell(10, c)) });

    const data = {
      updated: new Date().toISOString(),
      overall: { target: n(cell(7, 16)), done: n(cell(7, 18)), achievedPct: s(cell(14, 16)),
        submitted: n(cell(19, 18)), audited: n(cell(20, 18)), pending: n(cell(21, 18)) },
      short: { totals: totals([0, 3, 6, 9, 12]), daily: daily(1),
        agents: agents({ name: 0, progress: 1, sub: 3, app: 4, flag: 6, pend: 7 }) },
      long: { totals: totals([19, 22, 25, 28, 31]), daily: daily(20),
        agents: agents({ name: 19, progress: 20, sub: 22, app: 23, flag: 25, pend: 26 }) },
    };
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
    res.status(200).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
