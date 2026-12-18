import { BottomTabBar } from 'expo-router/tabs';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { TabIcon, type TabIconName } from '@/design/components';
import { useTheme } from '@/design/theme';
import { touch, type as typeStyles } from '@/design/tokens';
import { MiniBar } from '@/workout/ui/MiniBar';

const tabs: { name: string; title: string; icon: TabIconName }[] = [
  { name: 'index', title: 'Workout', icon: 'workout' },
  { name: 'history', title: 'History', icon: 'history' },
  { name: 'exercises', title: 'Exercises', icon: 'exercises' },
];

export default function TabLayout() {
  const { c } = useTheme();
  return (
    <Tabs
      tabBar={(props) => (
        <View>
          <MiniBar />
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.bg },
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.divider, minHeight: touch.row },
        tabBarLabelStyle: { fontSize: typeStyles.small.fontSize, fontWeight: typeStyles.small.fontWeight },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarAccessibilityLabel: t.title, tabBarIcon: ({ focused }) => <TabIcon name={t.icon} color={focused ? c.text : c.textMuted} /> }}
        />
      ))}
    </Tabs>
  );
}
