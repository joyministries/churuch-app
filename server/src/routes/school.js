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

/** The prospectus. Public so a visitor can see what the school offers. */
router.get('/courses', async (req, res, next) => {
  try {
    const rows = await q(
      `SELECT id, code, title, level, summary, duration, fee_cents, starts_on
         FROM bible_courses
        WHERE is_active = 1
        ORDER BY sort_order, title`
    );
    const [{ enrolled }] = await q(
      `SELECT COUNT(*) AS enrolled FROM bible_registrations WHERE status IN ('accepted','enrolled')`
    );
    return res.json({ courses: rows, enrolled });
  } catch (err) {
    return next(err);
  }
});

/** Ask to join a course. The office reviews and moves the status on. */
router.post(
  '/register',
  optionalAuth,
  audit('school.register', (req) => `course:${req.body?.course_id}`),
  async (req, res, next) => {
    try {
      const courseId = Number(req.body?.course_id);
      const fullName = clean(req.body?.full_name, 120);
      const email = clean(req.body?.email, 160)?.toLowerCase() ?? null;
      const phone = clean(req.body?.phone, 40);
      const ministry = clean(req.body?.ministry, 120);
      const motivation = clean(req.body?.motivation, 500);

      if (!courseId) return res.status(400).json({ error: 'Choose a course.' });
      if (!fullName) return res.status(400).json({ error: 'We need your full name.' });
      if (!email && !phone) return res.status(400).json({ error: 'Leave an email or a phone number so we can reach you.' });

      const course = await one('SELECT id, title FROM bible_courses WHERE id = ? AND is_active = 1', [courseId]);
      if (!course) return res.status(404).json({ error: 'That course is not open for registration.' });

      const duplicate = await one(
        `SELECT id FROM bible_registrations
          WHERE course_id = ? AND (email = ? OR (email IS NULL AND phone = ?))
          LIMIT 1`,
        [courseId, email, phone]
      );
      if (duplicate) return res.status(409).json({ error: 'You are already on the list for this course.' });

      const result = await q(
        `INSERT INTO bible_registrations
           (course_id, user_id, full_name, email, phone, ministry, motivation)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [courseId, req.user?.id ?? null, fullName, email, phone, ministry, motivation]
      );

      return res.status(201).json({
        registration: { id: result.insertId, course: course.title, status: 'pending' },
      });
    } catch (err) {
      return next(err);
    }
  }
);

/** A member's own applications. */
router.get('/registrations', authenticate, async (req, res, next) => {
  try {
    const rows = await q(
      `SELECT r.id, r.status, r.created_at, c.code, c.title, c.level
         FROM bible_registrations r
         JOIN bible_courses c ON c.id = r.course_id
        WHERE r.user_id = ?
        ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

export default router;
