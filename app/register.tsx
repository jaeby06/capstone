import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  View
} from "react-native";
import { Button, Text, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { supabase } from "../utils/supabaseclient";

const Register = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");  // Confirm Password state
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
      if (!email || !password || !username || !fullName || !confirmPassword) {
        Toast.show({
          type: "error",
          text1: "Missing Fields",
          text2: "Please fill in all required fields.",
        });
        return;
      }

      if (password !== confirmPassword) {
        Toast.show({
          type: "error",
          text1: "Password Mismatch",
          text2: "The passwords do not match.",
        });
        return;
      }

      setLoading(true);

      try {
        // Step 1: Create user in Supabase Auth
        const { data: { user }, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username,
              full_name: fullName,
              phone_number: phoneNumber,
            },
          },
        });

        if (error) {
          Toast.show({
            type: "error",
            text1: "Registration Failed",
            text2: error.message,
          });
          setLoading(false);
          return;
        }

        if (!user) {
          Toast.show({
            type: "error",
            text1: "Unexpected Error",
            text2: "User was not created.",
          });
          setLoading(false);
          return;
        }

        // Step 2: Wait a moment and try to insert user profile
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Try to insert with service role or retry logic
        const { error: insertError } = await supabase
          .from("users")
          .insert([
            {
              user_id: user.id,
              email,
              username,
              phone_number: phoneNumber,
              full_name: fullName,
            },
          ]);

        if (insertError) {
          // If insert fails, try with a different approach
          console.error("Insert error:", insertError);
          
          // Sign the user out and back in to ensure session is established
          await supabase.auth.signOut();
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (!signInError) {
            // Try insert again after sign in
            const { error: retryInsertError } = await supabase
              .from("users")
              .insert([
                {
                  user_id: user.id,
                  email,
                  username,
                  phone_number: phoneNumber,
                  full_name: fullName,
                },
              ]);

            if (retryInsertError) {
              Toast.show({
                type: "error",
                text1: "Profile Creation Failed",
                text2: "Please contact support.",
              });
              setLoading(false);
              return;
            }
          }
        }

        Toast.show({
          type: "success",
          text1: "Registration Successful 🎉",
          text2: "You can now use the app.",
        });

        router.replace("/baby");
      } catch (error) {
        console.error("Registration error:", error);
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "Something went wrong. Please try again later.",
        });
      } finally {
        setLoading(false);
      }
    };
  const keyboardOffset = Platform.select({ ios: 0, android: 0 });

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={keyboardOffset}
        style={{ flex: 1, width: "100%" }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text style={styles.logoText}>SensiCrib</Text>
              <Text style={styles.tagline}>Smart Care Starts Here.</Text>
              <Text variant="headlineMedium" style={styles.registerText}>
                Create Your Account
              </Text>
            </View>

            <TextInput
              label="Full Name"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={fullName}
              onChangeText={setFullName}
            />

            <TextInput
              label="Username"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={username}
              onChangeText={setUsername}
            />

            <TextInput
              label="Phone Number"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />

            <TextInput
              label="Email"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              label="Password"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TextInput
              label="Confirm Password"
              mode="outlined"
              style={styles.input}
              theme={{ roundness: 30 }}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <Button
              mode="contained"
              style={styles.button}
              theme={{ roundness: 30 }}
              onPress={handleRegister}
              loading={loading}
              disabled={loading}
            >
              Register
            </Button>

            <View style={styles.footer}>
              <Text style={styles.linkText1}>Already have an account? </Text>
              <Text style={styles.linkText} onPress={() => router.push("/login")}>
                Login
              </Text>
            </View>
            <Toast />
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#0b4f6c",
  },
  scrollContainer: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  header: {
    alignItems: "center",
  },
  registerText: {
    fontWeight: "bold",
    color: "#fff",
  },
  input: {
    marginBottom: 16,
    width: 280,
    alignSelf: "center",
    overflow: "hidden", // ensures radius is applied cleanly
  },
  button: {
    marginBottom: 10,
    width: 200,
    alignSelf: "center",
    borderRadius: 30, // 👈 pill button
    paddingVertical: 6,
  },
  h1: {
    alignItems: "center",
    flexDirection: "row",
  },
  logoText: {
    fontSize: 64,
    fontWeight: "bold",
    color: "#fff",
    textShadowColor: "rgba(0, 0, 0, 0.25)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    fontFamily: "SpicyRice",
  },
  tagline: {
    fontSize: 18,
    color: "#fff",
    marginTop: -15,
    fontStyle: "italic",
  },
  footer: {
    flexDirection: "row",
    marginTop: 20,
  },
  linkText1: {
    color: "#fff",
  },
  linkText: {
    color: "#fff",
    textDecorationLine: "underline",
  },
});

export default Register;
