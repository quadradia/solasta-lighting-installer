import { Tabs } from 'expo-router'
import { colors } from '@/ui/theme'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 60 },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 15, fontWeight: '600' },
        tabBarItemStyle: { justifyContent: 'center' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'My jobs', tabBarLabel: 'Jobs' }} />
      <Tabs.Screen name="pay" options={{ title: 'My pay', tabBarLabel: 'Pay' }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarLabel: 'Me' }} />
    </Tabs>
  )
}
