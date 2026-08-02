import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// Ubah baris tabel order_items jadi bentuk yang dipakai frontend
function toItemShape(row) {
  return {
    productId: row.product_id,
    name: row.name,
    price: row.price,
    qty: row.qty,
  };
}

// Ubah baris tabel orders + item-itemnya jadi satu object "order"
function toOrderShape(orderRow, itemRows) {
  return {
    id: String(orderRow.id),
    date: orderRow.created_at,
    status: orderRow.status,
    total: orderRow.total,
    items: itemRows.map(toItemShape),
  };
}

// GET /api/orders -> daftar semua pesanan, urut dari yang paling lama dibuat
router.get("/", async (req, res) => {
  try {
    const [orders] = await pool.query(
      "SELECT * FROM orders ORDER BY created_at ASC"
    );
    const [items] = await pool.query("SELECT * FROM order_items");

    const result = orders.map((order) =>
      toOrderShape(
        order,
        items.filter((it) => it.order_id === order.id)
      )
    );

    res.json(result);
  } catch (err) {
    console.error("Gagal ambil pesanan:", err);
    res.status(500).json({ error: "Gagal ambil data pesanan" });
  }
});

// GET /api/orders/:id -> detail satu pesanan
router.get("/:id", async (req, res) => {
  try {
    const [orders] = await pool.query("SELECT * FROM orders WHERE id = ?", [
      req.params.id,
    ]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Pesanan tidak ditemukan" });
    }
    const [items] = await pool.query(
      "SELECT * FROM order_items WHERE order_id = ?",
      [req.params.id]
    );
    res.json(toOrderShape(orders[0], items));
  } catch (err) {
    console.error("Gagal ambil detail pesanan:", err);
    res.status(500).json({ error: "Gagal ambil detail pesanan" });
  }
});

// POST /api/orders -> checkout
// body: { items: [{ productId, qty }] }
router.post("/", async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Keranjang kosong" });
  }

  // getConnection() (bukan pool.query langsung) supaya semua query di bawah
  // jalan dalam SATU transaksi -> kalau salah satu gagal, semua di-rollback,
  // jadi nggak ada pesanan "setengah jadi" (misal order kebuat tapi item-nya nggak).
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const productIds = items.map((i) => i.productId);
    const [products] = await connection.query(
      "SELECT id, name, price FROM products WHERE id IN (?)",
      [productIds]
    );

    const productById = Object.fromEntries(products.map((p) => [p.id, p]));

    // Harga & nama diambil dari DATABASE, bukan dari body request, supaya
    // orang nggak bisa "mengakali" harga lewat request langsung ke API.
    const orderItems = items.map((i) => {
      const product = productById[i.productId];
      if (!product) {
        throw new Error(`Produk ${i.productId} tidak ditemukan`);
      }
      return {
        productId: i.productId,
        name: product.name,
        price: product.price,
        qty: i.qty,
      };
    });

    const total = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);

    const [orderResult] = await connection.query(
      "INSERT INTO orders (status, total) VALUES (?, ?)",
      ["Diproses", total]
    );
    const orderId = orderResult.insertId;

    for (const item of orderItems) {
      await connection.query(
        "INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)",
        [orderId, item.productId, item.name, item.price, item.qty]
      );
    }

    await connection.commit();

    const [[orderRow]] = await pool.query("SELECT * FROM orders WHERE id = ?", [
      orderId,
    ]);
    res.status(201).json(toOrderShape(orderRow, orderItems.map((i) => ({
      product_id: i.productId,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }))));
  } catch (err) {
    await connection.rollback();
    console.error("Checkout gagal:", err);
    res.status(500).json({ error: "Gagal membuat pesanan" });
  } finally {
    connection.release();
  }
});

// PATCH /api/orders/:id -> update status, misal jadi "Selesai"
router.patch("/:id", async (req, res) => {
  const { status } = req.body;
  if (!["Diproses", "Selesai"].includes(status)) {
    return res.status(400).json({ error: "Status tidak valid" });
  }

  try {
    const [result] = await pool.query(
      "UPDATE orders SET status = ? WHERE id = ?",
      [status, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pesanan tidak ditemukan" });
    }
    res.json({ id: req.params.id, status });
  } catch (err) {
    console.error("Gagal update status:", err);
    res.status(500).json({ error: "Gagal update status pesanan" });
  }
});

export default router;
