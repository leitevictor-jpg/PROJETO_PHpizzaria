// backend/server.js
import express from "express";
import cors from "cors";
import pool from "./db.js";
import path from "path";
import { fileURLToPath } from "url";

// ====== __dirname no ES Modules ======
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ====== MIDDLEWARES ======
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ====== ARQUIVOS ESTÁTICOS ======
// HTML; CSS; JS; IMAGENS
app.use(express.static(path.join(__dirname, "../HTML")));
app.use("/css", express.static(path.join(__dirname, "../css")));
app.use("/js", express.static(path.join(__dirname, "../js")));
app.use("/Imagens", express.static(path.join(__dirname, "../Imagens")));

/* ======================================================
   🔹 ROTAS DE CLIENTE (CADASTRO E LOGIN)
   ====================================================== */

// 🔸 Cadastro de novo cliente
app.post("/api/cadastro", async (req, res) => {

  // 🔹 normaliza o nome (evita Daniel ≠ daniel)
  const nome = req.body.nome.trim().toLowerCase();
  const { telefone, senha } = req.body;

  if (!nome || !telefone || !senha) {
    return res.status(400).json({ error: "Preencha todos os campos!" });
  }

  try {
    // 1️⃣ Verifica se o NOME já existe
    const nomeExiste = await pool.query(
      "SELECT 1 FROM cliente WHERE LOWER(TRIM(nome)) = $1",
      [nome]
    );

    if (nomeExiste.rows.length > 0) {
      return res
        .status(400)
        .json({ error: "Cliente já cadastrado com este nome." });
    }

    // 2️⃣ Insere novo cliente
    const result = await pool.query(
      `INSERT INTO cliente (nome, telefone, senha)
       VALUES ($1, $2, $3)
       RETURNING cod_cliente, nome`,
      [nome, telefone, senha]
    );

    res.json({
      success: true,
      cliente: {
        idCliente: result.rows[0].cod_cliente,
        nome: result.rows[0].nome,
      },
    });

  } catch (err) {
    // 3️⃣ Proteção contra violação de UNIQUE
    if (err.code === "23505") {
      return res
        .status(400)
        .json({ error: "Cliente já cadastrado com este nome." });
    }

    console.error(err);
    res.status(500).json({ error: "Erro no servidor." });
  }
});



