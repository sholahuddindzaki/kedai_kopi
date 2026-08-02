-- Jalanin file ini sekali buat siapin database.
--
-- MySQL LOKAL:
--   mysql -u root -p < schema.sql
--
-- AIVEN (lihat instruksi lengkap di README bagian "Deploy ke Aiven"):
--   mysql --host=HOST --port=PORT --user=avnadmin --password \
--         --ssl-ca=ca.pem defaultdb < schema.sql
--   (avnadmin biasanya boleh CREATE DATABASE juga; kalau servicemu dibatasi
--   cuma boleh pakai "defaultdb", hapus baris CREATE DATABASE & USE di bawah)

CREATE DATABASE IF NOT EXISTS kedai_kopi;
USE kedai_kopi;

-- Katalog produk. Ini "source of truth" harga -> checkout di server
-- ambil harga dari sini, BUKAN dari data yang dikirim client.
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(10) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price INT NOT NULL,
  description TEXT,
  icon_name VARCHAR(30),
  tint VARCHAR(20),
  badge VARCHAR(30)
);

-- Satu baris = satu pesanan (header). Detail item-nya di order_items.
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) NOT NULL DEFAULT 'Diproses',
  total INT NOT NULL
);

-- Item di dalam satu pesanan. name & price disalin (snapshot) dari produk
-- pas checkout, supaya kalau harga produk berubah di kemudian hari,
-- struk pesanan lama tetap nunjukkin harga waktu itu.
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id VARCHAR(10) NOT NULL,
  name VARCHAR(100) NOT NULL,
  price INT NOT NULL,
  qty INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Seed data produk (sama kayak yang ada di src/data/products.js)
INSERT INTO products (id, name, category, price, description, icon_name, tint, badge) VALUES
('p1', 'Kopi Susu Gula Aren', 'Kopi Susu', 18000, 'Espresso robusta lokal dipadukan susu segar dan gula aren asli, manis pas dan creamy.', 'Coffee', 'amber', 'Favorit'),
('p2', 'Americano Dingin', 'Kopi Hitam', 15000, 'Espresso murni diseduh dengan air dingin, cocok buat yang suka pahit tegas tanpa gula.', 'Flame', 'espresso', NULL),
('p3', 'Matcha Latte', 'Non Kopi', 20000, 'Matcha grade ceremonial dari Uji, disandingkan susu segar dingin. Warna hijau alami.', 'Leaf', 'matcha', NULL),
('p4', 'Cappuccino Klasik', 'Kopi Susu', 19000, 'Espresso, susu steam, dan foam tebal dengan taburan bubuk kayu manis.', 'Coffee', 'amber', NULL),
('p5', 'Kopi Tubruk', 'Kopi Hitam', 12000, 'Kopi tradisional diseduh langsung dengan ampasnya, rasa paling jujur dari biji lokal.', 'Flame', 'espresso', 'Klasik'),
('p6', 'Choco Hazelnut', 'Non Kopi', 21000, 'Coklat premium dengan sentuhan hazelnut panggang, untuk yang belum mulai ngopi.', 'Star', 'choco', NULL)
ON DUPLICATE KEY UPDATE name = VALUES(name);
