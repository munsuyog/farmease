import { Stack } from "expo-router";

export default function RootLayout() {

  return <Stack>
    <Stack.Screen name="onboarding" options={{headerShown: false}} />
    <Stack.Screen name="index" options={{headerShown: false}} />
    <Stack.Screen name="products" options={{headerShown: false}} />


  </Stack>;
}
