// Seleciona elementos principais
const menuCliente = document.getElementById('menu-cliente');
const menuPizza = document.getElementById('menu-pizza');
const conteudo = document.getElementById('conteudoPrincipal');
const perfilBtn = document.getElementById('perfil-btn');
const btnSair = document.getElementById('btnSair');
const perfilImgSidebar = perfilBtn.querySelector('img');
const perfilNomeSidebar = perfilBtn.querySelector('span');


// Redireciona para tela gerente
// Encerrar sessão do gerente
btnSair.addEventListener('click', async () => {
  try {
    const resp = await fetch("/api/gerente/logout", {
      method: "POST"
    });

    if (!resp.ok) throw new Error("Erro ao sair");

    window.location.href = "/Gerente.html";

  } catch (err) {
    alert("Não foi possível encerrar a sessão.");
    console.error(err);
  }
});


//Visualizar  TelaPedido
const menuTelaPedido = document.getElementById('menu-telapedido');

menuTelaPedido.addEventListener('click', () => {
  window.location.href = "/PEDI.html";
});


// Função hover + clique perfil
perfilBtn.addEventListener('click', () => {
  marcarPerfilAtivo();
  abrirPerfilGerente();
});

function marcarPerfilAtivo() {
  document.querySelectorAll('.submenu .subitem').forEach(s =>
    s.classList.remove('active')
  );
  perfilBtn.classList.add('active');
}

// Fecha outros menus abertos
function fecharOutros(ativo) {
  [menuCliente, menuPizza].forEach(m => {
    if (m !== ativo) m.classList.remove('open');
  });
}

// Alternar submenu
document.querySelectorAll('.menu-item.has-sub .menu-title').forEach(title => {
  title.addEventListener('click', () => {
    const item = title.parentElement;
    const isOpen = item.classList.contains('open');
    if (!isOpen) {
      fecharOutros(item);
      item.classList.add('open');
    } else {
      item.classList.remove('open');
    }
  });
});

// Submenus Cliente
document.querySelectorAll('#menu-cliente .submenu .subitem').forEach(li => {
  li.addEventListener('click', () => {
    const action = li.dataset.action;
    abrirPainelCliente(action);
    marcarAtivo(li);
  });
});

// Submenus Pizza
document.querySelectorAll('#menu-pizza .submenu .subitem').forEach(li => {
  li.addEventListener('click', () => {
    const action = li.dataset.action;
    abrirPainelPizza(action);
    marcarAtivo(li);
  });
});

// Marca item ativo
function marcarAtivo(el) {
  perfilBtn.classList.remove('active');
  document.querySelectorAll('.submenu .subitem').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
}

// Mostra mensagem de feedback
function mostrarMensagem(texto, tipo = "sucesso") {
  const msgDiv =
    document.getElementById("mensagem") ||
    document.getElementById("mensagemGerente");

  if (!msgDiv) return;

  msgDiv.textContent = texto;
  msgDiv.style.color = tipo === "erro" ? "red" : "green";
  setTimeout(() => { msgDiv.textContent = ""; }, 3000);
}

/* =====================================
   PERFIL DO GERENTE (PUT)
   ===================================== */

async function carregarPerfilSidebar() {
  try {
    const resp = await fetch("http://localhost:3000/api/gerente");
    if (!resp.ok) throw new Error("Erro ao carregar gerente");

    const gerente = await resp.json();

    perfilImgSidebar.src = gerente.foto;
    perfilNomeSidebar.textContent = gerente.nome;
  } catch (err) {
    console.error(err);
  }
}

carregarPerfilSidebar();

