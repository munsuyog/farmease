// app/onboarding/farmer.tsx
import { farmerProfileAPI } from '@/api/profileApi'
import ProfileInput from '@/components/profileInput'
import { useAuthStore } from '@/store/authStore'
import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native'

const FarmerOnboardingScreen = () => {
  const router = useRouter()
  const { user } = useAuthStore()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  
  // Step 1: Farm Details
  const [farmName, setFarmName] = useState('')
  const [farmSize, setFarmSize] = useState('')
  const [farmType, setFarmType] = useState<'organic' | 'conventional' | 'mixed'>('conventional')
  
  // Step 2: Location
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  
  // Step 3: Bank Details (Optional)
  const [accountHolder, setAccountHolder] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [bankName, setBankName] = useState('')

  const validateStep1 = () => {
    if (!farmName.trim()) {
      Alert.alert('Error', 'Please enter your farm name')
      return false
    }
    if (!farmSize.trim() || isNaN(Number(farmSize))) {
      Alert.alert('Error', 'Please enter a valid farm size in acres')
      return false
    }
    return true
  }

  const validateStep2 = () => {
    if (!address.trim() || !city.trim() || !state.trim() || !pincode.trim()) {
      Alert.alert('Error', 'Please fill in all location fields')
      return false
    }
    if (pincode.length !== 6 || isNaN(Number(pincode))) {
      Alert.alert('Error', 'Please enter a valid 6-digit pincode')
      return false
    }
    return true
  }

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return
    if (currentStep === 2 && !validateStep2()) return
    
    setCurrentStep(prev => prev + 1)
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
    } else {
      router.back()
    }
  }

  const handleSubmit = async () => {
    try {
      setIsLoading(true)
      
      const profileData = {
        farmDetails: {
          farmName,
          farmSize: parseFloat(farmSize),
          farmType,
          address: {
            street: address,
            city,
            state,
            pincode,
            country: 'India'
          },
          ...(latitude && longitude && {
            coordinates: {
              latitude: parseFloat(latitude),
              longitude: parseFloat(longitude)
            }
          })
        },
        ...(accountNumber && {
          bankDetails: {
            accountHolderName: accountHolder,
            accountNumber,
            ifscCode,
            bankName
          }
        })
      }

      await farmerProfileAPI.updateProfile(profileData)
      
      Alert.alert(
        'Success',
        'Profile setup complete! You can now start adding products.',
        [{ text: 'OK', onPress: () => router.replace('/farmer') }]
      )
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Feather name="home" size={40} color="#22C55E" />
        <Text style={styles.stepTitle}>Tell us about your farm</Text>
        <Text style={styles.stepSubtitle}>
          Help buyers discover your products
        </Text>
      </View>

      <View style={styles.formSection}>
        <ProfileInput
          placeholder="Farm Name"
          value={farmName}
          onChangeText={setFarmName}
        />

        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Farm Size (in acres)</Text>
          <ProfileInput
            placeholder="e.g., 5.5"
            value={farmSize}
            onChangeText={setFarmSize}
            keyboardType="decimal-pad"
          />
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Farm Type</Text>
          <View style={styles.radioGroup}>
            {[
              { value: 'organic', label: 'Organic', icon: 'leaf' },
              { value: 'conventional', label: 'Conventional', icon: 'home' },
              { value: 'mixed', label: 'Mixed', icon: 'layers' }
            ].map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.radioButton,
                  farmType === option.value && styles.radioButtonActive
                ]}
                onPress={() => setFarmType(option.value as any)}
              >
                <Feather
                  name={option.icon as any}
                  size={20}
                  color={farmType === option.value ? '#FFFFFF' : '#6B7280'}
                />
                <Text
                  style={[
                    styles.radioLabel,
                    farmType === option.value && styles.radioLabelActive
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  )

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Feather name="map-pin" size={40} color="#22C55E" />
        <Text style={styles.stepTitle}>Where is your farm?</Text>
        <Text style={styles.stepSubtitle}>
          This helps buyers find you easily
        </Text>
      </View>

      <View style={styles.formSection}>
        <ProfileInput
          placeholder="Full Address"
          value={address}
          onChangeText={setAddress}
          multiline
        />

        <View style={styles.row}>
          <View style={styles.halfInput}>
            <ProfileInput
              placeholder="City"
              value={city}
              onChangeText={setCity}
            />
          </View>
          <View style={styles.halfInput}>
            <ProfileInput
              placeholder="State"
              value={state}
              onChangeText={setState}
            />
          </View>
        </View>

        <ProfileInput
          placeholder="Pincode"
          value={pincode}
          onChangeText={setPincode}
          keyboardType="number-pad"
          maxLength={6}
        />

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Optional</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.row}>
          <View style={styles.halfInput}>
            <ProfileInput
              placeholder="Latitude"
              value={latitude}
              onChangeText={setLatitude}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.halfInput}>
            <ProfileInput
              placeholder="Longitude"
              value={longitude}
              onChangeText={setLongitude}
              keyboardType="decimal-pad"
            />
          </View>
        </View>
      </View>
    </View>
  )

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Feather name="credit-card" size={40} color="#22C55E" />
        <Text style={styles.stepTitle}>Bank Details</Text>
        <Text style={styles.stepSubtitle}>
          For receiving payments (can be added later)
        </Text>
      </View>

      <View style={styles.formSection}>
        <ProfileInput
          placeholder="Account Holder Name"
          value={accountHolder}
          onChangeText={setAccountHolder}
        />

        <ProfileInput
          placeholder="Account Number"
          value={accountNumber}
          onChangeText={setAccountNumber}
          keyboardType="number-pad"
        />

        <ProfileInput
          placeholder="IFSC Code"
          value={ifscCode}
          onChangeText={setIfscCode}
          autoCapitalize="characters"
        />

        <ProfileInput
          placeholder="Bank Name"
          value={bankName}
          onChangeText={setBankName}
        />

        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSubmit}
        >
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </View>
  )

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          {[1, 2, 3].map((step) => (
            <View key={step} style={styles.progressItem}>
              <View
                style={[
                  styles.progressDot,
                  currentStep >= step && styles.progressDotActive
                ]}
              >
                {currentStep > step ? (
                  <Feather name="check" size={12} color="#FFFFFF" />
                ) : (
                  <Text style={styles.progressNumber}>{step}</Text>
                )}
              </View>
              {step < 3 && (
                <View
                  style={[
                    styles.progressLine,
                    currentStep > step && styles.progressLineActive
                  ]}
                />
              )}
            </View>
          ))}
        </View>

        {/* Step Content */}
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}

        {/* Navigation Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
          >
            <Feather name="arrow-left" size={20} color="#6B7280" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          {isLoading ? (
            <ActivityIndicator size="large" color="#22C55E" />
          ) : currentStep < 3 ? (
            <TouchableOpacity
              style={styles.nextButton}
              onPress={handleNext}
            >
              <Text style={styles.nextText}>Next</Text>
              <Feather name="arrow-right" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.nextButton}
              onPress={handleSubmit}
            >
              <Text style={styles.nextText}>Complete Setup</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  progressItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotActive: {
    backgroundColor: '#22C55E',
  },
  progressNumber: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#9CA3AF',
  },
  progressLine: {
    width: 60,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 4,
  },
  progressLineActive: {
    backgroundColor: '#22C55E',
  },
  stepContainer: {
    marginBottom: 32,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  stepTitle: {
    fontSize: 24,
    fontFamily: 'Poppins-SemiBold',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    color: '#6B7280',
    textAlign: 'center',
  },
  formSection: {
    gap: 16,
  },
  inputWrapper: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#374151',
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  radioButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  radioButtonActive: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  radioLabel: {
    fontSize: 13,
    fontFamily: 'Poppins-Medium',
    color: '#6B7280',
  },
  radioLabelActive: {
    color: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: 12,
    fontFamily: 'Poppins-Regular',
    color: '#9CA3AF',
    marginHorizontal: 12,
  },
  skipButton: {
    alignSelf: 'center',
    marginTop: 8,
  },
  skipText: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#6B7280',
    textDecorationLine: 'underline',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    gap: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  backText: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: '#6B7280',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#22C55E',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  nextText: {
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
    color: '#FFFFFF',
  },
})

export default FarmerOnboardingScreen