// 🔸 Login de cliente
app.post("/api/login", async (req, res) => {
  const { nome, senha } = req.body;

  if (!nome || !senha) {
    return res.status(400).json({ error: "Preencha todos os campos!" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM cliente WHERE nome = $1 AND senha = $2",
      [nome, senha]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Usuário ou senha incorretos!" });
    }

    const usuario = result.rows[0];
    res.json({
      success: true,
      idCliente: usuario.cod_cliente,
      nome: usuario.nome,
    });
  } catch (err) {
    console.error("Erro ao fazer login:", err);
    res.status(500).json({ error: "Erro no servidor ao fazer login." });
  }
});

/* ======================================================
   🔹 ROTAS DE PEDIDO
   ====================================================== */

// 🔸 Registrar novo pedido
app.post("/api/pedido", async (req, res) => {
  const { idCliente, itens } = req.body;

  if (!idCliente || !itens || itens.length === 0) {
    return res.status(400).json({ error: "Dados incompletos do pedido." });
  }

  // 🔹 Calcula valor total
  const valorTotal = itens.reduce(
    (s, it) => s + Number(it.valor) * Number(it.quantidade),
    0
  );

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 🔹 Gera token sequencial
    const tokenResult = await client.query(
      "SELECT nextval('pedido_token_seq')"
    );
    const token = `PIZZAHUB${tokenResult.rows[0].nextval}`;

    // 🔹 Insere pedido
    const pedidoResult = await client.query(
      `INSERT INTO pedido (idcliente, token, valortotal)
       VALUES ($1, $2, $3)
       RETURNING idped`,
      [idCliente, token, valorTotal]
    );

    const idped = pedidoResult.rows[0].idped;

    // 🔹 Buscar nome do cliente
    const clienteResult = await client.query(
      "SELECT nome FROM cliente WHERE cod_cliente = $1",
      [idCliente]
    );
    const nomeCliente = clienteResult.rows[0].nome;

    // 🔹 Insere itens do pedido
    for (const it of itens) {
      await client.query(
        `INSERT INTO item_pedido (idped, idpizza, tamanho, quantidade, valor)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          idped,
          it.idPizza, // FK -> pizzas
          it.tamanho,
          it.quantidade,
          Number(it.valor) * Number(it.quantidade)
        ]
      );
    }

    // ✅ Commit APENAS UMA VEZ
    await client.query("COMMIT");

    res.json({
      success: true,
      idped,
      token,
      nomeCliente
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Erro ao registrar pedido:", err);
    res.status(500).json({ error: "Erro ao registrar pedido." });
  } finally {
    client.release();
  }
});



// 🔹 Consultar pedidos de um cliente (ordem cronológica correta)
app.get("/api/pedidos/:idCliente", async (req, res) => {
  const { idCliente } = req.params;

  try {
    const pedidos = await pool.query(`
      SELECT 
        p.idped,
        p.token,
        p.status,          
        p.valortotal,
        p.datahora,
        json_agg(
          json_build_object(
            'sabor', z.sabor,
            'tamanho', i.tamanho,
            'quantidade', i.quantidade,
            'valor', i.valor
          )
          ORDER BY i.iditem
        ) AS itens
      FROM pedido p
      JOIN item_pedido i ON p.idped = i.idped
      JOIN pizzas z ON z.idpizza = i.idpizza
      WHERE p.idcliente = $1
      GROUP BY 
        p.idped,
        p.token,
        p.status,
        p.valortotal,
        p.datahora
      ORDER BY p.datahora ASC
    `, [idCliente]);

    res.json(pedidos.rows);
  } catch (err) {
    console.error("ERRO AO BUSCAR PEDIDOS >>>", err);
    res.status(500).json({ error: err.message });
  }
});





// Consultar cliente pelo id
app.get("/api/cliente/:idCliente", async (req, res) => {
  const { idCliente } = req.params;
  try {
    const result = await pool.query("SELECT nome, telefone FROM cliente WHERE cod_cliente = $1", [idCliente]);
    if(result.rows.length === 0) return res.status(404).json({ error:"Cliente não encontrado" });
    res.json(result.rows[0]);
  } catch(err){
    console.error(err);
    res.status(500).json({ error:"Erro ao buscar cliente" });
  }
});

// Atualizar cliente
app.put("/api/cliente/:idCliente", async (req, res) => {
  const { idCliente } = req.params;
  const { nome, telefone } = req.body;

  if(!nome && !telefone) return res.status(400).json({ error:"Nenhum dado fornecido" });

  try {
    if(nome && telefone){
      await pool.query("UPDATE cliente SET nome=$1, telefone=$2 WHERE cod_cliente=$3", [nome, telefone, idCliente]);
    } else if(nome){
      await pool.query("UPDATE cliente SET nome=$1 WHERE cod_cliente=$2", [nome, idCliente]);
    } else if(telefone){
      await pool.query("UPDATE cliente SET telefone=$1 WHERE cod_cliente=$2", [telefone, idCliente]);
    }
    res.json({ success:true, message:"Dados atualizados" });
  } catch(err){
    console.error(err);
    res.status(500).json({ error:"Erro ao atualizar dados" });
  }
});

// 🔹 Cancelar pedido
app.put("/api/pedido/cancelar/:token", async (req, res) => {
  const { token } = req.params;

  try {
    const result = await pool.query(
      "UPDATE pedido SET status = 'CANCELADO' WHERE token = $1",
      [token]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Pedido não encontrado" });
    }

    res.json({ success: true });

  } catch (err) {
    console.error("Erro ao cancelar pedido:", err);
    res.status(500).json({ error: "Erro ao cancelar pedido" });
  }
});


/* ======================================================
   🔹 ATUALIZANDO STATUS
   ====================================================== */

  app.put("/api/pedido/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const validos = ["PENDENTE", "EM_PREPARO", "FINALIZADO"];
    if (!validos.includes(status)) {
      return res.status(400).json({ error: "Status inválido" });
    }

    try {
      await pool.query(
        "UPDATE pedido SET status = $1 WHERE idped = $2",
        [status, id]
      );

      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao atualizar status" });
    }
  });


// ======================================================
// 🔹 CANCELANDO PEDIDO
// ======================================================

// DELETE pedido por token
app.delete("/api/pedido/token/:token", async (req, res) => {
  const { token } = req.params;

  try {
    const result = await pool.query("SELECT idped FROM pedido WHERE token = $1", [token]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Pedido não encontrado." });

    const idped = result.rows[0].idped;

    await pool.query("DELETE FROM item_pedido WHERE idped = $1", [idped]);
    await pool.query("DELETE FROM pedido WHERE idped = $1", [idped]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao deletar pedido." });
  }
});

// ======================================================
// 🔹 LOCALIZAÇÃO
// ======================================================

// GET pedido por token (para pegar idPed)
app.get("/api/pedido/token/:token", async (req, res) => {
  const { token } = req.params;

  try {
    const result = await pool.query(
      "SELECT idped FROM pedido WHERE token = $1",
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Pedido não encontrado." });
    }

    res.json(result.rows[0]); // retorna { idped: 1 }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar pedido." });
  }
});



// Inserir endereço
app.post("/api/endereco", async (req, res) => {
  const { idPed, rua, bairro, num } = req.body;

  if (!idPed || !rua || !bairro || !num) {
    return res.status(400).json({ error: "Dados incompletos" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO endereco (idPed, Rua, Bairro, Num)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [idPed, rua, bairro, num]
    );

    res.json({ success: true, endereco: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao salvar endereço" });
  }
});






//================================= TESTES ==================================================







// Listar
app.get("/clientes", async (req, res) => {
  const result = await pool.query("SELECT * FROM cliente ORDER BY cod_cliente");
  res.json(result.rows);
});

// Atualizar
app.put("/clientes/:id", async (req, res) => {
  const { id } = req.params;
  const { nome, telefone, senha } = req.body;
  const result = await pool.query(
    "UPDATE cliente SET nome=$1, telefone=$2, senha=$3 WHERE cod_cliente=$4 RETURNING *",
    [nome, telefone, senha, id]
  );
  res.json(result.rows[0]);
});

// Excluir
app.delete("/clientes/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM cliente WHERE cod_cliente=$1", [id]);
  res.sendStatus(204);
});


// ======================================================
// 🔹 ATUALIZAR PERFIL DO GERENTE (nome e foto)
// ======================================================
// 🔹 Buscar dados do gerente
app.get("/api/gerente", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM gerente LIMIT 1");

    if (result.rows.length === 0) {
      const insert = await pool.query(`
        INSERT INTO gerente (nome, foto, login, senha)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `, ["Gerente", "/Imagens/PerfilFoto.jpg", "gerente", "pizzahub"]);

      return res.json(insert.rows[0]);
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao carregar gerente" });
  }
});




// 🔹 Atualizar dados do gerente (nome e/ou foto)
app.put("/api/gerente", async (req, res) => {
  const { nome, foto, login, senha } = req.body;

  try {
    const result = await pool.query("SELECT * FROM gerente LIMIT 1");
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Gerente não encontrado" });
    }

    const gerente = result.rows[0];

    await pool.query(`
      UPDATE gerente SET
        nome  = COALESCE($1, nome),
        foto  = COALESCE($2, foto),
        login = COALESCE($3, login),
        senha = COALESCE($4, senha)
      WHERE id = $5
    `, [
      nome,
      foto,
      login,
      senha,
      gerente.id
    ]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao atualizar gerente" });
  }
});















/* ======================================================
   🔹 ROTAS DE PIZZA
   ====================================================== */

// 🔹 Cadastrar pizza
app.post("/api/pizzas", async (req, res) => {
  try {
    const { sabor, descricao, imagem } = req.body;

    const result = await pool.query(
      `INSERT INTO pizzas (sabor, descricao, imagem)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [sabor, descricao, imagem]
    );

    res.json({ message: "Pizza cadastrada!", pizza: result.rows[0] });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Erro ao cadastrar pizza" });
  }
});

// 🔹 Excluir pizza
app.delete("/api/pizzas/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query("DELETE FROM pizzas WHERE idPizza = $1",[id]);

    res.json({ message: "Pizza excluída" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Erro ao excluir pizza" });
  }
});

// 🔹 Editar pizza
app.put("/api/pizzas/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { sabor, descricao, imagem } = req.body;

    const result = await pool.query(
      `UPDATE pizzas
       SET sabor = $1, descricao = $2, imagem = $3
       WHERE idPizza = $4
       RETURNING *`,
      [sabor, descricao, imagem, id]
    );

    res.json({ message: "Pizza atualizada!", pizza: result.rows[0] });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Erro ao editar pizza" });
  }
});

