import { useState, useEffect, useCallback } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface Colaborador {
  id: string;
  name: string;
  document: string;
  position: string;
  area: string;
  status: 'Activo' | 'Inactivo';
  hasLicense: boolean;
  licenseNumber?: string;
  licenseType?: string;
  licenseExpiration?: string;
  birthDate?: string;
  photoUrl?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  eps?: string;
  arl?: string;
  createdAt?: any;
}

export function useColaboradores() {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'colaboradores'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Colaborador[];
      setColaboradores(data);
      setLoading(false);
    }, (err) => {
      console.error('Error fetching colaboradores:', err);
      setError('Error al cargar colaboradores');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const saveColaborador = async (data: Omit<Colaborador, 'id'>, id?: string, photoFile?: File) => {
    try {
      let finalPhotoUrl = data.photoUrl;

      // Si hay un nuevo archivo, convertirlo a Base64 para guardarlo en la base de datos
      // Esto evita costos de storage y errores de configuración
      if (photoFile) {
        finalPhotoUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(photoFile);
        });
      }

      const cleanData = {
        ...data,
        photoUrl: finalPhotoUrl || '',
        licenseNumber: data.hasLicense ? data.licenseNumber : '',
        licenseType: data.hasLicense ? data.licenseType : '',
        licenseExpiration: data.hasLicense ? data.licenseExpiration : ''
      };

      if (id) {
        await updateDoc(doc(db, 'colaboradores', id), cleanData);
      } else {
        await addDoc(collection(db, 'colaboradores'), {
          ...cleanData,
          createdAt: new Date().toISOString()
        });
      }
      return true;
    } catch (err) {
      console.error('Error saving colaborador:', err);
      throw err;
    }
  };

  const removeColaborador = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'colaboradores', id));
      return true;
    } catch (err) {
      console.error('Error deleting colaborador:', err);
      throw err;
    }
  };

  return {
    colaboradores,
    loading,
    error,
    saveColaborador,
    removeColaborador
  };
}
