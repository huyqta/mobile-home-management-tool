import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { emptyData, normalizeData } from './data';

const KEY = 'home-care:v1';
const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => setData(text ? normalizeData(JSON.parse(text)) : emptyData()))
      // Không ghi đè khi đọc lỗi, tránh mất dữ liệu cũ
      .catch((e) => setError(e.message));
  }, []);

  // Chỉ ghi sau khi đã đọc xong (data khác null)
  useEffect(() => {
    if (data) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch((e) => setError(e.message));
  }, [data]);

  const upsert = useCallback((collection, record) => {
    setData((d) => {
      const id = record.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const rest = d[collection].filter((r) => r.id !== record.id);
      return { ...d, [collection]: [...rest, { ...record, id }] };
    });
  }, []);
  const remove = useCallback((collection, id) => {
    setData((d) => ({ ...d, [collection]: d[collection].filter((r) => r.id !== id) }));
  }, []);
  const saveSettings = useCallback((key, value) => {
    setData((d) => ({ ...d, settings: { ...d.settings, [key]: value } }));
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>Lỗi đọc/ghi dữ liệu: {error}</Text>
      </View>
    );
  }
  if (!data) return <ActivityIndicator style={{ flex: 1 }} />;
  return (
    <StoreContext.Provider value={{ data, upsert, remove, saveSettings, replaceAll: setData }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
