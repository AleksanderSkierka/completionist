export type ProfileImageType =
  | "avatar"
  | "banner";

interface ImageConfiguration {
  width: number;
  height: number;
  maxBytes: number;
  maxDataUrlLength: number;
}

const IMAGE_CONFIG: Record<
  ProfileImageType,
  ImageConfiguration
> = {
  avatar: {
    width: 256,
    height: 256,
    maxBytes: 50 * 1024,
    maxDataUrlLength: 70000,
  },

  banner: {
    width: 1200,
    height: 300,
    maxBytes: 150 * 1024,
    maxDataUrlLength: 210000,
  },
};

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const MAX_SOURCE_SIZE =
  15 * 1024 * 1024;

const MAX_SOURCE_PIXELS =
  40_000_000;

/* =========================================
   VALIDATION
   ========================================= */

function validateImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      "Wybierz obraz JPG, PNG lub WebP."
    );
  }

  if (file.size === 0) {
    throw new Error(
      "Wybrany plik jest pusty."
    );
  }

  if (file.size > MAX_SOURCE_SIZE) {
    throw new Error(
      "Plik nie może przekraczać 15 MB."
    );
  }
}

/* =========================================
   IMAGE LOADING
   ========================================= */

function loadImage(
  file: File
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);

    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);

      reject(
        new Error(
          "Nie udało się odczytać obrazu."
        )
      );
    };

    image.src = url;
  });
}

/* =========================================
   CANVAS ENCODING
   ========================================= */

function canvasToCompressedImage(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      webpBlob => {
        if (webpBlob?.type === "image/webp") {
          resolve(webpBlob);
          return;
        }

        canvas.toBlob(
          jpegBlob => {
            if (jpegBlob?.type === "image/jpeg") {
              resolve(jpegBlob);
              return;
            }

            reject(
              new Error(
                "Nie udało się skompresować obrazu."
              )
            );
          },
          "image/jpeg",
          quality
        );
      },
      "image/webp",
      quality
    );
  });
}

function blobToDataUrl(
  blob: Blob
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(
          new Error(
            "Nie udało się zakodować obrazu."
          )
        );
      }
    };

    reader.onerror = () => {
      reject(
        new Error(
          "Nie udało się odczytać obrazu."
        )
      );
    };

    reader.readAsDataURL(blob);
  });
}

/* =========================================
   IMAGE CROPPING
   ========================================= */

function drawCoverImage(
  image: HTMLImageElement,
  width: number,
  height: number
): HTMLCanvasElement {
  const canvas =
    document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error(
      "Nie udało się przygotować obrazu."
    );
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;

  const scale = Math.max(
    width / sourceWidth,
    height / sourceHeight
  );

  const scaledWidth = sourceWidth * scale;
  const scaledHeight = sourceHeight * scale;

  const offsetX =
    (width - scaledWidth) / 2;

  const offsetY =
    (height - scaledHeight) / 2;

  context.drawImage(
    image,
    offsetX,
    offsetY,
    scaledWidth,
    scaledHeight
  );

  return canvas;
}

/* =========================================
   IMAGE COMPRESSION
   ========================================= */

export async function compressProfileImage(
  file: File,
  type: ProfileImageType
): Promise<string> {
  validateImage(file);

  const config = IMAGE_CONFIG[type];

  const image = await loadImage(file);

  if (
    image.naturalWidth <= 0 ||
    image.naturalHeight <= 0
  ) {
    throw new Error(
      "Obraz ma nieprawidłowe wymiary."
    );
  }

  if (
    image.naturalWidth *
      image.naturalHeight >
    MAX_SOURCE_PIXELS
  ) {
    throw new Error(
      "Rozdzielczość obrazu jest zbyt duża."
    );
  }

  const canvas = drawCoverImage(
    image,
    config.width,
    config.height
  );

  const qualities = [
    0.9,
    0.8,
    0.7,
    0.6,
    0.5,
    0.4,
    0.3,
    0.2,
    0.1,
  ];

  try {
    for (const quality of qualities) {
const blob = await canvasToCompressedImage(
  canvas,
  quality
);

      if (blob.size > config.maxBytes) {
        continue;
      }

      const dataUrl =
        await blobToDataUrl(blob);

      if (
        dataUrl.length <=
        config.maxDataUrlLength
      ) {
        return dataUrl;
      }
    }

    throw new Error(
      "Nie udało się wystarczająco " +
      "zmniejszyć obrazu. Wybierz inny plik."
    );
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/* =========================================
   PUBLIC HELPERS
   ========================================= */

export function compressAvatar(
  file: File
): Promise<string> {
  return compressProfileImage(
    file,
    "avatar"
  );
}

export function compressBanner(
  file: File
): Promise<string> {
  return compressProfileImage(
    file,
    "banner"
  );
}

export function getImageSizeKB(
  dataUrl: string
): number {
  if (!dataUrl) return 0;

  const base64 =
    dataUrl.split(",")[1] ?? "";

  const padding = base64.endsWith("==")
    ? 2
    : base64.endsWith("=")
      ? 1
      : 0;

  const bytes = Math.max(
    0,
    Math.floor(base64.length * 3 / 4) -
      padding
  );

  return Math.round(
    bytes / 1024 * 10
  ) / 10;
}