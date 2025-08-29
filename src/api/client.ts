import axios from "axios";
import { Platform } from "react-native";

/** 
 * iOS/Web: localhost
 * Android Emulator: 10.0.2.2
 * (Luego si usas dispositivo físico, cambia a la IP de tu PC)
 */
const getBaseURL = () => {
  if (Platform.OS === "android") return "http://10.0.2.2:3030";
  return "http://localhost:3030";
};

export const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 7000,
  headers: { "Content-Type": "application/json", Accept: "application/json" }
});
