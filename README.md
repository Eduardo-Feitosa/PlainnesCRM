# PlainnessCRM

Sistema de Gestão de Relacionamento com o Cliente (CRM) operacional, com recursos
analíticos, voltado a microempresas, comércios e varejos. Trabalho de Conclusão de
Curso de Sistemas de Informação — UniProjeção (2026), de Eduardo Feitosa de Vasconcelos.

O sistema centraliza clientes, produtos e vendas, gera dashboards e um ranking de
leads (modelo RFM + avaliação), envia um relatório periódico em PDF por e-mail e
permite colaboração entre usuários por meio de equipes e tarefas. Há também um
painel de administrador para bloquear contas e enviar avisos.

## Funcionalidades

- Cadastro, login, alteração de dados e recuperação de senha por senha temporária enviada por e-mail
- Clientes, produtos e vendas (com itens e quantidade), com exportação em CSV
- Dashboard com gráficos e ranking de leads (recência, frequência, valor e avaliação)
- Relatório na tela, exportação em PDF e envio automático por e-mail (diário, semanal ou mensal)
- Inativação automática de clientes sem interação há mais de 30 dias
- Colaboradores, equipes, tarefas e notificações
- Painel do administrador: usuários, bloqueios e notificações

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-end | React 19, **TypeScript**, Vite, styled-components, Bootstrap (CSS), React Router, Recharts (gráficos), @react-pdf/renderer (PDF na tela) |
| Back-end | Node.js, **JavaScript**, Express 5, jsonwebtoken (JWT), bcryptjs, Joi, cors, Nodemailer, pdfkit (PDF do e-mail), dotenv, dayjs |
| Banco de dados | MySQL 8, mysql2 |
| Testes | node:test (testes automatizados do back-end) |

Arquitetura MVC: `backend/src/models` (acesso ao banco), `backend/src/controllers`
(regras e validação), `backend/src/routes` (rotas da API) e o front-end em
`front_end/meu-frontend` (camada de visão).

## Pré-requisitos

- Node.js 22 ou superior
- MySQL 8.0 ou superior
- Uma conta de e-mail com SMTP (no Gmail, use uma **senha de app**) para a recuperação de senha e o relatório

## Como rodar

### 1. Banco de dados

Crie o banco e todas as tabelas com o script completo:

```bash
mysql -u root -p < backend/src/database/schema.sql
```

(Ou abra `backend/src/database/schema.sql` no MySQL Workbench e execute.) O script
cria o banco `plainness_crm`. Os outros `.sql` da pasta são migrações para bancos
antigos; não é preciso rodá-los num banco novo.

### 2. Back-end

```bash
cd backend
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Preencha o `.env`: usuário e senha do MySQL, um `JWT_SECRET` qualquer (texto longo e
aleatório) e os dados do e-mail. Depois:

```bash
npm start                 # ou: npm run dev (reinicia ao salvar)
```

A API sobe em `http://localhost:3000`.

### 3. Front-end

Em outro terminal:

```bash
cd front_end/meu-frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. O front-end chama a API por `/api`, redirecionado
para a porta 3000 pelo proxy do Vite.

### 4. Administrador

Não existe tela para criar administrador (regra de segurança). Cadastre um usuário
pelo site e promova-o no banco:

```sql
UPDATE usuario SET role = 'admin' WHERE email = 'seu@email.com';
```

## Testes

Com o banco criado e o `.env` configurado:

```bash
cd backend
npm test
```

Os testes criam e apagam os próprios registros. Eles nunca enviam e-mail de verdade.

## Configurações do `.env`

| Variável | Para que serve |
|---|---|
| `PORT` | Porta da API (padrão 3000) |
| `CORS_ORIGIN` | Origens do front-end liberadas a chamar a API |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexão com o MySQL |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Assinatura e validade do token de sessão |
| `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_FROM` | Conta SMTP usada nos e-mails |
| `EMAIL_RELATORIO_ENVIO_ATIVO` | `true` envia o relatório de verdade; `false` grava o e-mail e o PDF em `backend/outbox/` |
| `RELATORIO_AGENDADOR_ATIVO` | Liga o agendador que envia o relatório no horário escolhido por cada usuário |

## Estrutura

```
backend/
  app.js, server.js        aplicação Express e inicialização
  src/config               banco, JWT e CORS
  src/models               acesso ao banco (uma classe/objeto por entidade)
  src/controllers          regras de negócio e validação (Joi)
  src/routes               rotas da API (/api/...)
  src/services             relatório, PDF, e-mail e agendador
  src/database             schema.sql e migrações
  tests                    testes automatizados
front_end/meu-frontend/
  src/pages                telas
  src/components           componentes reutilizáveis
  src/services             chamadas à API
  src/types                tipos TypeScript
```
