const express = require("express");
const mysql = require("mysql");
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

// ✅ 1) Connexion + création table si elle n'existe pas
db.connect((err) => {
  if (err) {
    console.log("❌ Database connection failed");
    console.log(err);
    return;
  }

  console.log("✅ Connected to database");

  const createClientsTableSQL = `
    CREATE TABLE IF NOT EXISTS clients (
      id_client INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      telephone VARCHAR(30),
      adresse VARCHAR(255),
      email VARCHAR(150),
      type VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  db.query(createClientsTableSQL, (err2) => {
    if (err2) {
      console.log("❌ Failed to ensure clients table");
      console.log(err2);
    } else {
      console.log("✅ clients table is ready (exists or created)");
    }
  });
});

app.get("/", (req, res) => {
  res.send("Server is working 🚀");
});

// ======================
// GET CLIENTS
// ======================
app.get("/clients", (req, res) => {
  db.query("SELECT * FROM clients", (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result);
  });
});

// ======================
// ADD CLIENT (crée la table si besoin puis insert)
// ======================
app.post("/clients", (req, res) => {
  const { nom, telephone, adresse, email, type } = req.body;

  if (!nom) {
    return res.status(400).json({ error: "Le champ 'nom' est obligatoire" });
  }

  // ✅ sécurité: s'assure encore une fois que la table existe avant insert
  const ensureTableSQL = `
    CREATE TABLE IF NOT EXISTS clients (
      id_client INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      telephone VARCHAR(30),
      adresse VARCHAR(255),
      email VARCHAR(150),
      type VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  db.query(ensureTableSQL, (err0) => {
    if (err0) return res.status(500).json({ error: err0.message });

    const sql =
        "INSERT INTO clients (nom, telephone, adresse, email, type) VALUES (?, ?, ?, ?, ?)";

    db.query(sql, [nom, telephone, adresse, email, type], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Client ajouté",
        insertedId: result.insertId,
      });
    });
  });
});

// ======================
// UPDATE CLIENT
// ======================
app.put("/clients/:id", (req, res) => {
  const id = req.params.id;
  const { nom, telephone, adresse, email, type } = req.body;

  const sql =
      "UPDATE clients SET nom=?, telephone=?, adresse=?, email=?, type=? WHERE id_client=?";

  db.query(sql, [nom, telephone, adresse, email, type, id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Client introuvable" });
    }

    res.json({ message: "Client modifié" });
  });
});

// ======================
// DELETE CLIENT
// ======================
app.delete("/clients/:id", (req, res) => {
  const id = req.params.id;

  db.query("DELETE FROM clients WHERE id_client=?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Client introuvable" });
    }

    res.json({ message: "Client supprimé" });
  });
});

app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});