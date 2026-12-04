
export const MAX_WASTE_PHOTO_BYTES = 3 * 1024 * 1024;

export const WASTE_PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
]);

export function validateWastePhoto(file) {
  if (!file) throw new Error('Choose a photo first.');

  if (!WASTE_PHOTO_MIME_TYPES.has(file.type)) {
    throw new Error('Unsupported image type. Choose a JPEG, PNG, or WebP image.');
  }

  if (!file.size) {
    throw new Error('The selected image is empty. Choose another photo.');
  }

  if (file.size > MAX_WASTE_PHOTO_BYTES) {
    throw new Error('Image is too large. Choose an image no larger than 3 MB.');
  }
}
