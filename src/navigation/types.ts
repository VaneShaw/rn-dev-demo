import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { ToolId } from '../features/developerTools';

export type MainTabParamList = {
  Home: undefined;
  ReplayLab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  ToolDetail: { toolId: ToolId };
};

export type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;
