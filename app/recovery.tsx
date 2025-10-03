import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { supabase } from '../utils/supabaseclient'; // Import the Supabase client

const Recovery = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const router = useRouter();

  const handleCheckEmail = async () => {
    setMessage('');
    setError('');
    setIsEmailVerified(false);

    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    try {
      // Step 1: Check if email exists in Supabase
      const { data, error: emailError } = await supabase
        .from('users')
        .select('email')
        .eq('email', email)
        .single();  // Get one user if exists

      if (emailError || !data) {
        setError('Email not found.');
        return;
      }

      // Step 2: If email exists, show verification message
      setIsEmailVerified(true);
      setMessage('Email verified. You can now reset your password.');

    } catch (error) {
      setError('Something went wrong. Please try again.');
    }
  };

  const handlePasswordReset = async () => {
    setMessage('');
    setError('');

    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    try {
      // Step 3: Send password reset email through Supabase Auth
      const { error: resetError } = await supabase.auth.api.resetPasswordForEmail(email);

      if (resetError) {
        setError('Failed to send reset link. Please try again.');
        return;
      }

      // Step 4: Success message
      setMessage('A password reset link has been sent to your email.');
    } catch (error) {
      setError('Something went wrong. Please try again later.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logoText}>SensiCrib</Text>
        <Text style={styles.tagline}>Smart Care Starts Here.</Text>
        <Text variant="headlineMedium" style={styles.recoveryText}>Reset Your Password</Text>
      </View>

      <TextInput
        label="Email"
        mode="outlined"
        style={styles.input}
        theme={{ roundness: 30 }}
        value={email}
        onChangeText={setEmail}
        editable={!isEmailVerified}
      />
      
      {!isEmailVerified ? (
        <Button mode="contained" style={styles.button} labelStyle={{ color: '#000' }} onPress={handleCheckEmail}>
          Verify Email
        </Button>
      ) : (
        <Button mode="contained" style={styles.button} labelStyle={{ color: '#000' }} onPress={handlePasswordReset}>
          Send Password Reset Link
        </Button>
      )}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {message ? <Text style={styles.successText}>{message}</Text> : null}

      <View style={styles.footer}>
        <TouchableOpacity onPress={() => router.replace('/login')}>
          <Text style={styles.linkText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#0b4f6c',
  },
  header: {
    alignItems: 'center',
    marginTop: -20,
  },
  recoveryText: {
    fontWeight: 'bold',
    color: '#fff',
    fontSize: 23,
    marginTop: 10,
  },
  input: {
    marginTop: 5,
    marginBottom: 10,
    width: 300,
    alignSelf: 'center',
  },
  button: {
    marginBottom: 16,
    width: 150,
    alignSelf: 'center',
    backgroundColor: '#fff',
    marginTop: 10
  },
  h1: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  footer: {
    flexDirection: 'row',
  },
  linkText: {
    color: '#fff',
    textDecorationLine: 'underline',
  },
  logo: {
    width: 285,
    height: 189,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 8,
  },
  successText: {
    color: 'green',
    textAlign: 'center',
    marginBottom: 8,
  },
  logoText: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    fontFamily: 'SpicyRice', // custom font
  },
  tagline: {
    fontSize: 18,
    color: '#fff',
    marginTop: -15,
    fontStyle: 'italic',
  },
});

export default Recovery;
