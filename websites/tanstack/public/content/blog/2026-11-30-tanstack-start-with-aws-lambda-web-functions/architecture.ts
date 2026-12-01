/**
 * Builds the post PNGs from the official AWS Architecture Icons package
 * (Q3 2025) and the TanStack color mark.
 *
 *   npm install sharp
 *   node --experimental-strip-types architecture.ts
 *
 * Outputs, next to this file:
 *   architecture.png
 *   cover-image.png          1000x420
 *   cover-builder-1200x675.png
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const AWS_ICON_ZIP =
  "https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/architecture/approved/architecture-icons/Asset-Package_07312025.49d3aab7f9e6131e51ade8f7c6c8b961ee7d3bb1.zip";

const TANSTACK_LOGO =
  "https://raw.githubusercontent.com/TanStack/tanstack.com/main/public/images/logos/logo-color-600.png";

const ICON_ENTRY = {
  lambda: "Architecture-Service-Icons_07312025/Arch_Compute/64/Arch_AWS-Lambda_64.svg",
  cloudfront:
    "Architecture-Service-Icons_07312025/Arch_Networking-Content-Delivery/64/Arch_Amazon-CloudFront_64.svg",
  s3: "Architecture-Service-Icons_07312025/Arch_Storage/64/Arch_Amazon-Simple-Storage-Service_64.svg",
  users: "Resource-Icons_07312025/Res_General-Icons/Res_48_Dark/Res_Users_48_Dark.svg",
} as const;

type IconName = keyof typeof ICON_ENTRY;

const POST_DIR = path.dirname(fileURLToPath(import.meta.url));

const INK = "#232F3E";
const PAPER = "#FFFFFF";
const LINE = "#FF9900";
const LABEL = "#F2F3F3";
const MUTED = "#D5DBDB";

async function download(url: string, destination: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed ${response.status} ${url}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  writeFileSync(destination, bytes);
}

function unzipEntry(zipPath: string, entry: string): Buffer {
  return execFileSync("unzip", ["-p", zipPath, entry]);
}

async function rasterSvg(svg: Buffer, size: number): Promise<Buffer> {
  return sharp(svg, { density: 300 }).resize(size, size, { fit: "contain" }).png().toBuffer();
}

async function loadIcons(size: number): Promise<Record<IconName, Buffer>> {
  const cacheDir = path.join(tmpdir(), "aws-architecture-icons-07312025");
  mkdirSync(cacheDir, { recursive: true });
  const zipPath = path.join(cacheDir, "asset-package.zip");
  try {
    readFileSync(zipPath);
  } catch {
    await download(AWS_ICON_ZIP, zipPath);
  }

  const icons = {} as Record<IconName, Buffer>;
  const names = Object.keys(ICON_ENTRY) as IconName[];
  for (const name of names) {
    icons[name] = await rasterSvg(unzipEntry(zipPath, ICON_ENTRY[name]), size);
  }
  return icons;
}

async function loadTanStack(size: number): Promise<Buffer> {
  const cacheDir = path.join(tmpdir(), "aws-architecture-icons-07312025");
  mkdirSync(cacheDir, { recursive: true });
  const logoPath = path.join(cacheDir, "tanstack-logo-color-600.png");
  try {
    readFileSync(logoPath);
  } catch {
    await download(TANSTACK_LOGO, logoPath);
  }
  return sharp(logoPath).resize(size, size, { fit: "contain" }).png().toBuffer();
}

function svgCanvas(width: number, height: number, body: string): Buffer {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <style>
    text { font-family: "DejaVu Sans", sans-serif; }
  </style>
  ${body}
</svg>`;
  return Buffer.from(svg);
}

async function renderCover(width: number, height: number, fileName: string): Promise<void> {
  const iconSize = Math.min(Math.round(height * 0.42), Math.round(width * 0.16));
  const icons = await loadIcons(iconSize);
  const tanstack = await loadTanStack(iconSize);
  const row: Buffer[] = [icons.lambda, icons.cloudfront, tanstack, icons.s3];
  const gap = Math.round(iconSize * 0.55);
  const rowWidth = row.length * iconSize + (row.length - 1) * gap;
  const startX = Math.round((width - rowWidth) / 2);
  const y = Math.round((height - iconSize) / 2);

  const composites: sharp.OverlayOptions[] = row.map((input, index) => ({
    input,
    left: startX + index * (iconSize + gap),
    top: y,
  }));

  await sharp({
    create: { width, height, channels: 4, background: PAPER },
  })
    .composite(composites)
    .png()
    .toFile(path.join(POST_DIR, fileName));
}

async function renderArchitecture(): Promise<void> {
  const width = 1600;
  const height = 900;
  const iconSize = 200;
  const icons = await loadIcons(iconSize);

  const viewer = { x: 80, y: 320 };
  const cloudfront = { x: 470, y: 320 };
  const s3 = { x: 1120, y: 90 };
  const lambda = { x: 1120, y: 530 };

  const midY = (box: { y: number }) => box.y + iconSize / 2;
  const right = (box: { x: number }) => box.x + iconSize;
  const left = (box: { x: number }) => box.x;
  const midX = (box: { x: number }) => box.x + iconSize / 2;

  const forkX = 980;
  const viewerMidY = midY(viewer);
  const cloudfrontMidY = midY(cloudfront);
  const s3MidY = midY(s3);
  const lambdaMidY = midY(lambda);
  const caption = (box: { x: number; y: number }, title: string, detail: string) => `
    <text x="${midX(box)}" y="${box.y + iconSize + 44}" fill="${LABEL}" font-size="28" text-anchor="middle">${title}</text>
    <text x="${midX(box)}" y="${box.y + iconSize + 78}" fill="${MUTED}" font-size="22" text-anchor="middle">${detail}</text>`;

  const body = `
    <rect width="${width}" height="${height}" fill="${INK}"/>
    <line x1="${right(viewer) + 8}" y1="${viewerMidY}" x2="${left(cloudfront) - 18}" y2="${cloudfrontMidY}" stroke="${LINE}" stroke-width="4"/>
    <line x1="${right(cloudfront) + 8}" y1="${cloudfrontMidY}" x2="${forkX}" y2="${cloudfrontMidY}" stroke="${LINE}" stroke-width="4"/>
    <line x1="${forkX}" y1="${s3MidY}" x2="${forkX}" y2="${lambdaMidY}" stroke="${LINE}" stroke-width="4"/>
    <line x1="${forkX}" y1="${s3MidY}" x2="${left(s3) - 18}" y2="${s3MidY}" stroke="${LINE}" stroke-width="4"/>
    <line x1="${forkX}" y1="${lambdaMidY}" x2="${left(lambda) - 18}" y2="${lambdaMidY}" stroke="${LINE}" stroke-width="4"/>
    <polygon points="${left(cloudfront) - 4},${cloudfrontMidY - 9} ${left(cloudfront) - 20},${cloudfrontMidY} ${left(cloudfront) - 4},${cloudfrontMidY + 9}" fill="${LINE}"/>
    <polygon points="${left(s3) - 4},${s3MidY - 9} ${left(s3) - 20},${s3MidY} ${left(s3) - 4},${s3MidY + 9}" fill="${LINE}"/>
    <polygon points="${left(lambda) - 4},${lambdaMidY - 9} ${left(lambda) - 20},${lambdaMidY} ${left(lambda) - 4},${lambdaMidY + 9}" fill="${LINE}"/>
    ${caption(viewer, "viewers", "")}
    ${caption(cloudfront, "CloudFront", "")}
    ${caption(s3, "/assets/*", "private S3, OAC")}
    ${caption(lambda, "everything else", "Web Function, OAC")}
  `;

  const base = await sharp(svgCanvas(width, height, body))
    .resize(width, height)
    .png()
    .toBuffer();

  await sharp(base)
    .composite([
      { input: icons.users, left: viewer.x, top: viewer.y },
      { input: icons.cloudfront, left: cloudfront.x, top: cloudfront.y },
      { input: icons.s3, left: s3.x, top: s3.y },
      { input: icons.lambda, left: lambda.x, top: lambda.y },
    ])
    .png()
    .toFile(path.join(POST_DIR, "architecture.png"));
}

async function main(): Promise<void> {
  rmSync(path.join(POST_DIR, "architecture.png"), { force: true });
  await renderCover(1000, 420, "cover-image.png");
  await renderCover(1200, 675, "cover-builder-1200x675.png");
  await renderArchitecture();
}

await main();
