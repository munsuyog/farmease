// api/farmerApi.ts
import { farmerAxios } from './axiosInstance';
import { ENDPOINTS } from './config';

export const farmerApi = {
  // Profile
  getProfile: () => farmerAxios.get(ENDPOINTS.FARMER.PROFILE_ME),
  updateProfile: (data: any) => farmerAxios.put(ENDPOINTS.FARMER.PROFILE, data),
  
  // Dashboard
  getDashboardStats: () => farmerAxios.get(ENDPOINTS.FARMER.DASHBOARD),
  
  // Products
  getMyProducts: (params?: any) => farmerAxios.get(ENDPOINTS.FARMER.MY_PRODUCTS, { params }),
  addProduct: (data: any) => farmerAxios.post(ENDPOINTS.FARMER.MY_PRODUCTS, data),
  updateProduct: (id: string, data: any) => 
    farmerAxios.put(`${ENDPOINTS.FARMER.MY_PRODUCTS}/${id}`, data),
  deleteProduct: (id: string) => 
    farmerAxios.delete(`${ENDPOINTS.FARMER.MY_PRODUCTS}/${id}`),
  
  // Orders
  getOrders: (params?: any) => farmerAxios.get('/farmer/orders', { params }),
  getOrderById: (orderId: string) => farmerAxios.get(`/farmer/orders/${orderId}`),
  updateOrderStatus: (orderId: string, status: string) => 
    farmerAxios.patch(`/farmer/orders/${orderId}/status`, { status }),
  
  // Documents
  getDocuments: () => farmerAxios.get(ENDPOINTS.FARMER.DOCUMENTS),
  uploadDocument: (data: FormData) => 
    farmerAxios.post(ENDPOINTS.FARMER.DOCUMENTS, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
};