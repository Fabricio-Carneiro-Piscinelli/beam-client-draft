import { z } from 'zod';
import { MAX_ATTACHMENTS, MAX_SKETCH_REGIONS } from '@beam/contracts';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const createDraftSchema = z.object({
  name: z.string().trim().min(3, 'Use a name with at least 3 characters.').max(80),
  client: optionalText(80),
  initialPrompt: optionalText(8000),
});

export const attachmentSchema = z.object({
  name: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  // Base64 of up to 5 MB; the decoded size is checked in attachments.ts.
  data: z.string().min(1).max(7_000_000),
});


const text = (max: number) => z.string().trim().min(1).max(max);
const percent = z.number().min(0).max(100);

export const sketchSchema = z.object({
  image: attachmentSchema,
  screen: z.object({ id: text(80), title: text(120) }).nullable(),
  viewport: z.object({ width: z.number().int().min(1).max(10_000), height: z.number().int().min(1).max(10_000) }),
  regions: z
    .array(
      z.object({
        number: z.number().int().min(1).max(MAX_SKETCH_REGIONS),
        x: percent,
        y: percent,
        width: percent,
        height: percent,
        anchors: z.array(text(160)).max(8),
      }),
    )
    .min(1, 'Sketch at least one area.')
    .max(MAX_SKETCH_REGIONS),
});

export const sendMessageSchema = z
  .object({
    content: z.string().max(8000).default(''),
    attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS).default([]),
    sketch: sketchSchema.optional(),
  })
  .refine((body) => body.content.trim() || body.attachments.length > 0 || body.sketch, {
    message: 'Send some text, a file or a sketch.',
  });
