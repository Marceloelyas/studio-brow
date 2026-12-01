require('dotenv').config();
const app = require('./app');
const db = require('./config/db');
const bcrypt = require('bcryptjs');

const PORT = process.env.PORT || 3000;

async function inicializarBanco() {
  try {
    // 1. Cria a tabela users
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'client',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Cria a tabela services
    await db.query(`
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        duration_minutes INTEGER,
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Cria a tabela contact_messages (para o formulário de agendamento)
    await db.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        service VARCHAR(255) NOT NULL,
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('[db] ✅ Tabelas criadas/verificadas com sucesso!');

    // 4. Cria/recria o administrador usando bcryptjs
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@studiobrow.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
    
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(adminPassword, salt);

    await db.query('DELETE FROM users WHERE email = $1', [adminEmail]);
    await db.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      ['Administrador', adminEmail, hash, 'admin']
    );
    console.log(`[db] ✅ Admin (${adminEmail}) recriado com a senha criptografada via bcryptjs!`);

  } catch (err) {
    console.error('[db] ❌ Erro ao inicializar banco:', err.message);
  }
}

(async () => {
  try {
    await db.query('SELECT 1');
    console.log('[db] conectado com sucesso');

    await inicializarBanco();

    app.listen(PORT, () => {
      console.log(`[app] rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[db] falha ao conectar', err);
    process.exit(1);
  }
})();