// Abrir tela gerente
async function abrirPerfilGerente() {
 
  try {

    const resp = await fetch("http://localhost:3000/api/gerente");
    if (!resp.ok) throw new Error("Erro ao carregar dados");

    const gerente = await resp.json();

    conteudo.innerHTML = `
      <div style="position:relative; min-height:200px;">
      

        <!-- BOTÃO CONFIGURAÇÕES -->
        <button id="btnConfig"
          title="Configurações"
          style="
            position:absolute;
            top:20px;
            right:20px;
            background:transparent;
            border:none;
            font-size:22px;
            cursor:pointer;
          ">
          ⚙️
        </button>

        <!-- PERFIL GERENTE -->
        <div style="display:flex; flex-direction:column; align-items:center; margin-top:50px;">
          <div style="position:relative;">
            <img id="perfilImgPrincipal"
              src="${gerente.foto || 'https://via.placeholder.com/150'}"
              style="width:150px;height:150px;border-radius:50%;object-fit:cover;cursor:pointer;border:3px solid #ffb56b;">
          </div>

          <div style="display:flex; align-items:center; margin-top:20px;">
            <h2 id="nomeGerente" style="margin:0 10px;">${gerente.nome}</h2>
            <span id="editarNome" style="cursor:pointer;font-size:20px;">✏️</span>
          </div>

          <div id="mensagem" style="margin-top:15px;"></div>
          <input type="file" id="fileInput" accept="image/*" style="display:none;">
        </div>

      </div>
    `;

    document.getElementById("btnConfig").addEventListener("click", abrirConfigGerente);
    const imgPrincipal = document.getElementById('perfilImgPrincipal');
    const fileInput = document.getElementById('fileInput');
    const nomeGerente = document.getElementById('nomeGerente');

    async function atualizarPerfil(novoNome, novaFoto) {
      try {
        const resp = await fetch("http://localhost:3000/api/gerente", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome: novoNome, foto: novaFoto })
        });

        if (!resp.ok) throw new Error("Erro ao atualizar");

        perfilNomeSidebar.textContent = novoNome;
        perfilImgSidebar.src = novaFoto;

        mostrarMensagem("Perfil atualizado!");
      } catch (err) {
        console.error(err);
        mostrarMensagem("Erro ao atualizar", "erro");
      }
    }


    imgPrincipal.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", e => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = async () => {
        await atualizarPerfil(nomeGerente.textContent, reader.result);
        imgPrincipal.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("editarNome").addEventListener("click", async () => {
      const novo = prompt("Novo nome:", nomeGerente.textContent);
      if (novo) {
        nomeGerente.textContent = novo;
        await atualizarPerfil(novo, imgPrincipal.src);
      }
    });

  } catch (err) {
    console.error(err);
  }
}


function abrirConfigGerente() {
  const overlay = document.createElement("div");
  overlay.style = `
    position:fixed;
    inset:0;
    background:rgba(0,0,0,.4);
    display:flex;
    justify-content:center;
    align-items:center;
    z-index:999;
  `;

  const modal = document.createElement("div");
  modal.style = `
    background:#fff;
    padding:20px;
    border-radius:12px;
    width:300px;
  `;

  modal.innerHTML = `
    <h3>Configurações</h3>

    <input id="novoLogin" placeholder="Novo login" style="width:100%;margin-bottom:8px;">
    <input id="novaSenha" type="password" placeholder="Nova senha" style="width:100%;margin-bottom:12px;">

    <button id="salvarConfig" style="width:100%;margin-bottom:6px;">Salvar</button>
    <button id="cancelarConfig" style="width:100%;">Cancelar</button>
  `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  document.getElementById("cancelarConfig").onclick = () => overlay.remove();

  document.getElementById("salvarConfig").onclick = async () => {
    const login = document.getElementById("novoLogin").value.trim();
    const senha = document.getElementById("novaSenha").value.trim();

    if (!login && !senha) {
      alert("Informe login, senha ou ambos");
      return;
    }

    
try {
  const resp = await fetch("http://localhost:3000/api/gerente/credenciais", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, senha })
      });

      const data = await resp.json();

      if (!resp.ok) {
        alert(data.error || "Não foi possível atualizar as credenciais.");
        return;
      }

      overlay.remove();

      alert("Credenciais atualizadas. Faça login novamente.");

      window.location.href = "/Gerente.html";

    } catch (err) {
      console.error("Erro ao atualizar credenciais:", err);
      alert("Não foi possível conectar ao servidor.");
    }

  };
}


/* =====================================
   CLIENTE CRUD
   ===================================== */

