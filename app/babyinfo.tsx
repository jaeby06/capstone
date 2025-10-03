import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { ActivityIndicator, Text } from "react-native-paper";
import { supabase } from "../utils/supabaseclient";

type DeviceStatus =
  | "active"
  | "inactive"
  | "disconnected"
  | "error"
  | "not-found"
  | "pending";

const BabyInfo = () => {
  const { babyName, gender, birthdate, deviceId } = useLocalSearchParams();
  const router = useRouter();

  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>("pending");
  const [dots, setDots] = useState("");
  const [timeoutReached, setTimeoutReached] = useState(false);
  const [finalTimeoutReached, setFinalTimeoutReached] = useState(false);
  const [username, setUsername] = useState<string>("Parent");
  const [baby, setBaby] = useState<any>(null);
  const [user, setUser] = useState<any>(null);

  // Animate dots
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length < 3 ? prev + "." : ""));
    }, 500);
    return () => clearInterval(interval);
  }, [deviceStatus]);

  // Fetch user data & subscribe to device status
  useEffect(() => {
    let statusFetched = false;

    const fetchUserData = async () => {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        router.replace("/login");
        return;
      }

      // Try to fetch from `users` table
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("username, full_name")
        .eq("user_id", user.id)
        .single();

      if (profileError || !profile) {
        console.error("Error fetching user details:", profileError);
        return;
      }

      setUser(user);
      setUsername(profile?.full_name || profile?.username || "Parent");
    };

    fetchUserData();
  }, []);

  useEffect(() => {
    const fetchBabyData = async () => {
      if (!user) return;

      const { data: babyData, error: babyError } = await supabase
        .from("baby")
        .select("name, gender, birth_date")
        .eq("user_id", user.id)
        .single();

      console.log("Fetched baby data:", babyData, "Error:", babyError);

      if (babyError || !babyData) {
        console.error("Error fetching baby details:", babyError);
        return;
      }

      setBaby(babyData);
    };

    fetchBabyData();
  }, [user]);

  useEffect(() => {
    let statusFetched = false;

    if (!deviceId) return;

    // Fetch status only once
    const fetchStatus = async () => {
      if (statusFetched) return;
      statusFetched = true;
      const { data, error } = await supabase
        .from("device")
        .select("status")
        .eq("device_id", deviceId)
        .single();

      if (error || !data) {
        setDeviceStatus("not-found");
      } else {
        setDeviceStatus(data.status as DeviceStatus);
      }
    };

    fetchStatus();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("device-status")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "device", filter: `device_id=eq.${deviceId}` },
        (payload) => {
          setDeviceStatus(payload.new.status as DeviceStatus);
        }
      )
      .subscribe();

    // Timeouts
    const timer = setTimeout(() => {
      setTimeoutReached(true);
    }, 5000); // 5 seconds

    const finalTimeout = setTimeout(() => {
      setFinalTimeoutReached(true);
    }, 30000);

    return () => {
      supabase.removeChannel(channel);
      clearTimeout(timer);
      clearTimeout(finalTimeout);
    };
  }, [deviceId]);

  // Log only when deviceStatus changes
  useEffect(() => {
    console.log("Device status changed:", deviceStatus);
  }, [deviceStatus]);

  // Navigation based on status/timeouts
  useEffect(() => {
    console.log("timeoutReached:", timeoutReached, "deviceStatus:", deviceStatus);
    if (timeoutReached) {
      if (deviceStatus === "active") {
        router.replace("/(tabs)");
      } else {
        router.replace("/connect");
      }
    }
    if (finalTimeoutReached) {
      router.replace("/login");
    }
  }, [timeoutReached, finalTimeoutReached, deviceStatus, router]);

  const statusColors: Record<DeviceStatus, string> = {
    active: "#4CAF50",
    inactive: "#FFC107",
    disconnected: "#FF5722",
    error: "#F44336",
    "not-found": "#B0BEC5",
    pending: "#FFC107",
  };

  const renderStatusText = () => {
    switch (deviceStatus) {
      case "active":
        return `✅ Monitoring in progress${dots}`;
      case "disconnected":
        return `⚠️ Device disconnected${dots}`;
      case "error":
        return `❌ Error: Check device${dots}`;
      case "not-found":
        return `⚠️ Device not found${dots}`;
      case "inactive":
        return `⏸ Device inactive${dots}`;
      default:
        return `⏳ Waiting for device${dots}`;
    }
  };

  return (
    <View style={styles.container}>
      <Image source={require("../assets/logo.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>Welcome to SensiCrib!</Text>
      <Text style={styles.subtitle}>Hello, {username}!</Text>

      {baby && (
        <View style={styles.card}>
          <Text style={styles.label}>
            Baby's Name: <Text style={styles.value}>{baby.name}</Text>
          </Text>
          <Text style={styles.label}>
            Gender: <Text style={styles.value}>{baby.gender}</Text>
          </Text>
          <Text style={styles.label}>
            Birthday: <Text style={styles.value}>{baby.birth_date}</Text>
          </Text>
        </View>
      )}

      <View style={{ alignItems: "center", marginTop: 10 }}>
        {deviceStatus === "pending" ? (
          <>
            <ActivityIndicator size="small" color={statusColors.pending} />
            <Text style={[styles.footer, { color: statusColors[deviceStatus] }]}>{renderStatusText()}</Text>
          </>
        ) : (
          <Text style={[styles.footer, { color: statusColors[deviceStatus] }]}>{renderStatusText()}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0b4f6c",
    padding: 20,
  },
  logo: {
    width: 385,
    height: 289,
    marginBottom: -50,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textShadowColor: "rgba(0, 0, 0, 0.25)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    fontFamily: "SpicyRice",
  },
  subtitle: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 20,
    fontFamily: "SpicyRice",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: 280,
    marginBottom: 20,
  },
  label: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 8,
  },
  value: {
    fontWeight: "normal",
  },
  footer: {
    fontSize: 14,
    marginTop: 10,
  },
});

export default BabyInfo;