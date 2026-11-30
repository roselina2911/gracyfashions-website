export interface AdminUserConfig {
  username: string;
  passwordHash: string;
}

// Bcrypt hashes contain "$" characters, which Next.js's env loader (dotenv-expand)
// misinterprets as variable references. Hashes are therefore stored base64-encoded
// in .env.local (see ADMIN_USER_N_HASH_B64) and decoded here.
function decodeHash(base64Hash: string | undefined): string | undefined {
  if (!base64Hash) return undefined;
  return Buffer.from(base64Hash, 'base64').toString('utf-8');
}

export function getAdminUsers(): AdminUserConfig[] {
  const users: AdminUserConfig[] = [];

  const user1 = process.env.ADMIN_USER_1;
  const hash1 = decodeHash(process.env.ADMIN_USER_1_HASH_B64);
  if (user1 && hash1) users.push({ username: user1, passwordHash: hash1 });

  const user2 = process.env.ADMIN_USER_2;
  const hash2 = decodeHash(process.env.ADMIN_USER_2_HASH_B64);
  if (user2 && hash2) users.push({ username: user2, passwordHash: hash2 });

  return users;
}
