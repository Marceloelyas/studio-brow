require('dotenv').config();
const app = require('./app');
const db = require('./config/db');
const bcrypt = require('bcryptjs'); // Importa o bcrypt para criptografar a senha

const PORT = process.env.PORT || 3000;

// Função para criar o admin automaticamente
async function criarAdminPadrao() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@studiobrow.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!'; // Senha padrão caso não configure no Render

    // Verifica se o admin já existe
    const res = await db.query('SELECT * FROM usuarios WHERE email = $1', [adminEmail]);
    
    if (res.rows.length === 0) {
      // Se não existe, criptografa a senha e cria
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(adminPassword, salt);
      
      await db.query(
        'INSERT INTO usuarios (email, senha) VALUES ($1, $2)', 
        [adminEmail, hash]
      );
      console.log(`[db] ✅ Usuário admin (${adminEmail}) criado com sucesso!`);
    } else {
      console.log('[db] Usuário admin já existe no banco.');
    }
  } catch (error) {
    console.error('[db] ❌ Erro ao criar admin:', error.message);
    // Não damos process.exit(1) aqui para não derrubar o site se a tabela tiver nomes diferentes
  }
}

(async () => {
  try {
    await db.query('SELECT 1');
    console.log('[db] conectado com sucesso');

    // Chama a criação do admin antes de ligar o servidor
    await criarAdminPadrao();

    app.listen(PORT, () => {
      console.log(`[app] rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[db] falha ao conectar', err);
    process.exit(1);
  }
})();
