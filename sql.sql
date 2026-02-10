-- Apaga tabela, logo dps cria novamente!
DROP TABLE IF EXISTS ITEM_PEDIDO CASCADE;
DROP TABLE IF EXISTS CLIENTE CASCADE;
DROP TABLE IF EXISTS PEDIDO CASCADE;
DROP TABLE IF EXISTS PIZZAS CASCADE;
DROP TABLE IF EXISTS ENDERECO CASCADE;

CREATE TABLE cliente (
  cod_cliente SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  telefone VARCHAR(20) UNIQUE,
  senha VARCHAR(50)
);

CREATE TABLE PEDIDO (
  idPed SERIAL PRIMARY KEY,
  idCliente INT REFERENCES CLIENTE(cod_cliente) ON DELETE CASCADE,
  token VARCHAR(20) UNIQUE,
  dataHora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  valorTotal NUMERIC(10,2),
  status VARCHAR(20) DEFAULT 'PENDENTE'
);

-- evita token duplicado
CREATE SEQUENCE pedido_token_seq;


CREATE TABLE item_pedido (
  idItem SERIAL PRIMARY KEY,
  idPed INT REFERENCES pedido(idPed) ON DELETE CASCADE,
  idPizza INT REFERENCES pizzas(idPizza),
  tamanho VARCHAR(5),
  quantidade INT,
  valor NUMERIC(10,2)
);

-- Tabela de pizzas
CREATE TABLE pizzas (
  idPizza SERIAL PRIMARY KEY,
  sabor TEXT NOT NULL,
  descricao TEXT NOT NULL,
  imagem TEXT NOT NULL
);

CREATE TABLE gerente (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100),
  foto TEXT
);

ALTER TABLE gerente
ADD COLUMN login VARCHAR(50),
ADD COLUMN senha VARCHAR(255);

INSERT INTO gerente (nome, foto, login, senha)
VALUES ('Gerente', '/Imagens/PerfilFoto.jpg', 'gerente', 'pizzahub')
ON CONFLICT DO NOTHING;


CREATE TABLE ENDERECO (
  idEnd SERIAL PRIMARY KEY,
  idPed INT REFERENCES PEDIDO(idPed) ON DELETE CASCADE,
  Rua VARCHAR(100) NOT NULL,
  Bairro VARCHAR(50) NOT NULL,
  Num VARCHAR(10) NOT NULL
);


--- AJUESTES ANTIGOS -  caso precise dps ---

DELETE FROM nome_da_tabela; -- apaga os dados, mas mantém a estrutura da tabela

ALTER TABLE pedido --- adiciona coluna de status
ADD COLUMN status VARCHAR(20) DEFAULT 'PENDENTE';

--- deixar só um gerente(so uma linha)
DELETE FROM gerente WHERE id <> 1;


--- Isso IMPOSSIBILITA inserir mais de um gerente, mesmo por erro.
CREATE UNIQUE INDEX unico_gerente ON gerente ((true));













------------------------------------------------------------------------------------------------------------------------------------








SQL --- 05/02/2026

-- Apaga tabelas
DROP TABLE IF EXISTS item_pedido CASCADE;
DROP TABLE IF EXISTS endereco CASCADE;
DROP TABLE IF EXISTS pedido CASCADE;
DROP TABLE IF EXISTS cliente CASCADE;
DROP TABLE IF EXISTS pizzas CASCADE;
DROP TABLE IF EXISTS gerente CASCADE;

-- ===============================
-- CLIENTE
-- ===============================
CREATE TABLE cliente (
  cod_cliente SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  telefone VARCHAR(20) UNIQUE,
  senha VARCHAR(50)
);

-- ===============================
-- GERENTE
-- ===============================
CREATE TABLE gerente (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100),
  foto TEXT,
  login VARCHAR(50),
  senha VARCHAR(255)
);

INSERT INTO gerente (nome, foto, login, senha)
VALUES ('Gerente', '/Imagens/PerfilFoto.jpg', 'gerente', 'pizzahub');

-- ===============================
-- PIZZAS
-- ===============================
CREATE TABLE pizzas (
  idPizza SERIAL PRIMARY KEY,
  sabor TEXT NOT NULL,
  descricao TEXT NOT NULL,
  imagem TEXT NOT NULL
);

-- ===============================
-- PEDIDO
-- ===============================
CREATE TABLE pedido (
  idPed SERIAL PRIMARY KEY,
  idCliente INT REFERENCES cliente(cod_cliente) ON DELETE CASCADE,
  token VARCHAR(20) UNIQUE,
  dataHora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  valorTotal NUMERIC(10,2),
  status VARCHAR(20) DEFAULT 'PENDENTE'
);

CREATE SEQUENCE pedido_token_seq;

-- ===============================
-- ITEM_PEDIDO
-- ===============================
CREATE TABLE item_pedido (
  idItem SERIAL PRIMARY KEY,
  idPed INT REFERENCES pedido(idPed) ON DELETE CASCADE,
  idPizza INT REFERENCES pizzas(idPizza),
  tamanho VARCHAR(5),
  quantidade INT,
  valor NUMERIC(10,2)
);

-- ===============================
-- ENDEREÇO
-- ===============================
CREATE TABLE endereco (
  idEnd SERIAL PRIMARY KEY,
  idPed INT REFERENCES pedido(idPed) ON DELETE CASCADE,
  Rua VARCHAR(100) NOT NULL,
  Bairro VARCHAR(50) NOT NULL,
  Num VARCHAR(10) NOT NULL
);








        RELAÇÕES ENTRE TABELAS

--------------------------------------  
| Tabela A | Tabela B    | Relação  |
| -------- | ----------- | -------- |
| cliente  | pedido      | 1 : N    |
| pedido   | item_pedido | 1 : N    |
| pizzas   | item_pedido | 1 : N    |
| pedido   | endereco    | 1 : 0..1 |
| gerente  | —           | isolado  |
-------------------------------------

OBSERVAÇÃO IMPORTANTE (conceito chave):

PEDIDO ↔ PIZZAS - não existe relação direta entre essas tabelas.

A relação é feita através da tabela ITEM_PEDIDO. Assim, um pedido pode ter vários itens (pizzas) e cada pizza pode estar em vários pedidos diferentes.
|_ PEDIDO 1:N ITEM_PEDIDO N:1 PIZZAS

Isso é um N : N resolvido por tabela associativa.