async function abrirPainelCliente(action) {

  if (action === "listar") {
    conteudo.innerHTML = `
      <h2>Listar Clientes</h2>
      <button id="btnListar">Carregar Clientes</button>
      <div id="mensagem"></div>
      <div id="tabelaClientes"></div>
    `;
    document.getElementById("btnListar").addEventListener("click", carregarClientes);
  }

  if (action === "editar") {
    conteudo.innerHTML = `
      <h2>Editar Cliente</h2>
      <button id="btnEditar">Editar Cliente</button>
      <div id="mensagem"></div>
    `;

    document.getElementById("btnEditar").addEventListener("click", async () => {
      const tel = prompt("Telefone do cliente:");
      if (!tel) return;

      const resp = await fetch("http://localhost:3000/clientes");
      const clientes = await resp.json();
      const cliente = clientes.find(c => c.telefone === tel);

      if (!cliente) return mostrarMensagem("Cliente não encontrado", "erro");

      const nome = prompt("Novo nome:", cliente.nome);
      const senha = prompt("Nova senha:", cliente.senha);

      await fetch(`http://localhost:3000/clientes/${cliente.cod_cliente}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, telefone: cliente.telefone, senha })
      });

      mostrarMensagem("Cliente atualizado!");
      carregarClientes();
    });
  }

  if (action === "excluir") {
    conteudo.innerHTML = `
      <h2>Excluir Cliente</h2>
      <button id="btnExcluir">Excluir</button>
      <div id="mensagem"></div>
      <div id="tabelaClientes"></div>
    `;

    document.getElementById("btnExcluir").addEventListener("click", async () => {
      const tel = prompt("Telefone do cliente:");
      if (!tel) return;

      const resp = await fetch("http://localhost:3000/clientes");
      const clientes = await resp.json();
      const cliente = clientes.find(c => c.telefone === tel);

      if (!cliente) return mostrarMensagem("Cliente não encontrado", "erro");

      await fetch(`http://localhost:3000/clientes/${cliente.cod_cliente}`, {
        method: "DELETE"
      });

      mostrarMensagem("Cliente excluído!");
      carregarClientes();
    });
  }
}

async function carregarClientes() {
  try {
    const resp = await fetch("http://localhost:3000/clientes");
    const clientes = await resp.json();

    const tabela = document.getElementById("tabelaClientes");
    tabela.innerHTML = `
      <table>
        <tr><th>Código</th><th>Nome</th><th>Telefone</th><th>Senha</th></tr>
        ${clientes.map(c => `
          <tr>
            <td>${c.cod_cliente}</td>
            <td>${c.nome}</td>
            <td>${c.telefone}</td>
            <td>${c.senha}</td>
          </tr>
        `).join("")}
      </table>
    `;
  } catch (err) {
    console.error(err);
  }
}


/* =====================================
   PIZZA CRUD
   ===================================== */

function abrirPainelPizza(action) {
  if (action === "cadastrar") {
    conteudo.innerHTML = `
      <div class="pizza-cadastro-wrap">
        <div class="pizza-card cadastro">
          <h2 class="pizza-title">Cadastrar Pizza</h2>

          <div class="pizza-img" id="preview-img">📷</div>
          <input type="file" id="pizzaImagem" accept="image/*" style="display:none;">

          <input type="text" id="pizzaSabor" placeholder="Sabor da Pizza" class="pizza-input">
          <textarea id="pizzaDescricao" placeholder="Descrição" class="pizza-textarea"></textarea>

          <button id="btnCadastrarPizza" class="btnCadastrar">Cadastrar</button>
          <div id="mensagemCadastro"></div>
        </div>

        <div id="listaPizzas" class="lista-pizzas"></div>
      </div>
    `;

    // Elementos
    const preview = document.getElementById("preview-img");
    const fileInput = document.getElementById("pizzaImagem");
    const btnCadastrar = document.getElementById("btnCadastrarPizza");
    const saborInput = document.getElementById("pizzaSabor");
    const descricaoInput = document.getElementById("pizzaDescricao");
    const msg = document.getElementById("mensagemCadastro");
    const lista = document.getElementById("listaPizzas");

    preview.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", e => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        preview.innerHTML = `<img src="${reader.result}" style="width:120px;height:120px;border-radius:14px;">`;
      };
      reader.readAsDataURL(file);
    });

    btnCadastrar.addEventListener("click", () => {
      const sabor = saborInput.value;
      const desc = descricaoInput.value;
      const file = fileInput.files[0];

      if (!sabor || !desc || !file) {
        msg.textContent = "Preencha tudo!";
        msg.style.color = "red";
        return;
      }

      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result;

        await fetch("http://localhost:3000/api/pizzas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sabor, descricao: desc, imagem: base64 })
        });

        msg.textContent = "Pizza cadastrada!";
        msg.style.color = "green";

        saborInput.value = "";
        descricaoInput.value = "";
        preview.innerHTML = "📷";

        lista.innerHTML += `
          <div class="pizza-gerada">
            <h3>${sabor}</h3>
            <img src="${base64}" style="width:120px;height:120px;border-radius:14px;">
            <p>${desc}</p>
          </div>
        `;
      };
      reader.readAsDataURL(file);
    });

    return;
  }

  
 // =============== MINHAS PIZZAS ===============

