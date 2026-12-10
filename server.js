// backend/server.js
import express from "express";
import bcrypt from "bcrypt";
import cors from "cors";
import pool from "./db.js";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";



// ====== __dirname no ES Modules ======
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ====== SESSÕES DO GERENTE ======
const PgSession = connectPgSimple(session);

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET não configurado no .env");
}

app.use(session({
  store: new PgSession({
    pool,
    tableName: "gerente_sessoes",
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 8
  }
}));

// ====== AUTENTICAÇÃO DO GERENTE ======
function exigirGerente(req, res, next) {
  if (!req.session || !req.session.gerenteId) {
    return res.status(401).json({
      error: "Acesso não autorizado. Faça login como gerente."
    });
  }

  next();
}

// ====== MIDDLEWARES ======
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ====== ARQUIVOS ESTÁTICOS ======
// HTML; CSS; JS; IMAGENS

// ====== PROTEÇÃO DA ÁREA ADMINISTRATIVA ======
app.get("/adm.html", (req, res) => {
  if (!req.session.gerenteId) {
    return res.redirect("/Gerente.html");
  }

  res.sendFile(path.join(__dirname, "HTML", "adm.html"));
});

app.use(express.static(path.join(__dirname, "HTML")));
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/js", express.static(path.join(__dirname, "js")));
app.use("/Imagens", express.static(path.join(__dirname, "Imagens")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "HTML", "Inicio.html"));
});

/* ======================================================
   🔹 ROTAS DE CLIENTE (CADASTRO E LOGIN)
   ====================================================== */

// 🔸 Cadastro de novo cliente
app.post("/api/cadastro", async (req, res) => {

  const { nome: nomeRecebido, telefone, senha } = req.body;

  if (
    typeof nomeRecebido !== "string" ||
    typeof telefone !== "string" ||
    typeof senha !== "string"
  ) {
    return res.status(400).json({
      error: "Preencha todos os campos corretamente!"
    });
  }

  const nome = nomeRecebido.trim().toLowerCase();
  const telefoneLimpo = telefone.trim();
  const senhaLimpa = senha.trim();

  if (!nome || !telefoneLimpo || !senhaLimpa) {
    return res.status(400).json({
      error: "Preencha todos os campos!"
    });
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

    // 2️⃣ Criptografa a senha antes de salvar
      const senhaHash = await bcrypt.hash(senhaLimpa, 12);

      // 3️⃣ Insere novo cliente
      const result = await pool.query(
        `INSERT INTO cliente (nome, telefone, senha)
        VALUES ($1, $2, $3)
        RETURNING cod_cliente, nome`,
        [nome, telefoneLimpo, senhaHash]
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

      if (err.constraint === "cliente_nome_key") {
        return res.status(400).json({
          error: "Este nome já está cadastrado."
        });
      }

      if (err.constraint === "cliente_telefone_key") {
        return res.status(400).json({
          error: "Este telefone já está cadastrado."
        });
      }
    }

    console.error(err);
    res.status(500).json({ error: "Erro no servidor." });
  }
});



// 🔸 Login de cliente
// 🔸 Login de cliente
app.post("/api/login", async (req, res) => {

  const { nome: nomeRecebido, senha } = req.body;

  if (
    typeof nomeRecebido !== "string" ||
    typeof senha !== "string"
  ) {
    return res.status(400).json({
      error: "Preencha todos os campos corretamente!"
    });
  }

  const nome = nomeRecebido.trim().toLowerCase();

  if (!nome || !senha) {
    return res.status(400).json({
      error: "Preencha todos os campos!"
    });
  }

  try {
    const result = await pool.query(
      "SELECT cod_cliente, nome, senha FROM cliente WHERE nome = $1",
      [nome]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Usuário ou senha incorretos!"
      });
    }

    const usuario = result.rows[0];
    const senhaArmazenada = usuario.senha;

    // Verifica se a senha já está em formato bcrypt
    const senhaEhHash = /^\$2[aby]\$\d{2}\$/.test(senhaArmazenada);

    let senhaValida;

    if (senhaEhHash) {
      senhaValida = await bcrypt.compare(
        senha,
        senhaArmazenada
      );
    } else {
      // Compatibilidade temporária com senhas antigas
      senhaValida = senha === senhaArmazenada;

      if (senhaValida) {
        // Migra a senha antiga para bcrypt
        const senhaHash = await bcrypt.hash(senha, 12);

        await pool.query(
          `UPDATE cliente
           SET senha = $1
           WHERE cod_cliente = $2 AND senha = $3`,
          [senhaHash, usuario.cod_cliente, senhaArmazenada]
        );
      }
    }

    if (!senhaValida) {
      return res.status(401).json({
        error: "Usuário ou senha incorretos!"
      });
    }

    req.session.clienteId = usuario.cod_cliente;

      req.session.save((err) => {
        if (err) {
          console.error("Erro ao salvar sessão do cliente:", err);
          return res.status(500).json({
            error: "Erro ao iniciar sessão"
          });
        }

        res.json({
          success: true,
          idCliente: usuario.cod_cliente,
          nome: usuario.nome
        });
      });

  } catch (err) {
    console.error("Erro ao fazer login:", err);

    res.status(500).json({
      error: "Erro no servidor ao fazer login."
    });
  }
});

