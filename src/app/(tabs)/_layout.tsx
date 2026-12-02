import { useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radii, spacing } from '../../shared/ui/theme';

/**
 * Persistent app shell.
 *
 * Only top-level destinations live in this group. Secondary flows are pushed
 * above the tab navigator so they keep focus and hide the tab bar.
 */
export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: styles.headerTitle,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarItemStyle: styles.tabItem,
        tabBarLabel: ({ children, color, focused }) => (
          <View style={styles.tabLabelWrap}>
            <Text style={[styles.tabLabel, { color }]}>{children}</Text>
            <View
              style={[styles.tabIndicator, !focused && styles.tabIndicatorIdle]}
            />
          </View>
        ),
        tabBarStyle: [
          styles.tabBar,
          {
            height: 64 + insets.bottom,
            paddingBottom: insets.bottom,
            paddingTop: 8,
          },
        ],
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          tabBarAccessibilityLabel: 'Inicio',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              color={color as string}
              size={22}
              source={focused ? 'home-variant' : 'home-variant-outline'}
            />
          ),
          title: 'Inicio',
        }}
      />
      <Tabs.Screen
        name="routines/index"
        options={{
          headerRight: () => (
            <Button
              accessibilityLabel="Crear una rutina"
              compact
              contentStyle={styles.headerActionContent}
              icon="plus"
              mode="text"
              onPress={() => router.push('/routines/new')}
              style={styles.headerAction}
            >
              Nueva
            </Button>
          ),
          tabBarAccessibilityLabel: 'Rutinas',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              color={color as string}
              size={22}
              source={focused ? 'clipboard-list' : 'clipboard-list-outline'}
            />
          ),
          title: 'Rutinas',
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          tabBarAccessibilityLabel: 'Progreso',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              color={color as string}
              size={22}
              source={focused ? 'chart-line' : 'chart-line-variant'}
            />
          ),
          title: 'Progreso',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarAccessibilityLabel: 'Perfil',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              color={color as string}
              size={22}
              source={focused ? 'account-circle' : 'account-circle-outline'}
            />
          ),
          title: 'Perfil',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontWeight: 'normal',
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 0,
    borderRadius: radii.xl,
    elevation: 4,
    marginBottom: spacing.sm,
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.xs,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  tabItem: {
    paddingVertical: 0,
  },
  tabLabelWrap: {
    alignItems: 'center',
    gap: 2,
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 15,
  },
  tabIndicator: {
    backgroundColor: colors.primary,
    borderRadius: 2,
    height: 3,
    width: 22,
  },
  tabIndicatorIdle: {
    backgroundColor: 'transparent',
  },
  headerAction: {
    marginRight: spacing.xs,
    borderRadius: radii.pill,
  },
  headerActionContent: {
    minHeight: 44,
  },
});
