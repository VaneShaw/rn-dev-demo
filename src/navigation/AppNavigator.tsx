import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { getToolDefinition } from '../features/developerTools';
import DeveloperToolDetailScreen from '../screens/DeveloperToolDetailScreen';
import DeveloperToolsHomeScreen from '../screens/DeveloperToolsHomeScreen';
import RequestReplayScreen from '../screens/RequestReplayScreen';
import type { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
  },
};

function MainTabNavigator(): React.JSX.Element {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0F172A',
        tabBarInactiveTintColor: '#667085',
        tabBarStyle: {
          height: 64,
          paddingTop: 8,
          paddingBottom: 8,
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700',
        },
      }}>
      <Tab.Screen
        name="Home"
        component={DeveloperToolsHomeScreen}
        options={{
          title: '首页',
          tabBarLabel: '首页',
        }}
      />
      <Tab.Screen
        name="ReplayLab"
        component={RequestReplayScreen}
        options={{
          title: '接口',
          tabBarLabel: '接口',
        }}
      />
    </Tab.Navigator>
  );
}

function AppNavigator(): React.JSX.Element {
  return (
    <NavigationContainer theme={navigationTheme}>
      <RootStack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: '#F3F5F8' },
        }}>
        <RootStack.Screen
          name="MainTabs"
          component={MainTabNavigator}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="ToolDetail"
          component={DeveloperToolDetailScreen}
          options={({ route }) => ({
            headerShown: true,
            headerTitle:
              getToolDefinition(route.params.toolId)?.title ?? '工具详情',
            headerBackTitle: '返回',
            headerShadowVisible: false,
          })}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

export default AppNavigator;
