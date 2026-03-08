// =============================================
// API de Gerenciamento de Pedidos
// Desenvolvido com Node.js + Express + PostgreSQL
// =============================================

const express = require("express");
const { Pool } = require("pg");

const app = express();
const PORT = 3000;

app.use(express.json());

// =============================================
// CONEXÃO COM O BANCO DE DADOS PostgreSQL
// =============================================
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "pedidos_db",
  password: "501335",
  port: 5432,
});

// =============================================
// CRIA AS TABELAS SE NÃO EXISTIREM
// =============================================
async function inicializarBanco() {
  try {
    // Tabela principal de pedidos
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "Order" (
        id SERIAL PRIMARY KEY,
        "orderId" VARCHAR(100) UNIQUE NOT NULL,
        value NUMERIC NOT NULL,
        "creationDate" TIMESTAMPTZ NOT NULL
      )
    `);

    // Tabela de itens do pedido
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "Items" (
        id SERIAL PRIMARY KEY,
        "orderId" VARCHAR(100) NOT NULL REFERENCES "Order"("orderId") ON DELETE CASCADE,
        "productId" VARCHAR(100) NOT NULL,
        quantity INTEGER NOT NULL,
        price NUMERIC NOT NULL
      )
    `);

    console.log("✅ Banco de dados conectado e tabelas prontas!");
  } catch (erro) {
    console.error("❌ Erro ao conectar no banco:", erro.message);
  }
}

// =============================================
// ROTAS DA API
// =============================================

// -----------------------------------------------
// [POST] Criar um novo pedido
// URL: http://localhost:3000/order
// -----------------------------------------------
app.post("/order", async (req, res) => {
  const { numeroPedido, valorTotal, dataCriacao, items } = req.body;

  // Validação dos campos obrigatórios
  if (!numeroPedido || !valorTotal || !dataCriacao) {
    return res.status(400).json({
      erro: "Campos obrigatórios faltando: numeroPedido, valorTotal, dataCriacao",
    });
  }

  // Mapping: converte os nomes do JSON de entrada para os nomes do banco
  const orderMapeado = {
    orderId: numeroPedido,
    value: valorTotal,
    creationDate: dataCriacao,
  };

  const client = await pool.connect();

  try {
    await client.query("BEGIN"); // inicia a transação

    // Salva o pedido na tabela Order
    const resultadoPedido = await client.query(
      `INSERT INTO "Order" ("orderId", value, "creationDate")
       VALUES ($1, $2, $3)
       RETURNING *`,
      [orderMapeado.orderId, orderMapeado.value, orderMapeado.creationDate]
    );

    let itensSalvos = [];

    // Salva os itens na tabela Items (se existirem)
    if (items && items.length > 0) {
      for (const item of items) {
        // Mapping dos campos do item
        const itemMapeado = {
          orderId: numeroPedido,
          productId: item.idItem,
          quantity: item.quantidadeItem,
          price: item.valorItem,
        };

        const resultadoItem = await client.query(
          `INSERT INTO "Items" ("orderId", "productId", quantity, price)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [itemMapeado.orderId, itemMapeado.productId, itemMapeado.quantity, itemMapeado.price]
        );

        itensSalvos.push(resultadoItem.rows[0]);
      }
    }

    await client.query("COMMIT"); // confirma a transação

    return res.status(201).json({
      mensagem: "Pedido criado com sucesso!",
      pedido: {
        ...resultadoPedido.rows[0],
        items: itensSalvos,
      },
    });
  } catch (erro) {
    await client.query("ROLLBACK"); // desfaz tudo se der erro
    if (erro.code === "23505") {
      return res.status(409).json({
        erro: `Já existe um pedido com o número ${numeroPedido}`,
      });
    }
    return res.status(500).json({ erro: "Erro interno no servidor" });
  } finally {
    client.release();
  }
});

// -----------------------------------------------
// [GET] Listar todos os pedidos
// URL: http://localhost:3000/order/list
// -----------------------------------------------
app.get("/order/list", async (req, res) => {
  try {
    const pedidos = await pool.query(`SELECT * FROM "Order" ORDER BY id DESC`);

    // Busca os itens de cada pedido
    const pedidosComItens = await Promise.all(
      pedidos.rows.map(async (pedido) => {
        const itens = await pool.query(
          `SELECT * FROM "Items" WHERE "orderId" = $1`,
          [pedido.orderId]
        );
        return { ...pedido, items: itens.rows };
      })
    );

    return res.status(200).json({
      total: pedidosComItens.length,
      pedidos: pedidosComItens,
    });
  } catch (erro) {
    return res.status(500).json({ erro: "Erro interno no servidor" });
  }
});

// -----------------------------------------------
// [GET] Obter um pedido pelo número
// URL: http://localhost:3000/order/v10089016vdb
// -----------------------------------------------
app.get("/order/:orderId", async (req, res) => {
  const { orderId } = req.params;

  try {
    const resultado = await pool.query(
      `SELECT * FROM "Order" WHERE "orderId" = $1`,
      [orderId]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: `Pedido com número ${orderId} não encontrado`,
      });
    }

    const itens = await pool.query(
      `SELECT * FROM "Items" WHERE "orderId" = $1`,
      [orderId]
    );

    return res.status(200).json({
      ...resultado.rows[0],
      items: itens.rows,
    });
  } catch (erro) {
    return res.status(500).json({ erro: "Erro interno no servidor" });
  }
});

// -----------------------------------------------
// [PUT] Atualizar um pedido pelo número
// URL: http://localhost:3000/order/v10089016vdb
// -----------------------------------------------
app.put("/order/:orderId", async (req, res) => {
  const { orderId } = req.params;
  const { valorTotal, dataCriacao } = req.body;

  try {
    const resultado = await pool.query(
      `UPDATE "Order"
       SET value = COALESCE($1, value),
           "creationDate" = COALESCE($2, "creationDate")
       WHERE "orderId" = $3
       RETURNING *`,
      [valorTotal, dataCriacao, orderId]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: `Pedido com número ${orderId} não encontrado`,
      });
    }

    return res.status(200).json({
      mensagem: "Pedido atualizado com sucesso!",
      pedido: resultado.rows[0],
    });
  } catch (erro) {
    return res.status(500).json({ erro: "Erro interno no servidor" });
  }
});

// -----------------------------------------------
// [DELETE] Deletar um pedido pelo número
// URL: http://localhost:3000/order/v10089016vdb
// -----------------------------------------------
app.delete("/order/:orderId", async (req, res) => {
  const { orderId } = req.params;

  try {
    const resultado = await pool.query(
      `DELETE FROM "Order" WHERE "orderId" = $1 RETURNING *`,
      [orderId]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: `Pedido com número ${orderId} não encontrado`,
      });
    }

    return res.status(200).json({
      mensagem: "Pedido deletado com sucesso!",
      pedido: resultado.rows[0],
    });
  } catch (erro) {
    return res.status(500).json({ erro: "Erro interno no servidor" });
  }
});

// -----------------------------------------------
// Inicia o servidor
// -----------------------------------------------
inicializarBanco().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
    console.log(`\nEndpoints disponíveis:`);
    console.log(`  POST   http://localhost:${PORT}/order`);
    console.log(`  GET    http://localhost:${PORT}/order/list`);
    console.log(`  GET    http://localhost:${PORT}/order/:orderId`);
    console.log(`  PUT    http://localhost:${PORT}/order/:orderId`);
    console.log(`  DELETE http://localhost:${PORT}/order/:orderId`);
  });
});
