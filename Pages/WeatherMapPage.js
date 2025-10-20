import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  ScrollView, 
  TouchableOpacity,
  RefreshControl,
  Dimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

const API_KEY = "e35adbb3c04fb0b9ebe2475f82eb0b72";
const { width } = Dimensions.get('window');

export default function WeatherMapPage() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [location, setLocation] = useState(null);

  const fetchWeather = async (lat, lon) => {
    try {
      console.log('Fetching weather for coordinates:', lat, lon);
      
      // Fetch current weather (FREE API)
      const currentRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
      );
      
      // Fetch 5-day forecast for hourly data (FREE API)  
      const forecastRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
      );

      console.log('Current weather response status:', currentRes.status);
      console.log('Forecast response status:', forecastRes.status);

      if (!currentRes.ok) {
        const errorText = await currentRes.text();
        console.error('Current weather error:', currentRes.status, errorText);
        throw new Error(`Current weather API error: ${currentRes.status}`);
      }
      
      if (!forecastRes.ok) {
        const errorText = await forecastRes.text();
        console.error('Forecast error:', forecastRes.status, errorText);
        throw new Error(`Forecast API error: ${forecastRes.status}`);
      }

      const currentData = await currentRes.json();
      const forecastData = await forecastRes.json();

      console.log('Successfully fetched weather data');

      // Transform data to match your existing component structure
      const transformedData = {
        current: {
          temp: currentData.main.temp,
          feels_like: currentData.main.feels_like,
          humidity: currentData.main.humidity,
          pressure: currentData.main.pressure,
          wind_speed: currentData.wind?.speed || 0,
          wind_deg: currentData.wind?.deg || 0,
          visibility: currentData.visibility || 10000, // Default to 10km if not available
          weather: currentData.weather,
          uvi: 0, // UV index not available in free API
        },
        hourly: forecastData.list.slice(0, 12).map(item => ({
          dt: item.dt,
          wind_speed: item.wind?.speed || 0,
          wind_deg: item.wind?.deg || 0,
        }))
      };

      setWeather(transformedData);
      setError(null);
    } catch (e) {
      console.error('Weather fetch error:', e);
      
      // Provide specific error messages
      if (e.message.includes('401')) {
        setError('Invalid API key. Please check your OpenWeatherMap API key.');
      } else if (e.message.includes('429')) {
        setError('Too many requests. Please try again later.');
      } else if (e.message.includes('Failed to fetch') || e.message.includes('Network request failed')) {
        setError('Network error. Please check your internet connection.');
      } else {
        setError(`Weather data unavailable: ${e.message}`);
      }
    }
  };

  const getLocationAndWeather = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Requesting location permission...');
      
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied");
        setLoading(false);
        return;
      }
      
      console.log('Getting current position...');
      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      console.log('Location obtained:', loc.coords.latitude, loc.coords.longitude);
      
      setLocation(loc);
      await fetchWeather(loc.coords.latitude, loc.coords.longitude);
    } catch (e) {
      console.error('Location/Weather error:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (location) {
      await fetchWeather(location.coords.latitude, location.coords.longitude);
    } else {
      await getLocationAndWeather();
    }
    setRefreshing(false);
  };

  useEffect(() => {
    getLocationAndWeather();
  }, []);

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return directions[Math.round(degrees / 22.5) % 16];
  };

  const getUVIndexColor = (uvi) => {
    if (uvi <= 2) return '#4CAF50';
    if (uvi <= 5) return '#FFEB3B';
    if (uvi <= 7) return '#FF9800';
    if (uvi <= 10) return '#F44336';
    return '#9C27B0';
  };

  const getUVIndexDescription = (uvi) => {
    if (uvi <= 2) return 'Low';
    if (uvi <= 5) return 'Moderate';
    if (uvi <= 7) return 'High';
    if (uvi <= 10) return 'Very High';
    return 'Extreme';
  };

  if (loading && !weather) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Loading weather data...</Text>
        <Text style={styles.debugText}>Testing API connection...</Text>
      </View>
    );
  }

  if (error && !weather) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="warning" size={60} color="#FF6B6B" />
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.debugText}>
          Using API Key: {API_KEY.substring(0, 8)}...
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={getLocationAndWeather}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!weather) return null;

  const current = weather.current;
  const hourly = weather.hourly;

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFD700" />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Weather Details</Text>
          <TouchableOpacity onPress={getLocationAndWeather} style={styles.refreshButton}>
            <Ionicons name="refresh" size={24} color="#FFD700" />
          </TouchableOpacity>
        </View>

        {/* Current Conditions */}
        <View style={styles.currentCard}>
          <View style={styles.currentHeader}>
            <Ionicons name="location" size={20} color="#FFD700" />
            <Text style={styles.locationText}>Current Location</Text>
          </View>
          <View style={styles.currentMain}>
            <Text style={styles.currentTemp}>{Math.round(current.temp)}°</Text>
            <View style={styles.currentInfo}>
              <Text style={styles.currentCondition}>{current.weather[0].description}</Text>
              <Text style={styles.currentFeels}>Feels like {Math.round(current.feels_like)}°</Text>
            </View>
          </View>
        </View>

        {/* Wind Information */}
        <View style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="leaf" size={24} color="#FFD700" />
            <Text style={styles.cardTitle}>Wind & Air</Text>
          </View>
          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer" size={20} color="#4A90E2" />
              <Text style={styles.detailLabel}>Wind Speed</Text>
              <Text style={styles.detailValue}>{current.wind_speed} m/s</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="compass" size={20} color="#4A90E2" />
              <Text style={styles.detailLabel}>Direction</Text>
              <Text style={styles.detailValue}>{getWindDirection(current.wind_deg)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="water" size={20} color="#4A90E2" />
              <Text style={styles.detailLabel}>Humidity</Text>
              <Text style={styles.detailValue}>{current.humidity}%</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="thermometer" size={20} color="#4A90E2" />
              <Text style={styles.detailLabel}>Pressure</Text>
              <Text style={styles.detailValue}>{current.pressure} hPa</Text>
            </View>
          </View>
        </View>

        {/* UV Index - Note: Not available in free API */}
        {/* <View style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="sunny" size={24} color="#FFD700" />
            <Text style={styles.cardTitle}>UV Index</Text>
          </View>
          <View style={styles.uvContainer}>
            <View style={styles.uvNotAvailable}>
              <Ionicons name="information-circle" size={40} color="#FFD700" />
              <Text style={styles.uvNotAvailableText}>
                UV Index requires paid subscription
              </Text>
            </View>
          </View>
        </View>*/}

        {/* Visibility */}
        <View style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="eye" size={24} color="#FFD700" />
            <Text style={styles.cardTitle}>Visibility</Text>
          </View>
          <View style={styles.visibilityContainer}>
            <Text style={styles.visibilityValue}>{Math.round(current.visibility / 1000)} km</Text>
            <Text style={styles.visibilityDescription}>
              {current.visibility >= 10000 ? 'Excellent visibility' :
               current.visibility >= 5000 ? 'Good visibility' :
               current.visibility >= 1000 ? 'Fair visibility' : 'Poor visibility'}
            </Text>
          </View>
        </View>

        {/* Hourly Wind Forecast */}
        <View style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="time" size={24} color="#FFD700" />
            <Text style={styles.cardTitle}>12-Hour Wind Forecast</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourlyScroll}>
            {hourly.map((h, idx) => (
              <View key={idx} style={styles.hourlyWindItem}>
                <Text style={styles.hourlyTime}>
                  {new Date(h.dt * 1000).getHours()}:00
                </Text>
                <Ionicons name="leaf" size={16} color="#4A90E2" />
                <Text style={styles.hourlyWindSpeed}>{h.wind_speed} m/s</Text>
                <Text style={styles.hourlyWindDir}>{getWindDirection(h.wind_deg)}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    padding: 20,
  },
  loadingText: {
    color: '#FFD700',
    fontSize: 18,
    marginTop: 20,
    fontWeight: '600',
  },
  debugText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    padding: 20,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 15,
  },
  retryButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginTop: 15,
  },
  retryButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 10,
  },
  currentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    backdropFilter: 'blur(10px)',
  },
  currentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  locationText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  currentMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  currentTemp: {
    color: '#FFD700',
    fontSize: 48,
    fontWeight: '300',
  },
  currentInfo: {
    alignItems: 'flex-end',
  },
  currentCondition: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  currentFeels: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 4,
  },
  detailCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    backdropFilter: 'blur(10px)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    alignItems: 'center',
    width: '48%',
    marginBottom: 20,
  },
  detailLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 4,
  },
  detailValue: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
  },
  uvContainer: {
    alignItems: 'center',
  },
  uvNotAvailable: {
    alignItems: 'center',
    padding: 20,
  },
  uvNotAvailableText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
  },
  visibilityContainer: {
    alignItems: 'center',
  },
  visibilityValue: {
    color: '#FFD700',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  visibilityDescription: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    textAlign: 'center',
  },
  hourlyScroll: {
    marginTop: 10,
  },
  hourlyWindItem: {
    alignItems: 'center',
    marginRight: 20,
    minWidth: 60,
  },
  hourlyTime: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginBottom: 8,
  },
  hourlyWindSpeed: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 4,
  },
  hourlyWindDir: {
    color: '#4A90E2',
    fontSize: 12,
    marginTop: 2,
  },
});