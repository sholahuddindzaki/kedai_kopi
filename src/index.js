import express from "express";
import cors from "cors";
import "dotenv/config";
import productsRouter from "./routes/products.js";
import ordersRouter from "./routes/orders.js";

const app = express();

// FRONTEND_URL diisi pas production (mis. https://kedai-kopi.vercel.app),
// biar cuma domain frontend kamu yang boleh manggil API ini. Kalau env var
// ini kosong (misal pas develop lokal), semua origin diizinkan dulu biar
// gampang -- inget diisi pas udah deploy beneran.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
  })
);
app.use(express.json());

app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);

app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});