// 🔹 Listar pizzas
app.get("/api/pizzas", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM pizzas ORDER BY idPizza DESC");
    res.json(result.rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Erro ao buscar pizzas" });
  }
});

// 🔹 Buscar pizza por ID (usado no editor)
app.get("/api/pizzas/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "SELECT * FROM pizzas WHERE idPizza = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Pizza não encontrada" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Erro ao buscar pizza" });
  }
});



// ======================================================
// 🔹 LISTAR TODOS OS PEDIDOS (ORDEM DE PREPARO)
// ======================================================

app.get("/api/pedidos", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.idped,
        p.token,
        p.status,
        c.nome AS nomecliente,
        COALESCE(
          json_agg(
            json_build_object(
              'sabor', z.sabor,
              'tamanho', i.tamanho,
              'quantidade', i.quantidade
            )
            ORDER BY i.iditem
          ) FILTER (WHERE i.iditem IS NOT NULL),
          '[]'
        ) AS itens
      FROM pedido p
      JOIN cliente c ON c.cod_cliente = p.idcliente
      LEFT JOIN item_pedido i ON i.idped = p.idped
      LEFT JOIN pizzas z ON z.idpizza = i.idpizza
      GROUP BY p.idped, p.token, p.status, c.nome
      ORDER BY p.idped ASC;

    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao buscar pedidos" });
  }
});

















