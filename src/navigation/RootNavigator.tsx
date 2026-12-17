import React from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { DefaultTheme, LinkingOptions, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors, space } from '../theme';
import { useSession } from '../store/session';
import { Logo } from '../components/Logo';
import { LoginScreen } from '../screens/LoginScreen';
import { CompleteProfileScreen, EditProfileScreen } from '../screens/ProfileFormScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LearnScreen } from '../screens/LearnScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { DetailScreen } from '../screens/DetailScreen';
import { ReaderScreen } from '../screens/ReaderScreen';
import { PdfScreen } from '../screens/PdfScreen';
import { TestsScreen } from '../screens/TestsScreen';
import { TakeTestScreen } from '../screens/TakeTestScreen';
import { ResultDetailScreen, ResultsScreen } from '../screens/ResultsScreen';
import { SubmissionsScreen } from '../screens/SubmissionsScreen';
import { AssistantScreen } from '../screens/AssistantScreen';
import { AccountScreen } from '../screens/AccountScreen';
import { PlansScreen } from '../screens/PlansScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { TicketsScreen } from '../screens/TicketsScreen';
import { ClassesScreen } from '../screens/ClassesScreen';
import { ExamDetailScreen, ExamsScreen } from '../screens/ExamsScreen';
import { ScreenMotion } from './ScreenMotion';
import { TabBar } from './TabBar';
import { RootParams, TabParams } from './types';

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

const bar = (props: BottomTabBarProps) => <TabBar {...props} />;

function Tabs() {
  return (
    <Tab.Navigator tabBar={bar} screenOptions={{ headerShown: false, animation: 'shift' }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Learn" component={LearnScreen} />
      <Tab.Screen name="Tests" component={TestsScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} options={{ title: 'Ask AI' }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: 'Me' }} />
    </Tab.Navigator>
  );
}

/** In a browser each screen gets an address, so Back and Refresh work. */
const linking: LinkingOptions<RootParams> = {
  prefixes: [],
  enabled: Platform.OS === 'web',
  config: {
    initialRouteName: 'Tabs',
    screens: {
      Login: 'login', CompleteProfile: 'welcome',
      Tabs: { path: '', screens: { Home: '', Learn: 'learn', Tests: 'tests', Assistant: 'ask', Account: 'me' } },
      Library: 'library/:group', Detail: 'item/:kind/:id', Reader: 'read/:kind/:id/:topicId', Pdf: 'pdf', TakeTest: 'test/:id',
      Results: 'results', ResultDetail: { path: 'result', parse: { result: v => JSON.parse(v) }, stringify: { result: v => JSON.stringify(v) } },
      Submissions: 'submissions', Plans: 'plans', Notifications: 'notifications', Tickets: 'help', Classes: 'classes',
      Exams: 'exams', ExamDetail: 'exams/:id', EditProfile: 'profile',
    },
  },
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.bg, card: colors.white, text: colors.ink, border: colors.border } };

const layout = ({ children }: { children: React.ReactElement }) => <ScreenMotion>{children}</ScreenMotion>;

export function RootNavigator() {
  const phase = useSession(x => x.phase);
  const needsProfile = useSession(x => x.user?.profile === false);

  if (phase === 'starting') {
    return (
      <View style={st.splash}>
        <StatusBar barStyle="light-content" />
        <Logo size={72} />
        <ActivityIndicator color={colors.white} style={{ marginTop: space.xxl }} />
      </View>
    );
  }
  return (
    <NavigationContainer theme={theme} linking={linking} documentTitle={{ formatter: () => 'PiVedha' }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }} screenLayout={Platform.OS === 'web' ? layout : undefined}>
        {phase === 'signedOut' ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : needsProfile ? (
          <Stack.Screen name="CompleteProfile" component={CompleteProfileScreen} />
        ) : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Library" component={LibraryScreen} />
            <Stack.Screen name="Detail" component={DetailScreen} />
            <Stack.Screen name="Reader" component={ReaderScreen} />
            <Stack.Screen name="Pdf" component={PdfScreen} />
            <Stack.Screen name="TakeTest" component={TakeTestScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Results" component={ResultsScreen} />
            <Stack.Screen name="ResultDetail" component={ResultDetailScreen} />
            <Stack.Screen name="Submissions" component={SubmissionsScreen} />
            <Stack.Screen name="Plans" component={PlansScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Tickets" component={TicketsScreen} />
            <Stack.Screen name="Classes" component={ClassesScreen} />
            <Stack.Screen name="Exams" component={ExamsScreen} />
            <Stack.Screen name="ExamDetail" component={ExamDetailScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
const st = StyleSheet.create({ splash: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' } });
