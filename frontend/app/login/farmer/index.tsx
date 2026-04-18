// app/login/farmer.tsx
import ProfileButton from '@/components/profileButton'
import GoBackButton from '@/components/ProfileGoBack'
import ProfileInput from '@/components/profileInput'
import { useAuthStore } from '@/store/authStore'
import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import React, { useEffect, useState } from 'react'
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    View
} from 'react-native'

const FarmerLoginScreen = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  
  const { login, isLoading, error, clearError, isAuthenticated } = useAuthStore();

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/farmer");
    }
  }, [isAuthenticated]);

  const validateEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  const handleSubmit = async () => {
    clearError();
    
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    try {
      await login(email, password);
    } catch (err) {
      Alert.alert("Login Failed", error || "An error occurred");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.main}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Feather name="tractor" size={48} color="#22C55E" />
          </View>
          <Text style={styles.title}>Farmer Portal</Text>
          <Text style={styles.subtitle}>Grow your business with FarmEase</Text>
        </View>

        {/* Form Section */}
        <View style={styles.formContainer}>
          {error && (
            <View style={styles.errorContainer}>
              <Feather name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <ProfileInput
            placeholder="Email"
            type="email"
            value={email}
            onChangeText={setEmail}
          />

          <ProfileInput
            placeholder="Password"
            type="password"
            value={password}
            onChangeText={setPassword}
          />

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#22C55E" />
            </View>
          ) : (
            <ProfileButton text="Sign In" onPress={handleSubmit} />
          )}
        </View>

        {/* Footer Section */}
        <View style={styles.footer}>
          <Text style={styles.signupText}>
            New to FarmEase?{' '}
            <Text 
              style={styles.signupLink} 
              onPress={() => router.push('/farmer-signup')}
            >
              Create Account
            </Text>
          </Text>
          
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <Text 
            style={styles.switchText}
            onPress={() => router.push('/login')}
          >
            Login as Consumer
          </Text>
        </View>
      </View>

      {!isKeyboardVisible && <GoBackButton path="language" />}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  main: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#111827',
    fontFamily: 'Poppins-SemiBold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    fontFamily: 'Poppins-Regular',
    textAlign: 'center',
  },
  formContainer: {
    gap: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    flex: 1,
  },
  forgotPassword: {
    fontSize: 14,
    color: '#22C55E',
    fontFamily: 'Poppins-Medium',
    textAlign: 'right',
    marginTop: -8,
  },
  loadingContainer: {
    paddingVertical: 16,
  },
  footer: {
    gap: 16,
    alignItems: 'center',
  },
  signupText: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    color: '#6B7280',
  },
  signupLink: {
    color: '#22C55E',
    fontWeight: '600',
    fontFamily: 'Poppins-SemiBold',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: 'Poppins-Regular',
  },
  switchText: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'Poppins-Medium',
    textDecorationLine: 'underline',
  },
});

export default FarmerLoginScreen