if (action === "minhas") {
  // usa a variável conteudo já definida no topo do seu arquivo
  conteudo.innerHTML = `
    <h2 class="pizza-title">Minhas Pizzas</h2>
    <div id="listaPizzas" class="lista-minhas-pizzas"></div>
  `;

  const lista = document.getElementById("listaPizzas");

  async function carregarPizzas() {
    try {
      lista.innerHTML = "Carregando...";

      const resp = await fetch("http://localhost:3000/api/pizzas");
      if (!resp.ok) throw new Error("Erro na requisição de pizzas");
      const pizzas = await resp.json();

      // segurança: garante que é array
      if (!Array.isArray(pizzas)) {
        lista.innerHTML = "<p>Nenhuma pizza encontrada.</p>";
        return;
      }

      lista.innerHTML = "";
      pizzas.forEach(pizza => criarCard(pizza));
    } catch (err) {
      console.error("carregarPizzas:", err);
      lista.innerHTML = `<p style="color:red;">Erro ao carregar pizzas.</p>`;
    }
  }

  function criarCard(pizza) {
  const card = document.createElement("div");
  card.className = "pizza-card-admin";

  card.innerHTML = `
    <button class="btn-excluir-pizza" data-id="${pizza.idpizza}" aria-label="Excluir">🗑️</button>
    <button class="btn-editar-pizza" data-id="${pizza.idpizza}" aria-label="Editar">✏️</button>

    <img src="${pizza.imagem || 'https://via.placeholder.com/120'}" class="pizza-card-img" alt="${pizza.sabor}">
    <h3 class="pizza-card-titulo">${pizza.sabor}</h3>
    <p class="pizza-card-desc">${pizza.descricao}</p>
  `;

  lista.appendChild(card);
}

  // Delegação robusta: usa closest para garantir pegar o botão mesmo se clicarem no emoji/texto
  lista.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = btn.dataset.id;
    if (!id) return;

    // Excluir
    if (btn.classList.contains("btn-excluir-pizza")) {
      if (!confirm("Deseja excluir esta pizza?")) return;
      try {
        const resp = await fetch(`http://localhost:3000/api/pizzas/${id}`, { method: "DELETE" });
        if (!resp.ok) throw new Error("Erro ao excluir");
        // recarrega lista
        carregarPizzas();
      } catch (err) {
        console.error("Excluir:", err);
        alert("Erro ao excluir pizza.");
      }
    }

    // Editar
    if (btn.classList.contains("btn-editar-pizza")) {
      abrirEditor(id);
    }

});


