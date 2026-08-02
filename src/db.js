import mysql from "mysql2/promise";
import fs from "fs";
import "dotenv/config";

// Layanan MySQL managed kayak Aiven WAJIB konek pakai SSL/TLS (beda dari
// MySQL lokal di komputer kamu yang biasanya nggak perlu).
// - DB_SSL_CA_PATH -> baca sertifikat dari FILE (enak dipakai pas develop lokal)
// - DB_SSL_CA      -> isi sertifikat langsung sebagai TEKS di env var (dipakai
//   pas deploy ke Render/hosting lain, karena di dashboard-nya lebih gampang
//   paste teks daripada upload file)
// Kalau dua-duanya kosong (misal MySQL lokal tanpa SSL), ssl di-skip.
const sslConfig = process.env.DB_SSL_CA
  ? { ca: process.env.DB_SSL_CA }
  : process.env.DB_SSL_CA_PATH
  ? { ca: fs.readFileSync(process.env.DB_SSL_CA_PATH) }
  : undefined;

// Connection pool: nyimpen beberapa koneksi siap pakai, jadi tiap request
// nggak perlu buka-tutup koneksi baru satu-satu (lebih efisien).
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "kedai_kopi",
  ssl: sslConfig,
  waitForConnections: true,
  connectionLimit: 10,
});
