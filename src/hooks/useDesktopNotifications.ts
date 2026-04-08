import { useEffect, useRef } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

/**
 * Hook que solicita permiso de notificaciones del navegador y muestra
 * una notificación nativa cuando un nuevo usuario solicita acceso al sistema.
 * Solo activo si el usuario actual es Administrador.
 */
export function useDesktopNotifications() {
  const { profile } = useAuth();
  const knownPendingIds = useRef<Set<string>>(new Set());
  const initialized = useRef(false);

  useEffect(() => {
    if (profile?.role !== 'Administrador') return;

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Listen to pending users
    const q = query(collection(db, 'user_profiles'), where('status', '==', 'Pendiente'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docs.forEach((doc) => {
        const id = doc.id;
        const data = doc.data();

        if (!initialized.current) {
          // First load — just record existing pending users without notifying
          knownPendingIds.current.add(id);
          return;
        }

        if (!knownPendingIds.current.has(id)) {
          // New pending user detected — send notification
          knownPendingIds.current.add(id);

          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Nueva solicitud de acceso — HQE SAS', {
              body: `${data.name || data.email} ha solicitado acceso al sistema y está esperando aprobación.`,
              icon: 'https://media.licdn.com/dms/image/v2/C560BAQGOC45Mzy4hLQ/company-logo_200_200/company-logo_200_200/0/1631390465130?e=2147483647&v=beta&t=1IlYNMNNGraDobgXdES-LnVpYfYjL44nnE9Y7P0EUtc',
              badge: 'https://media.licdn.com/dms/image/v2/C560BAQGOC45Mzy4hLQ/company-logo_200_200/company-logo_200_200/0/1631390465130?e=2147483647&v=beta&t=1IlYNMNNGraDobgXdES-LnVpYfYjL44nnE9Y7P0EUtc',
              tag: `pending-user-${id}`,
              requireInteraction: true,
            });
          }
        }
      });

      // After first snapshot, mark as initialized
      initialized.current = true;
    });

    return () => {
      unsubscribe();
      initialized.current = false;
      knownPendingIds.current.clear();
    };
  }, [profile?.role]);
}
