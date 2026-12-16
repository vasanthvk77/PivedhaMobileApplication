import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Kind } from '../lib/resources';

export type TabParams = { Home: undefined; Learn: undefined; Tests: undefined; Assistant: undefined; Account: undefined };
export type LibraryGroup = 'notes' | 'ebooks' | 'syllabus' | 'reference' | 'chapter' | 'previous';
export type RootParams = {
  Login: undefined;
  CompleteProfile: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  Library: { group: LibraryGroup; kind?: 'qp' | 'ak' };
  Detail: { kind: Kind; id: string };
  Reader: { kind: Kind; id: string; topicId: string };
  Pdf: { title: string; url: string; trackPath?: string };
  TakeTest: { id: string };
  Results: undefined;
  ResultDetail: { result: any };
  Submissions: undefined;
  Plans: { tab?: 'plans' | 'credits' | 'mine' } | undefined;
  Notifications: undefined;
  Tickets: undefined;
  Classes: undefined;
  Exams: undefined;
  ExamDetail: { id: string };
  EditProfile: undefined;
};
export type Nav = NativeStackNavigationProp<RootParams>;
export type ScreenProps<K extends keyof RootParams> = NativeStackScreenProps<RootParams, K>;
export const useNav = () => useNavigation<Nav>();
