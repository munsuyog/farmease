// api/productsApi.ts
import { productAxios } from './axiosInstance';
import { ENDPOINTS } from './config';

export const productsApi = {
  // ===========================
  // PUBLIC PRODUCT ROUTES
  // ===========================
  
  // List products with filters
  getProducts: (params?: any) => 
    productAxios.get(ENDPOINTS.PRODUCTS.LIST, { params }),

  // Product detail
  getProductById: (id: string) =>
    productAxios.get(ENDPOINTS.PRODUCTS.DETAIL.replace(':id', id)),

  // Urgent products
  getUrgentProducts: (params?: any) =>
    productAxios.get(ENDPOINTS.PRODUCTS.URGENT, { params }),


  // Search products
  searchProducts: (query: string) =>
    productAxios.get(ENDPOINTS.PRODUCTS.SEARCH, { params: { q: query } }),

  // Categories
  getCategories: () =>
    productAxios.get(ENDPOINTS.PRODUCTS.CATEGORIES),


};
