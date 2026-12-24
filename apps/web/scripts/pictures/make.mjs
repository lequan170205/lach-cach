/**
 * Takes the pictures of all products, from the same 3D models that the shop
 * shows:
 *
 *   node scripts/pictures/make.mjs [part of a file name...]
 *
 * Needs a Python with Blender (`pip install bpy`) in $BLENDER_PYTHON and with
 * Pillow. The results are committed, so this only runs again when a product or a
 * model changes, and then only for pictures that became different. Why it works
 * like this is in docs/adr/0014-real-kits.md.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';

const python = process.env.BLENDER_PYTHON ?? 'python3';
const only = process.argv.slice(2);
const web = join(import.meta.dirname, '../..');
const pictures = join(web, 'public/pictures');
const list = join(web, 'src/features/catalog/art/pictures.json');
const work = mkdtempSync(join(tmpdir(), 'pictures-'));

const bundle = async (entry, format) => {
  const result = await build({
    entryPoints: [join(import.meta.dirname, entry)],
    ...{ bundle: true, write: false, format },
    tsconfig: join(web, 'tsconfig.json'),
  });
  return result.outputFiles[0].text;
};

const { jobs } = await import(
  `data:text/javascript;base64,${Buffer.from(await bundle('jobs.ts', 'esm')).toString('base64')}`
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<canvas></canvas>');
await page.addScriptTag({ content: await bundle('stage.ts', 'iife') });
const font = readFileSync(join(web, 'public/fonts/open-gorton-bold.otf'));
await page.evaluate(
  (url) => window.stage.font(url),
  `data:font/otf;base64,${font.toString('base64')}`,
);

/** Raise it when render.py makes pictures that look different. */
const LOOK = 1;
const manifest = only.length
  ? JSON.parse(readFileSync(list, 'utf8'))
  : { products: {}, builds: {}, layers: {} };
const waiting = [];
mkdirSync(pictures, { recursive: true });
const versions = existsSync(list) ? knownVersions() : {};

const wanted = jobs.filter(
  ({ file }) => only.length === 0 || only.some((part) => file.includes(part)),
);
for (const job of wanted) {
  const { file, scene, widths, list: name, key, detail } = job;
  const { model, camera } = await page.evaluate(
    (each) => window.stage.pack(each),
    scene,
  );
  const { small, floating, cropped } = job;
  const settings = {
    ...{ camera, aspect: scene.aspect, widths, small, floating, cropped },
  };
  const version = createHash('sha256')
    .update(`look ${LOOK}`)
    .update(model)
    .update(JSON.stringify(settings))
    .digest('hex')
    .slice(0, 8);

  const files = widths.map((width) => join(pictures, `${file}-${width}.webp`));
  const isNew = versions[file] !== version || !files.every(existsSync);
  if (isNew) {
    const path = join(work, `${file}.glb`);
    writeFileSync(path, Buffer.from(model, 'base64'));
    waiting.push({
      ...{ ...settings, model: path, width: widths.at(-1), files },
      ...{ file, version, picture: join(work, `${file}.png`) },
    });
  }
  const group =
    name === 'products' ? (manifest.products[key[0]] ??= {}) : manifest[name];
  const entry = (group[key.at(-1)] ??= {});
  if (detail) (entry.details ??= {})[detail] = version;
  else Object.assign(entry, { file, version });
}
await browser.close();

console.log(`${waiting.length} of ${wanted.length} pictures to take`);
if (waiting.length > 0) {
  const plan = join(work, 'jobs.json');
  writeFileSync(plan, JSON.stringify(waiting));
  await run(python, [join(import.meta.dirname, 'render.py'), plan]);
}
if (only.length === 0) removeOthers();
writeFileSync(list, `${JSON.stringify(manifest, null, 2)}\n`);
rmSync(work, { recursive: true });

/** The version of each picture is in the file that was made with it. */
function knownVersions() {
  const path = join(pictures, 'versions.json');
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

/** Pictures of products and colours that are gone. */
function removeOthers() {
  const names = new Set(
    jobs.flatMap(({ file, widths }) =>
      widths.map((width) => `${file}-${width}.webp`),
    ),
  );
  for (const name of readdirSync(pictures)) {
    if (name.endsWith('.webp') && !names.has(name)) {
      rmSync(join(pictures, name));
    }
  }
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    child.stdout.on('data', (data) => {
      for (const line of String(data).split('\n')) {
        if (line.startsWith('made')) console.log(line);
      }
    });
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} failed`)),
    );
  });
}
