# 📦 API de Gerenciamento de Pedidos

API REST desenvolvida em Node.js com Express para gerenciar pedidos.

---

## 🚀 Como rodar

### 1. Instalar as dependências
```bash
npm install
```

### 2. Iniciar o servidor
```bash
node server.js
```

O servidor vai rodar em: `http://localhost:3000`

---

## 📋 Endpoints

### ➕ Criar Pedido
**POST** `http://localhost:3000/order`

Body (JSON):
```json
{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 10000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00"
}
```

---

### 🔍 Buscar Pedido por Número
**GET** `http://localhost:3000/order/v10089015vdb-01`

---

### 📄 Listar Todos os Pedidos
**GET** `http://localhost:3000/order/list`

---

### ✏️ Atualizar Pedido
**PUT** `http://localhost:3000/order/v10089015vdb-01`

Body (JSON) com os campos que deseja atualizar:
```json
{
  "valorTotal": 15000
}
```

---

### 🗑️ Deletar Pedido
**DELETE** `http://localhost:3000/order/v10089015vdb-01`

---

## 🧪 Como testar

Você pode testar usando:
- **Postman** (recomendado para iniciantes)
- **Insomnia**
- **Thunder Client** (extensão do VS Code)
- `curl` no terminal

### Exemplo com curl:
```bash
# Criar pedido
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -d '{"numeroPedido":"v10089015vdb-01","valorTotal":10000,"dataCriacao":"2023-07-19T12:24:11.5299601+00:00"}'

# Buscar pedido
curl http://localhost:3000/order/v10089015vdb-01

# Listar todos
curl http://localhost:3000/order/list

# Atualizar
curl -X PUT http://localhost:3000/order/v10089015vdb-01 \
  -H "Content-Type: application/json" \
  -d '{"valorTotal":15000}'

# Deletar
curl -X DELETE http://localhost:3000/order/v10089015vdb-01
```

---

## 🗂️ Estrutura do projeto

```
api-pedidos/
├── server.js      → código principal da API
├── package.json   → dependências do projeto
└── README.md      → documentação
```

---

## ⚠️ Observação

Os dados ficam salvos em memória (array). Se reiniciar o servidor, os pedidos são perdidos.
Para persistir os dados, integrar com **MongoDB** ou **PostgreSQL**.
