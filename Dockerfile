# ==============================================================================
# DOCKERFILE - ARTIFACT CONTAINER
# ------------------------------------------------------------------------------
# Este Dockerfile assume que o build já foi feito externamente (npm run build).
# Ele apenas copia a pasta 'dist' pronta para dentro do Nginx.
# ==============================================================================

FROM nginx:alpine

# 1. Limpeza da configuração padrão para evitar conflitos
RUN rm -rf /etc/nginx/conf.d/*

# 2. Injeção da nossa configuração otimizada
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 3. Cópia do Site Compilado (A pasta dist da sua máquina)
COPY ./dist /usr/share/nginx/html

# 4. Exposição
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]