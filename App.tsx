import React, { useEffect } from 'react';
import { AppState, StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { Toast } from './src/components/Toast';
import { useNotifications } from './src/store/notifications';
import { useSession } from './src/store/session';

export default function App() {
  const { phase, token, username, start } = useSession();
  useEffect(() => { start(); }, [start]);

  // live notifications while signed in and on screen
  useEffect(() => {
    if (phase !== 'signedIn' || !token || !username) return;
    const n = useNotifications.getState();
    n.load();
    n.connect(token, username);
    const sub = AppState.addEventListener('change', state => { if (state === 'active') useNotifications.getState().load(); });
    return () => { sub.remove(); useNotifications.getState().disconnect(); };
  }, [phase, token, username]);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <View style={{ flex: 1 }}>
        <RootNavigator />
        <Toast />
      </View>
    </SafeAreaProvider>
  );
}
