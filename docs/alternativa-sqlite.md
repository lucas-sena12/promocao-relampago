# Alternativa ao Postgres: SQLite hospedado (Turso)

Se preferir não usar Postgres, use Turso (SQLite na nuvem, plano gratuito).
1. Crie a conta no Turso e um banco `promocao-relampago`.
2. Copie `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN`.
3. Troque `backend/src/db.ts` pelo cliente libSQL (`@libsql/client`) — o SQL em
   `backend/drizzle/*.sql` já é compatível com SQLite com pequenos ajustes
   (SERIAL → INTEGER PRIMARY KEY AUTOINCREMENT, NOW() → CURRENT_TIMESTAMP).
4. O restante (ações, front-end, deploy) não muda.

Recomendado: Postgres (Neon/Supabase/Render) porque o schema deste pacote
já está em Postgres e a unicidade de e-mail é imposta no banco.
