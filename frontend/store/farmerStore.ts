// store/farmerStore.ts
import { create } from 'zustand';
import axios from 'axios';
import { API_CONFIG, ENDPOINTS } from '@/api/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Create axios instance for Farmer Service
const farmerAxios = axios.create({
  baseURL: API_CONFIG.FARMER_SERVICE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add interceptor to include auth token
farmerAxios.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

interface FarmerLocation {
  city: string;
  state: string;
  pincode: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

interface FarmerStatistics {
  totalProducts: number;
  activeProducts: number;
  rating: number;
  reviews: number;
  completedOrders: number;
}

interface Farmer {
  id: string;
  name: string;
  farmName: string;
  farmType: string;
  location: FarmerLocation;
  distance: number;
  distanceUnit: string;
  statistics: FarmerStatistics;
  isVerified: boolean;
  farmSize: number;
  memberSince: string;
}

interface FarmerSearchParams {
  latitude?: number;
  longitude?: number;
  radius?: number;
  limit?: number;
  page?: number;
  farmType?: 'organic' | 'conventional' | 'mixed';
  verified?: boolean;
  minRating?: number;
  sortBy?: 'distance' | 'rating' | 'products';
}

interface FarmerState {
  farmers: Farmer[];
  nearbyFarmers: Farmer[];
  selectedFarmer: any | null;
  farmerProducts: any[];
  isLoading: boolean;
  isLoadingProducts: boolean;
  error: string | null;
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  productPagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  searchCenter: {
    latitude: number;
    longitude: number;
  } | null;
  
  // Actions
  fetchNearbyFarmers: (params?: FarmerSearchParams) => Promise<void>;
  fetchFarmerById: (id: string, includeProducts?: boolean) => Promise<void>;
  fetchFarmerProducts: (id: string, page?: number, limit?: number) => Promise<void>;
  searchFarmers: (query: string, filters?: any) => Promise<void>;
  clearError: () => void;
  resetFarmers: () => void;
  clearSelectedFarmer: () => void;
}

export const useFarmerStore = create<FarmerState>((set, get) => ({
  farmers: [],
  nearbyFarmers: [],
  selectedFarmer: null,
  farmerProducts: [],
  isLoading: false,
  isLoadingProducts: false,
  error: null,
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  },
  productPagination: {
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  },
  searchCenter: null,

  fetchNearbyFarmers: async (params = {}) => {
    set({ isLoading: true, error: null });
    
    try {
      // Default to Mumbai coordinates if not provided
      const searchParams = {
        latitude: params.latitude || 19.0760,
        longitude: params.longitude || 72.8777,
        radius: params.radius || 50,
        limit: params.limit || 20,
        page: params.page || 1,
        sortBy: params.sortBy || 'distance',
        ...params,
      };

      const response = await farmerAxios.get(ENDPOINTS.FARMER.NEARBY, {
        params: searchParams,
      });

      set({ 
        nearbyFarmers: response.data.farmers || [],
        farmers: response.data.farmers || [],
        pagination: {
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
          pages: response.data.pages,
        },
        searchCenter: response.data.searchCenter,
        isLoading: false,
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.error || 'Failed to fetch nearby farmers',
        isLoading: false,
      });
    }
  },

  fetchFarmerById: async (id: string, includeProducts = true) => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await farmerAxios.get(ENDPOINTS.FARMER.DETAIL.replace(':id', id), {
        params: { includeProducts: includeProducts.toString() },
      });

      set({ 
        selectedFarmer: response.data.farmer,
        farmerProducts: response.data.products?.items || [],
        productPagination: {
          total: response.data.products?.total || 0,
          page: 1,
          limit: 20,
          pages: Math.ceil((response.data.products?.total || 0) / 20),
        },
        isLoading: false,
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.error || 'Failed to fetch farmer details',
        isLoading: false,
      });
    }
  },

  fetchFarmerProducts: async (id: string, page = 1, limit = 20) => {
    set({ isLoadingProducts: true, error: null });
    
    try {
      const response = await farmerAxios.get(ENDPOINTS.FARMER.PRODUCTS.replace(':id', id), {
        params: { page, limit, isActive: true },
      });

      const newProducts = response.data.products || [];
      
      set({ 
        farmerProducts: page === 1 ? newProducts : [...get().farmerProducts, ...newProducts],
        productPagination: {
          total: response.data.pagination?.total || response.data.total || newProducts.length,
          page: response.data.pagination?.page || page,
          limit: response.data.pagination?.limit || limit,
          pages: response.data.pagination?.pages || Math.ceil(newProducts.length / limit),
        },
        isLoadingProducts: false,
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.error || 'Failed to fetch farmer products',
        isLoadingProducts: false,
      });
    }
  },

  searchFarmers: async (query: string, filters = {}) => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await farmerAxios.get(ENDPOINTS.FARMER.SEARCH, {
        params: {
          q: query,
          ...filters,
        },
      });

      set({ 
        farmers: response.data.farmers || [],
        pagination: {
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
          pages: response.data.pages,
        },
        isLoading: false,
      });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.error || 'Failed to search farmers',
        isLoading: false,
      });
    }
  },

  clearError: () => set({ error: null }),
  
  resetFarmers: () => set({ 
    farmers: [], 
    nearbyFarmers: [], 
    selectedFarmer: null,
    farmerProducts: [],
    pagination: {
      total: 0,
      page: 1,
      limit: 20,
      pages: 0,
    },
    productPagination: {
      total: 0,
      page: 1,
      limit: 20,
      pages: 0,
    },
  }),

  clearSelectedFarmer: () => set({ 
    selectedFarmer: null, 
    farmerProducts: [],
    productPagination: {
      total: 0,
      page: 1,
      limit: 20,
      pages: 0,
    },
  }),
}));