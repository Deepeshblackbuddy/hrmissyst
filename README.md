# HR MIS Dashboard

React + Vite + Highcharts dashboard driven by an Excel file.

## Run locally
    npm install
    npm run dev        # http://localhost:5173

## Update the data
Replace `public/data/manpower.xlsx` (keep the column names) and push. You can also use the **Upload Excel** button in the app to preview a file without redeploying.

Sheet 1 (attendance): CCNO | Name | Actual Department (code) | EmployeeType (D/I) | Category | AEM_DATEOFJOINING (dd-mm-yyyy) | optional Date of Leaving, Snapshot Date
Sheet 2 (lookup): Actual Department (code) | Dept (HR department name). Codes may repeat; each code is matched to its Dept with a JavaScript Map.
A single sheet with a plain `Department` column (Employee ID | Department | Category | Type | Date of Joining ...) also still works.

## Host on GitHub Pages (automatic)
1. Create a GitHub repo and push this folder to the `main` branch.
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` now builds and publishes the site (see the Actions tab).
   URL: `https://<your-username>.github.io/<repo-name>/`

## Daily updates
The dashboard is a static site: it downloads `public/data/manpower.xlsx` every time a page is opened (cache is bypassed), so **whatever file is deployed is what people see**.
1. Save the new Excel over `public/data/manpower.xlsx` and **close Excel** (an open workbook creates a `~$manpower.xlsx` lock file; it is git-ignored and must not be committed).
2. `git add public/data/manpower.xlsx && git commit -m "Data update" && git push`
3. GitHub Actions rebuilds and publishes in ~1-2 minutes. Use **Upload Excel** to preview a file without deploying.

## Absenteeism page
Data file: `public/data/absenteeism.xlsx` (or **Upload Absenteeism** on the page). Columns: SLNO, CCNO, NAME, DEPT, DIVISION, ACTUAL DEPT, GRADE, ADATE, RELAY1, RELAY2.
- **Absent = RELAY1 `A` and RELAY2 `A`.** Any other combination (A+X, X+A) is ignored until it is ratified. Duplicate CCNO + date rows count once.
- **Absenteeism % = absent people / (active headcount from manpower.xlsx x working days) x 100.** Working days = the dates present in the file (so Sundays/holidays with no rows are skipped).
- Opening Absenteeism asks for a From / To timeline; every card and chart uses only that timeline.
- 3-day / 7-day / 30-day / 6-month cards: average daily % over the last N calendar days of the timeline. Clicking one draws the rolling N-day average on the trend. If the timeline is shorter than N days a popup asks for a longer one (6 months = 180 days).
- The trend's y-axis starts just below the lowest value (a note on the chart shows where). The target line (4%) is `ABS_TARGET` at the bottom of `src/charts.js`.