async function abrirEditor(id) {
  try {
    const resp = await fetch(`http://localhost:3000/api/pizzas/${id}`);
    if (!resp.ok) throw new Error("Erro ao carregar pizza");

    const pizza = await resp.json();

    conteudo.innerHTML = `
      <div class="pizza-cadastro-wrap">
        <div class="pizza-card cadastro">
          <h2 class="pizza-title">Editar Pizza</h2>

          <div class="pizza-img" id="editPreview">📷</div>
          <input type="file" id="editImagem" accept="image/*" style="display:none;">

          <input type="text" id="editSabor" value="${pizza.sabor}" class="pizza-input">
          <textarea id="editDescricao" class="pizza-textarea">${pizza.descricao}</textarea>

          <button id="btnSalvarEdicao" class="btnCadastrar">Salvar Alterações</button>
          <div id="mensagemEdicao"></div>
        </div>
      </div>
    `;

    const preview = document.getElementById("editPreview");
    const fileInput = document.getElementById("editImagem");

    preview.innerHTML = `<img src="${pizza.imagem}" style="width:120px;height:120px;border-radius:14px;">`;

    preview.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", e => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        preview.innerHTML = `<img src="${reader.result}" style="width:120px;height:120px;border-radius:14px;">`;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("btnSalvarEdicao").addEventListener("click", async () => {
      const sabor = document.getElementById("editSabor").value;
      const descricao = document.getElementById("editDescricao").value;
      const imgAtual = document.querySelector("#editPreview img").src;

      const resp = await fetch(`http://localhost:3000/api/pizzas/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sabor, descricao, imagem: imgAtual })
      });

      const data = await resp.json();

      if (data.error) {
        alert("Erro ao editar pizza.");
        return;
      }

      alert("Pizza atualizada!");

      abrirPainelPizza("minhas"); // 🔥 recarrega lista automático
    });

  } catch (err) {
    console.error(err);
    alert("Erro ao abrir editor.");
  }
}





  // inicializa
  carregarPizzas();

}if (action === "pedidos") {
 abrirPainelPedidosCozinha();
}

async function abrirPainelPedidosCozinha() {
  conteudo.innerHTML = `
    <div class="pedidos-topo">
      <h2 class="pedidos-titulo">PEDIDOS – ORDEM DE PREPARO</h2>

      <div class="acoes-pedidos">
        <button id="btnAtualizarPedidos" class="btn-atualizar">
          ATUALIZAR
        </button>

        <button id="btnReiniciarToken" class="btn-reiniciar">
          REINICIAR TOKEN
        </button>

        <button id="btnResetarPedidos" class="btn-resetar">
          RESETAR
        </button>

        <button id="btnRemoverPedido" class="btn-remover">
          REMOVER
        </button>
      </div>
    </div>

    <div id="listaPedidosCozinha"></div>
  `;

  const btnReiniciar = document.getElementById("btnReiniciarToken");
  const lista = document.getElementById("listaPedidosCozinha");
  const btnAtualizar = document.getElementById("btnAtualizarPedidos");
  const btnResetar = document.getElementById("btnResetarPedidos");
  



/* =====================================
   BOTÕES NA TELA DE PEDIDO
   ===================================== */

  const btnRemover = document.getElementById("btnRemoverPedido");

    btnRemover.addEventListener("click", async () => {
      const token = prompt("Digite o TOKEN do pedido que deseja remover:");

      if (!token) return;

      const confirmar = confirm(
        `⚠️ ATENÇÃO!\n\nO pedido ${token} será APAGADO definitivamente.\nDeseja continuar?`
      );

      if (!confirmar) return;

      try {
        const resp = await fetch(
          `http://localhost:3000/api/pedidos/admin/${token}`,
          { method: "DELETE" }
        );

        const data = await resp.json();

        if (data.success) {
          alert("🗑️ Pedido removido com sucesso!");
          carregarPedidos();
        } else {
          alert(data.error || "Erro ao remover pedido.");
        }
      } catch (err) {
        console.error(err);
        alert("Erro no servidor.");
      }
    });


  btnReiniciar.addEventListener("click", async () => {
    const confirmar = confirm(
      "⚠️ Tem certeza?\n\nO próximo pedido voltará para PIZZAHUB1."
    );

    if (!confirmar) return;

    try {
      const resp = await fetch("http://localhost:3000/api/pedido/reiniciar-token", {
        method: "POST"
      });

      const data = await resp.json();

      if (data.success) {
        alert("✅ TOKEN reiniciado com sucesso!");
      } else {
        alert("Erro ao reiniciar TOKEN");
      }
    } catch (err) {
      console.error(err);
      alert("Erro no servidor");
    }
  });




  btnResetar.addEventListener("click", async () => {
  const confirmar = confirm(
    "🚨 ATENÇÃO!\n\nIsso irá APAGAR TODOS OS PEDIDOS.\nEssa ação NÃO pode ser desfeita.\n\nDeseja continuar?"
  );

  if (!confirmar) return;

  const confirmar2 = confirm(
    "⚠️ Última confirmação!\n\nTem CERTEZA ABSOLUTA?"
  );

  if (!confirmar2) return;

  try {
    const resp = await fetch("http://localhost:3000/api/pedidos/resetar", {
      method: "DELETE"
    });

    const data = await resp.json();

    if (data.success) {
      alert("🧨 Todos os pedidos foram apagados!");
      carregarPedidos(); // limpa a tela
    } else {
      alert("Erro ao resetar pedidos");
    }
  } catch (err) {
    console.error(err);
    alert("Erro no servidor");
  }
});







  async function carregarPedidos() {
    try {
      lista.innerHTML = "Carregando pedidos...";

      const resp = await fetch("http://localhost:3000/api/pedidos");
      if (!resp.ok) throw new Error("Erro ao buscar pedidos");

      const pedidos = await resp.json();

      if (!Array.isArray(pedidos) || pedidos.length === 0) {
        lista.innerHTML = "<p>Nenhum pedido encontrado.</p>";
        return;
      }

      lista.innerHTML = "";

      pedidos.forEach((pedido, index) => {

        // ================== PEDIDO LINHA ==================

        const linhaPedido = document.createElement("div");
        linhaPedido.className = "pedido-linha";

        // LABEL À ESQUERDA
        const label = document.createElement("div");
        label.className = "pedido-label";
        label.textContent = `PEDIDO ${index + 1}`;

        // CARD À DIREITA
        const card = document.createElement("div");
        card.className = "pedido-card";

        // BOTÃO DO CARD
        const header = document.createElement("div");
        header.className = "pedido-header";

        const btn = document.createElement("button");
        btn.className = "pedido-titulo";
        btn.textContent = `TOKEN ${pedido.token} — ${pedido.nomecliente}`;

        const btnVer = document.createElement("button");
        btnVer.className = "btn-ver";
        btnVer.textContent = "VER";

        btnVer.addEventListener("click", () => {
          abrirModalEntrega(pedido.idped);
        });

        header.appendChild(btn);
        header.appendChild(btnVer);


        // TABELA
        const table = document.createElement("table");
        table.style.display = "none";
        table.innerHTML = `
          <thead>
            <tr>
              <th>Sabor</th>
              <th>Tamanho</th>
              <th>Qtd</th>
            </tr>
          </thead>
          <tbody>
            ${pedido.itens.map(it => `
              <tr>
                <td>${it.sabor}</td>
                <td>${it.tamanho}</td>
                <td>${it.quantidade}</td>
              </tr>
            `).join("")}
          </tbody>
        `;

        // 🔁 ABRE / FECHA
        btn.addEventListener("click", () => {
          table.style.display =
            table.style.display === "none" ? "table" : "none";
        });

        // ================== STATUS E AÇÕES ==================

        // BOTÕES
        const btnPreparar = document.createElement("button");
        btnPreparar.textContent = "EM PREPARO";
        btnPreparar.className = "btn-preparar";

        const btnFinalizar = document.createElement("button");
        btnFinalizar.textContent = "FINALIZADO";
        btnFinalizar.className = "btn-finalizar";

        // REGRA INICIAL
        if (pedido.status === "PENDENTE") {
          btnFinalizar.style.display = "none"; // 👈 esconde
        }

        if (pedido.status === "EM_PREPARO") {
          btnPreparar.classList.add("ativo");  // 👈 verde
        }

        if (pedido.status === "FINALIZADO") {
          btnPreparar.disabled = true;
          btnFinalizar.disabled = true;
        }

        // EVENTOS
        btnPreparar.addEventListener("click", async () => {
          await fetch(`http://localhost:3000/api/pedido/${pedido.idped}/status`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "EM_PREPARO" })
          });

          carregarPedidos();
        });

        btnFinalizar.addEventListener("click", async () => {
          if (pedido.status !== "EM_PREPARO") return;

          await fetch(`http://localhost:3000/api/pedido/${pedido.idped}/status`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "FINALIZADO" })
          });

          carregarPedidos();
        });





        // MONTA TUDO
        card.appendChild(header);
        card.appendChild(table);

        // ADICIONA AO CARD
        card.appendChild(btnPreparar);
        card.appendChild(btnFinalizar);

        linhaPedido.appendChild(label);
        linhaPedido.appendChild(card);

        lista.appendChild(linhaPedido);

        // ================== FIM PEDIDO LINHA ==================
      });

    } catch (err) {
      console.error(err);
      lista.innerHTML = "<p class='erro'>Erro ao carregar pedidos.</p>";
    }
  }

  
  // carrega ao abrir
  carregarPedidos();

  // botão manual
  btnAtualizar.addEventListener("click", carregarPedidos);









  /* =====================================
   TESTE - ver entrega
   ===================================== */


  async function abrirModalEntrega(idPed) {
  try {
    const resp = await fetch(`http://localhost:3000/api/endereco/${idPed}`);
    const data = await resp.json();

    // Overlay
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";

    // Modal
    const modal = document.createElement("div");
    modal.className = "modal-entrega";

    if (!data.entrega) {
      modal.innerHTML = `
        <span class="modal-close">✖</span>
        <h3>RETIRADA</h3>
        <p>Este pedido não possui endereço de entrega.</p>
      `;
    } else {
      modal.innerHTML = `
        <span class="modal-close">✖</span>
        <h3>ENTREGA</h3>

        <table class="tabela-entrega">
          <tr><th>Bairro</th><td>${data.endereco.bairro}</td></tr>
          <tr><th>Rua</th><td>${data.endereco.rua}</td></tr>
          <tr><th>Número</th><td>${data.endereco.num}</td></tr>
        </table>
      `;
    }

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.querySelector(".modal-close").addEventListener("click", () => {
      overlay.remove();
    });

  } catch (err) {
    console.error(err);
    alert("Erro ao buscar entrega.");
  }
}







  
}}
