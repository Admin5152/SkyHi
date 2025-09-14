import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView,
  Dimensions,
  Alert,
  Keyboard
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const API_KEY = "5c4e9269ac3a7dcedd83f61e9926a4d8";
const { width } = Dimensions.get('window');

export default function LocationsPage() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  // Load recent searches from storage (simplified version)
  useEffect(() => {
    // In a real app, you'd load this from AsyncStorage
    setRecentSearches(['London', 'New York', 'Tokyo', 'Paris']);
  }, []);

  // Generate city suggestions as user types
  useEffect(() => {
    if (query.length > 2) {
      const popularCities = [
        'London', 'New York', 'Tokyo', 'Paris', 'Sydney', 'Dubai', 
        'Los Angeles', 'Berlin', 'Rome', 'Madrid', 'Barcelona', 'Mumbai',
        'Delhi', 'Bangkok', 'Singapore', 'Hong Kong', 'Seoul', 'Cairo',
        'Lagos', 'Nairobi', 'Cape Town', 'Amsterdam', 'Vienna', 'Prague'
      ];
      
      const filtered = popularCities.filter(city => 
        city.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5);
      
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  }, [query]);

  const fetchWeatherByCity = async (cityName) => {
    if (!cityName.trim()) {
      Alert.alert("Error", "Please enter a valid city name");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuggestions([]); // Clear suggestions when searching
      
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
          cityName.trim()
        )}&units=metric&appid=${API_KEY}`
      );
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`City "${cityName}" not found. Please check the spelling and try again.`);
        } else if (response.status === 401) {
          throw new Error("API key error. Please check your connection and try again.");
        } else {
          throw new Error("Unable to fetch weather data. Please try again.");
        }
      }
      
      const data = await response.json();
      setWeather(data);
      
      // Add to recent searches (avoid duplicates)
      const cityToAdd = data.name; // Use the actual city name from API response
      setRecentSearches(prev => {
        const filtered = prev.filter(city => city.toLowerCase() !== cityToAdd.toLowerCase());
        return [cityToAdd, ...filtered.slice(0, 4)]; // Keep only 5 recent searches
      });
      
      Keyboard.dismiss(); // Hide keyboard after successful search
      
    } catch (e) {
      console.error("Weather fetch error:", e);
      setError(e.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (!query.trim()) {
      Alert.alert("Error", "Please enter a city name");
      return;
    }
    fetchWeatherByCity(query.trim());
    setQuery(""); // Clear input after search
  };

  const handleSuggestionPress = (city) => {
    setQuery(city);
    setSuggestions([]);
    fetchWeatherByCity(city);
  };

  const handleRecentSearch = (city) => {
    setQuery("");
    fetchWeatherByCity(city);
  };

  const clearSearch = () => {
    setQuery("");
    setSuggestions([]);
    setWeather(null);
    setError(null);
  };

  const getWeatherIcon = (condition) => {
    const iconMap = {
      'clear': 'sunny',
      'clouds': 'cloudy',
      'rain': 'rainy',
      'snow': 'snow',
      'thunderstorm': 'thunderstorm',
      'drizzle': 'rainy',
      'mist': 'cloudy',
      'fog': 'cloudy',
      'haze': 'cloudy'
    };
    return iconMap[condition.toLowerCase()] || 'partly-sunny';
  };

  const getBackgroundGradient = (condition) => {
    const conditionLower = condition.toLowerCase();
    if (conditionLower.includes('rain') || conditionLower.includes('drizzle')) {
      return ['#4A90E2', '#357ABD'];
    } else if (conditionLower.includes('snow')) {
      return ['#E8F4FD', '#B8D4F0'];
    } else if (conditionLower.includes('cloud')) {
      return ['#6C7B7F', '#4A5D61'];
    } else if (conditionLower.includes('clear')) {
      return ['#87CEEB', '#4682B4'];
    } else {
      return ['#FFD700', '#FFA500'];
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Search Weather</Text>
          <Ionicons name="search" size={24} color="#FFD700" />
        </View>

        {/* Search Section */}
        <View style={styles.searchSection}>
          <View style={styles.searchContainer}>
            <Ionicons name="location" size={20} color="#FFD700" style={styles.searchIcon} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Type city name (e.g., London, New York, Tokyo)..."
              placeholderTextColor="rgba(255, 255, 255, 0.6)"
              style={styles.searchInput}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="words"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="rgba(255, 255, 255, 0.6)" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleSearch} style={styles.searchButton}>
              <Ionicons name="arrow-forward" size={20} color="#000" />
            </TouchableOpacity>
          </View>

          {/* Search Suggestions */}
          {suggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {suggestions.map((city, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.suggestionItem}
                  onPress={() => handleSuggestionPress(city)}
                >
                  <Ionicons name="location-outline" size={16} color="#FFD700" />
                  <Text style={styles.suggestionText}>{city}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Search Instructions */}
        {!weather && !loading && !error && query.length === 0 && (
          <View style={styles.instructionsContainer}>
            <Ionicons name="information-circle" size={24} color="#FFD700" />
            <Text style={styles.instructionsText}>
              Enter any city name to get current weather conditions. You can search for cities worldwide!
            </Text>
          </View>
        )}

        {/* Recent Searches */}
        {recentSearches.length > 0 && !weather && !loading && (
          <View style={styles.recentSection}>
            <Text style={styles.sectionTitle}>Recent Searches</Text>
            <View style={styles.recentGrid}>
              {recentSearches.map((city, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.recentItem}
                  onPress={() => handleRecentSearch(city)}
                >
                  <Ionicons name="time" size={16} color="#FFD700" />
                  <Text style={styles.recentText}>{city}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={styles.loadingText}>Searching weather for "{query || 'city'}"...</Text>
          </View>
        )}

        {/* Error State */}
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="warning" size={40} color="#FF6B6B" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => setError(null)}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Weather Results */}
        {weather && !loading && (
          <View style={[
            styles.weatherCard, 
            { backgroundColor: getBackgroundGradient(weather.weather[0].main)[0] }
          ]}>
            <View style={styles.weatherHeader}>
              <View style={styles.locationInfo}>
                <Ionicons name="location" size={20} color="#FFD700" />
                <Text style={styles.cityName}>{weather.name}, {weather.sys.country}</Text>
              </View>
              <TouchableOpacity onPress={() => setWeather(null)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#FFD700" />
              </TouchableOpacity>
            </View>

            <View style={styles.weatherMain}>
              <View style={styles.temperatureSection}>
                <Text style={styles.temperature}>{Math.round(weather.main.temp)}°</Text>
                <Text style={styles.condition}>{weather.weather[0].description}</Text>
                <Text style={styles.feelsLike}>Feels like {Math.round(weather.main.feels_like)}°</Text>
              </View>
              <View style={styles.iconSection}>
                <Ionicons 
                  name={getWeatherIcon(weather.weather[0].main)} 
                  size={80} 
                  color="#FFD700" 
                />
              </View>
            </View>

            <View style={styles.weatherDetails}>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="water" size={20} color="#4A90E2" />
                  <Text style={styles.detailLabel}>Humidity</Text>
                  <Text style={styles.detailValue}>{weather.main.humidity}%</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="leaf" size={20} color="#4A90E2" />
                  <Text style={styles.detailLabel}>Wind</Text>
                  <Text style={styles.detailValue}>{Math.round(weather.wind.speed * 3.6)} km/h</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="eye" size={20} color="#4A90E2" />
                  <Text style={styles.detailLabel}>Visibility</Text>
                  <Text style={styles.detailValue}>{weather.visibility ? Math.round(weather.visibility / 1000) : 'N/A'}km</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="speedometer" size={20} color="#4A90E2" />
                  <Text style={styles.detailLabel}>Pressure</Text>
                  <Text style={styles.detailValue}>{weather.main.pressure}hPa</Text>
                </View>
              </View>
            </View>

            {/* Additional Info */}
            <View style={styles.additionalInfo}>
              <Text style={styles.updateTime}>
                Last updated: {new Date().toLocaleTimeString()}
              </Text>
            </View>
          </View>
        )}

        {/* Popular Cities */}
        {!weather && !loading && (
          <View style={styles.popularSection}>
            <Text style={styles.sectionTitle}>Popular Cities</Text>
            <View style={styles.popularGrid}>
              {['London', 'New York', 'Tokyo', 'Paris', 'Sydney', 'Dubai', 'Mumbai', 'Berlin', 'Barcelona', 'Singapore'].map((city, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.popularItem}
                  onPress={() => handleRecentSearch(city)}
                >
                  <Ionicons name="location" size={16} color="#FFD700" />
                  <Text style={styles.popularText}>{city}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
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
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 15,
    backdropFilter: 'blur(10px)',
  },
  searchIcon: {
    marginRight: 15,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 0,
  },
  clearButton: {
    marginHorizontal: 10,
  },
  searchButton: {
    backgroundColor: '#FFD700',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginTop: 10,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  suggestionText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 10,
  },
  instructionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 15,
    marginBottom: 20,
  },
  instructionsText: {
    color: '#FFD700',
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  recentSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  recentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 10,
  },
  recentText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#FFD700',
    fontSize: 16,
    marginTop: 15,
  },
  errorContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  weatherCard: {
    marginHorizontal: 20,
    borderRadius: 25,
    padding: 25,
    marginBottom: 20,
    backdropFilter: 'blur(10px)',
  },
  weatherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cityName: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  closeButton: {
    padding: 5,
  },
  weatherMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  temperatureSection: {
    flex: 1,
  },
  temperature: {
    color: '#FFD700',
    fontSize: 64,
    fontWeight: '300',
    marginBottom: 5,
  },
  condition: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
    textTransform: 'capitalize',
    marginBottom: 5,
  },
  feelsLike: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  iconSection: {
    alignItems: 'center',
  },
  weatherDetails: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  detailValue: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  additionalInfo: {
    alignItems: 'center',
  },
  updateTime: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontStyle: 'italic',
  },
  popularSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  popularItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginRight: 10,
    marginBottom: 10,
    minWidth: 100,
  },
  popularText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 8,
  },
});