import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /api/products -> semua produk dari tabel products
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM products");
    res.json(rows);
  } catch (err) {
    console.error("Gagal ambil produk:", err);
    res.status(500).json({ error: "Gagal ambil data produk" });
  }
});

export default router;
