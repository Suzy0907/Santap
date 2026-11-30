const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// DATA MENU SANTAP ONLINE
const MENU = [
  {
    id: 1,
    n: "Nasi Goreng Kampung",
    c: "Makanan",
    p: 25000,
    e: "🍛",
    d: "Telur mata sapi, kerupuk, acar",
  },
  {
    id: 2,
    n: "Ayam Bakar Madu",
    c: "Makanan",
    p: 32000,
    e: "🍗",
    d: "Nasi, lalapan, sambal terasi",
  },
  {
    id: 3,
    n: "Soto Ayam Lamongan",
    c: "Makanan",
    p: 22000,
    e: "🍲",
    d: "Kuah kuning, koya, telur",
  },
  {
    id: 4,
    n: "Rawon Surabaya",
    c: "Makanan",
    p: 30000,
    e: "🥘",
    d: "Kuah kluwek, daging empuk, tauge",
  },
  {
    id: 5,
    n: "Gado-gado",
    c: "Makanan",
    p: 20000,
    e: "🥗",
    d: "Sayur rebus, lontong, bumbu kacang",
  },
  {
    id: 6,
    n: "Mie Ayam Bakso",
    c: "Makanan",
    p: 24000,
    e: "🍜",
    d: "Mie kenyal, ayam kecap, 3 bakso",
  },
  {
    id: 7,
    n: "Tahu Crispy",
    c: "Camilan",
    p: 12000,
    e: "🥟",
    d: "Renyah, bumbu cabai garam",
  },
  {
    id: 8,
    n: "Pisang Goreng Keju",
    c: "Camilan",
    p: 15000,
    e: "🍌",
    d: "Pisang kepok, keju parut, susu",
  },
  {
    id: 9,
    n: "Lumpia Semarang",
    c: "Camilan",
    p: 14000,
    e: "🌯",
    d: "Isi rebung dan ayam, 2 potong",
  },
  {
    id: 10,
    n: "Es Teh Manis",
    c: "Minuman",
    p: 6000,
    e: "🧋",
    d: "Teh tubruk, es batu",
  },
  {
    id: 11,
    n: "Es Jeruk Peras",
    c: "Minuman",
    p: 10000,
    e: "🍊",
    d: "Jeruk segar, tanpa pengawet",
  },
  {
    id: 12,
    n: "Kopi Susu Gula Aren",
    c: "Minuman",
    p: 18000,
    e: "☕",
    d: "Espresso, susu, gula aren",
  },
];

// API HALAMAN UTAMA
app.get("/", (req, res) => {
  res.send("API Santap Online berhasil berjalan!");
});

// API UNTUK MENGAMBIL MENU BERDASARKAN ID
app.get("/api/menu/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM menus WHERE id = ?", [
      req.params.id,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Menu tidak ditemukan",
      });
    }

    const menu = rows[0];

    const menuData = {
      id: menu.id,
      n: menu.name,
      p: menu.price,
      e: menu.emoji,
      d: menu.description,
      c: menu.category,
    };

    res.json({
      status: "success",
      data: menuData,
    });
  } catch (error) {
    console.error("Gagal mengambil menu:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal mengambil data menu",
    });
  }
});

// API UNTUK MENGAMBIL SEMUA MENU

// API UNTUK MENGAMBIL SEMUA MENU DARI DATABASE
app.get("/api/menu", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM menus");

    // Menyesuaikan format database dengan frontend
    const menuData = rows.map((menu) => ({
      id: menu.id,
      n: menu.name,
      p: menu.price,
      e: menu.emoji,
      d: menu.description,
      c: menu.category,
    }));

    res.json({
      status: "success",
      total: menuData.length,
      data: menuData,
    });
  } catch (error) {
    console.error("Gagal mengambil menu:", error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil data menu",
    });
  }
});

// API UNTUK MEMBUAT PESANAN KE DATABASE
app.post("/api/orders", async (req, res) => {
  const { name, phone, address, pay, items } = req.body;

  // Validasi data pesanan
  if (
    !name ||
    !phone ||
    !address ||
    !pay ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      status: "error",
      message: "Data pesanan belum lengkap atau tidak valid",
    });
  }

  // Validasi setiap item menu
  for (const item of items) {
    if (
      !item ||
      typeof item !== "object" ||
      !Number.isSafeInteger(Number(item.id)) ||
      Number(item.id) <= 0 ||
      !Number.isSafeInteger(Number(item.quantity)) ||
      Number(item.quantity) <= 0
    ) {
      return res.status(400).json({
        status: "error",
        message: "Detail menu tidak valid",
      });
    }
  }

  let connection;

  try {
    connection = await db.getConnection();

    // Memulai transaksi database
    await connection.beginTransaction();

    // Mengambil data menu asli dari database
    let calculatedTotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const [menuRows] = await connection.execute(
        "SELECT id, name, price FROM menus WHERE id = ?",
        [Number(item.id)],
      );

      if (menuRows.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          status: "error",
          message: "Menu tidak ditemukan",
        });
      }

      const menu = menuRows[0];
      const quantity = Number(item.quantity);

      const subtotal = Number(menu.price) * quantity;

      calculatedTotal += subtotal;

      verifiedItems.push({
        id: menu.id,
        name: menu.name,
        price: menu.price,
        quantity: quantity,
      });
    }

    const orderNumber = "SO-" + Date.now();

    // Simpan data pesanan
    const [orderResult] = await connection.execute(
      `INSERT INTO orders
      (order_number, customer_name, phone, address,
       payment_method, total, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        name,
        phone,
        address,
        pay,
        calculatedTotal,
        "Pesanan diterima",
      ],
    );

    const orderId = orderResult.insertId;

    // Simpan setiap detail menu
    for (const item of verifiedItems) {
      await connection.execute(
        `INSERT INTO order_items
        (order_id, menu_id, menu_name, price, quantity)
        VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          Number(item.id),
          item.name,
          Number(item.price),
          Number(item.quantity),
        ],
      );
    }

    // Simpan transaksi jika semua berhasil
    await connection.commit();

    console.log("Pesanan berhasil disimpan:", orderNumber);
    console.log("Jumlah jenis menu:", items.length);
    console.log("Total pesanan:", calculatedTotal);

    res.status(201).json({
      status: "success",
      message: "Pesanan berhasil disimpan ke database",
      data: {
        id: orderId,
        no: orderNumber,
        name,
        phone,
        address,
        pay,
        items: verifiedItems,
        total: calculatedTotal,
        status: "Pesanan diterima",
        step: 0,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Gagal menyimpan pesanan:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal menyimpan pesanan ke database",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// MENJALANKAN SERVER
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
