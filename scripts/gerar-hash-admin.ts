// Gera o hash bcrypt do código de admin — rode localmente, NUNCA suba o resultado para o git.
// Uso: bun scripts/gerar-hash-admin.ts "SEU-CODIGO-NOVO"
// Cole o hash resultante em ADMIN_CODE_HASH na hospedagem.
import bcrypt from 'bcryptjs';
const code = process.argv[2];
if (!code || code.length < 4) { console.error('Uso: bun scripts/gerar-hash-admin.ts "CODIGO"'); process.exit(1); }
console.log(await bcrypt.hash(code, 12));
