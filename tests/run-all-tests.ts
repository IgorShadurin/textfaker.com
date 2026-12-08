import { spawn } from "node:child_process";

type TestDefinition = {
  command: string;
  args: string[];
  id: string;
};

const tests: TestDefinition[] = [
  { id: "conversation-access", command: "tsx", args: ["--test", "tests/conversation-access.test.ts"] },
  { id: "registration-counter", command: "tsx", args: ["--test", "tests/registration-counter.test.ts"] },
  {
    id: "email-content",
    command: "tsx",
    args: ["--test", "src/lib/server/email-content.test.ts"],
  },
  {
    id: "email-parser",
    command: "node",
    args: ["--test", "src/lib/server/email-reply-parser.test.js"],
  },
  {
    id: "video-gps",
    command: "tsx",
    args: ["--test", "src/lib/video-gps-metadata.test.ts"],
  },
  {
    id: "exif-viewer",
    command: "tsx",
    args: ["--test", "src/lib/exif-viewer.test.ts"],
  },
  {
    id: "icc-profile",
    command: "tsx",
    args: ["--test", "src/lib/icc-profile.test.ts"],
  },
  {
    id: "dpi-ppi",
    command: "tsx",
    args: ["--test", "src/lib/dpi-ppi-metadata.test.ts"],
  },
  {
    id: "cmyk-rgb",
    command: "tsx",
    args: ["--test", "src/lib/cmyk-rgb-detector.test.ts"],
  },
  {
    id: "image-color-picker",
    command: "tsx",
    args: ["--test", "src/lib/image-color-picker.test.ts"],
  },
  {
    id: "color-palette-generator",
    command: "tsx",
    args: ["--test", "src/lib/color-palette-generator.test.ts"],
  },
  {
    id: "average-color-finder",
    command: "tsx",
    args: ["--test", "src/lib/average-color-finder.test.ts"],
  },
  {
    id: "image-histogram-generator",
    command: "tsx",
    args: ["--test", "src/lib/image-histogram-generator.test.ts"],
  },
  {
    id: "image-to-base64-encoder",
    command: "tsx",
    args: ["--test", "src/lib/image-to-base64-encoder.test.ts"],
  },
  {
    id: "image-to-ico-converter",
    command: "tsx",
    args: ["--test", "src/lib/image-to-ico-converter.test.ts"],
  },
  {
    id: "image-format-converter",
    command: "tsx",
    args: ["--test", "src/lib/image-format-converter.test.ts"],
  },
  {
    id: "browser-utility-core",
    command: "tsx",
    args: ["--test", "src/lib/browser-utility-core.test.ts"],
  },
  {
    id: "audio-editor",
    command: "tsx",
    args: ["--test", "src/lib/audio-editor.test.ts"],
  },
  {
    id: "text-analysis",
    command: "tsx",
    args: ["--test", "src/lib/text-analysis.test.ts"],
  },
  {
    id: "text-to-slide-images",
    command: "tsx",
    args: ["--test", "src/lib/text-to-slide-images.test.ts"],
  },
  {
    id: "favicon-app-icon-pack-generator",
    command: "tsx",
    args: ["--test", "src/lib/favicon-app-icon-pack-generator.test.ts"],
  },
  {
    id: "base64-to-image-decoder",
    command: "tsx",
    args: ["--test", "src/lib/base64-to-image-decoder.test.ts"],
  },
  {
    id: "pixel-by-pixel-image-diff",
    command: "tsx",
    args: ["--test", "src/lib/pixel-by-pixel-image-diff.test.ts"],
  },
  {
    id: "image-transparency-checker",
    command: "tsx",
    args: ["--test", "src/lib/image-transparency-checker.test.ts"],
  },
  {
    id: "image-aspect-ratio-calculator",
    command: "tsx",
    args: ["--test", "src/lib/image-aspect-ratio-calculator.test.ts"],
  },
  {
    id: "image-dimensions-checker",
    command: "tsx",
    args: ["--test", "src/lib/image-dimensions-checker.test.ts"],
  },
  {
    id: "print-bleed-border-checker",
    command: "tsx",
    args: ["--test", "src/lib/print-bleed-border-checker.test.ts"],
  },
  {
    id: "scan-border-cropper",
    command: "tsx",
    args: ["--test", "src/lib/scan-border-cropper.test.ts"],
  },
  {
    id: "transparent-margin-trimmer",
    command: "tsx",
    args: ["--test", "src/lib/transparent-margin-trimmer.test.ts"],
  },
  {
    id: "etsy-digital-print-size-checker",
    command: "tsx",
    args: ["--test", "src/lib/etsy-digital-print-size-checker.test.ts"],
  },
  {
    id: "etsy-listing-image-checker",
    command: "tsx",
    args: ["--test", "src/lib/etsy-listing-image-checker.test.ts"],
  },
  {
    id: "srt-to-vtt-converter",
    command: "tsx",
    args: ["--test", "src/lib/srt-to-vtt-converter.test.ts"],
  },
  {
    id: "passport-photo-size-checker",
    command: "tsx",
    args: ["--test", "src/lib/passport-photo-size-checker.test.ts"],
  },
  {
    id: "id-photo-print-sheet-maker",
    command: "tsx",
    args: ["--test", "src/lib/id-photo-print-sheet-maker.test.ts"],
  },
  {
    id: "wallet-photo-sheet-maker",
    command: "tsx",
    args: ["--test", "src/lib/wallet-photo-sheet-maker.test.ts"],
  },
  {
    id: "visa-photo-file-size-checker",
    command: "tsx",
    args: ["--test", "src/lib/visa-photo-file-size-checker.test.ts"],
  },
  {
    id: "animated-image-frame-counter",
    command: "tsx",
    args: ["--test", "src/lib/animated-image-frame-counter.test.ts"],
  },
  {
    id: "gif-webp-apng-frame-extractor",
    command: "tsx",
    args: ["--test", "src/lib/gif-webp-apng-frame-extractor.test.ts"],
  },
  {
    id: "qr-code-decoder",
    command: "tsx",
    args: ["--test", "src/lib/qr-code-decoder.test.ts"],
  },
  {
    id: "barcode-reader",
    command: "tsx",
    args: ["--test", "src/lib/barcode-reader.test.ts"],
  },
  {
    id: "data-matrix-reader",
    command: "tsx",
    args: ["--test", "src/lib/data-matrix-reader.test.ts"],
  },
  {
    id: "qr-code-generator",
    command: "tsx",
    args: ["--test", "src/lib/qr-code-generator.test.ts"],
  },
  {
    id: "image-to-video-maker",
    command: "tsx",
    args: ["--test", "src/lib/image-to-video-maker.test.ts"],
  },
  {
    id: "instagram-grid-splitter",
    command: "tsx",
    args: ["--test", "src/lib/instagram-grid-splitter.test.ts"],
  },
  {
    id: "instagram-4-5-feed-crop-preview",
    command: "tsx",
    args: ["--test", "src/lib/instagram-4-5-feed-crop-preview.test.ts"],
  },
  {
    id: "instagram-carousel-panorama-splitter",
    command: "tsx",
    args: ["--test", "src/lib/instagram-carousel-panorama-splitter.test.ts"],
  },
  {
    id: "photo-collage-maker",
    command: "tsx",
    args: ["--test", "src/lib/photo-collage-maker.test.ts"],
  },
  {
    id: "photo-border-maker",
    command: "tsx",
    args: ["--test", "src/lib/photo-border-maker.test.ts"],
  },
  {
    id: "photo-contact-sheet-maker",
    command: "tsx",
    args: ["--test", "src/lib/photo-contact-sheet-maker.test.ts"],
  },
  {
    id: "perceptual-hash-generator",
    command: "tsx",
    args: ["--test", "src/lib/perceptual-hash-generator.test.ts"],
  },
  {
    id: "image-hash-compare",
    command: "tsx",
    args: ["--test", "src/lib/image-hash-compare.test.ts"],
  },
  {
    id: "alpha-channel-extractor",
    command: "tsx",
    args: ["--test", "src/lib/alpha-channel-extractor.test.ts"],
  },
  {
    id: "remove-alpha-channel",
    command: "tsx",
    args: ["--test", "src/lib/remove-alpha-channel.test.ts"],
  },
  {
    id: "dominant-colors-extractor",
    command: "tsx",
    args: ["--test", "src/lib/dominant-colors-extractor.test.ts"],
  },
  {
    id: "png-lossless-optimizer",
    command: "tsx",
    args: ["--test", "src/lib/png-lossless-optimizer.test.ts"],
  },
  {
    id: "jpeg-quality-slider-compressor",
    command: "tsx",
    args: ["--test", "src/lib/jpeg-quality-slider-compressor.test.ts"],
  },
  {
    id: "svg-optimizer",
    command: "tsx",
    args: ["--test", "src/lib/svg-optimizer.test.ts"],
  },
  {
    id: "svg-color-extractor-replacer",
    command: "tsx",
    args: ["--test", "src/lib/svg-color-extractor-replacer.test.ts"],
  },
  {
    id: "svg-metadata-remover",
    command: "tsx",
    args: ["--test", "src/lib/svg-metadata-remover.test.ts"],
  },
  {
    id: "rotate-image-90-180-270",
    command: "tsx",
    args: ["--test", "src/lib/rotate-image-90-180-270.test.ts"],
  },
  {
    id: "flip-image-horizontal-vertical",
    command: "tsx",
    args: ["--test", "src/lib/flip-image-horizontal-vertical.test.ts"],
  },
  {
    id: "auto-orient-image",
    command: "tsx",
    args: ["--test", "src/lib/auto-orient-image.test.ts"],
  },
  {
    id: "grayscale-converter",
    command: "tsx",
    args: ["--test", "src/lib/grayscale-converter.test.ts"],
  },
  {
    id: "social-image-size",
    command: "tsx",
    args: ["--test", "src/lib/social-image-size.test.ts"],
  },
  {
    id: "open-graph-image",
    command: "tsx",
    args: ["--test", "src/lib/open-graph-image.test.ts"],
  },
  {
    id: "target-image-compressor",
    command: "tsx",
    args: ["--test", "src/lib/target-image-compressor.test.ts"],
  },
  {
    id: "exif-remover",
    command: "tsx",
    args: ["--test", "src/lib/exif-remover.test.ts"],
  },
  {
    id: "remove-gps-from-photo",
    command: "tsx",
    args: ["--test", "src/lib/remove-gps-from-photo.test.ts"],
  },
  {
    id: "remove-gps-from-video",
    command: "tsx",
    args: ["--test", "src/lib/remove-gps-from-video.test.ts"],
  },
  {
    id: "remove-camera-serial-model-from-photo",
    command: "tsx",
    args: ["--test", "src/lib/remove-camera-serial-model-from-photo.test.ts"],
  },
  {
    id: "verification-checker",
    command: "tsx",
    args: ["--test", "src/lib/verification-checker.test.ts"],
  },
];

