import { v2 as cloudinary } from "cloudinary";
import type { UploadApiResponse } from "cloudinary";
import type { AppConfig } from "./config.js";
import { ServiceUnavailableError, ValidationError } from "./errors.js";

/** Cloudinary configuration and server-side validation for uploaded media. */

export function storageConfigured(config: AppConfig): boolean {
  return config.storage !== null;
}

function configureCloudinary(config: AppConfig): void {
  if (!config.storage) {
    throw new ServiceUnavailableError("Image storage is not configured.");
  }
  cloudinary.config({
    cloud_name: config.storage.cloudName,
    api_key: config.storage.apiKey,
    api_secret: config.storage.apiSecret,
    secure: true,
  });
}

export function validateImageBuffer(config: AppConfig, mimeType: string, buffer: Buffer): void {
  if (!config.upload.allowedMime.includes(mimeType)) {
    throw new ValidationError("Only JPEG, PNG, WebP and AVIF images are allowed");
  }
  if (buffer.length === 0 || buffer.length > config.upload.maxBytes) {
    throw new ValidationError(`Image must be between 1 byte and ${Math.floor(config.upload.maxBytes / (1024 * 1024))} MB`);
  }

  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";
  const isAvif =
    buffer.length >= 12 &&
    buffer.toString("ascii", 4, 8) === "ftyp" &&
    ["avif", "avis"].includes(buffer.toString("ascii", 8, 12));
  const matchesMime =
    (mimeType === "image/jpeg" && isJpeg) ||
    (mimeType === "image/png" && isPng) ||
    (mimeType === "image/webp" && isWebp) ||
    (mimeType === "image/avif" && isAvif);
  if (!matchesMime) {
    throw new ValidationError("The uploaded file contents do not match an allowed image type");
  }
}

/** Validates the actual bytes and streams the image to Cloudinary server-side. */
export async function uploadImage(
  config: AppConfig,
  buffer: Buffer,
  mimeType: string,
): Promise<UploadApiResponse> {
  validateImageBuffer(config, mimeType, buffer);
  configureCloudinary(config);

  try {
    return await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: config.storage!.folder,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
        },
        (error, result) => {
          if (error) reject(error);
          else if (result) resolve(result);
          else reject(new Error("Cloudinary returned no upload result"));
        },
      );
      upload.end(buffer);
    });
  } catch (error) {
    console.error("[storage] Cloudinary upload failed:", error instanceof Error ? error.message : "unknown error");
    throw new ServiceUnavailableError("Could not upload the image. Please try again.");
  }
}

/** Admin-facing delete (used when a media asset is removed from the library). */
export async function destroyAsset(config: AppConfig, publicId: string): Promise<void> {
  if (!config.storage) {
    throw new ServiceUnavailableError("Image storage is not configured.");
  }
  configureCloudinary(config);
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("[storage] Cloudinary destroy failed:", (error as Error).message);
    throw new ServiceUnavailableError("Could not delete the image from storage. Please try again.");
  }
}
