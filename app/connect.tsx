import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../utils/supabaseclient";

export default function PairDeviceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams(); // Use this instead of router.query

  const [devices, setDevices] = useState<any[]>([]);
  const [connectedDeviceId, setConnectedDeviceId] = useState<string | null>(null); // Store only the device ID
  const [babyId, setBabyId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    // Set babyId from params if it's not already set
    if (params.babyId && !babyId) {
      setBabyId(params.babyId as string);  // Set babyId state
      console.log("Baby ID from params:", params.babyId);
    }

    const fetchDevices = async () => {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        console.error("Error getting user:", userError);
        return;
      }

      setUserId(user.id);  // Store userId

      // Fetch paired devices linked to the logged-in user
      const { data, error } = await supabase
        .from("device")
        .select("*")
        .eq("user_id", user.id)
        .eq("paired", true);  // Ensure we only fetch paired devices

      if (!error && data) {
        setDevices(data);

        // Check if the user has a connected device already
        const connectedDevice = data.find(device => device.paired === true);
        if (connectedDevice) {
          setConnectedDeviceId(connectedDevice.device_id);  // Mark the first paired device as connected
        }
      } else {
        console.error("Error fetching devices:", error);
      }
    };

    fetchDevices();
  }, [params, babyId]);  // Only re-run when params or babyId change

   const connectToDevice = (device: any) => {
    console.log("Connecting to device:", device.device_id); // Debug log
    setConnectedDeviceId(device.device_id);  // Set only the device ID
  };

  // Log when a device is connected
  useEffect(() => {
    if (connectedDeviceId) {
      console.log("Connected to device:", connectedDeviceId);
    }
  }, [connectedDeviceId]);

  const handleContinue = async () => {
    console.log("Continue button clicked, connectedDeviceId:", connectedDeviceId); // Debug log
    if (!connectedDeviceId) {
      console.log("Please connect a device to proceed.");
      return;
    }

    console.log("Checking babyId:", babyId); // Log to verify babyId
    console.log("Checking userId:", userId); // Log to verify userId

    // If babyId or userId are missing, redirect to QR
    if (!babyId || !userId) {
      console.log("Missing babyId or userId, redirecting to /qr.");
      router.push("/qr");
      return;
    }

    // Check if the device is already paired to the user
    const { data, error } = await supabase
      .from("device")
      .select("*")
      .eq("device_id", connectedDeviceId)
      .eq("user_id", userId);

    if (error || !data.length) {
      console.log("Error or No Matching Data:", error);
      router.push("/qr");
    } else {
      // Log the device before updating
      console.log("Device before update:", data[0]);

      // Check if the device already has a baby_id (i.e., is already paired)
      if (data[0].baby_id) {
        console.log("This device is already paired with a baby.");
        router.push(`/babyinfo?babyId=${data[0].baby_id}&deviceId=${connectedDeviceId}`);
      } else {
        // Update the device to link it with the baby
        const { error: updateError } = await supabase
          .from("device")
          .update({ baby_id: babyId, paired: true })
          .eq("device_id", connectedDeviceId);

        if (updateError) {
          console.error("Error updating device:", updateError);
          router.push("/qr");
        } else {
          // Log the successful device update
          console.log("Device successfully updated with baby info.");
          router.push(`/babyinfo?babyId=${babyId}&deviceId=${connectedDeviceId}`);
        }
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>SensiCrib</Text>
        <Text style={styles.subtitle}>Smart Care Starts Here.</Text>

        <Text style={styles.sectionTitle}>Your Devices</Text>

        <TouchableOpacity style={styles.scanButton} onPress={() => router.push("/qr")}>
          <Text style={styles.scanButtonText}>Scan to Add New</Text>
        </TouchableOpacity>

        <View style={styles.foundBox}>
          {devices.length === 0 ? (
            <Text style={styles.foundLabel}>No devices paired yet.</Text>
          ) : (
            <FlatList
              data={devices}
              keyExtractor={(item) => item.device_id}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.deviceRow} onPress={() => connectToDevice(item)}>
                  <Text style={styles.deviceText}>{item.device_name}</Text>
                  {connectedDeviceId === item.device_id && (
                    <Text style={styles.connectStatus}>✅ Connected</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          )}
        </View>

        <View style={{ flex: 1 }} />

        <TouchableOpacity
          style={[styles.continueButton, { opacity: connectedDeviceId ? 2 : 0 }]}
          disabled={!connectedDeviceId}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0E5A6F" },
  inner: { paddingHorizontal: 24, paddingTop: 30, flex: 1, alignItems: "center" },
  logo: { fontSize: 64, fontWeight: 'bold', color: '#fff', textShadowColor: 'rgba(0, 0, 0, 0.25)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 4, fontFamily: 'SpicyRice' },
  subtitle: { fontSize: 18, color: '#fff', marginTop: -10, fontStyle: 'italic' },
  sectionTitle: { color: "white", fontSize: 20, marginBottom: 16, marginTop: 10 },
  scanButton: { backgroundColor: "white", paddingVertical: 12, paddingHorizontal: 28, borderRadius: 28, marginBottom: 16 },
  scanButtonText: { color: "#0E5A6F", fontWeight: "700", fontSize: 16 },
  foundBox: { marginTop: 8, backgroundColor: "#dff3f5", padding: 16, borderRadius: 8, marginBottom: 18, width: "100%" },
  foundLabel: { color: "#083f45", fontWeight: "600" },
  deviceRow: { paddingVertical: 12, paddingHorizontal: 10, backgroundColor: "white", borderRadius: 8, marginVertical: 4, flexDirection: "row", justifyContent: "space-between" },
  deviceText: { color: "#0E5A6F", fontWeight: "600" },
  connectStatus: { color: "green", marginLeft: 10 },
  continueButton: { backgroundColor: "white", paddingVertical: 12, paddingHorizontal: 26, borderRadius: 28, minWidth: 180, alignItems: "center", marginBottom: Platform.OS === "ios" ? 30 : 16 },
  continueText: { color: "#0E5A6F", fontWeight: "700" },
});
