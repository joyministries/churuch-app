import { Router } from 'express';
import { q, one } from '../db/index.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();

const clean = (value, max = 255) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed.slice(0, max) : null;
};

/** The shelf. Public: a visitor can browse before creating an account. */
router.get('/books', async (req, res, next) => {
  try {
    const rows = await q(
      `SELECT id, title, author, blurb, format, price_cents, stock, cover_url
         FROM books
        WHERE is_active = 1
        ORDER BY sort_order, title`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

/**
 * Place an order. The church collects payment at the resource desk, so the
 * order is a request for the office, not a card charge.
 */
router.post(
  '/orders',
  optionalAuth,
  audit('store.order', (req) => `book:${req.body?.book_id}`),
  async (req, res, next) => {
    try {
      const bookId = Number(req.body?.book_id);
      const quantity = Math.min(Math.max(Number(req.body?.quantity) || 1, 1), 10);
      const name = clean(req.body?.customer_name, 120);
      const email = clean(req.body?.customer_email, 160)?.toLowerCase() ?? null;
      const phone = clean(req.body?.customer_phone, 40);
      const note = clean(req.body?.note, 255);

      if (!bookId) return res.status(400).json({ error: 'Choose a book.' });
      if (!name) return res.status(400).json({ error: 'We need a name for the order.' });

      const book = await one('SELECT * FROM books WHERE id = ? AND is_active = 1', [bookId]);
      if (!book) return res.status(404).json({ error: 'That title is no longer on the shelf.' });
      if (book.format !== 'ebook' && book.stock < quantity) {
        return res.status(409).json({ error: 'Not enough copies in stock — the office will be in touch.' });
      }

      const result = await q(
        `INSERT INTO book_orders
           (book_id, user_id, quantity, total_cents, customer_name, customer_email, customer_phone, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [bookId, req.user?.id ?? null, quantity, book.price_cents * quantity, name, email, phone, note]
      );

      if (book.format !== 'ebook') {
        await q('UPDATE books SET stock = GREATEST(stock - ?, 0) WHERE id = ?', [quantity, bookId]);
      }

      return res.status(201).json({
        order: {
          id: result.insertId,
          book_id: bookId,
          title: book.title,
          quantity,
          total_cents: book.price_cents * quantity,
          status: 'requested',
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

/** A member's own orders. */
router.get('/orders', authenticate, async (req, res, next) => {
  try {
    const rows = await q(
      `SELECT o.id, o.quantity, o.total_cents, o.status, o.created_at, b.title, b.format, b.author
         FROM book_orders o
         JOIN books b ON b.id = o.book_id
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

export default router;
