import multer from 'multer';

const storage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'), false);
};

const mediaFilter = (req, file, cb) => {
  const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const videoTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo'];
  const audioTypes = ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/mp4'];
  const allAllowed = [...imageTypes, ...videoTypes, ...audioTypes];
  if (allAllowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Only image, video, and audio files are allowed'), false);
};

export const uploadAvatar = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

export const uploadMedia = multer({
  storage,
  fileFilter: mediaFilter,
  limits: { fileSize: 64 * 1024 * 1024 }
});
