# Task 1: PHQ Complaint Dashboard

## Live Deployed Portal Link

Vercel live link:

```text
https://task-1-phq-complaint-dashboard.vercel.app
```

## Code Folder/Repository Link

Local code folder:

```text
E:\naresh project\New folder\Task-1-PHQ-complaint-dashboard
```

GitHub repository link:

```text
https://github.com/nareshkashyap984-design/Task-1-PHQ-complaint-dashboard
```

## Description

This portal is a PHQ complaint monitoring dashboard. It shows complaint counts, status/category charts, searchable complaint records, and filters for status and police station.

The portal is ready for Neon PostgreSQL through a Vercel API endpoint:

```text
Frontend -> /api/complaints -> Neon PostgreSQL
```

If the Neon API is not configured, the portal automatically falls back to the included sample CSV file so the dashboard remains viewable.

## Technologies Used

- HTML
- CSS
- JavaScript
- Vercel Serverless Function
- Neon PostgreSQL
- `@neondatabase/serverless`

## Folder Structure

```text
Task-1-PHQ-complaint-dashboard/
  api/
    complaints.js
  data/
    sample_complaints.csv
  database/
    schema.sql
    seed.sql
  app.js
  index.html
  styles.css
  package.json
  vercel.json
  .env.example
```

## Neon Setup

1. Create a Neon project at:

```text
https://console.neon.tech
```

2. Open the Neon SQL Editor.

3. Run:

```text
database/schema.sql
```

4. Then run the lookup seed file. This inserts district, office, and police-station master tables used for ID-based filtering:

```text
database/lookup-seed.sql
```

5. Then run:

```text
database/seed.sql
```

6. Copy the Neon database connection string.

7. In Vercel, add an environment variable:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST.neon.tech/DATABASE?sslmode=require
```

## GitHub Upload

Run these commands from this folder:

```bash
git init
git add .
git commit -m "Add PHQ complaint dashboard with Neon API"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/Task-1-PHQ-complaint-dashboard.git
git push -u origin main
```

## Vercel Deployment

1. Push the project to GitHub.
2. Open Vercel.
3. Import the GitHub repository.
4. Add the `DATABASE_URL` environment variable from Neon.
5. Deploy.

After deployment, paste the Vercel link in the `Live Deployed Portal Link` section above.

## Local Run

Install dependencies:

```bash
npm install
```

Create a `.env` file using `.env.example`:

```text
DATABASE_URL=your_neon_connection_string
```

Run locally with Vercel:

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

## CSV Fallback

If Neon is not connected, the dashboard loads:

```text
data/sample_complaints.csv
```

You can also use the `Upload CSV` button in the portal to test official CSV data manually.

## PHQ CSV Structure

The portal now supports the April 2026 PHQ complaint CSV structure, including:

- `complRegNum`, `complRegDt`, `complDesc`, `complSrno`
- `firstName`, `lastName`, `mobile`, `age`
- `addressDistrict`, `addressPs`
- `receptionMode`, `incidentType`, `incidentPlc`
- `statusRaw`, `statusGroup`, `statusOfComplaint`
- `complaintSource`, `respondentCategories`

The included `data/sample_complaints.csv` has been replaced with the provided April 2026 complaint CSV.

Additional lookup CSVs are included for ID-based display and filtering:

- `data/districts.csv`
- `data/offices.csv`
- `data/police-stations.csv`

The dashboard maps `transferDistrictCd`, `transferOfficeCd`, and `transferPsCd` to readable names for table display, index-style lookup, and filters.