//  Buscar endereço por pedido
app.get("/api/endereco/:idPed", async (req, res) => {
  const { idPed } = req.params;

  try {
    const result = await pool.query(
      "SELECT bairro, rua, num FROM endereco WHERE idped = $1",
      [idPed]
    );

    if (result.rows.length === 0) {
      return res.json({ entrega: false });
    }

    res.json({
      entrega: true,
      endereco: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar endereço" });
  }
});



//  Reiniciar TOKEN dos pedidos
app.post("/api/pedido/reiniciar-token", async (req, res) => {
  try {
    // Volta a sequence para 1
    await pool.query("ALTER SEQUENCE pedido_token_seq RESTART WITH 1");

    res.json({ success: true, message: "TOKEN reiniciado com sucesso!" });
  } catch (err) {
    console.error("Erro ao reiniciar token:", err);
    res.status(500).json({ error: "Erro ao reiniciar TOKEN" });
  }
});


//  REMOVER pedidos apartir do TOKEN dos pedidos
app.delete("/api/pedido/token/:token", async (req, res) => {
  const { token } = req.params;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const pedidoRes = await client.query(
      "SELECT idped FROM pedido WHERE token = $1",
      [token]
    );

    if (pedidoRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Pedido não encontrado." });
    }

    const idped = pedidoRes.rows[0].idped;

    // Apaga endereço (opcional, mas explícito)
    await client.query("DELETE FROM endereco WHERE idped = $1", [idped]);

    // Itens e pedido (itens caem por FK se quiser)
    await client.query("DELETE FROM item_pedido WHERE idped = $1", [idped]);
    await client.query("DELETE FROM pedido WHERE idped = $1", [idped]);

    await client.query("COMMIT");

    res.json({ success: true });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Erro ao remover pedido." });
  } finally {
    client.release();
  }
});







//  RESETAR TODOS OS PEDIDOS
app.delete("/api/pedidos/resetar", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Primeiro apaga os itens
    await client.query("DELETE FROM item_pedido");

    // Depois apaga os pedidos
    await client.query("DELETE FROM pedido");

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Todos os pedidos foram apagados."
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Erro ao resetar pedidos:", err);
    res.status(500).json({ error: "Erro ao resetar pedidos" });
  } finally {
    client.release();
  }
});


// ================================================
// 🔹 GERENTE - PARTE 2
// ================================================

// 🔹 LOGIN GERENTE
app.post("/api/gerente/login", async (req, res) => {
  const { login, senha } = req.body;

  if (!login || !senha) {
    return res.status(400).json({ error: "Preencha todos os campos" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM gerente WHERE login = $1 AND senha = $2",
      [login, senha]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Login ou senha incorretos" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro no servidor" });
  }
});


// 🔹 Atualizar login e/ou senha do gerente
app.put("/api/gerente/credenciais", async (req, res) => {
  const { login, senha } = req.body;

  if (!login && !senha) {
    return res.status(400).json({ error: "Nada para atualizar" });
  }

  try {
    const gerente = await pool.query("SELECT id FROM gerente LIMIT 1");
    const id = gerente.rows[0].id;

    if (login && senha) {
      await pool.query(
        "UPDATE gerente SET login=$1, senha=$2 WHERE id=$3",
        [login, senha, id]
      );
    } else if (login) {
      await pool.query(
        "UPDATE gerente SET login=$1 WHERE id=$2",
        [login, id]
      );
    } else if (senha) {
      await pool.query(
        "UPDATE gerente SET senha=$1 WHERE id=$2",
        [senha, id]
      );
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao atualizar credenciais" });
  }
});









/* ======================================================
   🔹 INICIALIZA SERVIDOR
   ====================================================== */
   
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Servidor rodando na porta ${PORT}`);
});

