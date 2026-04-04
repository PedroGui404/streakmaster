import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';
import { Image, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'StreakMaster',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          headerRight: () => {
            return (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 14 }}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/100?img=12' }}
                  style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }}
                />
                <Text style={{ color: Colors[colorScheme ?? 'light'].text, fontWeight: '600' }}>
                  Pedro
                </Text>
              </View>
            );
          },
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Configuracoes',
          tabBarLabel: 'Menu',
          tabBarIcon: ({ color }) => <TabBarIcon name="bars" color={color} />,
        }}
      />
    </Tabs>
  );
}
