/**
 * Bundles the draft (src/main.tsx) into a static bundle served in the Studio iframe. JS and fonts go
 * through esbuild; the entry CSS (src/styles.css) goes through Tailwind first, which generates the
 * classes used in the screens and in the Beam DS.
 */
import { realpathSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import tailwindcss from '@tailwindcss/postcss';
import { build, formatMessages, type Message, type Plugin } from 'esbuild';
import postcss from 'postcss';

export type BuildResult = { ok: true } | { ok: false; output: string };

export interface PreviewBuilder {
  build(workspace: string, outDir: string): Promise<BuildResult>;
}

/** The draft's entry CSS, relative to the workspace. It belongs to the Studio (the agent does not edit it). */
export const TAILWIND_ENTRY = path.join('src', 'styles.css');

const ASSET_LOADERS = {
  '.woff2': 'file',
  '.woff': 'file',
  '.ttf': 'file',
  '.png': 'file',
  '.jpg': 'file',
  '.jpeg': 'file',
  '.gif': 'file',
  '.webp': 'file',
  '.svg': 'file',
} as const;

/** Runs Tailwind on the entry CSS; the other .css files (DS fonts) go straight to esbuild. */
function tailwindPlugin(workspace: string): Plugin {
  const root = realpathSync(workspace);
  return {
    name: 'beam-tailwind',
    setup(builder) {
      builder.onLoad({ filter: /\.css$/ }, async (args) => {
        if (path.relative(root, args.path) !== TAILWIND_ENTRY) return undefined;
        try {
          const source = await readFile(args.path, 'utf8');
          const result = await postcss([tailwindcss({ base: root, optimize: true })]).process(source, { from: args.path });
          return { contents: result.css, loader: 'css', resolveDir: path.dirname(args.path) };
        } catch (error) {
          return { errors: [{ text: `Tailwind: ${error instanceof Error ? error.message : String(error)}` }] };
        }
      });
    },
  };
}

export class EsbuildPreviewBuilder implements PreviewBuilder {
  private readonly runtimeNodeModules: string;

  constructor(runtimeNodeModules: string) {
    this.runtimeNodeModules = runtimeNodeModules;
  }

  async build(workspace: string, outDir: string): Promise<BuildResult> {
    await rm(outDir, { recursive: true, force: true });
    try {
      await build({
        absWorkingDir: workspace,
        entryPoints: { app: path.join(workspace, 'src', 'main.tsx') },
        outdir: outDir,
        bundle: true,
        // iife + classic <script>: loads in the sandboxed iframe (opaque origin) without needing CORS.
        format: 'iife',
        platform: 'browser',
        target: 'es2022',
        jsx: 'automatic',
        minify: true,
        legalComments: 'none',
        assetNames: 'assets/[name]-[hash]',
        loader: ASSET_LOADERS,
        define: { 'process.env.NODE_ENV': '"production"' },
        // The workspace has node_modules through a symlink; this covers a missing or broken link.
        nodePaths: [this.runtimeNodeModules],
        plugins: [tailwindPlugin(workspace)],
        logLevel: 'silent',
      });
      return { ok: true };
    } catch (error) {
      const errors = (error as { errors?: Message[] }).errors;
      if (!errors?.length) return { ok: false, output: error instanceof Error ? error.message : String(error) };
      const formatted = await formatMessages(errors.slice(0, 20), { kind: 'error', color: false });
      return { ok: false, output: formatted.join('\n').replaceAll(workspace + path.sep, '') };
    }
  }
}
