const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "gestion_stock",
  port: 3306,
});

bootstrap.connect((err) => {
  if (err) {
    console.error("❌ Bootstrap connection failed:", err.message);
    return;
  }

  bootstrap.query("CREATE DATABASE IF NOT EXISTS gestion_stock", (e) => {
    if (e) {
      console.error("❌ Create database error:", e.message);
      return;
    }
    console.log("✅ Database 'gestion_stock' ready");
    bootstrap.end();

    startServer();
  });
});

// ======================
// 2) Start server with DB
// ======================
function startServer() {
  const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "gestion_stock",
    port: 3306,
  });

  db.connect((err) => {
    if (err) {
      console.error("❌ Database connection failed:", err.message);
      return;
    }
    console.log("✅ Connected to MySQL database");

    const CREATE_FOURNISSEURS_TABLE = `
      CREATE TABLE IF NOT EXISTS fournisseurs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nom VARCHAR(120) NOT NULL,
        societe VARCHAR(150) NOT NULL,
        telephone VARCHAR(30) NOT NULL,
        email VARCHAR(150) NULL,
        adresse VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    db.query(CREATE_FOURNISSEURS_TABLE, (e) => {
      if (e) console.error("❌ Create fournisseurs table error:", e.message);
      else console.log("✅ Table 'fournisseurs' ready");
    });
  });

  // ✅ Test route
  app.get("/", (req, res) => {
    res.send("Fournisseurs server is working 🚀");
  });

  // 1️⃣ Get all fournisseurs
  app.get("/fournisseurs", (req, res) => {
    db.query("SELECT * FROM fournisseurs ORDER BY id DESC", (err, results) => {
      if (err) {
        console.error("❌ GET /fournisseurs error:", err);
        return res.status(500).json({ error: err.message });
      }
      res.json(results);
    });
  });

  // 2️⃣ Get one fournisseur
  app.get("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;

    db.query("SELECT * FROM fournisseurs WHERE id = ?", [id], (err, results) => {
      if (err) {
        console.error("❌ GET /fournisseurs/:id error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (results.length === 0) {
        return res.status(404).json({ error: "Fournisseur introuvable" });
      }

      res.json(results[0]);
    });
  });

  // 3️⃣ Add fournisseur
  app.post("/fournisseurs", (req, res) => {
    const { nom, societe, telephone, email, adresse } = req.body;

    if (!nom || !societe || !telephone) {
      return res.status(400).json({
        error: "Nom, Société et Téléphone sont obligatoires",
      });
    }

    const sql =
        "INSERT INTO fournisseurs (nom, societe, telephone, email, adresse) VALUES (?, ?, ?, ?, ?)";

    const values = [nom, societe, telephone, email || null, adresse || null];

    db.query(sql, values, (err, result) => {
      if (err) {
        console.error("❌ POST /fournisseurs error:", err);
        return res.status(500).json({
          error: "Erreur MySQL lors de l'ajout du fournisseur",
          details: err.message,
          code: err.code,
        });
      }

      res.status(201).json({
        message: "Fournisseur ajouté avec succès",
        insertedId: result.insertId,
      });
    });
  });

  // 4️⃣ Update fournisseur
  app.put("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;
    const { nom, societe, telephone, email, adresse } = req.body;

    const sql =
        "UPDATE fournisseurs SET nom=?, societe=?, telephone=?, email=?, adresse=? WHERE id=?";

    const values = [
      nom || null,
      societe || null,
      telephone || null,
      email || null,
      adresse || null,
      id,
    ];

    db.query(sql, values, (err, result) => {
      if (err) {
        console.error("❌ PUT /fournisseurs/:id error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Fournisseur introuvable" });
      }

      res.json({ message: "Fournisseur updated" });
    });
  });

  // 5️⃣ Delete fournisseur
  app.delete("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM fournisseurs WHERE id=?", [id], (err, result) => {
      if (err) {
        console.error("❌ DELETE /fournisseurs/:id error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Fournisseur introuvable" });
      }

      res.json({ message: "Fournisseur deleted" });
    });
  });

  app.listen(5000, () => {
    console.log("🚀 Server running on port 5000");
  });
}