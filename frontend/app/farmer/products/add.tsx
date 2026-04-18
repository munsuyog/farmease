// screens/farmer/AddProduct.tsx
import { productsApi } from '@/api/productsApi';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { farmerApi } from '../../../api/farmerApi';

interface Category {
  _id: string;
  name: string;
  description?: string;
}

const UNITS = ['kg', 'g', 'litre', 'piece', 'dozen', 'bundle'];

export default function AddProduct({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    stock: '',
    unit: 'kg',
    minOrder: '',
    isOrganic: false,
    harvestDate: '',
    expiryDays: '',
  });
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await productsApi.getCategories();
      const categoriesList = Array.isArray(response.data) 
        ? response.data 
        : response.data.categories || [];
      setCategories(categoriesList);
    } catch (error: any) {
      console.error('Error loading categories:', error);
      Alert.alert('Error', 'Failed to load categories. Using default categories.');
      // Fallback to default categories
      setCategories([
        { _id: '1', name: 'Vegetables' },
        { _id: '2', name: 'Fruits' },
        { _id: '3', name: 'Grains' },
        { _id: '4', name: 'Dairy' },
        { _id: '5', name: 'Herbs' },
        { _id: '6', name: 'Spices' },
        { _id: '7', name: 'Other' },
      ]);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Product name is required');
      return false;
    }
    if (!formData.category) {
      Alert.alert('Error', 'Please select a category');
      return false;
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return false;
    }
    if (!formData.stock || parseFloat(formData.stock) <= 0) {
      Alert.alert('Error', 'Please enter valid stock quantity');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      
      const productData = {
        name: formData.name.trim(),
        category: formData.category,
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        stock: parseFloat(formData.stock),
        unit: formData.unit,
        minOrder: formData.minOrder ? parseFloat(formData.minOrder) : 1,
        isOrganic: formData.isOrganic,
        harvestDate: formData.harvestDate || undefined,
        expiryDays: formData.expiryDays ? parseInt(formData.expiryDays) : undefined,
        shelfLifeDays: formData.expiryDays,

        image: image || undefined,
      };

      await farmerApi.addProduct(productData);
      
      Alert.alert('Success', 'Product added successfully!', [
        {
          text: 'OK',
          onPress: () => router.push('/farmer/products/view'),
        },
      ]);
    } catch (error: any) {
      console.error('Error adding product:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Add New Product</Text>
        <Text style={styles.subtitle}>Fill in the details below</Text>
      </View>

      <View style={styles.form}>
        {/* Product Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Product Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Fresh Tomatoes"
            value={formData.name}
            onChangeText={(value) => handleInputChange('name', value)}
          />
        </View>

        {/* Category */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category *</Text>
          {loadingCategories ? (
            <View style={styles.categoryLoading}>
              <ActivityIndicator size="small" color="#22C55E" />
              <Text style={styles.loadingText}>Loading categories...</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoryContainer}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category._id}
                    style={[
                      styles.categoryChip,
                      formData.category === category._id && styles.categoryChipSelected,
                    ]}
                    onPress={() => handleInputChange('category', category._id)}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        formData.category === category._id && styles.categoryTextSelected,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your product..."
            value={formData.description}
            onChangeText={(value) => handleInputChange('description', value)}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Price and Unit */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.flex1]}>
            <Text style={styles.label}>Price *</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              value={formData.price}
              onChangeText={(value) => handleInputChange('price', value)}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={[styles.inputGroup, styles.flex1]}>
            <Text style={styles.label}>Unit *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.unitContainer}>
                {UNITS.map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    style={[
                      styles.unitChip,
                      formData.unit === unit && styles.unitChipSelected,
                    ]}
                    onPress={() => handleInputChange('unit', unit)}
                  >
                    <Text
                      style={[
                        styles.unitText,
                        formData.unit === unit && styles.unitTextSelected,
                      ]}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>

        {/* Stock and Min Order */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.flex1]}>
            <Text style={styles.label}>Stock Quantity *</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              value={formData.stock}
              onChangeText={(value) => handleInputChange('stock', value)}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={[styles.inputGroup, styles.flex1]}>
            <Text style={styles.label}>Min Order</Text>
            <TextInput
              style={styles.input}
              placeholder="1"
              value={formData.minOrder}
              onChangeText={(value) => handleInputChange('minOrder', value)}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Organic Toggle */}
        <TouchableOpacity
          style={styles.toggleContainer}
          onPress={() => handleInputChange('isOrganic', !formData.isOrganic)}
        >
          <View style={styles.toggleLeft}>
            <Text style={styles.toggleLabel}>Organic Product</Text>
            <Text style={styles.toggleSubtext}>Mark if this is an organic product</Text>
          </View>
          <View
            style={[
              styles.toggle,
              formData.isOrganic && styles.toggleActive,
            ]}
          >
            <View
              style={[
                styles.toggleThumb,
                formData.isOrganic && styles.toggleThumbActive,
              ]}
            />
          </View>
        </TouchableOpacity>

        {/* Harvest Date */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Harvest Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            value={formData.harvestDate}
            onChangeText={(value) => handleInputChange('harvestDate', value)}
          />
        </View>

        {/* Expiry Days */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Shelf Life (days)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 7"
            value={formData.expiryDays}
            onChangeText={(value) => handleInputChange('expiryDays', value)}
            keyboardType="number-pad"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Add Product</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  form: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: '#F9FAFB',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  categoryLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  categoryChipSelected: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  categoryText: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoryTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  unitContainer: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 8,
  },
  unitChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  unitChipSelected: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  unitText: {
    fontSize: 12,
    color: '#6B7280',
  },
  unitTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 20,
  },
  toggleLeft: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  toggleSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1D5DB',
    padding: 2,
  },
  toggleActive: {
    backgroundColor: '#22C55E',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  toggleThumbActive: {
    transform: [{ translateX: 22 }],
  },
  submitButton: {
    backgroundColor: '#22C55E',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});