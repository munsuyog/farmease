// components/farmer/FarmerHome.tsx
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { farmerApi } from '../../api/farmerApi';

interface DashboardStats {
  statistics: {
    totalEarnings: number;
    totalOrders: number;
    completedOrders: number;
    activeProducts: number;
    totalProducts: number;
    averageRating: number;
    totalReviews: number;
  };
  productStats: {
    activeProducts: number;
    totalProducts: number;
  };
  profileCompleteness: {
    percentage: number;
    score: number;
    total: number;
  };
  isVerified: boolean;
}

interface Notification {
  id: string;
  type: 'order' | 'alert';
  title: string;
  message: string;
  orderId?: string;
}

export default function FarmerHome() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [farmerName, setFarmerName] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load profile
      const profileRes = await farmerApi.getProfile();
      setFarmerName(profileRes.data.name || 'Farmer');
      
      // Load dashboard stats
      const statsRes = await farmerApi.getDashboardStats();
      setStats(statsRes.data);
      
      // Load recent orders for notifications
      try {
        const ordersRes = await farmerApi.getOrders({ limit: 5, status: 'pending' });
        const orders = Array.isArray(ordersRes.data) ? ordersRes.data : ordersRes.data.orders || [];
        const orderNotifications: Notification[] = orders.map((order: any) => ({
          id: order._id,
          type: 'order',
          title: `New order #${order.orderNumber || order._id?.slice(-6)}`,
          message: `received from ${order.consumer?.name || 'Customer'} in ${order.deliveryAddress?.city || 'your area'}`,
          orderId: order._id,
        }));
        
        // Load urgent products
        const productsRes = await farmerApi.getMyProducts({ urgent: true });
        const products = Array.isArray(productsRes.data) ? productsRes.data : productsRes.data.products || [];
        const productNotifications: Notification[] = products
          .filter((product: any) => product.stock < 10)
          .map((product: any) => ({
            id: product._id,
            type: 'alert',
            title: `Heads up! Your '${product.name}'`,
            message: `listing has only ${product.stock}kg left in stock.`,
          }));
        
        setNotifications([...orderNotifications, ...productNotifications]);
      } catch (notifError) {
        // If notifications fail, continue without them
        console.log('Could not load notifications:', notifError);
      }
    } catch (error: any) {
      console.error('Error loading dashboard:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22C55E" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good evening, {farmerName}!</Text>
          <Text style={styles.subtitle}>Here is your farm's summary.</Text>
        </View>
        <View style={styles.profileIcon}>
          <Text style={styles.profileText}>{farmerName.charAt(0).toUpperCase()}</Text>
        </View>
      </View>

      {/* Notifications */}
      {notifications.map((notification) => (
        <View
          key={notification.id}
          style={[
            styles.notification,
            notification.type === 'order' ? styles.orderNotification : styles.alertNotification,
          ]}
        >
          <View style={styles.notificationIcon}>
            <Text style={styles.bellIcon}>🔔</Text>
          </View>
          <View style={styles.notificationContent}>
            <Text
              style={[
                styles.notificationTitle,
                notification.type === 'order' ? styles.orderTitle : styles.alertTitle,
              ]}
            >
              {notification.title}
            </Text>
            <Text style={styles.notificationMessage}>{notification.message}</Text>
          </View>
          <TouchableOpacity
            onPress={() => dismissNotification(notification.id)}
            style={styles.dismissButton}
          >
            <Text style={styles.dismissIcon}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}

      {/* Quick Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Stats</Text>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Earnings</Text>
            <Text style={styles.statValue}>
              ₹{stats?.statistics?.totalEarnings?.toLocaleString() || 0}
            </Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active Products</Text>
            <Text style={[styles.statValue, styles.urgentValue]}>
              {stats?.statistics?.activeProducts || 0}
            </Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Orders</Text>
            <Text style={[styles.statValue, styles.pendingValue]}>
              {stats?.statistics?.totalOrders || 0}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Completed Orders</Text>
            <Text style={styles.statValue}>
              {stats?.statistics?.completedOrders || 0}
            </Text>
          </View>

          {stats?.statistics?.averageRating > 0 && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Average Rating</Text>
              <Text style={styles.statValue}>
                ⭐ {stats.statistics.averageRating.toFixed(1)} ({stats.statistics.totalReviews} reviews)
              </Text>
            </View>
          )}

          {!stats?.isVerified && (
            <View style={[styles.statCard, styles.warningCard]}>
              <Text style={styles.statLabel}>Account Status</Text>
              <Text style={styles.warningText}>⚠️ Not Verified</Text>
              <Text style={styles.warningSubtext}>Complete your profile to get verified</Text>
            </View>
          )}

          {stats?.profileCompleteness?.percentage < 100 && (
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Profile Completeness</Text>
              <Text style={styles.statValue}>{stats?.profileCompleteness?.percentage || 0}%</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${stats?.profileCompleteness?.percentage || 0}%` }
                  ]} 
                />
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity style={styles.actionButton} onPress={() => router.push("/farmer/products/add")}>
          <Text style={styles.actionButtonText}>+ Add Product</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => router.push("/farmer/products/view")} style={[styles.actionButton, styles.secondaryButton]}>
          <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
            👁 View All Products
          </Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 24,
    paddingTop: 60,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 4,
  },
  profileIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  notification: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  orderNotification: {
    backgroundColor: '#DCFCE7',
  },
  alertNotification: {
    backgroundColor: '#FEE2E2',
  },
  notificationIcon: {
    marginRight: 12,
  },
  bellIcon: {
    fontSize: 20,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  orderTitle: {
    color: '#16A34A',
  },
  alertTitle: {
    color: '#EF4444',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#6B7280',
  },
  dismissButton: {
    padding: 4,
  },
  dismissIcon: {
    fontSize: 20,
    color: '#9CA3AF',
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  statsGrid: {
    gap: 16,
  },
  statCard: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#22C55E',
  },
  urgentValue: {
    color: '#EF4444',
  },
  pendingValue: {
    color: '#F59E0B',
  },
  warningCard: {
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  warningText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#D97706',
    marginBottom: 4,
  },
  warningSubtext: {
    fontSize: 12,
    color: '#92400E',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22C55E',
    borderRadius: 4,
  },
  actionButton: {
    backgroundColor: '#22C55E',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#3B82F6',
  },
  secondaryButtonText: {
    color: '#FFFFFF',
  },
});