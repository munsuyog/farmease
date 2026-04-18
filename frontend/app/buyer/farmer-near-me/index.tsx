// pages/farmersNearMePage.tsx
import BuyerButton from '@/components/buyer/buyerButton';
import CardModal from '@/components/buyer/CardModal';
import { useFarmerStore } from '@/store/farmerStore';
import { navigate } from 'expo-router/build/global-state/routing';
import React, { useEffect, useState } from 'react';
import { 
  ScrollView, 
  StyleSheet, 
  Text, 
  View, 
  ActivityIndicator,
  RefreshControl 
} from 'react-native';

const FarmersNearMePage = () => {
  const { 
    farmers, 
    isLoading, 
    error, 
    pagination,
    fetchNearbyFarmers 
  } = useFarmerStore();

  console.log(farmers)

  const [visibleCount, setVisibleCount] = useState(8);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Fetch farmers on component mount
    fetchNearbyFarmers({
      latitude: 19.0760, // Mumbai coordinates
      longitude: 72.8777,
      radius: 50,
      limit: 20,
      sortBy: 'distance',
    });
  }, []);

  const farmersToShow = farmers.slice(0, visibleCount);

  const loadMore = () => {
    if (visibleCount < farmers.length) {
      setVisibleCount(prev => Math.min(prev + 4, farmers.length));
    } else if (pagination.page < pagination.pages) {
      // Fetch next page from API
      fetchNearbyFarmers({
        page: pagination.page + 1,
        limit: 20,
      });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setVisibleCount(8);
    await fetchNearbyFarmers({
      latitude: 19.0760,
      longitude: 72.8777,
      radius: 50,
      limit: 20,
      page: 1,
    });
    setRefreshing(false);
  };

  if (isLoading && farmers.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#169E1C" />
        <Text style={styles.loadingText}>Finding farmers near you...</Text>
      </View>
    );
  }

  if (error && farmers.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>⚠️ {error}</Text>
        <BuyerButton
          height={50}
          width={200}
          backgroundColor='#169E1C'
          borderColor='#169E1C'
          borderRadius={3}
          text='Retry'
          textStyle={{ color: "#fff", fontSize: 18, fontWeight: '500' }}
          onPress={() => fetchNearbyFarmers()}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.containerTitle}>Farmers near you</Text>
      
      {farmers.length === 0 && !isLoading && (
        <View style={styles.centerContent}>
          <Text style={styles.emptyText}>No farmers found in your area</Text>
        </View>
      )}

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.cardsContainer}
        style={styles.cards}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#169E1C']}
          />
        }
      >
        {farmersToShow.map((farmer, index) => (
          <View key={`${farmer.id}-${index}`} style={styles.cardWrapper}>
            <CardModal
              image={require('@/assets/TestImages/TestImage.png')}
              name={farmer.name.split(" ")[0]} 
              rating={farmer.statistics.rating?.toFixed(1) || '0.0'}
              description={`${farmer.distance}km away • ${farmer.statistics.activeProducts} products`}
              maxLength={40}
              farmName={farmer.farmName}
              location={`${farmer.location.city}, ${farmer.location.state}`}
              showWishlist={false}
              buttonText="View"
              onPress={() => {navigate(`/buyer/specific-farmer/${farmer.id}`)}}
            />
          </View>
        ))}

        {visibleCount < farmers.length && ( 
          <BuyerButton
            height={50}
            width={340}
            backgroundColor='#169E1C'
            borderColor='#169E1C'
            borderRadius={3}
            text='Load More'
            textStyle={{ 
              color: "#fff", 
              fontSize: 22, 
              fontWeight: '500', 
              fontFamily: 'Poppins-Medium' 
            }}
            onPress={loadMore}
          />
        )}

        {isLoading && farmers.length > 0 && (
          <View style={styles.loadingMore}>
            <ActivityIndicator size="small" color="#169E1C" />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerTitle: {
    textAlign: 'center',
    color: '#1F1F1F',
    fontFamily: 'Poppins-Medium',
    fontWeight: '500',
    fontSize: 22,
    marginVertical: 10,
  },
  cards: {
    marginBottom: 20,
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
  },
  cardWrapper: {
    width: '48%',
    marginBottom: 10,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
    fontFamily: 'Poppins-Regular',
  },
  errorText: {
    fontSize: 16,
    color: '#D32F2F',
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: 'Poppins-Regular',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontFamily: 'Poppins-Regular',
  },
  loadingMore: {
    width: '100%',
    paddingVertical: 20,
    alignItems: 'center',
  },
});

export default FarmersNearMePage;