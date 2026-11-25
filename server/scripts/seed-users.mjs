/**
 * Accounts for the showcase.
 *
 *   node scripts/seed-users.mjs
 *
 * Idempotent: an existing email keeps its row, gets its password reset to the
 * value below and its ministry links refreshed. Safe to re-run against the
 * cPanel database (it only touches the addresses listed here).
 */
import bcrypt from 'bcryptjs';
import { q, one } from '../src/db/index.js';

const USERS = [
  {
    name: 'Pastor Grace Mwangi',
    email: 'admin@joyministries.co.za',
    password: 'JoyAdmin#2026',
    role: 'admin',
    ministries: [],
  },
  {
    name: 'Youth Pastor',
    email: 'youth@joyministries.co.za',
    password: 'JoyYouth#2026',
    role: 'ministry_admin',
    ministries: [['youth', 'admin']],
  },
  {
    name: 'Women Ministry Lead',
    email: 'women@joyministries.co.za',
    password: 'JoyWomen#2026',
    role: 'ministry_admin',
    ministries: [['women', 'admin']],
  },
  {
    name: 'Media Team Lead',
    email: 'media@joyministries.co.za',
    password: 'JoyMedia#2026',
    role: 'ministry_admin',
    ministries: [['media', 'admin']],
  },
  {
    name: 'Amina Member',
    email: 'amina@joyministries.co.za',
    password: 'JoyMember#2026',
    role: 'member',
    ministries: [['youth', 'member']],
  },
  {
    name: 'Thabo Mokoena',
    email: 'member@joyministries.co.za',
    password: 'JoyMember#2026',
    role: 'member',
    ministries: [
      ['youth', 'member'],
      ['media', 'member'],
    ],
  },
  {
    name: 'Nomsa Dlamini',
    email: 'nomsa@joyministries.co.za',
    password: 'JoyMember#2026',
    role: 'member',
    ministries: [
      ['women', 'member'],
      ['worship', 'member'],
    ],
  },
  {
    name: 'Sipho Ndlovu',
    email: 'sipho@joyministries.co.za',
    password: 'JoyMember#2026',
    role: 'member',
    ministries: [
      ['men', 'member'],
      ['outreach', 'member'],
    ],
  },
];

const ministryId = async (slug) =>
  (await one('SELECT id FROM ministries WHERE slug = ?', [slug]))?.id ?? null;

let created = 0;
let updated = 0;

for (const u of USERS) {
  const hash = bcrypt.hashSync(u.password, 10);
  const existing = await one('SELECT id FROM users WHERE email = ?', [u.email]);

  let id;
  if (existing) {
    await q('UPDATE users SET name = ?, password_hash = ?, role = ?, is_active = 1 WHERE id = ?', [
      u.name,
      hash,
      u.role,
      existing.id,
    ]);
    id = existing.id;
    updated += 1;
  } else {
    const res = await q(
      'INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)',
      [u.name, u.email, hash, u.role]
    );
    id = res.insertId;
    created += 1;
  }

  for (const [slug, role] of u.ministries) {
    const mid = await ministryId(slug);
    if (!mid) continue;
    await q(
      `INSERT INTO user_ministries (user_id, ministry_id, role) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [id, mid, role]
    );
  }

  console.log(`  ${existing ? 'updated' : 'created'} ${u.email.padEnd(34)} ${u.role}`);
}

console.log(`\n${created} created, ${updated} updated. Passwords are the ones in scripts/seed-users.mjs.`);
process.exit(0);