/* ======================================================
   🔹 ROTAS DE PEDIDO
   ====================================================== */

// 🔸 Registrar novo pedido

app.post("/api/pedido", async (req, res) => {
  const { idCliente, itens } = req.body ?? {};

  const clienteId = Number(idCliente);

  // Preços definidos pelo servidor
  const priceBySize = {
    P: 15,
    M: 20,
    G: 25
  };

  // 1. Validar cliente e carrinho
  if (
    !Number.isInteger(clienteId) ||
    clienteId <= 0 ||
    !Array.isArray(itens) ||
    itens.length === 0
  ) {
    return res.status(400).json({
      error: "Dados incompletos ou inválidos."
    });
  }

  // 2. Validar cada item e calcular os valores
  const itensValidados = [];

  for (const item of itens) {
    const idPizza = Number(item.idPizza);
    const quantidade = Number(item.quantidade);
    const tamanho = item.tamanho;

    if (
      !Number.isInteger(idPizza) ||
      idPizza <= 0 ||
      !Number.isInteger(quantidade) ||
      quantidade <= 0 ||
      !Object.hasOwn(priceBySize, tamanho)
    ) {
      return res.status(400).json({
        error: "Um ou mais itens possuem dados inválidos."
      });
    }

    const valorUnitario = priceBySize[tamanho];
    const subtotal = valorUnitario * quantidade;

    itensValidados.push({
      idPizza,
      tamanho,
      quantidade,
      subtotal
    });
  }

  // 3. Calcular o total no servidor
  const valorTotal = itensValidados.reduce(
    (total, item) => total + item.subtotal,
    0
  );

  let client;
  let transacaoIniciada = false;

  try {
    client = await pool.connect();

    // 4. Verificar se o cliente existe
    const clienteResult = await client.query(
      "SELECT nome FROM cliente WHERE cod_cliente = $1",
      [clienteId]
    );

    if (clienteResult.rows.length === 0) {
      return res.status(404).json({
        error: "Cliente não encontrado."
      });
    }

    const nomeCliente = clienteResult.rows[0].nome;

    // 5. Verificar se todas as pizzas existem
    const idsPizzas = [
      ...new Set(itensValidados.map(item => item.idPizza))
    ];

    const pizzasResult = await client.query(
      "SELECT idpizza FROM pizzas WHERE idpizza = ANY($1::integer[])",
      [idsPizzas]
    );

    if (pizzasResult.rows.length !== idsPizzas.length) {
      return res.status(400).json({
        error: "Uma ou mais pizzas não foram encontradas."
      });
    }

    // 6. Iniciar transação
    await client.query("BEGIN");
    transacaoIniciada = true;

    const tokenResult = await client.query(
      "SELECT nextval('pedido_token_seq')"
    );

    const token = `PIZZAHUB${tokenResult.rows[0].nextval}`;

    // 7. Registrar pedido
    const pedidoResult = await client.query(
      `INSERT INTO pedido (idcliente, token, valortotal)
       VALUES ($1, $2, $3)
       RETURNING idped`,
      [clienteId, token, valorTotal]
    );

    const idped = pedidoResult.rows[0].idped;

    // 8. Registrar itens
    for (const item of itensValidados) {
      await client.query(
        `INSERT INTO item_pedido
         (idped, idpizza, tamanho, quantidade, valor)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          idped,
          item.idPizza,
          item.tamanho,
          item.quantidade,
          item.subtotal
        ]
      );
    }

    // 9. Confirmar operação
    await client.query("COMMIT");
    transacaoIniciada = false;

    res.json({
      success: true,
      idped,
      token,
      nomeCliente
    });

  } catch (err) {
    if (client && transacaoIniciada) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackErr) {
        console.error("Erro ao desfazer transação:", rollbackErr);
      }
    }

    console.error("Erro ao registrar pedido:", err);

    res.status(500).json({
      error: "Erro ao registrar pedido."
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});


// 🔹 Consultar pedidos de um cliente (ordem cronológica correta)
app.get("/api/pedidos/:idCliente", exigirDonoCliente, async (req, res) => {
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



// ===== PROTEÇÃO DOS DADOS DO CLIENTE =====
function exigirDonoCliente(req, res, next) {
  const idCliente = Number(req.params.idCliente);

  if (
    !req.session?.clienteId ||
    idCliente !== Number(req.session.clienteId)
  ) {
    return res.status(403).json({
      error: "Acesso não autorizado."
    });
  }

  next();
}




// Consultar cliente pelo id
app.get("/api/cliente/:idCliente", exigirDonoCliente, async (req, res) => {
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
app.put("/api/cliente/:idCliente", exigirDonoCliente, async (req, res) => {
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

  app.put("/api/pedido/:id/status", exigirGerente, async (req, res) => {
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







// Listar clientes
app.get("/clientes", exigirGerente, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cod_cliente, nome, telefone
       FROM cliente
       ORDER BY cod_cliente`
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Erro ao listar clientes:", err);
    res.status(500).json({ error: "Erro ao listar clientes." });
  }
});

// Atualizar cliente
app.put("/clientes/:id", exigirGerente, async (req, res) => {
  const { id } = req.params;
  const { nome, telefone, senha } = req.body;

  try {
    if (!nome || !telefone) {
      return res.status(400).json({
        error: "Nome e telefone são obrigatórios."
      });
    }

    let result;

    if (senha && senha.trim()) {
      const senhaHash = await bcrypt.hash(senha.trim(), 12);

      result = await pool.query(
        `UPDATE cliente
         SET nome=$1, telefone=$2, senha=$3
         WHERE cod_cliente=$4
         RETURNING cod_cliente, nome, telefone`,
        [nome.trim(), telefone.trim(), senhaHash, id]
      );
    } else {
      result = await pool.query(
        `UPDATE cliente
         SET nome=$1, telefone=$2
         WHERE cod_cliente=$3
         RETURNING cod_cliente, nome, telefone`,
        [nome.trim(), telefone.trim(), id]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Cliente não encontrado."
      });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Erro ao atualizar cliente:", err);
    res.status(500).json({ error: "Erro ao atualizar cliente." });
  }
});

// Excluir cliente
app.delete("/clientes/:id", exigirGerente, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM cliente WHERE cod_cliente=$1",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Cliente não encontrado."
      });
    }

    res.sendStatus(204);
  } catch (err) {
    console.error("Erro ao excluir cliente:", err);
    res.status(500).json({ error: "Erro ao excluir cliente." });
  }
});


