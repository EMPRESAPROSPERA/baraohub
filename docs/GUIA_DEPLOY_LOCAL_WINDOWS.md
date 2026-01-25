# Guia de Instalação e Deploy Local (Windows)

Este documento detalha o processo para configurar o ambiente de desenvolvimento e executar o projeto **Baron Uni Nexus** em uma máquina Windows local.

## 📋 Pré-requisitos

Antes de começar, certifique-se de que sua máquina atende aos seguintes requisitos:

1.  **Node.js**: Versão LTS (20 ou superior recomendada).
    *   [Download Node.js](https://nodejs.org/)
    *   Verificar instalação: abrir terminal e digitar `node -v`
2.  **Git**: Para controle de versão.
    *   [Download Git](https://git-scm.com/)
    *   Verificar instalação: `git --version`
3.  **Visual Studio Code (VS Code)**: Editor de código recomendado.
    *   [Download VS Code](https://code.visualstudio.com/)

---

## 🚀 Passo a Passo da Instalação

### 1. Clonar o Repositório
Abra o terminal (PowerShell ou CMD) na pasta onde deseja salvar o projeto:

```powershell
# Exemplo: criar pasta Projects
mkdir C:\Projects
cd C:\Projects

# Clonar repositório (substitua pela URL correta se necessário)
# Se já tiver os arquivos, pule esta etapa e apenas navegue até a pasta
cd baron-uni-nexus
```

### 2. Instalar Dependências
Dentro da pasta do projeto, execute o comando para baixar todas as bibliotecas necessárias:

```powershell
npm install
# OU, se preferir uma instalação limpa:
npm ci
```
*Isso pode levar alguns minutos dependendo da sua internet.*

### 3. Configurar Variáveis de Ambiente (.env)
O sistema precisa de chaves de API para conectar ao Supabase (Banco de Dados).

1.  Na raiz do projeto, procure o arquivo `.env.example` (se existir) ou crie um arquivo chamado `.env`.
2.  Adicione as seguintes chaves (solicite as chaves atuais ao administrador do projeto ou copie do seu ambiente anterior):

```env
VITE_SUPABASE_URL=https://soaajmlthzewgdqlcwuj.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (sua chave anon publica)
```

### 4. Executar o Projeto
Agora, inicie o servidor de desenvolvimento:

```powershell
npm run dev
```

Se tudo estiver correto, você verá uma mensagem similar a:
`  ➜  Local:   http://localhost:5173/`

Abra este link no seu navegador para acessar o sistema.

---

## 🛠️ Solução de Problemas Comuns

### Erro: "SecurityError: Failed to construct 'WebSocket'"
Geralmente ocorre por bloqueios de rede ou firewall.
*   **Solução**: Verifique se portas 5173 não estão bloqueadas.

### Erro: "Missing Supabase URL"
O arquivo `.env` não está configurado corretamente.
*   **Solução**: Verifique se o arquivo se chama exatamente `.env` (sem .txt no final) e se as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` estão preenchidas.

### Erro de Permissão no PowerShell
Se receber erro sobre execução de sripts:
*   **Solução**: Execute `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` no PowerShell.

---

## 📦 Próximos Passos (Deploy em Rede)
Para disponibilizar este sistema para outros computadores na mesma rede Wi-Fi/LAN:

1.  Descubra seu IP local (digite `ipconfig` no terminal, procure por IPv4 Address, ex: `192.168.1.15`).
2.  Execute o projeto expondo a rede:
    ```powershell
    npm run dev -- --host
    ```
3.  Outros computadores podem acessar via: `http://192.168.1.15:5173`

> **Nota de Segurança**: Este método é apenas para testes/rede interna segura. Para produção real (internet), recomenda-se deploy em Vercel, Netlify ou um servidor VPS dedicado.
