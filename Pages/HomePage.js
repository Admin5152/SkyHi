// Pages/HomePage.js
import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  ActivityIndicator, 
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions 
} from "react-native";
import { Video } from 'expo-av';
import * as Location from "expo-location";

const API_KEY = "5c4e9269ac3a7dcedd83f61e9926a4d8";

export default function HomePage() {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [locationName, setLocationName] = useState("");

  const fetchWeatherData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Request location permissions
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error("Location permission denied. Please enable location access in settings.");
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;

      // Fetch current weather
      const currentWeatherResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
      );

      if (!currentWeatherResponse.ok) {
        if (currentWeatherResponse.status === 401) {
          throw new Error("Invalid API key. Please check your OpenWeatherMap API key.");
        } else if (currentWeatherResponse.status === 404) {
          throw new Error("Location not found.");
        } else {
          throw new Error(`Weather service error: ${currentWeatherResponse.status}`);
        }
      }

      const currentWeatherData = await currentWeatherResponse.json();

      // Fetch 5-day forecast
      const forecastResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
      );

      if (!forecastResponse.ok) {
        throw new Error(`Forecast service error: ${forecastResponse.status}`);
      }

      const forecastData = await forecastResponse.json();

      setWeather(currentWeatherData);
      setForecast(forecastData);
      setLocationName(currentWeatherData.name);

    } catch (error) {
      console.error("Weather fetch error:", error);
      setError(error.message);
      
      // Show alert for better user experience
      Alert.alert(
        "Weather Update Failed",
        error.message,
        [
          { text: "Retry", onPress: () => fetchWeatherData() },
          { text: "Cancel", style: "cancel" }
        ]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWeatherData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchWeatherData();
  };

  const getWeatherIcon = (weatherCode) => {
    const iconMap = {
      '01d': '☀️', '01n': '🌙',
      '02d': '⛅', '02n': '☁️',
      '03d': '☁️', '03n': '☁️',
      '04d': '☁️', '04n': '☁️',
      '09d': '🌧️', '09n': '🌧️',
      '10d': '🌦️', '10n': '🌧️',
      '11d': '⛈️', '11n': '⛈️',
      '13d': '❄️', '13n': '❄️',
      '50d': '🌫️', '50n': '🌫️',
    };
    return iconMap[weatherCode] || '🌤️';
  };

  // Helper function to check if it's nighttime
  const isNightTime = () => {
    const currentHour = new Date().getHours();
    // Night time is from 6 PM (18:00) to 6 AM (06:00)
    return currentHour >= 18 || currentHour < 6;
  };

  // Helper function to check if weather API indicates nighttime
  const isWeatherNightTime = (weatherIcon) => {
    // OpenWeatherMap uses 'n' suffix for night icons
    return weatherIcon && weatherIcon.includes('n');
  };

  const getVideoSource = (weatherMain, weatherIcon) => {
    const weatherCondition = weatherMain?.toLowerCase() || 'clear';
    
    // Check if it's night time (either by local time or weather API)
    const isNight = isNightTime() || isWeatherNightTime(weatherIcon);
    
    // If it's night time and weather is clear/sunny, show night video
    if (isNight && (weatherCondition.includes('clear') || weatherCondition.includes('sun'))) {
      return require('../assets/night.mp4');
    }
    
    // For other conditions, use existing logic but consider night time
    if (weatherCondition.includes('rain') || weatherCondition.includes('drizzle')) {
      return require('../assets/rain.mp4');
    } else if (weatherCondition.includes('thunderstorm') || weatherCondition.includes('storm')) {
      return require('../assets/storm.mp4');
    } else if (weatherCondition.includes('clear') || weatherCondition.includes('sun')) {
      // Day time clear weather
      return require('../assets/sunny.mp4');
    } else if (isNight) {
      // For cloudy/other conditions at night, use night video
      return require('../assets/night.mp4');
    } else {
      // Default to sunny for other day time conditions
      return require('../assets/sunny.mp4');
    }
  };

  const getBackgroundGradient = (weatherMain, isDay) => {
    const weatherCondition = weatherMain?.toLowerCase() || 'clear';
    
    if (weatherCondition.includes('rain')) {
      return ['#4a6fa5', '#2c3e50'];
    } else if (weatherCondition.includes('cloud')) {
      return isDay ? ['#87CEEB', '#4682B4'] : ['#2c3e50', '#34495e'];
    } else if (weatherCondition.includes('snow')) {
      return ['#E6E6FA', '#B0C4DE'];
    } else if (weatherCondition.includes('clear')) {
      return isDay ? ['#87CEEB', '#4169E1'] : ['#191970', '#000080'];
    }
    return isDay ? ['#87CEEB', '#4169E1'] : ['#2c3e50', '#34495e'];
  };

  // Process forecast data for hourly and daily views
  const getHourlyForecast = () => {
    if (!forecast) return [];
    return forecast.list.slice(0, 8).map(item => ({
      time: new Date(item.dt * 1000).getHours(),
      temp: Math.round(item.main.temp),
      icon: getWeatherIcon(item.weather[0].icon)
    }));
  };

  const getDailyForecast = () => {
    if (!forecast) return [];
    const dailyData = {};
    
    forecast.list.forEach(item => {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyData[date]) {
        dailyData[date] = {
          date: new Date(item.dt * 1000),
          temps: [item.main.temp],
          weather: item.weather[0],
        };
      } else {
        dailyData[date].temps.push(item.main.temp);
      }
    });

    return Object.values(dailyData).slice(0, 5).map(day => ({
      day: day.date.toLocaleDateString('en-US', { weekday: 'short' }),
      maxTemp: Math.round(Math.max(...day.temps)),
      minTemp: Math.round(Math.min(...day.temps)),
      icon: getWeatherIcon(day.weather.icon)
    }));
  };

  if (loading && !weather) {
    return (
      <View style={styles.container}>
        <Video
          source={isNightTime() ? require('../assets/night.mp4') : require('../assets/sunny.mp4')}
          style={styles.backgroundVideo}
          shouldPlay
          isLooping
          isMuted
          resizeMode="cover"
        />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Getting weather data...</Text>
        </View>
      </View>
    );
  }

  if (error && !weather) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Weather Unavailable</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchWeatherData}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!weather) return null;

  const hourlyData = getHourlyForecast();
  const dailyData = getDailyForecast();
  const currentWeatherIcon = weather.weather[0].icon;

  return (
    <View style={styles.container}>
      {/* Dynamic Video Background based on weather and time */}
      <Video
        source={getVideoSource(weather.weather[0].main, currentWeatherIcon)}
        style={styles.backgroundVideo}
        shouldPlay
        isLooping
        isMuted
        resizeMode="cover"
      />
      
      {/* Content Overlay */}
      <View style={styles.overlay}>
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.locationText}>{locationName}</Text>
            <Text style={styles.dateText}>{new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'long', 
              day: 'numeric' 
            })}</Text>
            {/* Debug info - you can remove this in production */}
            <Text style={styles.debugText}>
              {isNightTime() ? '🌙 Night Mode' : '☀️ Day Mode'} | Current Hour: {new Date().getHours()}:00
            </Text>
          </View>

          {/* Current Weather */}
          <View style={styles.currentWeather}>
            <Text style={styles.weatherIcon}>
              {getWeatherIcon(weather.weather[0].icon)}
            </Text>
            <Text style={styles.temperature}>{Math.round(weather.main.temp)}°</Text>
            <Text style={styles.description}>{weather.weather[0].description}</Text>
            <Text style={styles.feelsLike}>Feels like {Math.round(weather.main.feels_like)}°</Text>
          </View>

          {/* Weather Details */}
          <View style={styles.detailsContainer}>
            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Humidity</Text>
              <Text style={styles.detailValue}>{weather.main.humidity}%</Text>
            </View>
            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Wind</Text>
              <Text style={styles.detailValue}>{Math.round(weather.wind.speed * 3.6)} km/h</Text>
            </View>
            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Pressure</Text>
              <Text style={styles.detailValue}>{weather.main.pressure} hPa</Text>
            </View>
          </View>

          {/* Hourly Forecast */}
          {hourlyData.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Hourly Forecast</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                {hourlyData.map((item, index) => (
                  <View key={index} style={styles.hourlyCard}>
                    <Text style={styles.hourlyTime}>{item.time}:00</Text>
                    <Text style={styles.hourlyIcon}>{item.icon}</Text>
                    <Text style={styles.hourlyTemp}>{item.temp}°</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Daily Forecast */}
          {dailyData.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>5-Day Forecast</Text>
              {dailyData.map((item, index) => (
                <View key={index} style={styles.dailyRow}>
                  <View style={styles.dailyLeft}>
                    <Text style={styles.dailyDay}>{item.day}</Text>
                  </View>
                  <View style={styles.dailyCenter}>
                    <Text style={styles.dailyIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.dailyRight}>
                    <Text style={styles.dailyTemp}>{item.maxTemp}° / {item.minTemp}°</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scrollView: {
    flex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
  },
  errorContainer: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: '#4a90e2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
  },
  locationText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
  },
  dateText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    marginTop: 4,
  },
  debugText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  currentWeather: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  weatherIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  temperature: {
    color: '#fff',
    fontSize: 72,
    fontWeight: '200',
    marginBottom: 8,
  },
  description: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 20,
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  feelsLike: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 16,
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  detailCard: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    minWidth: 80,
  },
  detailLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  horizontalScroll: {
    paddingVertical: 8,
  },
  hourlyCard: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 70,
  },
  hourlyTime: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginBottom: 8,
  },
  hourlyIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  hourlyTemp: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  dailyLeft: {
    flex: 1,
  },
  dailyCenter: {
    flex: 1,
    alignItems: 'center',
  },
  dailyRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  dailyDay: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  dailyIcon: {
    fontSize: 24,
  },
  dailyTemp: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  backgroundVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
//done