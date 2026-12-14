import { Router } from 'express';
import { z } from 'zod';
import { toDraft } from '../drafts/drafts.types.ts';
import type { Publications } from './publication.service.ts';

const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => value || null);

export const publishSchema = z.object({
  slot: z.iso.datetime({ message: 'Pick a slot from the schedule.' }).transform((value) => new Date(value)),
  contact: z.object({
    name: z.string().trim().min(2, 'Enter your name.').max(80, 'Use up to 80 characters.'),
    email: z.string().trim().max(120, 'Use up to 120 characters.').pipe(z.email('Enter a valid email.')),
    phone: optionalText(30).refine((value) => value === null || /^\+?[\d\s().-]{8,}$/.test(value), {
      message: 'Use only digits, spaces, +, -, . and parentheses.',
    }),
  }),
  notes: optionalText(2000, 'Use up to 2,000 characters.'),
});

export function publicationRouter(publications: Publications): Router {
  const router = Router();

  // Free slots. ?draft=<id> includes the slot that draft already has.
  router.get('/scheduling/slots', (request, response) => {
    const draft = typeof request.query.draft === 'string' ? request.query.draft : undefined;
    response.set('Cache-Control', 'no-store').json(publications.slots(draft));
  });

  router.post('/drafts/:id/publication', async (request, response) => {
    const body = publishSchema.parse(request.body);
    const draft = await publications.publish(request.params.id, {
      slot: body.slot,
      contact: body.contact,
      notes: body.notes,
    });
    response.json(toDraft(draft));
  });

  router.get('/drafts/:id/publication', async (request, response) => {
    response.json(await publications.published(request.params.id));
  });

  router.delete('/drafts/:id/meeting', async (request, response) => {
    response.json(toDraft(await publications.cancelMeeting(request.params.id)));
  });

  router.get('/drafts/:id/meeting.ics', (request, response) => {
    const invite = publications.invite(request.params.id);
    response
      .set('Cache-Control', 'no-store')
      .type('text/calendar; charset=utf-8')
      .attachment(invite.filename)
      .send(invite.content);
  });

  return router;
}
