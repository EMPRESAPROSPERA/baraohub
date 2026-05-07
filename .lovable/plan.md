## Corrigir visibilidade do botão "Excluir OS"

### Diagnóstico
O botão usa `useUserRole`, que retorna `role = 'superadmin'` mas o cálculo `isAdmin` no hook só cobre `admin_grupo` e `superadmin`. Para o role `admin` (sem `_grupo`) e `manager` (core role oficial) o botão não aparece. Além disso, a verificação de "gerente" usa `role.startsWith("gerente")`, que falha para o role oficial `manager`.

Logs do usuário mostram `userRole: "superadmin"` — então deveria aparecer; mas o build em produção pode estar usando `role.toLowerCase()` diferente, e ainda assim queremos cobrir todos os casos canônicos.

### Mudança
Trocar a lógica de permissão no `MoveisProductionCard` para usar `useUserPermissions` (mais confiável, já tem `isAdmin` e `isSuperAdmin` calculados a partir do `access_level`).

```tsx
import { useUserPermissions } from "@/core/modules/users/hooks/useUserPermissions";
...
const { data: perms } = useUserPermissions();
const roleLower = String(perms?.role ?? "").toLowerCase();
const canDelete =
  !!perms?.isAdmin ||
  !!perms?.isSuperAdmin ||
  roleLower === "manager" ||
  roleLower.startsWith("gerente") ||
  roleLower.startsWith("admin");
```

Isso cobre:
- `superadmin`, `admin`, `admin_grupo` (via `isAdmin`/`isSuperAdmin` e prefixo `admin`)
- `manager` (role canônico)
- `gerente_*` (legado)

### Escopo
Apenas `src/modules/operacional/producao/nicho/moveis/components/MoveisProductionCard.tsx`. Sem mudanças em banco, sem alterar Madeiras.
