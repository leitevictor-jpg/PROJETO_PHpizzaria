document.addEventListener("DOMContentLoaded", () => {
  const video = document.getElementById("video1");

  if(video){
    video.addEventListener("ended", () => {
      const carouselEl = document.getElementById("carouselExampleIndicators");
      const carousel = bootstrap.Carousel.getInstance(carouselEl);
      carousel.next();
    });
  }

  const btnVoltar = document.getElementById('btnVoltar');
  btnVoltar.addEventListener('click', () => {
  window.location.href = '/HTML/inicio.html'; // ou o nome da sua tela de pedidos
}); 
});


// ====================================
// ESTUDANDO JS
// ====================================

/* sintaxe do addEventListener */
/* estrutura básica */  

/*
elemento.addEventListener("evento", função) -> “quando isso acontecer, faça tal coisa”

elemento - onde vai acontecer
evento - o que o usuário faz (ex: click, change, submit)----  nesse ex: () => { ... } (função) --- “Quando o botão for clicado, execute isso aqui(logo abaixo)”
função - o que será executado quando o evento acontecer



window.location.href = 'URL' -> redireciona para outra página


querySelector é como um CSS dentro do JS
|___ Ele aceita qualquer seletor CSS (classe, id, tag, etc)
querySelector - 	1 elemento
querySelectorAll -  vários elementos (NodeList) - retorna uma NodeList (parecida com array, mas não é array)

EXEMPLO:
document.querySelectorAll('.submenu .subitem').forEach(s =>
  s.classList.remove('active')
);  ------------- remover a classe active de todos os subitens do submenu

---------------------------------------------------------------------------

classlist -> lista de classes do elemento
|___ add() - adiciona uma classe
|___ remove() - remove uma classe
|___ toggle() - adiciona ou remove a classe (se tiver, remove; se não tiver, adiciona)
|___ contains() verifica se existe uma classe na lista


dataset -> atributos data- do HTML
|___ usado para guardar informações extras no HTML
|___ acessado via JS com element.dataset.nomeDoAtributo
|___ ex: <div data-id="123"></div> -> element.dataset.id retorna "123"
Tudo que começa com data- vira dataset

abrirPainelCliente(action); -> função que abre o painel do cliente
|___ action - ação a ser executada (ex: 'ver-pedidos', 'editar-dados')

innerHTML (criação dinâmica de tela) -> insere conteúdo HTML dentro de um elemento
|___ ex: elemento.innerHTML = '<p>Olá</p>' -> insere um parágrafo com "Olá" dentro do elemento
|___ Apaga tudo que tinha dentro do elemento antes de inserir o novo conteúdo, logo é preciso reconstruir todo o conteúdo antigo se quiser manter algo
|___ Pode ser usado para criar listas, tabelas, etc dinamicamente

fetch (comunicação com backend) -> faz requisições HTTP (GET, POST, etc) para o servidor
|___ ex: fetch('/api/dados') -> faz uma requisição GET para /api/dados
|___ Pode ser usado para enviar ou receber dados do servidor sem recarregar a página
É o mensageiro entre:
Frontend (JS)
Backend (Node / API)

EXEMPLO:
await fetch(`http://localhost:3000/api/pizzas/${id}`, {
  method: "DELETE"
});  ---------------- envia uma requisição DELETE para apagar a pizza com o id especificado

-------------------------------------------------------------------------------------------

async / await -> usado para lidar com operações assíncronas (que demoram para completar, como requisições de rede)
|___ async - indica que uma função é assíncrona 
|___ await - espera a conclusão de uma operação assíncrona antes de continuar a execução -  pausa apenas a função async, não trava o site inteiro
|___ Usado junto com fetch para esperar a resposta do servidor antes de processar os dados


FileReader (upload de imagem) -> lê arquivos do computador do usuário (ex: imagens)
|___ ex: const reader = new FileReader(); reader.readAsDataURL(file); -> lê o arquivo como uma URL de dados (base64)
|___ Pode ser usado para mostrar pré-visualizações de imagens antes de enviar para o servidor

EXEMPLO:
const reader = new FileReader();
reader.readAsDataURL(file); ---------------------- lê o arquivo como uma URL de dados (base64) Permite preview e envio para o backend 
|
|
|
FLUXO:

reader.onload = () => {
  preview.innerHTML = `<img src="${reader.result}">`
};  ----------------------- quando a leitura terminar, insere a imagem no preview 

------------------------------------------------------------------------------------------

/* bootstrap.Carousel.getInstance -> obtém a instância do carrossel do Bootstrap
|___ usado para controlar o carrossel via JS (ex: avançar para o próximo slide)
|___ ex: const carousel = bootstrap.Carousel.getInstance(carouselEl); carousel.next(); -------------- avança para o próximo slide do carrossel


createElement (DOM puro) -> cria um novo elemento HTML via JS
|___ ex: const div = document.createElement('div'); -> cria uma nova div
|___ Pode ser usado para construir elementos dinamicamente sem usar innerHTML
|___ Permite maior controle e segurança na criação de elementos HTML, além de mais segurança


closest() (muito profissional) -> busca o ancestral mais próximo que corresponda ao seletor fornecido
|___ ex: elemento.closest('.classe') -> retorna o ancestral mais próximo do elemento que tenha a classe especificada
|___ Útil para encontrar elementos relacionados na hierarquia do DOM, especialmente em eventos delegados

const btn = e.target.closest("button"); -> encontra o botão mais próximo do elemento que disparou o evento
|___ e.target - elemento que disparou o evento
|___ closest("button") - busca o botão mais próximo na hierarquia do DOM  
|___ Isso evita bug de clique quebrado.


Delegação de eventos -> técnica onde um único listener é adicionado a um elemento pai para gerenciar eventos de seus filhos
|___ ex: lista.addEventListener("click", async (e) => { ... }) 
Você não cria evento pra cada botão, você cria um evento só no container pai e identifica qual filho foi clicado.



Modal customizado (overlay) -> criar janelas modais personalizadas usando HTML, CSS e JS
|___ ex: criar um div com classe "modal-overlay" que cobre a tela inteira e mostra o conteúdo modal no centro
|___ Pode ser usado para diálogos, formulários, etc


map().join("") -> cria uma nova array aplicando uma função a cada elemento e depois junta os elementos em uma string
|___ ex: array.map(item => `<li>${item}</li>`).join("") -> cria uma lista HTML a partir de um array de itens
|___ Útil para gerar conteúdo dinâmico de forma eficiente


REMOVER linha da tabela (DELETE)
|___ ex:
await fetch(`/api/pedidos/${id}`, { method: "DELETE" });
linha.remove();  -> envia requisição DELETE para o backend e remove a linha da tabela no frontend


ADICIONAR linha na tabela (INSERT) 
|___ ex:
tabela.innerHTML = ... + novaLinha;  -> adiciona uma nova linha na tabela no frontend após inserir no backend

innerHTML não busca dados. Quem busca é o fetch. O innerHTML só DESENHA o que veio do banco.


ATUALIZAR conteúdo da linha (EDIT) - Editar status, editar nome, editar valor...
|___ ex: linha.querySelector(".status").innerText = "Finalizado";  -> atualiza o texto do status na linha da tabela no frontend após atualizar no backend


MUDAR COR / ESTADO da linha (STATUS)
|___ ex: linha.classList.add("ativo");  -> adiciona a classe "ativo" na linha da tabela para mudar a cor ou estado visual
|___ Pode ser usado para indicar diferentes status (ex: pendente, em andamento, finalizado)
|___ linha.style.backgroundColor = "#2ecc71";  -> muda a cor de fundo da linha diretamente via JS 


DESABILITAR ações da tabela (DISABLE)
|___ ex: botão.disabled = true;  -> desabilita o botão para evitar múltiplos cliques, fica apagado, cinza, não responde ao clique. Tabela não muda, mas o comportamento muda
|___ Pode ser usado para evitar ações duplicadas ou inválidas enquanto uma operação está em andamento


ATUALIZAR tabela inteira (REFRESH) 
|___ ex:
const dados = await fetch("/api/pedidos").then(r => r.json());
tabela.innerHTML = dados.map(p => `
  <tr>
    <td>${p.nome}</td>
    <td>${p.status}</td>
  </tr>
`).join("");

-------> busca os dados atualizados do backend e redesenha toda a tabela no frontend


// =====================================
// CRUDs - Create, Read, Update, Delete
// =====================================

__________________________________________________________
| Letra | Nome   | SQL      | HTTP     | O que faz       |
| ----- | ------ | -------- | -------- | --------------- |
| **C** | Create | `INSERT` | `POST`   | Cadastrar       |
| **R** | Read   | `SELECT` | `GET`    | Listar / Buscar | ---> RESUMO
| **U** | Update | `UPDATE` | `PUT`    | Editar          |
| **D** | Delete | `DELETE` | `DELETE` | Excluir         |
----------------------------------------------------------

CREATE → CADASTRAR (INSERT) - CADASTAR PIZZA
|___ ex:
rota - app.post("/api/pizzas", async (req, res) => {
  POST → envio de dados para o servidor
  INSERT → inserir dados no banco

SQL (INSERT) 
|
INSERT INTO pizzas (sabor, descricao, imagem)
VALUES ($1, $2, $3)
RETURNING *

Dados vêm de onde? do corpo da requisição (req.body) ---- ex: const { sabor, descricao, imagem } = req.body;
O que acontece no banco: Cria uma nova linha, gera um novo id automático, insere os dados nas colunas sabor, descricao, imagem
O que volta pro frontend: A pizza completa com o id gerado (res.json(novaPizza))

LOGO: 
CREATE = POST + INSERT 

------------------------------------------------------------------------------------------------------------------------------

READ → LISTAR / BUSCAR (SELECT) - LISTAR PIZZAS
|___ ex:
rota - app.get("/api/pizzas", async (req, res) => {
  GET → pedir dados do servidor
  SELECT → buscar dados no banco

SQL (SELECT)
|
SELECT * FROM pizzas ORDER BY idPizza DESC
Retorno - res.json(result.rows);

Envia array de objetos pro frontend. O frontend usa isso pra montar tabela/cards

LOGO:
READ = GET + SELECT

------------------------------------------------------------------------------------------------------------------------------

UPDATE → EDITAR (UPDATE) - EDITAR PIZZA
|___ ex:
rota - app.put("/api/pizzas/:id", async (req, res) => {
  PUT → enviar dados para atualizar no servidor
  UPDATE → atualizar dados no banco

SQL (UPDATE)
|
UPDATE pizzas
SET sabor = $1, descricao = $2, imagem = $3
WHERE idPizza = $4

DADOS: vêm do corpo da requisição (req.body) e do parâmetro da URL (req.params.id)
O que acontece no banco: Atualiza as colunas sabor, descricao, imagem da pizza com o id especificado
O que volta pro frontend: A pizza atualizada (res.json(pizzaAtualizada))

LOGO:
UPDATE = PUT + UPDATE


------------------------------------------------------------------------------------------------------------------------------

DELETE → EXCLUIR (DELETE) - EXCLUIR PIZZA
|___ ex:
rota - app.delete("/api/pizzas/:id", async (req, res) => {
  DELETE → pedir exclusão de dados no servidor
  DELETE → excluir dados no banco

SQL (DELETE)
|
DELETE FROM pizzas WHERE idPizza = $1
DADOS: vêm do parâmetro da URL (req.params.id)
O que acontece no banco: Remove a pizza com o id especificado
O que volta pro frontend: Mensagem de sucesso (res.json({ message: "Pizza excluída com sucesso" }))

LOGO:
DELETE = DELETE + DELETE FROM

|_ Exemplo mais complexo: Excluir pedido:

DELETE FROM item_pedido WHERE idped = $1
DELETE FROM pedido WHERE idped = $1
|___ Primeiro exclui os itens do pedido (item_pedido), depois exclui o pedido em si (pedido) para manter a integridade referencial do banco de dados

----------------------------------------------------------------------------------------------------------------------------------------------












*/