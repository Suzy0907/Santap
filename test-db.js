const db = require("./db");

async function testConnection() {
  try {
    const [rows] = await db.query("SELECT COUNT(*) AS jumlah FROM menus");

    console.log("Koneksi database berhasil!");
    console.log("Jumlah menu dalam database:", rows[0].jumlah);
  } catch (error) {
    console.error("Koneksi database gagal:", error.message);
  } finally {
    await db.end();
  }
}

testConnection();
