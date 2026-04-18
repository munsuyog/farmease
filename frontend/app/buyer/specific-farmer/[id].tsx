// pages/FarmerDetails.tsx
import BuyerButton from "@/components/buyer/buyerButton";
import CardModal from "@/components/buyer/CardModal";
import { useFarmerStore } from "@/store/farmerStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const FarmerDetails = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const {
    selectedFarmer,
    farmerProducts,
    isLoading,
    isLoadingProducts,
    error,
    productPagination,
    fetchFarmerById,
    fetchFarmerProducts,
    clearSelectedFarmer,
  } = useFarmerStore();

  const [visibleCount, setVisibleCount] = useState(8);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (id) {
      fetchFarmerById(id as string, true);
    }

    return () => {
      clearSelectedFarmer();
    };
  }, [id]);

  const productsToShow = farmerProducts.slice(0, visibleCount);

  const loadMore = () => {
    if (visibleCount < farmerProducts.length) {
      setVisibleCount((prev) => Math.min(prev + 4, farmerProducts.length));
    } else if (productPagination.page < productPagination.pages) {
      // Fetch next page from API
      fetchFarmerProducts(
        id as string,
        productPagination.page + 1,
        20
      );
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setVisibleCount(8);
    if (id) {
      await fetchFarmerById(id as string, true);
    }
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <ActivityIndicator size="large" color="#169E1C" />
        <Text style={styles.loadingText}>Loading farmer details...</Text>
      </View>
    );
  }

  if (error && !selectedFarmer) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <Text style={styles.errorText}>⚠️ {error}</Text>
        <BuyerButton
          height={50}
          width={200}
          backgroundColor="#169E1C"
          borderColor="#169E1C"
          borderRadius={6}
          text="Retry"
          textStyle={{ color: "#fff", fontSize: 18, fontWeight: "600" }}
          onPress={() => id && fetchFarmerById(id as string, true)}
        />
      </View>
    );
  }

  if (!selectedFarmer) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <Text style={styles.errorText}>No farmer found with ID: {id}</Text>
        <BuyerButton
          height={50}
          width={200}
          backgroundColor="#169E1C"
          borderColor="#169E1C"
          borderRadius={6}
          text="Go Back"
          textStyle={{ color: "#fff", fontSize: 18, fontWeight: "600" }}
          onPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.mainContainer}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#169E1C"]}
        />
      }
    >
      <View style={styles.container}>
        <Image
          source={require("@/assets/TestImages/TestImage.png")}
          style={styles.farmerImage}
        />

        <View style={styles.textDetailsContainer}>
          <Text style={styles.farmerName}>{selectedFarmer.name}</Text>

          <View style={styles.farmerOtherDetailsContainer}>
            <View style={styles.farmerOtherdetails}>
              <Image
                source={require("@/assets/images/BuyerNavbarFarmer.png")}
                style={styles.otherDetailsImages}
              />
              <Text style={styles.otherDetailsText}>
                {selectedFarmer.farmDetails.farmName}
              </Text>
            </View>

            <View style={styles.farmerOtherdetails}>
              <Image
                source={require("@/assets/images/RedLocationPin.png")}
                style={styles.otherDetailsImages}
              />
              <Text style={styles.otherDetailsText}>
                {selectedFarmer.farmDetails.address.city}, {selectedFarmer.farmDetails.address.state}
              </Text>
            </View>

            <View style={styles.farmerOtherdetails}>
              <Image
                source={require("@/assets/images/RatingStar.png")}
                style={styles.otherDetailsImages}
              />
              <Text style={styles.otherDetailsText}>
                {selectedFarmer.statistics.averageRating?.toFixed(1) || "0.0"}
              </Text>
            </View>
          </View>

          {selectedFarmer.isVerified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓ Verified Farmer</Text>
            </View>
          )}

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{selectedFarmer.statistics.activeProducts}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{selectedFarmer.statistics.completedOrders}</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{selectedFarmer.statistics.totalReviews}</Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
          </View>

          <Text style={styles.farmTypeText}>
            🌾 {selectedFarmer.farmDetails.farmType.charAt(0).toUpperCase() + selectedFarmer.farmDetails.farmType.slice(1)} Farm • {selectedFarmer.farmDetails.farmSize} acres
          </Text>
        </View>
      </View>

      <View style={styles.bottomcontainer}>
        <Text style={styles.bottomContainerTitle}>
          Fresh from {selectedFarmer.farmDetails.farmName}
        </Text>

        {farmerProducts.length === 0 && !isLoadingProducts ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No products available</Text>
          </View>
        ) : (
          <>
            <View style={styles.cards}>
              {productsToShow.map((product, index) => (
                <View key={`${product._id || product.productId}-${index}`} style={styles.cardWrapper}>
                  <CardModal
                    image={
                      product.images?.[0]?.url
                        ? { uri: product.images[0].url }
                        : require("@/assets/TestImages/TestImage.png")
                    }
                    name={product.name}
                    rating={product.rating?.average?.toString() || "0.0"}
                    price={`₹${product.price || 0}`}
                    description={product.description}
                    maxLength={50}
                    farmName={selectedFarmer.farmDetails.farmName}
                    location={`${selectedFarmer.farmDetails.address.city}, ${selectedFarmer.farmDetails.address.state}`}
                    buttonText="Add"
                    showWishlist={true}
                  />
                </View>
              ))}
            </View>

            {(visibleCount < farmerProducts.length ||
              productPagination.page < productPagination.pages) && (
              <BuyerButton
                height={50}
                width={340}
                backgroundColor="#169E1C"
                borderColor="#169E1C"
                borderRadius={6}
                text={isLoadingProducts ? "Loading..." : "Load More"}
                textStyle={{
                  color: "#fff",
                  fontSize: 18,
                  fontWeight: "600",
                  fontFamily: "Poppins-Medium",
                }}
                onPress={loadMore}
                // disabled={isLoadingProducts}
              />
            )}

            {isLoadingProducts && (
              <View style={styles.loadingMore}>
                <ActivityIndicator size="small" color="#169E1C" />
              </View>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default FarmerDetails;

const styles = StyleSheet.create({
  mainContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 30,
    position: "relative",
    paddingTop: 80
  },
  container: {
    width: 330,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    marginTop: 80,
    position: "relative",
    paddingBottom: 20,
  },
  textDetailsContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: -50,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  farmerImage: {
    position: "relative",
    top: "-30%",
    height: 170,
    width: 170,
    borderRadius: 85,
    objectFit: "cover",
  },
  farmerName: {
    color: "#1F1F1F",
    fontFamily: "Poppins-Medium",
    fontWeight: "500",
    fontSize: 30,
  },
  farmerOtherDetailsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
    flexWrap: "wrap",
  },
  farmerOtherdetails: {
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  otherDetailsImages: {
    height: 12,
    width: 12,
    objectFit: "cover",
  },
  otherDetailsText: {
    color: "#1F1F1FA6",
    fontFamily: "Poppins-Regular",
    fontWeight: "400",
    fontSize: 12,
  },
  verifiedBadge: {
    backgroundColor: "#169E1C",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
  },
  verifiedText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Poppins-Medium",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 15,
    paddingHorizontal: 20,
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    color: "#169E1C",
    fontSize: 20,
    fontFamily: "Poppins-SemiBold",
    fontWeight: "600",
  },
  statLabel: {
    color: "#1F1F1FA6",
    fontSize: 12,
    fontFamily: "Poppins-Regular",
  },
  farmTypeText: {
    color: "#1F1F1FA6",
    fontFamily: "Poppins-Regular",
    fontSize: 13,
    marginTop: 10,
  },
  bottomcontainer: {
    width: 340,
    marginBottom: 20,
    gap: 20,
  },
  bottomContainerTitle: {
    color: "#169E1C",
    fontFamily: "Poppins-Medium",
    fontWeight: "500",
    fontSize: 22,
    textAlign: "center",
  },
  cards: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cardWrapper: {
    width: "48%",
    marginBottom: 15,
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
    fontFamily: "Poppins-Regular",
  },
  errorText: {
    fontSize: 16,
    color: "#D32F2F",
    textAlign: "center",
    marginBottom: 20,
    fontFamily: "Poppins-Regular",
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    fontFamily: "Poppins-Regular",
    marginTop: 20,
  },
  loadingMore: {
    paddingVertical: 20,
    alignItems: "center",
  },
});