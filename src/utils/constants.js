export const BUCKET = 'library-files';
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // matches the bucket limit in 008_storage_and_realtime.sql
export const APP_VERSION = '1.0.0';
export const ACCEPT = {
  'application/pdf': ['.pdf'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/avif': ['.avif'],
  'image/bmp': ['.bmp']
};
export const SUBJECT_COLORS = ['#4a6fa5', '#c2692e', '#7d9378', '#7b2d3b', '#9a8bb5', '#d6c7a1', '#b5654a', '#7a7d3f'];
export const MAX_FOLDER_DEPTH = 12;
