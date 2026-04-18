// api/profile.ts
import { consumerAxios, farmerAxios } from './axiosInstance';
import { ENDPOINTS } from './config';

// Consumer Profile APIs
export const consumerProfileAPI = {
  // Get consumer profile
  getProfile: async () => {
    const response = await consumerAxios.get(ENDPOINTS.CONSUMER.PROFILE + '/me');
    return response.data;
  },

  // Update consumer profile (for onboarding)
  updateProfile: async (profileData: any) => {
    const response = await consumerAxios.post(ENDPOINTS.CONSUMER.PROFILE, profileData);
    return response.data;
  },

  // Add delivery address
  addAddress: async (addressData: any) => {
    const response = await consumerAxios.post(ENDPOINTS.CONSUMER.ADDRESSES, addressData);
    return response.data;
  },

  // Update delivery address
  updateAddress: async (addressId: string, addressData: any) => {
    const response = await consumerAxios.put(
      `${ENDPOINTS.CONSUMER.ADDRESSES}/${addressId}`,
      addressData
    );
    return response.data;
  },

  // Delete delivery address
  deleteAddress: async (addressId: string) => {
    const response = await consumerAxios.delete(
      `${ENDPOINTS.CONSUMER.ADDRESSES}/${addressId}`
    );
    return response.data;
  },

  // Set default address
  setDefaultAddress: async (addressId: string) => {
    const response = await consumerAxios.put(
      `${ENDPOINTS.CONSUMER.ADDRESSES}/${addressId}/set-default`
    );
    return response.data;
  },

  // Update preferences
  updatePreferences: async (preferences: any) => {
    const response = await consumerAxios.put(
      `${ENDPOINTS.CONSUMER.PROFILE}/preferences`,
      preferences
    );
    return response.data;
  },
};

// Farmer Profile APIs
export const farmerProfileAPI = {
  // Get farmer profile
  getProfile: async () => {
    const response = await farmerAxios.get(ENDPOINTS.FARMER.PROFILE_ME);
    return response.data;
  },

  // Update farmer profile (for onboarding)
  updateProfile: async (profileData: any) => {
    const response = await farmerAxios.post(ENDPOINTS.FARMER.PROFILE, profileData);
    return response.data;
  },

  // Upload documents
  uploadDocument: async (documentData: any) => {
    const response = await farmerAxios.post(ENDPOINTS.FARMER.DOCUMENTS, documentData);
    return response.data;
  },

  // Get dashboard stats
  getDashboardStats: async () => {
    const response = await farmerAxios.get(ENDPOINTS.FARMER.DASHBOARD);
    return response.data;
  },
};

// Generic profile update based on user role
export const updateUserProfile = async (role: 'consumer' | 'farmer', profileData: any) => {
  if (role === 'consumer') {
    return consumerProfileAPI.updateProfile(profileData);
  } else {
    return farmerProfileAPI.updateProfile(profileData);
  }
};