/**
 * Read a file as a base64 data URL string
 */
export function readFileAsString(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (file) {
      const reader = new FileReader();

      reader.addEventListener('load', () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          resolve('');
        }
      });

      reader.addEventListener('error', () => {
        reject(new Error('Failed to read file'));
      });

      reader.readAsDataURL(file);
    } else {
      resolve('');
    }
  });
}