// ======================================================
// 🔹 ATUALIZAR PERFIL DO GERENTE (nome e foto)
// ======================================================
// 🔹 Buscar dados públicos do perfil do gerente
app.get("/api/gerente", exigirGerente, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, nome, foto FROM gerente LIMIT 1"
    );

    if (result.rows.length === 0) {
      // Criptografa a senha padrão antes de criar o gerente
      const senhaHash = await bcrypt.hash("pizzahub", 12);

      const insert = await pool.query(
        `INSERT INTO gerente (nome, foto, login, senha)
         VALUES ($1, $2, $3, $4)
         RETURNING id, nome, foto`,
        [
          "Gerente",
          "/Imagens/PerfilFoto.jpg",
          "gerente",
          senhaHash
        ]
      );

      return res.json(insert.rows[0]);
    }

    res.json(result.rows[0]);

  } catch (err) {
    console.error("Erro ao carregar gerente:", err);

    res.status(500).json({
      error: "Erro ao carregar gerente"
    });
  }
});




// 🔹 Atualizar dados do gerente (nome e/ou foto)

app.put("/api/gerente", exigirGerente, async (req, res) => {
  const { nome, foto, login, senha } = req.body;

  try {
    const result = await pool.query(
      "SELECT id FROM gerente LIMIT 1"
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Gerente não encontrado"
      });
    }

    const gerenteId = result.rows[0].id;

    // Criptografa a senha somente se uma nova senha for informada
    const senhaHash = senha
      ? await bcrypt.hash(senha, 12)
      : null;

    await pool.query(`
      UPDATE gerente SET
        nome = COALESCE($1, nome),
        foto = COALESCE($2, foto),
        login = COALESCE($3, login),
        senha = COALESCE($4, senha)
      WHERE id = $5
    `, [
      nome || null,
      foto || null,
      login || null,
      senhaHash,
      gerenteId
    ]);

    res.json({ success: true });

  } catch (err) {
    console.error("Erro ao atualizar gerente:", err);

    res.status(500).json({
      error: "Erro ao atualizar gerente"
    });
  }
});
















