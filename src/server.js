require('dotenv').config();
const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 3000;

async function inicializarBanco() {
  try {
    // 1. Ativa a extensão pgcrypto para usar a função crypt()
    await db.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

    // 2. Cria a tabela users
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

    // 3. Cria a tabela services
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

    console.log('[db] ✅ Tabelas criadas/verificadas com sucesso!');

    // 4. Cria o administrador usando a função crypt do Postgres
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@studiobrow.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
    
    const res = await db.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
    
    if (res.rows.length === 0) {
      await db.query(
        `INSERT INTO users (name, email, password_hash, role) 
         VALUES ($1, $2, crypt($3, gen_salt('bf')), 'admin')`,
        ['Administrador', adminEmail, adminPassword]
      );
      console.log(`[db] ✅ Admin (${adminEmail}) criado com sucesso!`);
    } else {
      console.log('[db] Usuário admin já existe no banco.');
    }

  } catch (err) {
    console.error('[db] ❌ Erro ao inicializar banco:', err.message);
  }
}

(async () => {
  try {
    await db.query('SELECT 1');
    console.log('[db] conectado com sucesso');

    // Roda a inicialização antes de subir o servidor
    await inicializarBanco();

    app.listen(PORT, () => {
      console.log(`[app] rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[db] falha ao conectar', err);
    process.exit(1);
  }
})();
