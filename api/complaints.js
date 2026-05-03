const { neon } = require("@neondatabase/serverless");

module.exports = function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  if (!process.env.DATABASE_URL) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "DATABASE_URL is not configured" }));
    return;
  }

  const sql = neon(process.env.DATABASE_URL);

  sql`
    SELECT
      complaint_id,
      to_char(date, 'YYYY-MM-DD') AS date,
      complainant,
      police_station,
      category,
      status,
      assigned_officer,
      priority
    FROM complaints
    ORDER BY date DESC, complaint_id ASC
  `
    .then(function (rows) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(rows));
    })
    .catch(function (error) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: error.message }));
    });
};
