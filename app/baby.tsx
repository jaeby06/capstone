import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { supabase } from '../utils/supabaseclient';

const BabyRegister = () => {
  const router = useRouter();
  const [babyName, setBabyName] = useState('');
  const [gender, setGender] = useState('');
  const [birthdate, setBirthdate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [baby, setBaby] = useState<any | null>(null); // Initially null (no baby data fetched yet)

  // Normalize gender input
  const normalizeGender = (inputGender) => {
    const normalized = inputGender.trim().toLowerCase();
    if (['male', 'm', 'boy'].includes(normalized)) return 'male';
    if (['female', 'f', 'girl'].includes(normalized)) return 'female';
    if (['other', 'o', 'non-binary', 'nb'].includes(normalized)) return 'non-binary';
    if (['prefer not to say', 'prefer not to answer'].includes(normalized)) return 'prefer_not_to_say';
    return null;  // Return null if the gender is not valid
  };

  const handleBabyRegister = async () => {
    if (!babyName.trim() || !gender.trim() || !birthdate) {
      Toast.show({
        type: 'error',
        text1: 'Missing Fields',
        text2: 'Please fill in all fields before saving.',
      });
      return;
    }

    const normalizedGender = normalizeGender(gender);
    if (!normalizedGender) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Gender',
        text2: 'Please enter: Male, Female, Other, or Prefer not to say.',
      });
      return;
    }

    setLoading(true);

    try {
      // Get logged-in user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        Toast.show({
          type: 'error',
          text1: 'User Not Logged In',
          text2: 'Please log in to register a baby.',
        });
        setLoading(false);
        return;
      }

      // Log the user ID for debugging purposes
      console.log("User ID:", user.id);  // Log the user ID for debugging

      // Insert baby data directly into the 'baby' table
      const { error: insertErrorBaby } = await supabase.from('baby').insert([
        {
          user_id: user.id, // Use the logged-in user's ID as the foreign key
          name: babyName.trim(),
          gender: normalizedGender,
          birth_date: birthdate.toISOString().split('T')[0], // Ensure birthdate format is YYYY-MM-DD
        },
      ]);

      if (insertErrorBaby) {
        console.error("Insert error details:", insertErrorBaby);  // Log insert error details
        let errorMsg = insertErrorBaby.message;
        if (errorMsg.includes('baby_gender')) errorMsg = 'Invalid gender.';
        else if (errorMsg.includes('row-level security')) errorMsg = 'Access denied.';
        else if (errorMsg.includes('foreign key')) errorMsg = 'User profile not found.';
        Toast.show({ type: 'error', text1: 'Failed to Register Baby', text2: errorMsg });
        setLoading(false);
        return;
      }

      // After successful registration, we can fetch the baby data
      setBaby({
        name: babyName,
        gender: normalizedGender,
        birth_date: birthdate.toISOString().split('T')[0],
      });

      // Show the success notification and redirect to /connect
      Toast.show({
        type: 'success',
        text1: 'Success 🎉',
        text2: 'Baby registered successfully!',
        onPress: () => router.replace('/connect'), // Navigate to the next screen
      });

      // Reset form fields
      setBabyName('');
      setGender('');
      setBirthdate(null);

    } catch (error) {
      console.error('Unexpected Error:', error);  // Log unexpected errors
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Something went wrong. Please try again later.',
      });
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false); // Close the date picker after selecting a date
    if (selectedDate) setBirthdate(selectedDate);
  };

  const keyboardOffset = Platform.select({ ios: 0, android: 0 });

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
        style={{ flex: 1, width: '100%' }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.h1}>
              <Image
                source={require('../assets/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.header}>
              <Text style={styles.logoText}>SensiCrib</Text>
              <Text style={styles.tagline}>Smart Care Starts Here.</Text>
              <Text variant="headlineMedium" style={styles.registerText}>
                {baby ? `Your Baby: ${baby.name}` : "Enter Baby's Info"}
              </Text>
            </View>

            {baby ? (
              <>
                {/* If the baby is already registered */}
                <Button
                  mode="contained"
                  style={styles.button}
                  onPress={() => router.replace('/connect')} // Navigate to connect page
                >
                  Continue to Connect
                </Button>

                <Button
                  mode="contained"
                  style={styles.button}
                  onPress={() => setBaby(null)} // Reset to allow adding another baby
                >
                  Add Another Baby
                </Button>
              </>
            ) : (
              <>
                {/* If no baby is registered yet */}
                <TextInput
                  label="Baby Name"
                  mode="outlined"
                  style={styles.input}
                  value={babyName}
                  onChangeText={setBabyName}
                  placeholder="e.g., Baby Alice"
                />

                <TextInput
                  label="Gender"
                  mode="outlined"
                  style={styles.input}
                  value={gender}
                  onChangeText={setGender}
                  placeholder="Male, Female, Other, or Prefer not to say"
                />

                <TouchableOpacity onPress={() => setShowDatePicker(true)}>
                  <View pointerEvents="none">
                    <TextInput
                      label="Birthdate"
                      mode="outlined"
                      style={styles.input}
                      value={birthdate ? birthdate.toISOString().split('T')[0] : ''}
                      editable={false}
                      placeholder="Select date"
                    />
                  </View>
                </TouchableOpacity>

                {showDatePicker && (
                  <DateTimePicker
                    value={birthdate || new Date()}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onDateChange}
                    maximumDate={new Date()}
                  />
                )}

                <Button
                  mode="contained"
                  style={styles.button}
                  onPress={handleBabyRegister}
                  loading={loading}
                  disabled={loading}
                >
                  Save
                </Button>
              </>
            )}

            <Toast />
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 16, backgroundColor: '#0b4f6c', marginTop: -30 },
  scrollContainer: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  header: { alignItems: 'center' },
  registerText: { fontWeight: 'bold', color: '#fff', marginTop: 10 },
  input: { marginBottom: 16, width: 250, alignSelf: 'center' },
  button: { marginBottom: 5, width: 120, alignSelf: 'center' },
  h1: { alignItems: 'center', flexDirection: 'row' },
  logo: { width: 385, height: 289, marginBottom: -50 },
  logoText: { fontSize: 64, fontWeight: 'bold', color: '#fff', textShadowColor: 'rgba(0, 0, 0, 0.25)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 4, fontFamily: 'SpicyRice' },
  tagline: { fontSize: 18, color: '#fff', marginTop: -15, fontStyle: 'italic' },
});

export default BabyRegister;
