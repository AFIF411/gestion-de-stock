const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// ✅ CORS (dev)
app.use(cors());
app.use(express.json());

// ======================
// CONFIG
// ======================
const DB_HOST = "localhost";
const DB_USER = "root";
const DB_PASS = "";
const DB_PORT = 3306;
const DB_NAME = "gestion_stock";
const PORT = 5000;

// ======================
// 1) Bootstrap DB (create database if missing)
// ======================
function bootstrapDatabase() {
  return new Promise((resolve, reject) => {
    const conn = mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASS,
      port: DB_PORT,
    });

    conn.connect((err) => {
      if (err) return reject(err);

      conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``, (e) => {
        if (e) return reject(e);
        conn.end();
        resolve();
      });
    });
  });
}

// ======================
// 2) Create pool to DB
// ======================
function createPool() {
  return mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASS,
    database: DB_NAME,
    port: DB_PORT,
  });
}

// ======================
// 3) Create tables
// ======================
function ensureTables(db) {
  const CREATE_CLIENTS_TABLE = `
    CREATE TABLE IF NOT EXISTS clients (
      id_client INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      telephone VARCHAR(30) NULL,
      adresse VARCHAR(255) NULL,
      email VARCHAR(150) NULL,
      type VARCHAR(50) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  const CREATE_PRODUITS_TABLE = `
    CREATE TABLE IF NOT EXISTS produits (
      id_produit INT AUTO_INCREMENT PRIMARY KEY,
      nom_produit VARCHAR(150) NOT NULL,
      categorie VARCHAR(100) NOT NULL,
      description TEXT NULL,
      quantite INT NOT NULL DEFAULT 0,
      prix_unitaire DECIMAL(10,2) NOT NULL DEFAULT 0,
      fournisseur VARCHAR(150) NULL,
      date_ajout DATE NULL,
      niveau_alerte INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  const CREATE_FOURNISSEURS_TABLE = `
    CREATE TABLE IF NOT EXISTS fournisseurs (
      id_fournisseur INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      societe VARCHAR(150) NOT NULL,
      telephone VARCHAR(30) NOT NULL,
      email VARCHAR(150) NULL,
      adresse VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  const run = (sql) =>
      new Promise((resolve, reject) => {
        db.query(sql, (err) => (err ? reject(err) : resolve()));
      });

  return Promise.all([
    run(CREATE_CLIENTS_TABLE),
    run(CREATE_PRODUITS_TABLE),
    run(CREATE_FOURNISSEURS_TABLE),
  ]);
}

// ======================
// Helper: MySQL error response
// ======================
function sendMysqlError(res, err, contextMsg) {
  console.error("❌", contextMsg, err);
  return res.status(500).json({
    error: contextMsg,
    details: err.message,
    code: err.code,
  });
}

// ======================
// Routes factory (needs db)
// ======================
function registerRoutes(db) {
  // TEST
  app.get("/", (req, res) => res.send("Server is working 🚀"));
  console.log("✅ Routes loaded: /clients /products /fournisseurs");

  // ======================
  // CLIENTS
  // ======================
  app.get("/clients", (req, res) => {
    db.query("SELECT * FROM clients ORDER BY id_client DESC", (err, results) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL GET /clients");
      res.json(results);
    });
  });

  app.post("/clients", (req, res) => {
    const { nom, telephone, adresse, email, type } = req.body;

    if (!nom || String(nom).trim() === "") {
      return res.status(400).json({ error: "Le champ 'nom' est obligatoire" });
    }

    const sql =
        "INSERT INTO clients (nom, telephone, adresse, email, type) VALUES (?, ?, ?, ?, ?)";
    const values = [nom, telephone || null, adresse || null, email || null, type || null];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL POST /clients");
      res.status(201).json({ message: "Client ajouté", insertedId: result.insertId });
    });
  });

  app.put("/clients/:id", (req, res) => {
    const { id } = req.params;
    const { nom, telephone, adresse, email, type } = req.body;

    const sql =
        "UPDATE clients SET nom=?, telephone=?, adresse=?, email=?, type=? WHERE id_client=?";
    const values = [nom || null, telephone || null, adresse || null, email || null, type || null, id];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL PUT /clients");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Client introuvable" });
      res.json({ message: "Client modifié" });
    });
  });

  app.delete("/clients/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM clients WHERE id_client=?", [id], (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL DELETE /clients");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Client introuvable" });
      res.json({ message: "Client supprimé" });
    });
  });

  // ======================
  // PRODUITS
  // ======================
  app.get("/products", (req, res) => {
    db.query("SELECT * FROM produits ORDER BY id_produit DESC", (err, results) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL GET /products");
      res.json(results);
    });
  });

  app.post("/products", (req, res) => {
    const {
      nom_produit,
      categorie,
      description,
      quantite,
      prix_unitaire,
      fournisseur,
      date_ajout,
      niveau_alerte,
    } = req.body;

    if (!nom_produit || !categorie) {
      return res.status(400).json({ error: "Nom et Catégorie sont obligatoires !" });
    }

    const sql = `
      INSERT INTO produits
      (nom_produit, categorie, description, quantite, prix_unitaire, fournisseur, date_ajout, niveau_alerte)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nom_produit,
      categorie,
      description || null,
      Number.isFinite(+quantite) ? +quantite : 0,
      Number.isFinite(+prix_unitaire) ? +prix_unitaire : 0,
      fournisseur || null,
      date_ajout || null,
      Number.isFinite(+niveau_alerte) ? +niveau_alerte : 0,
    ];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL POST /products");
      res.status(201).json({ message: "Produit ajouté", insertedId: result.insertId });
    });
  });

  app.put("/products/:id", (req, res) => {
    const { id } = req.params;
    const {
      nom_produit,
      categorie,
      description,
      quantite,
      prix_unitaire,
      fournisseur,
      date_ajout,
      niveau_alerte,
    } = req.body;

    const sql = `
      UPDATE produits
      SET nom_produit=?, categorie=?, description=?, quantite=?, prix_unitaire=?, fournisseur=?, date_ajout=?, niveau_alerte=?
      WHERE id_produit=?
    `;

    const values = [
      nom_produit || null,
      categorie || null,
      description || null,
      Number.isFinite(+quantite) ? +quantite : 0,
      Number.isFinite(+prix_unitaire) ? +prix_unitaire : 0,
      fournisseur || null,
      date_ajout || null,
      Number.isFinite(+niveau_alerte) ? +niveau_alerte : 0,
      id,
    ];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL PUT /products");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Produit introuvable" });
      res.json({ message: "Produit modifié" });
    });
  });

  app.delete("/products/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM produits WHERE id_produit=?", [id], (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL DELETE /products");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Produit introuvable" });
      res.json({ message: "Produit supprimé" });
    });
  });

  // ======================
  // FOURNISSEURS
  // ======================
  app.get("/fournisseurs", (req, res) => {
    db.query("SELECT * FROM fournisseurs ORDER BY id_fournisseur DESC", (err, results) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL GET /fournisseurs");
      res.json(results);
    });
  });

  app.get("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;

    db.query("SELECT * FROM fournisseurs WHERE id_fournisseur=?", [id], (err, results) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL GET /fournisseurs/:id");
      if (results.length === 0) return res.status(404).json({ error: "Fournisseur introuvable" });
      res.json(results[0]);
    });
  });

  app.post("/fournisseurs", (req, res) => {
    const { nom, societe, telephone, email, adresse } = req.body;

    if (!nom || !societe || !telephone) {
      return res.status(400).json({ error: "Nom, Société et Téléphone sont obligatoires" });
    }

    const sql =
        "INSERT INTO fournisseurs (nom, societe, telephone, email, adresse) VALUES (?, ?, ?, ?, ?)";
    const values = [nom, societe, telephone, email || null, adresse || null];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL POST /fournisseurs");
      res.status(201).json({ message: "Fournisseur ajouté", insertedId: result.insertId });
    });
  });

  app.put("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;
    const { nom, societe, telephone, email, adresse } = req.body;

    const sql =
        "UPDATE fournisseurs SET nom=?, societe=?, telephone=?, email=?, adresse=? WHERE id_fournisseur=?";
    const values = [nom || null, societe || null, telephone || null, email || null, adresse || null, id];

    db.query(sql, values, (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL PUT /fournisseurs");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Fournisseur introuvable" });
      res.json({ message: "Fournisseur modifié" });
    });
  });

  app.delete("/fournisseurs/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM fournisseurs WHERE id_fournisseur=?", [id], (err, result) => {
      if (err) return sendMysqlError(res, err, "Erreur MySQL DELETE /fournisseurs");
      if (result.affectedRows === 0) return res.status(404).json({ error: "Fournisseur introuvable" });
      res.json({ message: "Fournisseur supprimé" });
    });
  });
}

// ======================
// START APP (bootstrap -> pool -> tables -> routes -> listen)
// ======================
(async () => {
  try {
    await bootstrapDatabase();
    console.log(`✅ Database '${DB_NAME}' ensured`);

    const db = createPool();

    // Test pool connection
    db.getConnection((err, conn) => {
      if (err) console.error("❌ Pool connection error:", err.message);
      else {
        console.log("✅ MySQL Pool Connected");
        conn.release();
      }
    });

    await ensureTables(db);
    console.log("✅ Tables ensured: clients / produits / fournisseurs");

    registerRoutes(db);

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (e) {
    console.error("❌ Startup failed:", e.message);
  }
})();