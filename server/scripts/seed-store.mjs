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


const MATERIALS = [
  {
    title: 'How to Read the Bible',
    kind: 'guide',
    pages: 12,
    summary: 'The short guide we hand to every new student: context, genre, and how to read a chapter without a commentary.',
    course: null,
  },
  {
    title: 'CC101 Study Notes',
    kind: 'notes',
    pages: 24,
    summary: 'The full Christian Foundations workbook: six topics, scripture references, and questions for the week.',
    course: 'CC101',
  },
  {
    title: 'Spiritual Battlefields Workbook',
    kind: 'book',
    pages: 38,
    summary: 'Discernment, prayer and the armour, with the case studies used in class.',
    course: 'CC110',
  },
  {
    title: 'Worship Team Handbook',
    kind: 'guide',
    pages: 18,
    summary: 'Set-building, rehearsals, soundcheck, and how we shepherd a room from the platform.',
    course: 'DC205',
  },
  {
    title: 'Counselling Case Notes',
    kind: 'notes',
    pages: 30,
    summary: 'Supervised case work for BH506 — grief, marriage, money, and calling.',
    course: 'BH506',
  },
  {
    title: 'The Local Church Reader',
    kind: 'book',
    pages: 44,
    summary: 'Ecclesiology for people who lead: governance, culture, planting and sending.',
    course: 'BG305',
  },
  {
    title: 'Praying the Psalms — 30 Days',
    kind: 'guide',
    pages: 32,
    summary: 'One psalm a day for a month, with space to write your own prayer.',
    course: null,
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


let addedMaterials = 0;
for (const [i, m] of MATERIALS.entries()) {
  const course = m.course ? await one('SELECT id FROM bible_courses WHERE code = ?', [m.course]) : null;
  const existing = await one('SELECT id FROM bible_materials WHERE title = ?', [m.title]);
  if (existing) {
    await q(
      'UPDATE bible_materials SET course_id = ?, kind = ?, pages = ?, summary = ?, sort_order = ?, is_active = 1 WHERE id = ?',
      [course?.id ?? null, m.kind, m.pages, m.summary, i, existing.id]
    );
  } else {
    await q(
      'INSERT INTO bible_materials (course_id, title, kind, pages, summary, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [course?.id ?? null, m.title, m.kind, m.pages, m.summary, i]
    );
    addedMaterials += 1;
  }
}

const [{ books }] = await q('SELECT COUNT(*) AS books FROM books');
const [{ courses }] = await q('SELECT COUNT(*) AS courses FROM bible_courses');
const [{ materials }] = await q('SELECT COUNT(*) AS materials FROM bible_materials');
console.log(`${addedBooks} books added, ${addedCourses} courses added, ${addedMaterials} materials added.`);
console.log(`Shelf: ${books} titles · ${courses} courses · ${materials} reading materials.`);
process.exit(0);
