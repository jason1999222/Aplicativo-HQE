import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Sube un archivo a Firebase Storage y retorna la URL de descarga.
 * @param file Archivo a subir
 * @param path Ruta en el bucket (ej: 'colaboradores/perfil.jpg')
 * @returns Promise con la URL de descarga
 */
export async function uploadFile(file: File | Blob, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

/**
 * Extrae la extensión de un archivo
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop() || '';
}