/* ======================================================
   🔹 ROTAS DE PIZZA
   ====================================================== */

// 🔹 Cadastrar pizza
app.post("/api/pizzas", exigirGerente, async (req, res) => {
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
app.delete("/api/pizzas/:id", exigirGerente, async (req, res) => {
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
app.put("/api/pizzas/:id", exigirGerente, async (req, res) => {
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

app.get("/api/pedidos", exigirGerente, async (req, res) => {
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
app.get("/api/endereco/:idPed", exigirGerente, async (req, res) => {
  const { idPed } = req.params;

  try {
    const result = await pool.query(
      `SELECT e.bairro, e.rua, e.num
      FROM pedido p
      INNER JOIN endereco e ON e.idped = p.idped
      WHERE p.idped = $1`,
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
app.post("/api/pedido/reiniciar-token", exigirGerente, async (req, res) => {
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
app.delete("/api/pedidos/admin/:token", exigirGerente, async (req, res) => {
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
app.delete("/api/pedidos/resetar", exigirGerente, async (req, res) => {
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
    return res.status(400).json({
      error: "Preencha todos os campos"
    });
  }

  try {
    const result = await pool.query(
      "SELECT id, login, senha FROM gerente WHERE login = $1 LIMIT 1",
      [login.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Login ou senha incorretos"
      });
    }

    const gerente = result.rows[0];
    const senhaArmazenada = gerente.senha;

    // Verifica se a senha já está protegida com bcrypt
    const senhaEhHash = /^\$2[aby]\$\d{2}\$/.test(senhaArmazenada);

    let senhaValida = false;

    if (senhaEhHash) {
      senhaValida = await bcrypt.compare(senha, senhaArmazenada);
    } else {
      // Compatibilidade com a senha antiga em texto puro
      senhaValida = senha === senhaArmazenada;

      if (senhaValida) {
        const novoHash = await bcrypt.hash(senha, 12);

        await pool.query(
          "UPDATE gerente SET senha = $1 WHERE id = $2 AND senha = $3",
          [novoHash, gerente.id, senhaArmazenada]
        );
      }
    }

    if (!senhaValida) {
      return res.status(401).json({
        error: "Login ou senha incorretos"
      });
    }

    req.session.gerenteId = gerente.id;

    req.session.save((err) => {
      if (err) {
        console.error("Erro ao salvar sessão:", err);

        return res.status(500).json({
          error: "Erro ao iniciar sessão"
        });
      }

      res.json({ success: true });
    });

  } catch (err) {
    console.error("Erro no login do gerente:", err);

    res.status(500).json({
      error: "Erro no servidor"
    });
  }
});



// ===== LOGOUT DO GERENTE =====
app.post("/api/gerente/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        error: "Erro ao encerrar sessão"
      });
    }

    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});



// 🔹 Atualizar login e/ou senha do gerente

app.put("/api/gerente/credenciais", exigirGerente, async (req, res) => {
  const { login, senha } = req.body;

  const novoLogin = typeof login === "string" ? login.trim() : "";
  const novaSenha = typeof senha === "string" ? senha : "";

  if (!novoLogin && !novaSenha) {
    return res.status(400).json({
      error: "Informe um novo login ou uma nova senha"
    });
  }

  try {
    const gerente = await pool.query(
      "SELECT id FROM gerente LIMIT 1"
    );

    if (gerente.rows.length === 0) {
      return res.status(404).json({
        error: "Gerente não encontrado"
      });
    }

    const id = gerente.rows[0].id;

    // Criptografa a nova senha antes de salvar
    const senhaHash = novaSenha
      ? await bcrypt.hash(novaSenha, 12)
      : null;

    await pool.query(`
      UPDATE gerente SET
        login = COALESCE($1, login),
        senha = COALESCE($2, senha)
      WHERE id = $3
    `, [
      novoLogin || null,
      senhaHash,
      id
    ]);

    res.json({ success: true });

  } catch (err) {
    console.error("Erro ao atualizar credenciais:", err);

    res.status(500).json({
      error: "Erro ao atualizar credenciais"
    });
  }
});










/* ======================================================
   🔹 INICIALIZA SERVIDOR
   ====================================================== */
   
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Servidor rodando na porta ${PORT}`);
});

