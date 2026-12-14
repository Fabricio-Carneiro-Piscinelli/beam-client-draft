import { Router } from 'express';
import type { DraftStudio } from './drafts.service.ts';
import type { DraftStore } from './drafts.store.ts';
import { createDraftSchema, sendMessageSchema } from './drafts.schemas.ts';
import { toDraft } from './drafts.types.ts';
import { NotFoundError } from '../../shared/errors.ts';
import { uploadedImage } from '../attachments/attachments.ts';

export function draftsRouter(studio: DraftStudio, store: DraftStore): Router {
  const router = Router();

  const draftOr404 = (id: string) => {
    const draft = store.get(id);
    if (!draft) throw new NotFoundError('Draft not found.');
    return draft;
  };

  router.get('/', (_request, response) => {
    response.json(store.list().map(toDraft));
  });

  router.post('/', async (request, response) => {
    const body = createDraftSchema.parse(request.body);
    const draft = await studio.createDraft(body);
    response.status(201).json(toDraft(draft));
  });

  router.get('/:id', (request, response) => {
    response.json(toDraft(draftOr404(request.params.id)));
  });

  router.get('/:id/messages', (request, response) => {
    draftOr404(request.params.id);
    response.json(store.listMessages(request.params.id));
  });

  router.post('/:id/messages', async (request, response) => {
    const body = sendMessageSchema.parse(request.body);
    const message = await studio.sendMessage(request.params.id, body.content, body.attachments, body.sketch);
    response.status(201).json(message);
  });

  router.post('/:id/rebuild', async (request, response) => {
    response.status(202).json(toDraft(await studio.rebuildPreview(request.params.id)));
  });

  // Images the client sent (attachments and sketches), for the chat to show thumbnails.
  router.get('/:id/uploads/:name', async (request, response) => {
    const file = uploadedImage(draftOr404(request.params.id).workspace, request.params.name);
    if (!file) throw new NotFoundError('Image not found.');
    response
      .set({
        'Content-Security-Policy': "default-src 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=31536000, immutable',
      })
      .type(file.contentType)
      // The path goes through .draft/; the name was already validated in uploadedImage.
      .sendFile(file.path, { dotfiles: 'allow' });
  });

  router.get('/:id/brief', async (request, response) => {
    response.json(await studio.getBrief(request.params.id));
  });

  return router;
}
