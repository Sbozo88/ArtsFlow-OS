import { useState, useEffect } from 'react';
import { repertoireRepository } from '../repositories/repertoireRepository';
import { useAuth } from '../contexts/AuthContext';
import type { Repertoire } from '../types';
import { query, where, onSnapshot } from 'firebase/firestore';

export const useGroupRepertoire = (groupId?: string) => {
  const [repertoire, setRepertoire] = useState<Repertoire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { organisationId } = useAuth();

  useEffect(() => {
    if (!organisationId || !groupId) {
      return;
    }

    const q = query(
      repertoireRepository.getCollection(),
      where('organisationId', '==', organisationId),
      where('groupId', '==', groupId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .map(doc => doc.data() as Repertoire)
        .filter(d => d.status !== 'deleted');
      setRepertoire(data);
      setLoading(false);
    }, (err) => {
      console.error('Error fetching group repertoire:', err);
      setError(err.message);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [organisationId, groupId]);

  return { repertoire, loading, error };
};
