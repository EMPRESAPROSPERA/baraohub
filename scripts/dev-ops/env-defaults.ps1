# Configurações Padrão de Desenvolvimento (Baron Uni Nexus)
# Este arquivo contém as credenciais de teste para facilitar o setup local.

$DEFAULT_SUPABASE_URL = "https://soaajmlthzewgdqlcwuj.supabase.co"
$DEFAULT_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8"
$DEFAULT_DATABASE_URL = "postgresql://postgres.soaajmlthzewgdqlcwuj:irKZuWCoW2LzJ6v5@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?connect_timeout=60"
$DEFAULT_JWT_SECRET = "uIJSUolXXKWYc0ILzsTvU4gEYpmsWxgCndZo4tGxIc8Zc83pKHDeB3/nw8YD4D7tyAJspDEV4xHxc0r2EOQJDw=="
$DEFAULT_FRONTEND_URL = "http://localhost:5173,http://localhost:8080"

# Exporta para que outros scripts possam usar
$Env:PROSPERA_DEFAULTS_LOADED = $true
