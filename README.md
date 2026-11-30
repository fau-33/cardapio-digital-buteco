# 🍺 Buteco do Papá — Cardápio Digital & Painel Administrativo

Sistema web full-stack de **Cardápio Digital Interativo (Mobile-First)** e **Painel Administrativo em Tempo Real** para bares e restaurantes, desenvolvido pela **ZyonTech (Flávio Félix)** para o **Buteco do Papá**.

- 🌐 **Produção (Cardápio Digital & Admin):** [https://cardapio-buteco-papa.vercel.app](https://cardapio-buteco-papa.vercel.app)
- 🔐 **Painel Administrativo:** `https://cardapio-buteco-papa.vercel.app/admin/dashboard`
- 🛠️ **Área do Desenvolvedor & Gerador QR Code:** `https://cardapio-buteco-papa.vercel.app/admin/dev`

---

## 📁 Estrutura do Monorepo

O repositório está organizado em dois projetos independentes:

```text
cardapio-digital-buteco/
├── backend/                  # API RESTful em NestJS + Drizzle ORM + PostgreSQL (Neon)
│   ├── src/
│   │   ├── auth/             # Autenticação JWT, Login Local, Google OAuth 2.0 e Recuperação de Senha
│   │   ├── categories/       # CRUD de Categorias do cardápio
│   │   ├── products/         # CRUD de Produtos, ativação/pausa, destaque "Novidade"
│   │   ├── upload/           # Upload e padronização de imagens (800x520px via Sharp + Cloudinary)
│   │   ├── common/           # Validação de DTOs (class-validator) e utilitários compartilhados
│   │   └── db/               # Schema Drizzle ORM, conexão Neon Serverless e script de seed
│   └── test/                 # Testes E2E e mocks do Drizzle
└── frontend/                 # Aplicação Next.js (App Router) + React + Tailwind CSS
    ├── public/               # Logos, ícones e acervo de fotos locais padronizadas
    └── src/
        ├── app/              # Rotas públicas (/) e administrativas (/admin/*)
        ├── components/menu/  # Header, CategoryTabs, ProductCard, LightBox, Skeletons e Footer
        ├── lib/              # Cliente HTTP c/ retry, cache local, gerador Canvas de QR Code/A4
        └── types/            # Tipagens TypeScript compartilhadas
```

---

## 🚀 Stack Tecnológica Real

### Frontend (`frontend/` — Hospedado na Vercel)
- **Framework:** [Next.js 16](https://nextjs.org/) (App Router) + [React 19](https://react.dev/)
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS v4 + Ícones `lucide-react`
- **Testes Automatizados:** Vitest + React Testing Library + `@testing-library/jest-dom` (`jsdom`)

### Backend (`backend/` — Hospedado no Render)
- **Framework:** [NestJS 12](https://nestjs.com/) (Node.js / Express)
- **Linguagem:** TypeScript
- **ORM & Query Builder:** **[Drizzle ORM](https://orm.drizzle.team/)** + `drizzle-kit` *(não utiliza Prisma)*
- **Validação & Segurança:** `class-validator`, `class-transformer`, `ValidationPipe` global, `bcrypt`, Passport JWT e `passport-google-oauth20`
- **Testes Automatizados:** Vitest + Supertest (testes unitários e de integração/E2E)

### Banco de Dados & Mídia
- **Banco de Dados:** PostgreSQL Serverless na **[Neon](https://neon.tech/)** (`@neondatabase/serverless`)
- **Armazenamento & Processamento de Imagens:** **[Cloudinary](https://cloudinary.com/)** + **[Sharp](https://sharp.pixelplumbing.com/)** (redimensionamento e padronização automática em `800×520px` JPEG de alta qualidade)

---

## ✨ Principais Funcionalidades

### 1. 📱 Cardápio Público Mobile-First (`/`)
- **Navegação Fluida por Categorias:** Abas horizontais responsivas com rolagem suave e destaque da categoria ativa.
- **Destaques e Disponibilidade:** Exibição automática do selo **"NOVIDADE"** e ocultação instantânea de itens pausados/em falta.
- **Resiliência e Fallback Offline:** Cache local inteligente em `localStorage` (`menuCache`) e pré-aquecimento da API (`warmUpApi`) para exibição imediata mesmo durante *cold starts* do servidor.
- **Imagens Padronizadas + Zoom (LightBox):** Todas as fotos seguem a proporção `800×520px` e contam com modal LightBox de ampliação ao toque/clique.

### 2. 🔐 Painel Administrativo (`/admin/dashboard`)
- **Autenticação Completa:**
  - Login com e-mail e senha via **JWT** (`/admin/login`).
  - Login social com **Google OAuth 2.0** restrito a e-mails autorizados.
  - Fluxo de cadastro protegido por código secreto (`/admin/register`) e recuperação/redefinição de senha (`/admin/forgot-password` e `/admin/reset-password`).
- **Gestão em Tempo Real de Produtos e Categorias:**
  - Criação, edição, exclusão, ordenação de categorias e busca/filtragem por status (*Disponíveis*, *Pausados*, *Novidades*).
  - Botões rápidos de 1 clique na listagem para **Pausar/Ativar** produto ou alternar o selo **Novidade**.
- **Upload Mobile-Friendly de Fotos:** Captura direta pela câmera do celular ou seleção da galeria com envio automático para o Cloudinary em `800×520px`.
- **Identidade Visual Personalizada:** Tema escuro de alto contraste (`#0D0D0D` / `#F59E0B`) com marca d'água sutil personalizada no painel administrativo.

### 3. 🖨️ Gerador de QR Code & Etiquetas de Mesa (`/admin/dashboard` e `/admin/dev`)
- **QR Code Vitalício (ECC Nível H - 30%):** Aponta permanentemente para `https://cardapio-buteco-papa.vercel.app`.
- **Etiqueta Média Individual (`9 cm × 11 cm` — PNG):**
  - Design compacto com topo **BUTECO DO PAPÁ**, faixa de alto contraste **CARDÁPIO DIGITAL**, QR Code central nítido de **`5,5 cm × 5,5 cm`** e rodapé *"Aponte a câmera do celular para abrir"*.
- **Folha A4 com 4 Etiquetas para Recorte (Grade 2×2):**
  - Gera uma folha **A4 (`210mm × 297mm`)** com 4 etiquetas médias (`9 cm × 11 cm`), margem de respiro e linhas tracejadas de guia de corte (`✂ LINHA DE CORTE`), ideal para imprimir, recortar e colar diretamente no canto das mesas com **Papel Contact**.

---

## 🛠️ Como Rodar Localmente

### Pré-requisitos
- **Node.js** 20+ e **npm**
- Uma instância PostgreSQL (ex.: [Neon](https://neon.tech/))
- Conta no [Cloudinary](https://cloudinary.com/) (para upload de imagens de produtos)

### 1. Clonar o repositório e instalar dependências

```bash
git clone https://github.com/fau-33/cardapio-digital-buteco.git
cd cardapio-digital-buteco

# Instalar dependências do Backend
cd backend
npm install

# Instalar dependências do Frontend
cd ../frontend
npm install
```

### 2. Configurar Variáveis de Ambiente

#### Backend (`backend/.env`)
Copie o arquivo `backend/.env.example` para `backend/.env` e preencha os valores:

```env
NODE_ENV=development
PORT=3000

# Banco PostgreSQL (Neon)
DATABASE_URL=postgresql://usuario:senha@host/neondb?sslmode=require

# Segredo JWT
JWT_SECRET=seu_segredo_jwt_longo_e_aleatorio

# Segredo opcional para permitir criação de novos admins via /auth/register
ADMIN_REGISTRATION_SECRET=codigo_secreto_opcional

# Admin inicial para seed
ADMIN_INITIAL_EMAIL=admin@buteco.com
ADMIN_INITIAL_NAME=Administrador
ADMIN_INITIAL_PASSWORD=sua_senha_segura

# Cloudinary (Upload de Imagens 800x520)
CLOUDINARY_CLOUD_NAME=seu_cloud_name
CLOUDINARY_API_KEY=sua_api_key
CLOUDINARY_API_SECRET=seu_api_secret

# Google OAuth 2.0 (Opcional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
ALLOWED_ADMIN_EMAILS=admin@buteco.com

# URL do Frontend para redirecionamentos e CORS
FRONTEND_URL=http://localhost:3001
```

#### Frontend (`frontend/.env.local`)
Copie `frontend/.env.example` para `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=https://cardapio-buteco-papa.vercel.app
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

### 3. Sincronizar Banco de Dados (Drizzle) e Executar em Desenvolvimento

```bash
# No diretório backend/
cd backend
npm run db:push      # Aplica o schema Drizzle no PostgreSQL
npm run db:seed      # (Opcional) Popula admin, categorias e itens iniciais
npm run start:dev    # Inicia a API NestJS em http://localhost:3000
```

Em outro terminal:

```bash
# No diretório frontend/
cd frontend
npm run dev          # Inicia o Next.js
```

### 4. Build de Produção

```bash
# Backend
cd backend && npm run build

# Frontend
cd frontend && npm run build
```

---

## 🧪 Executando os Testes Automatizados

O projeto utiliza **Vitest** tanto no backend quanto no frontend.

### Testes do Backend (Unitários + Integração HTTP/E2E)

```bash
cd backend

# Executar suíte de testes unitários e de integração
npm test

# Executar testes E2E
npm run test:e2e

# Executar com cobertura de código
npm run test:cov
```

### Testes do Frontend (Componentes, Páginas e Utilitários)

```bash
cd frontend

# Executar todos os testes do frontend (Vitest + Testing Library)
npm test
```

---

## 👨‍💻 Autor & Créditos

Desenvolvido por **Flávio Félix** — **ZyonTech** para o **Buteco do Papá**.
