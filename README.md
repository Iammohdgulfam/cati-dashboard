# CATI Progress Dashboard (Vercel)

1. Google Sheet: Share > General access > "Anyone with the link" > Viewer.
2. Upload this folder to a GitHub repo, then Vercel > Add New Project > Import. No build settings needed.
   Or from this folder run: `npx vercel --prod`
3. Optional env vars: SHEET_ID, SHEET_GID (default: the "Report" tab).
The page auto-refreshes every 2 minutes and reads the sheet through /api/data.
