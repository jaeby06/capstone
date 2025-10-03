import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../../utils/supabaseclient';

export default function ProfileScreen() {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [babyName, setBabyName] = useState('');
  const [babyGender, setBabyGender] = useState('');
  const [babyBirthday, setBabyBirthday] = useState('');
  const [user, setUser] = useState(null);

  // Fetch current user info and baby data on mount
  useEffect(() => {
    const fetchUserAndBaby = async () => {
      // Fetch the current logged-in user
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData || !userData.user) {
        console.error("Error fetching user:", userError);
        router.replace('/login');
        return;
      }
      setUser(userData.user);

      // Fetch the full name, email, and phone number from the custom users table
      const { data: userInfo, error: userInfoError } = await supabase
        .from("users")
        .select("full_name, email, phone_number")
        .eq("user_id", userData.user.id)
        .single();

      if (userInfoError || !userInfo) {
        console.error("Error fetching user details:", userInfoError);
      } else {
        setFullName(userInfo.full_name || "");
        setEmail(userInfo.email || userData.user.email || "");
        setPhone(userInfo.phone_number || "");
      }

      // Fetch the baby's data using user_id
      const { data: babyData, error: babyError } = await supabase
        .from("baby")
        .select("name, gender, birth_date")
        .eq("user_id", userData.user.id)
        .single();

      if (babyError || !babyData) {
        console.error("Error fetching baby:", babyError);
        setBabyName("");
        setBabyGender("");
        setBabyBirthday("");
      } else {
        setBabyName(babyData.name || "");
        setBabyGender(babyData.gender || "");
        setBabyBirthday(babyData.birth_date || "");
      }
    };

    fetchUserAndBaby();
  }, []);

  const handleUpdate = () => {
    setModalVisible(false);
    Alert.alert("Success", "Profile Updated!");
  };

  const handleLogout = async () => {
    if (!user) {
      console.log("No user session found. Redirecting to login.");
      router.replace('/login');
      return;
    }

    try {
      await supabase.auth.signOut();
      router.replace('/login');
    } catch (error) {
      console.error("Error logging out:", error);
      Alert.alert("Error", "There was an issue logging you out.");
    }
  };

  return (
    <View style={styles.container}>
      {/* Avatar */}
      <View style={styles.header}>
        <Image
          source={{ uri: 'https://i.imgur.com/5ZQ0q3h.png' }}
          style={styles.avatar}
        />
      </View>

      {/* Info Card */}
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Full Name:</Text>
          <Text style={styles.value}>{fullName || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{email || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Phone Number:</Text>
          <Text style={styles.value}>{phone || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Baby Name:</Text>
          <Text style={styles.value}>{babyName || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Baby Gender:</Text>
          <Text style={styles.value}>{babyGender || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Baby Birthday:</Text>
          <Text style={styles.value}>{babyBirthday || "—"}</Text>
        </View>
      </View>

      {/* Update Button */}
      <TouchableOpacity
        style={styles.updateButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.updateButtonText}>Update</Text>
      </TouchableOpacity>

      {/* Logout Button */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>

      {/* Modal for Editing */}
      <Modal animationType="slide" transparent={true} visible={modalVisible}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
            />
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone Number"
            />
            <TextInput
              style={styles.input}
              value={babyName}
              onChangeText={setBabyName}
              placeholder="Baby Name"
            />
            <TextInput
              style={styles.input}
              value={babyGender}
              onChangeText={setBabyGender}
              placeholder="Baby Gender"
            />
            <TextInput
              style={styles.input}
              value={babyBirthday}
              onChangeText={setBabyBirthday}
              placeholder="Baby Birthday"
            />

            <TouchableOpacity style={styles.doneButton} onPress={handleUpdate}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingTop: 40,
  },
  header: {
    backgroundColor: '#0B3C5D',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    marginBottom: 30,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#fff',
  },
  card: {
    backgroundColor: '#0B3C5D',
    padding: 20,
    borderRadius: 12,
    width: '85%',
    marginBottom: 30,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  value: {
    color: '#32CD32',
    fontWeight: '600',
    fontSize: 14,
  },
  updateButton: {
    backgroundColor: '#32CD32',
    paddingVertical: 14,
    paddingHorizontal: 60,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  updateButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  logoutButton: {
    backgroundColor: 'red',
    paddingVertical: 14,
    paddingHorizontal: 60,
    borderRadius: 10,
    alignItems: 'center',
    position: 'absolute',
    bottom: 40,
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  doneButton: {
    backgroundColor: '#32CD32',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});