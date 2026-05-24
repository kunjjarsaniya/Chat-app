/**
 * Compresses an image file client-side using Canvas to reduce file size before uploading.
 * 
 * @param {File} file - Original file object.
 * @param {number} maxWidth - Maximum width (default: 1200).
 * @param {number} maxHeight - Maximum height (default: 1200).
 * @param {number} quality - Image quality (0.1 to 1.0, default: 0.75).
 * @returns {Promise<File>} - Resolves with compressed File (or original if not a compressible image).
 */
export const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.75) => {
  return new Promise((resolve) => {
    // Only compress standard image files, skip animated GIFs
    if (!file || !file.type.startsWith('image/') || file.type === 'image/gif') {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Scale maintaining aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        // Add white background for PNG transparency support when converting to JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const originalName = file.name;
            const nameWithoutExtension = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
            const compressedFile = new File([blob], `${nameWithoutExtension}_compressed.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};
