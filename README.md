# Circus Gourmet

Sistema web para gestão de um buffet de eventos: cadastro de clientes, insumos, serviços e carrinhos, criação de eventos, geração de orçamentos e dashboard com visão do mês.

 
> **Integrantes:** Osmir Santos Meira , Paulo Vitor Dias Soares, Vinícius Alves Ribeiro Silva.

## Tecnologias

| Camada    | Tecnologia                                   |
|-----------|----------------------------------------------|
| Frontend  | React 19, Vite, React Router, Axios          |
| Backend   | Node.js, Express 5, mysql2, dotenv, cors     |
| Banco     | MySQL 8                                      |

## Estrutura do repositório

```
.
├── backend/              API REST (Node + Express)
│   ├── server.js         ponto de entrada
│   ├── .env.example      modelo das variáveis de ambiente
│   └── src/
│       ├── routes/       URLs da API
│       ├── controllers/  recebem a requisição e devolvem a resposta
│       ├── services/     regras de negócio e consultas SQL
│       └── database/     conexão com o MySQL
├── frontend/             interface (React + Vite)
│   └── src/
│       ├── components/   componentes reutilizáveis
│       ├── pages/        telas (Home, Cliente, Insumo, Serviço, Carrinho, Orçamento, Evento)
│       └── services/     comunicação com a API
└── database/
    ├── create.sql        criação do banco e das tabelas
    └── insert.sql        dados iniciais de exemplo
```

## Requisitos

- Node.js 20.19+ (recomendado 22) e npm
- MySQL 8

---

## Como executar

### 1. Criar o banco de dados

> Atenção: o `create.sql` começa com `DROP DATABASE IF EXISTS buffet_eventos;`, ou seja, apaga o banco com esse nome se ele já existir.

Pelo terminal (Linux/Mac):

```bash
mysql -u root -p < database/create.sql
mysql -u root -p < database/insert.sql
```

No Windows (PowerShell):

```powershell
Get-Content database/create.sql | mysql -u root -p
Get-Content database/insert.sql | mysql -u root -p
```

Ou, pelo MySQL Workbench: abra cada arquivo e execute (primeiro `create.sql`, depois `insert.sql`).

(A ordem importa: primeiro `create.sql`, depois `insert.sql`.)

### 2. Configurar e subir o backend

```bash
cd backend
cp .env.example .env     # no Windows: copy .env.example .env
# edite o .env com a sua senha do MySQL
npm install
npm run dev              # ou: npm start
```

A API sobe em http://localhost:3000. Ao abrir essa URL deve aparecer `{"status":"Sucesso!","mensagem":"API Circus Gourmet rodando"}`, e no terminal `Banco de dados conectado com sucesso!`.

### 3. Subir o frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173.


---

## Variáveis de ambiente (backend)

| Variável      | Descrição                  | Exemplo           |
|---------------|----------------------------|-------------------|
| `PORT`        | Porta da API               | `3000`            |
| `DB_HOST`     | Servidor do MySQL          | `localhost`       |
| `DB_PORT`     | Porta do MySQL             | `3306`            |
| `DB_USER`     | Usuário do MySQL           | `root`            |
| `DB_PASSWORD` | Senha do MySQL             | `sua_senha_aqui`  |
| `DB_NAME`     | Nome do banco              | `buffet_eventos`  |

## Acesso para teste

O sistema **não possui login**: basta abrir o frontend. O banco já vem com dados de exemplo (clientes, cidades, serviços, carrinhos, eventos e orçamentos).

## Principais endpoints da API

Todos sob o prefixo `/api`: dashboard, clientes, insumos, serviços, carrinhos, orçamentos e eventos.
