# 1. Build Stage
FROM node:20-alpine as builder

WORKDIR /app

# Instalar dependências
COPY package.json package-lock.json ./
RUN npm install --legacy-peer-deps

# Copiar código e buildar
COPY . .
# Aumentar memória para o build local caso o projeto seja gigante
ENV NODE_OPTIONS="--max-old-space-size=4096"
RUN npm run build

# 2. Production Stage
FROM nginx:alpine

# Configuração Nginx para SPA (React Router)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar arquivos estáticos gerados
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