function usage(message?: string): never {
  if (message) {
    console.error(`Error: ${message}`);
  }

  console.error(
    [
      "Usage: tsx tests/run-all-tests.ts [options]",
      "   or: npm exec tsx -- tests/run-all-tests.ts [options]",
      "",
      "Options:",
      "  --only <id>       Run one test id. Can be repeated.",
      "  --list            Print available test ids.",
      "",
      "Available ids:",
      ...tests.map((test) => `  - ${test.id}`),
    ].join("\n")
  );
  process.exit(message ? 1 : 0);
}

function parseArgs(argv: string[]) {
  const only = new Set<string>();

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--help" || arg === "-h") usage();
    if (arg === "--list") {
      console.log(tests.map((test) => test.id).join("\n"));
      process.exit(0);
    }

    if (arg !== "--only") {
      usage(`Unknown option: ${arg}`);
    }

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      usage("--only requires a test id.");
    }
    index += 1;
    for (const value of next.split(",")) {
      const trimmed = value.trim();
      if (trimmed) {
        only.add(trimmed);
      }
    }
  }

  return { only };
}

async function main() {
  const { only } = parseArgs(process.argv.slice(2));
  const selected =
    only.size > 0 ? tests.filter((test) => only.has(test.id)) : tests;

  if (selected.length !== (only.size > 0 ? only.size : tests.length)) {
    const found = new Set(selected.map((test) => test.id));
    const missing = Array.from(only).filter((id) => !found.has(id));
    usage(`Unknown test id: ${missing.join(", ")}`);
  }

  for (const test of selected) {
    console.log(`\n> ${test.id}`);
    console.log(`$ ${test.command} ${test.args.join(" ")}`);
    await runTest(test);
  }
}

async function runTest(test: TestDefinition) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(test.command, test.args, {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new Error(
          `Test "${test.id}" failed with exit code ${code ?? "unknown"}.`
        )
      );
    });
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
