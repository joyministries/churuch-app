/**
 * Bookstore titles and Bible School courses for the live database.
 *
 *   node scripts/seed-store.mjs
 *
 * Idempotent: matched on title / course code, so re-running updates the copy
 * and the price instead of duplicating the shelf.
 */
import { q, one } from '../src/db/index.js';

const BOOKS = [
  {
    title: 'Christian Foundations',
    author: 'Pastor Grace Mwangi',
    blurb: 'The CC101 workbook — what we believe, why we believe it, and how it changes a week.',
    format: 'paperback',
    price: 14500,
    stock: 24,
  },
  {
    title: 'Spiritual Battlefields',
    author: 'Pastor Grace Mwangi',
    blurb: 'CC110 in print: discernment, prayer and the armour, written for ordinary days.',
    format: 'paperback',
    price: 13500,
    stock: 18,
  },
  {
    title: 'Praise and Worship',
    author: 'Sis. Nomsa Dlamini',
    blurb: 'DC205 — the theology and practice of leading a congregation into worship.',
    format: 'paperback',
    price: 12000,
    stock: 12,
  },
  {
    title: 'Apostolic Counseling',
    author: 'Pastor Grace Mwangi',
    blurb: 'BH506 — walking with people through grief, marriage, money and calling.',
    format: 'hardcover',
    price: 21000,
    stock: 9,
  },
  {
    title: 'The Power of the Local Church',
    author: 'Pastor Grace Mwangi',
    blurb: 'BG305 — why the ordinary Sunday gathering is still the centre of God\u2019s plan.',
    format: 'paperback',
    price: 15000,
    stock: 30,
  },
  {
    title: 'Praying Through the Psalms',
    author: 'Joy Ministries',
    blurb: 'A 90-day companion for the prayer chain, one psalm at a time.',
    format: 'paperback',
    price: 9500,
    stock: 40,
  },
  {
    title: 'Walking in Grace',
    author: 'Joy Ministries',
    blurb: 'The devotional we hand to every visitor — thirty short readings on grace.',
    format: 'ebook',
    price: 6000,
    stock: 999,
  },
];

const COURSES = [
  {
    code: 'CC101',
    title: 'Christian Foundations',
    level: 'foundation',
    summary: 'What we believe and why. Six topics, from the gospel to baptism to daily obedience.',
    duration: '8 weeks',
    fee: 45000,
    starts: '2027-02-08',
  },
  {
    code: 'CC110',
    title: 'Spiritual Battlefields',
    level: 'foundation',
    summary: 'Discernment, prayer and the armour of God, taught with the church\u2019s own case studies.',
    duration: '6 weeks',
    fee: 38000,
    starts: '2027-02-15',
  },
  {
    code: 'DC205',
    title: 'Praise and Worship',
    level: 'certificate',
    summary: 'For worship leaders and teams: theology, set-building and shepherding a room.',
    duration: '10 weeks',
    fee: 52000,
    starts: '2027-03-01',
  },
  {
    code: 'BH506',
    title: 'Apostolic Counseling',
    level: 'certificate',
    summary: 'Practical counselling in the local church, with supervised case work.',
    duration: '12 weeks',
    fee: 64000,
    starts: '2027-03-08',
  },
  {
    code: 'BG305',
    title: 'The Power of the Local Church',
    level: 'diploma',
    summary: 'Ecclesiology for people who lead: governance, culture, planting and sending.',
    duration: '14 weeks',
    fee: 70000,
    starts: '2027-04-05',
  },
];

let addedBooks = 0;
let addedCourses = 0;

for (const [i, b] of BOOKS.entries()) {
  const existing = await one('SELECT id FROM books WHERE title = ?', [b.title]);
  if (existing) {
    await q(
      'UPDATE books SET author = ?, blurb = ?, format = ?, price_cents = ?, stock = ?, sort_order = ?, is_active = 1 WHERE id = ?',
      [b.author, b.blurb, b.format, b.price, b.stock, i, existing.id]
    );
  } else {
    await q(
      'INSERT INTO books (title, author, blurb, format, price_cents, stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [b.title, b.author, b.blurb, b.format, b.price, b.stock, i]
    );
    addedBooks += 1;
  }
}

for (const [i, c] of COURSES.entries()) {
  const existing = await one('SELECT id FROM bible_courses WHERE code = ?', [c.code]);
  if (existing) {
    await q(
      'UPDATE bible_courses SET title = ?, level = ?, summary = ?, duration = ?, fee_cents = ?, starts_on = ?, sort_order = ?, is_active = 1 WHERE id = ?',
      [c.title, c.level, c.summary, c.duration, c.fee, c.starts, i, existing.id]
    );
  } else {
    await q(
      'INSERT INTO bible_courses (code, title, level, summary, duration, fee_cents, starts_on, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [c.code, c.title, c.level, c.summary, c.duration, c.fee, c.starts, i]
    );
    addedCourses += 1;
  }
}

const [{ books }] = await q('SELECT COUNT(*) AS books FROM books');
const [{ courses }] = await q('SELECT COUNT(*) AS courses FROM bible_courses');
console.log(`${addedBooks} books added, ${addedCourses} courses added.`);
console.log(`Shelf: ${books} titles · ${courses} courses.`);
process.exit(0);
